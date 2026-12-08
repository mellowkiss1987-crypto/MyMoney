import { fetchJson } from '../../common/http.mjs';

/**
 * World Bank Open Data API v2 기반 공식 거시경제·고용·경제구조 통계 자동 수집기 (무료·API 키 불필요)
 * 1) 주요 6개국/권역(한국·미국·일본·중국·유로존·OECD) 최근 2개년 실질 GDP 성장률 비교
 * 2) 대한민국 최근 7개년 실질 GDP 성장률 vs 소비자물가(CPI) 상승률 추이
 * 3) 대한민국 최근 6개년 1인당 GDP(달러) vs 실업률(%) 복합 추이
 * 4) 대한민국 최근 5개년 GDP 지출 구성(민간소비·정부소비·총투자) 3단 누적 구조
 */

const COUNTRIES = [
  { code: 'KOR', name: '한국' },
  { code: 'USA', name: '미국' },
  { code: 'JPN', name: '일본' },
  { code: 'CHN', name: '중국' },
  { code: 'EMU', name: '유로존' },
  { code: 'OED', name: 'OECD 평균' },
];

async function fetchWbIndicator(countryCodes, indicator) {
  const joined = Array.isArray(countryCodes) ? countryCodes.join(';') : countryCodes;
  const currentYear = new Date().getUTCFullYear();
  const startYear = currentYear - 8;
  const url = `https://api.worldbank.org/v2/country/${joined}/indicator/${indicator}?format=json&date=${startYear}:${currentYear}&per_page=200`;
  const json = await fetchJson(url, {}, 20000);
  if (!Array.isArray(json) || !Array.isArray(json[1])) {
    throw new Error(`World Bank empty response for ${indicator}`);
  }
  return json[1];
}

function getLatestSeriesForCountry(rows, iso3, count = 7) {
  return rows
    .filter((r) => r.countryiso3code === iso3 && typeof r.value === 'number' && Number.isFinite(r.value))
    .map((r) => ({ year: Number(r.date), value: r.value }))
    .sort((a, b) => a.year - b.year)
    .slice(-count);
}

