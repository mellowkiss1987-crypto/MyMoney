import { fetchJson } from '../../common/http.mjs';

/**
 * 주간 주요 반도체주 · 빅테크주 · 국내 반도체 대표주 최근 5거래일 등락률 수집기
 * - Yahoo Finance v8 공개 Chart API (range=1mo&interval=1d) 활용
 * - 5거래일 전 종가 대비 최신 종가 주간 수익률(%) 계산
 */

const SEMICONDUCTOR_TICKERS = [
  { symbol: 'AMD', name: 'AMD' },
  { symbol: 'AVGO', name: '브로드컴' },
  { symbol: 'NVDA', name: '엔비디아' },
  { symbol: 'INTC', name: '인텔' },
  { symbol: 'MU', name: '마이크론' },
  { symbol: 'QCOM', name: '퀄컴' },
];

const BIGTECH_TICKERS = [
  { symbol: 'AAPL', name: '애플' },
  { symbol: 'MSFT', name: '마이크로소프트' },
  { symbol: 'GOOGL', name: '알파벳' },
  { symbol: 'AMZN', name: '아마존' },
  { symbol: 'META', name: '메타' },
  { symbol: 'TSLA', name: '테슬라' },
];

const KR_CHIP_TICKERS = [
  { symbol: '005930.KS', name: '삼성전자' },
  { symbol: '000660.KS', name: 'SK하이닉스' },
];

function formatUnixDateMd(tsSec) {
  const d = new Date(tsSec * 1000);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
}

async function fetchWeeklyChange(spec) {
  const encoded = encodeURIComponent(spec.symbol);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encoded}?range=1mo&interval=1d`;
  const data = await fetchJson(url, {}, 12000);
  const result = data?.chart?.result?.[0];
  if (!result) throw new Error(`Empty chart for ${spec.symbol}`);

  const timestamps = result.timestamp || [];
  const rawCloses = result.indicators?.quote?.[0]?.close || [];
  const points = [];
  for (let i = 0; i < timestamps.length; i++) {
    const c = rawCloses[i];
    if (typeof c === 'number' && Number.isFinite(c)) {
      points.push({ ts: timestamps[i], close: c });
    }
  }
  if (points.length < 2) throw new Error(`Insufficient history for ${spec.symbol}`);

  const latest = points[points.length - 1];
  // 5거래일 전 종가 (거래일 부족 시 가능한 최장 구간)
  const baseIdx = Math.max(0, points.length - 6);
  const base = points[baseIdx];
  const prevDay = points[points.length - 2];

  const weeklyChangePct = ((latest.close - base.close) / base.close) * 100;
  const dailyChangePct = ((latest.close - prevDay.close) / prevDay.close) * 100;

  return {
    symbol: spec.symbol,
    name: spec.name,
    currency: result.meta?.currency || 'USD',
    latestClose: latest.close,
    baseClose: base.close,
    weeklyChangePct,
    dailyChangePct,
    fromDateLabel: formatUnixDateMd(base.ts),
    toDateLabel: formatUnixDateMd(latest.ts),
    ok: true,
  };
}

async function fetchGroup(list) {
  const settled = await Promise.allSettled(list.map((s) => fetchWeeklyChange(s)));
  return list.map((spec, idx) => {
    const r = settled[idx];
    if (r.status === 'fulfilled') return r.value;
    return {
      symbol: spec.symbol,
      name: spec.name,
      currency: 'USD',
      latestClose: null,
      baseClose: null,
      weeklyChangePct: 0,
      dailyChangePct: 0,
      fromDateLabel: '-',
      toDateLabel: '-',
      ok: false,
      error: r.reason?.message || 'Unknown error',
    };
  });
}

export async function collectWeeklyStocks() {
  const [semiconductors, bigtech, krChips] = await Promise.all([
    fetchGroup(SEMICONDUCTOR_TICKERS),
    fetchGroup(BIGTECH_TICKERS),
    fetchGroup(KR_CHIP_TICKERS),
  ]);

  // 레퍼런스 _05.jpg와 같이 변동 폭/등락 순으로 정렬 (하락 폭이 크거나 상승 폭이 큰 순서로 시각적 리듬 형성)
  const sortByReturnAsc = (arr) => [...arr].sort((a, b) => a.weeklyChangePct - b.weeklyChangePct);

  const sampleUs = semiconductors.find((s) => s.ok) || bigtech.find((s) => s.ok);
  const periodLabel = sampleUs
    ? `${sampleUs.fromDateLabel}~${sampleUs.toDateLabel}(현지시간) 종가 기준, 최근 5거래일 대비`
    : '최근 5거래일 종가 기준';

  const all = [...semiconductors, ...bigtech, ...krChips];
  const successCount = all.filter((x) => x.ok).length;

  return {
    collectedAt: new Date().toISOString(),
    periodLabel,
    successCount,
    totalCount: all.length,
    semiconductors: sortByReturnAsc(semiconductors),
    bigtech: sortByReturnAsc(bigtech),
    krChips,
  };
}
