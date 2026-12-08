import { fetchJson } from '../../common/http.mjs';

/**
 * 3x3 시장 지표 카드용 9대 핵심 금융 지표 자동 수집기
 * - 국내 지수(코스피, 코스닥, 코스피 100): 네이버 금융 공개 API (실패 시 Yahoo Finance 폴백)
 * - 원/달러 환율, 국제 금, 나스닥, S&P 500, 다우지수: Yahoo Finance v8 공개 Chart API
 * - 비트코인(KRW): 업비트 공개 Ticker API (실패 시 Yahoo BTC-USD × 환율 폴백)
 */

function parseNumber(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'string') {
    const cleaned = val.replace(/,/g, '').replace(/%/g, '').trim();
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

export function formatPrice(value, decimals = 2) {
  if (!Number.isFinite(value)) return '-';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatChangePct(changePct) {
  if (!Number.isFinite(changePct)) return '0.00%';
  const rounded = Math.abs(changePct) < 0.005 ? 0 : changePct;
  if (rounded === 0) return '0.0%';
  return `${rounded.toFixed(2)}%`;
}

async function fetchNaverIndex(code) {
  const url = `https://m.stock.naver.com/api/index/${encodeURIComponent(code)}/basic`;
  const data = await fetchJson(url, {
    headers: { Referer: 'https://m.stock.naver.com/' },
  });
  const price = parseNumber(data?.closePrice);
  const changePct = parseNumber(data?.fluctuationsRatio);
  if (price === null || changePct === null) {
    throw new Error(`Naver index parse failed for ${code}`);
  }
  return {
    price,
    changePct,
    asOf: data?.localTradedAt || new Date().toISOString(),
    source: '네이버 금융',
  };
}

async function fetchYahooQuote(symbol) {
  const encoded = encodeURIComponent(symbol);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encoded}?range=5d&interval=1d`;
  const data = await fetchJson(url);
  const result = data?.chart?.result?.[0];
  if (!result) {
    throw new Error(`Yahoo Finance empty result for ${symbol}`);
  }

  const meta = result.meta || {};
  const closes = (result.indicators?.quote?.[0]?.close || []).filter(
    (v) => typeof v === 'number' && Number.isFinite(v)
  );

  const price =
    parseNumber(meta.regularMarketPrice) ??
    (closes.length > 0 ? closes[closes.length - 1] : null);

  // Yahoo v8에서 range=5d일 때 chartPreviousClose는 5일 전 종가이므로
  // previousClose > regularMarketPreviousClose > 직전 일봉 종가 순으로 전일 종가를 계산
  let prevClose =
    parseNumber(meta.regularMarketPreviousClose) ??
    parseNumber(meta.previousClose);

  if (prevClose === null && closes.length >= 2) {
    const lastClose = closes[closes.length - 1];
    // 장중/종가 일치 여부에 따라 직전 거래일 종가 선택
    prevClose =
      Math.abs(lastClose - price) / Math.max(price, 1) < 0.0001
        ? closes[closes.length - 2]
        : lastClose;
  }
  if (prevClose === null) {
    prevClose = parseNumber(meta.chartPreviousClose);
  }

  let changePct = 0;
  if (Number.isFinite(price) && Number.isFinite(prevClose) && prevClose !== 0) {
    changePct = ((price - prevClose) / prevClose) * 100;
  }

  const ts = meta.regularMarketTime
    ? new Date(meta.regularMarketTime * 1000).toISOString()
    : new Date().toISOString();

  return {
    price,
    changePct,
    asOf: ts,
    currency: meta.currency || 'USD',
    source: 'Yahoo Finance',
  };
}

async function fetchUpbitBtcKrw() {
  const url = 'https://api.upbit.com/v1/ticker?markets=KRW-BTC';
  const data = await fetchJson(url);
  const item = Array.isArray(data) ? data[0] : null;
  if (!item || !Number.isFinite(item.trade_price)) {
    throw new Error('Upbit KRW-BTC parse failed');
  }
  return {
    price: item.trade_price,
    changePct: Number(item.signed_change_rate || 0) * 100,
    asOf: new Date(item.timestamp || Date.now()).toISOString(),
    source: '업비트',
  };
}

async function fetchNaverUsdKrw() {
  const url =
    'https://m.stock.naver.com/front-api/marketIndex/productDetail?category=exchange&reutersCode=FX_USDKRW';
  const data = await fetchJson(url, {
    headers: { Referer: 'https://m.stock.naver.com/' },
  });
  const res = data?.result;
  const price = parseNumber(res?.calcPrice ?? res?.closePrice);
  const changePct = parseNumber(res?.fluctuationsRatio);
  if (price === null) {
    throw new Error('Naver USD/KRW parse failed');
  }
  return {
    price,
    changePct: changePct ?? 0,
    asOf: res?.localTradedAt || new Date().toISOString(),
    source: '네이버 금융(환율)',
  };
}

async function withFallback(primaryFn, fallbackFn) {
  try {
    return await primaryFn();
  } catch (err1) {
    if (!fallbackFn) throw err1;
    try {
      return await fallbackFn();
    } catch (err2) {
      throw new Error(`${err1.message} | fallback failed: ${err2.message}`);
    }
  }
}

/**
 * 9개 지표를 병렬 수집하고 3x3 카드 및 브리핑 표용 정규화 데이터 반환
 */
export async function collectMarketIndicators() {
  const specs = [
    {
      id: 'kospi',
      label: '코스피',
      decimals: 2,
      unit: '',
      fetcher: () =>
        withFallback(
          () => fetchNaverIndex('KOSPI'),
          () => fetchYahooQuote('^KS11')
        ),
    },
    {
      id: 'kosdaq',
      label: '코스닥',
      decimals: 2,
      unit: '',
      fetcher: () =>
        withFallback(
          () => fetchNaverIndex('KOSDAQ'),
          () => fetchYahooQuote('^KQ11')
        ),
    },
    {
      id: 'kospi100',
      label: '코스피 100',
      decimals: 2,
      unit: '',
      fetcher: () =>
        withFallback(
          () => fetchNaverIndex('KPI100'),
          () => fetchYahooQuote('^KS200')
        ),
    },
    {
      id: 'usdkrw',
      label: 'USD',
      decimals: 0,
      tableDecimals: 1,
      unit: '원',
      fetcher: () =>
        withFallback(
          () => fetchYahooQuote('KRW=X'),
          () => fetchNaverUsdKrw()
        ),
    },
    {
      id: 'gold',
      label: '국제 금',
      decimals: 1,
      unit: '달러/온스',
      fetcher: () => fetchYahooQuote('GC=F'),
    },
    {
      id: 'btc',
      label: '비트코인',
      decimals: 0,
      unit: '원',
      fetcher: () =>
        withFallback(
          () => fetchUpbitBtcKrw(),
          async () => {
            const [btcUsd, fx] = await Promise.all([
              fetchYahooQuote('BTC-USD'),
              fetchYahooQuote('KRW=X'),
            ]);
            return {
              price: Math.round(btcUsd.price * fx.price),
              changePct: btcUsd.changePct,
              asOf: btcUsd.asOf,
              source: 'Yahoo Finance(환산)',
            };
          }
        ),
    },
    {
      id: 'nasdaq',
      label: '나스닥',
      decimals: 1,
      unit: '',
      fetcher: () => fetchYahooQuote('^IXIC'),
    },
    {
      id: 'sp500',
      label: 'S&P 500',
      decimals: 2,
      unit: '',
      fetcher: () => fetchYahooQuote('^GSPC'),
    },
    {
      id: 'dow',
      label: '다우지수',
      decimals: 1,
      unit: '',
      fetcher: () => fetchYahooQuote('^DJI'),
    },
  ];

  const settled = await Promise.allSettled(specs.map((s) => s.fetcher()));

  const items = specs.map((spec, idx) => {
    const res = settled[idx];
    if (res.status === 'fulfilled') {
      const { price, changePct, asOf, source } = res.value;
      const direction = changePct < -0.0049 ? 'down' : changePct > 0.0049 ? 'up' : 'flat';
      return {
        id: spec.id,
        label: spec.label,
        price,
        formattedPrice: formatPrice(price, spec.decimals),
        tablePrice: formatPrice(price, spec.tableDecimals ?? spec.decimals),
        unit: spec.unit,
        changePct,
        formattedChange: formatChangePct(changePct),
        direction,
        asOf,
        source,
        ok: true,
      };
    }

    return {
      id: spec.id,
      label: spec.label,
      price: null,
      formattedPrice: 'N/A',
      tablePrice: 'N/A',
      unit: spec.unit,
      changePct: 0,
      formattedChange: '-',
      direction: 'flat',
      asOf: new Date().toISOString(),
      source: '수집 실패',
      error: res.reason?.message || 'Unknown error',
      ok: false,
    };
  });

  const successCount = items.filter((i) => i.ok).length;
  return {
    collectedAt: new Date().toISOString(),
    successCount,
    totalCount: items.length,
    items,
  };
}
