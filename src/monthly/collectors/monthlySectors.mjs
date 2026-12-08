import { fetchJson } from '../../common/http.mjs';

/**
 * 월간 주요 글로벌·국내 업종 및 자산군 12종 수익률 수집기 (Yahoo Finance 1년 일봉/월봉)
 * - 최근 1개월(약 21거래일) 등락률(MoM %) 및 최근 1년(YoY %) 등락률 산출
 * - 레퍼런스 _07.jpg 스타일의 양방향 가로 막대 차트(Diverging Bar Chart) 데이터 제공
 */

const SECTOR_ASSETS = [
  { symbol: 'SOXX', name: '미국 반도체', group: '업종' },
  { symbol: 'QQQ', name: '나스닥100', group: '지수' },
  { symbol: '^KS11', name: '코스피', group: '국내' },
  { symbol: '^KQ11', name: '코스닥', group: '국내' },
  { symbol: 'XLF', name: '글로벌 금융', group: '업종' },
  { symbol: 'XLI', name: '산업재·인프라', group: '업종' },
  { symbol: 'XLV', name: '바이오·헬스', group: '업종' },
  { symbol: 'XLE', name: '에너지·정유', group: '업종' },
  { symbol: 'GC=F', name: '국제 금', group: '원자재' },
  { symbol: 'CL=F', name: 'WTI 원유', group: '원자재' },
  { symbol: 'BTC-USD', name: '비트코인', group: '대체자산' },
  { symbol: 'KRW=X', name: '원·달러 환율', group: '외환' },
];

async function fetchMonthlyPerformance(spec) {
  const encoded = encodeURIComponent(spec.symbol);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encoded}?range=1y&interval=1d`;
  const data = await fetchJson(url, {}, 12000);
  const result = data?.chart?.result?.[0];
  if (!result) throw new Error(`Empty result for ${spec.symbol}`);

  const timestamps = result.timestamp || [];
  const rawCloses = result.indicators?.quote?.[0]?.close || [];
  const points = [];
  for (let i = 0; i < timestamps.length; i++) {
    const c = rawCloses[i];
    if (typeof c === 'number' && Number.isFinite(c)) {
      points.push({ ts: timestamps[i], close: c });
    }
  }
  if (points.length < 5) throw new Error(`Insufficient points for ${spec.symbol}`);

  const latest = points[points.length - 1];
  // 약 30일 전 종가 (달력 기준 30일 이상 떨어진 가장 가까운 거래일)
  const target1mTs = latest.ts - 30 * 86400;
  let base1m = points[0];
  for (let i = points.length - 1; i >= 0; i--) {
    if (points[i].ts <= target1mTs) {
      base1m = points[i];
      break;
    }
  }
  const base1y = points[0];

  const momPct = ((latest.close - base1m.close) / base1m.close) * 100;
  const yoyPct = ((latest.close - base1y.close) / base1y.close) * 100;

  return {
    symbol: spec.symbol,
    name: spec.name,
    group: spec.group,
    latestClose: latest.close,
    momPct: Number(momPct.toFixed(1)),
    yoyPct: Number(yoyPct.toFixed(1)),
    ok: true,
  };
}

export async function collectMonthlySectors() {
  const settled = await Promise.allSettled(
    SECTOR_ASSETS.map((s) => fetchMonthlyPerformance(s))
  );

  const items = SECTOR_ASSETS.map((spec, idx) => {
    const r = settled[idx];
    if (r.status === 'fulfilled') return r.value;
    return {
      symbol: spec.symbol,
      name: spec.name,
      group: spec.group,
      latestClose: null,
      momPct: 0,
      yoyPct: 0,
      ok: false,
      error: r.reason?.message || 'Unknown error',
    };
  });

  // 1개월 수익률 내림차순 정렬 (레퍼런스 _07.jpg와 동일하게 상단 양수 -> 하단 음수 계단형)
  const sorted = [...items].sort((a, b) => b.momPct - a.momPct);
  const successCount = sorted.filter((i) => i.ok).length;

  return {
    collectedAt: new Date().toISOString(),
    successCount,
    totalCount: sorted.length,
    items: sorted,
  };
}