export async function collectWorldBankMacro() {
  const countryCodes = COUNTRIES.map((c) => c.code);

  const [
    multiGdpRows,
    korCpiRows,
    korUnempRows,
    korGdpPcRows,
    korExpGrowthRows,
    korPrivConsRows,
    korGovConsRows,
    korInvestRows,
  ] = await Promise.all([
    fetchWbIndicator(countryCodes, 'NY.GDP.MKTP.KD.ZG', 10),
    fetchWbIndicator('KOR', 'FP.CPI.TOTL.ZG', 10),
    fetchWbIndicator('KOR', 'SL.UEM.TOTL.ZS', 10),
    fetchWbIndicator('KOR', 'NY.GDP.PCAP.CD', 10),
    fetchWbIndicator('KOR', 'NE.EXP.GNFS.KD.ZG', 10),
    fetchWbIndicator('KOR', 'NE.CON.PRVT.ZS', 10),
    fetchWbIndicator('KOR', 'NE.CON.GOVT.ZS', 10),
    fetchWbIndicator('KOR', 'NE.GDI.TOTL.ZS', 10),
  ]);

  // 1. 주요국 최근 2개년 실질 GDP 성장률 비교
  const gdpComparison = COUNTRIES.map((c) => {
    const series = getLatestSeriesForCountry(multiGdpRows, c.code, 2);
    const prev = series.length >= 2 ? series[0] : series[0] || { year: 2023, value: 0 };
    const latest = series.length >= 2 ? series[1] : series[0] || { year: 2024, value: 0 };
    return {
      code: c.code,
      name: c.name,
      prevYear: prev.year,
      prevValue: Number(prev.value.toFixed(1)),
      latestYear: latest.year,
      latestValue: Number(latest.value.toFixed(1)),
    };
  });

  // 2. 한국 최근 7개년 GDP 성장률 vs 소비자물가(CPI)
  const korGdpSeries = getLatestSeriesForCountry(multiGdpRows, 'KOR', 7);
  const korCpiSeries = getLatestSeriesForCountry(korCpiRows, 'KOR', 10);
  const cpiByYear = new Map(korCpiSeries.map((r) => [r.year, r.value]));

  const macroTrendYears = korGdpSeries
    .filter((g) => cpiByYear.has(g.year))
    .slice(-7)
    .map((g) => ({
      year: g.year,
      gdpGrowth: Number(g.value.toFixed(1)),
      cpiInflation: Number(cpiByYear.get(g.year).toFixed(1)),
    }));

  // 3. 한국 최근 6개년 1인당 GDP(달러) vs 실업률(%)
  const pcSeries = getLatestSeriesForCountry(korGdpPcRows, 'KOR', 8);
  const unempSeries = getLatestSeriesForCountry(korUnempRows, 'KOR', 10);
  const unempByYear = new Map(unempSeries.map((r) => [r.year, r.value]));

  const incomeEmploymentTrend = pcSeries
    .filter((p) => unempByYear.has(p.year))
    .slice(-6)
    .map((p) => ({
      year: p.year,
      gdpPerCapitaUsd: Math.round(p.value),
      unemploymentPct: Number(unempByYear.get(p.year).toFixed(1)),
    }));

  // 4. 한국 최근 5개년 GDP 지출 구성 3단 누적 (민간소비·정부소비·총투자, % of GDP)
  const privMap = new Map(getLatestSeriesForCountry(korPrivConsRows, 'KOR', 10).map((r) => [r.year, r.value]));
  const govMap = new Map(getLatestSeriesForCountry(korGovConsRows, 'KOR', 10).map((r) => [r.year, r.value]));
  const invMap = new Map(getLatestSeriesForCountry(korInvestRows, 'KOR', 10).map((r) => [r.year, r.value]));

  const commonStackYears = [...privMap.keys()]
    .filter((y) => govMap.has(y) && invMap.has(y))
    .sort((a, b) => a - b)
    .slice(-5);

  const gdpComposition = commonStackYears.map((y) => {
    const priv = Number(privMap.get(y).toFixed(1));
    const gov = Number(govMap.get(y).toFixed(1));
    const inv = Number(invMap.get(y).toFixed(1));
    return {
      year: y,
      privateConsumption: priv,
      governmentConsumption: gov,
      grossInvestment: inv,
      domesticDemandTotal: Number((priv + gov + inv).toFixed(1)),
    };
  });

  // 최신 한국 요약 KPI 4종
  const latestKorGdp = korGdpSeries[korGdpSeries.length - 1] || null;
  const latestKorCpi = korCpiSeries[korCpiSeries.length - 1] || null;
  const latestKorUnemp = unempSeries[unempSeries.length - 1] || null;
  const korExpSeries = getLatestSeriesForCountry(korExpGrowthRows, 'KOR', 5);
  const latestKorExp = korExpSeries[korExpSeries.length - 1] || null;

  return {
    collectedAt: new Date().toISOString(),
    source: 'World Bank Open Data',
    gdpComparison,
    macroTrendYears,
    incomeEmploymentTrend,
    gdpComposition,
    koreaSnapshot: {
      gdpGrowth: latestKorGdp ? { year: latestKorGdp.year, value: Number(latestKorGdp.value.toFixed(1)) } : null,
      cpiInflation: latestKorCpi ? { year: latestKorCpi.year, value: Number(latestKorCpi.value.toFixed(1)) } : null,
      unemployment: latestKorUnemp ? { year: latestKorUnemp.year, value: Number(latestKorUnemp.value.toFixed(1)) } : null,
      exportGrowth: latestKorExp ? { year: latestKorExp.year, value: Number(latestKorExp.value.toFixed(1)) } : null,
    },
  };
}
