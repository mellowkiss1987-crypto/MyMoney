/**
 * '꽃길만 걷자' 월간 심층 칼럼형 SEO·애드센스 최적화 마크다운 원고 생성기
 * - 본문 1,800자 이상 심층 거시·자산배분·고용·정책 분석 + H2/H3 구조 + 구체적 alt 속성
 */

export function buildMonthlyMarkdown({
  dateParts,
  macroData,
  sectorData,
  policyData,
  imageFiles,
}) {
  const gdpList = macroData.gdpComparison || [];
  const sectors = sectorData.items || [];
  const snap = macroData.koreaSnapshot || {};

  const korRow = gdpList.find((g) => g.code === 'KOR');
  const oecdRow = gdpList.find((g) => g.code === 'OED');
  const bestSector = sectors[0];
  const worstSector = sectors[sectors.length - 1];

  const labels = [
    '꽃길 월간 인사이트',
    '월간 경제 리포트',
    '경제성장률',
    '자산배분',
    '거시경제',
    '고용통계',
    '정책인프라',
  ];

  const gdpRows = gdpList
    .map(
      (r) =>
        `| **${r.name}** | ${r.prevValue.toFixed(1)}% (${r.prevYear}년) | **${r.latestValue.toFixed(1)}%** (${r.latestYear}년) | ${(r.latestValue - r.prevValue) >= 0 ? '+' : ''}${(r.latestValue - r.prevValue).toFixed(1)}%p |`
    )
    .join('\n');

  const sectorRows = sectors
    .map((s) => {
      const mSign = s.momPct > 0 ? '+' : '';
      const ySign = s.yoyPct > 0 ? '+' : '';
      const badge =
        s.momPct > 0.0049
          ? `🔵 ${mSign}${s.momPct.toFixed(1)}%`
          : s.momPct < -0.0049
          ? `🔴 ${mSign}${s.momPct.toFixed(1)}%`
          : `🟡 ${mSign}${s.momPct.toFixed(1)}%`;
      return `| **${s.name}** (\`${s.symbol}\`) | ${s.group} | ${badge} | ${ySign}${s.yoyPct.toFixed(1)}% |`;
    })
    .join('\n');

  const trendRows = (macroData.macroTrendYears || [])
    .map(
      (t) =>
        `| **${t.year}년** | ${t.gdpGrowth.toFixed(1)}% | ${t.cpiInflation.toFixed(1)}% | ${(t.gdpGrowth - t.cpiInflation) >= 0 ? '+' : ''}${(t.gdpGrowth - t.cpiInflation).toFixed(1)}%p |`
    )
    .join('\n');

  const incomeRows = (macroData.incomeEmploymentTrend || [])
    .map(
      (i) =>
        `| **${i.year}년** | $${i.gdpPerCapitaUsd.toLocaleString('en-US')} | ${i.unemploymentPct.toFixed(1)}% |`
    )
    .join('\n');

  const compRows = (macroData.gdpComposition || [])
    .map(
      (c) =>
        `| **${c.year}년** | ${c.privateConsumption.toFixed(1)}% | ${c.governmentConsumption.toFixed(1)}% | ${c.grossInvestment.toFixed(1)}% | **${c.domesticDemandTotal.toFixed(1)}%** |`
    )
    .join('\n');

  const policySections = (policyData.items || [])
    .map(
      (p, idx) =>
        `### ${idx + 1}. [${p.theme.label}] ${p.title} (${p.source})\n- **핵심 내용**: ${p.summary}` +
        (p.detail ? `\n- **세부 배경**: ${p.detail}` : '') +
        `\n- **정책 영향 체크**: \`${p.theme.label}\` 분야의 중장기 일정과 예산 집행 추이는 관련 지역 부동산·인프라 및 산업 전반에 지속적인 영향을 미칩니다.` +
        (p.link ? `\n- **출처**: [${p.source} 원문 기사 바로가기](${p.link})` : '')
    )
    .join('\n\n');

  const growthDiffComment =
    korRow && oecdRow
      ? `한국의 최신 확정 실질 GDP 성장률(${korRow.latestValue.toFixed(1)}%)은 OECD 평균(${oecdRow.latestValue.toFixed(1)}%)과 비교해 ${(korRow.latestValue - oecdRow.latestValue) >= 0 ? '우위' : '하회'} 흐름(${(korRow.latestValue - oecdRow.latestValue).toFixed(1)}%p 격차)을 보였습니다.`
      : '';

  return `---
title: "[꽃길 월간 인사이트] ${dateParts.year}년 ${dateParts.month}월 주요국 경제성장률 · 12대 자산 수익률 · 고용·물가 추이 · 대형 정책 총정리"
date: "${dateParts.isoDate}"
month: "${dateParts.isoMonth}"
category: "꽃길 월간 인사이트"
tags: [${labels.map((t) => `"${t}"`).join(', ')}]
---

![${dateParts.year}년 ${dateParts.month}월 꽃길만 걷자 꽃길 월간 인사이트 거시경제 정책 리포트 표지](./${imageFiles.cover})

# ${dateParts.year}년 ${dateParts.month}월 꽃길 월간 인사이트: 거시경제·자산배분·고용·대형 정책 총정리

안녕하세요, **꽃길만 걷자(경제·재테크 브리핑)**입니다. 단기 뉴스의 소음에서 잠시 한 걸음 물러나 글로벌 거시경제의 큰 흐름과 자산군별 월간 성적표, 대한민국의 소득·고용·물가 궤적, 그리고 대형 인프라·정책 변화를 입체적으로 점검하는 **${dateParts.year}년 ${dateParts.month}월 꽃길 월간 인사이트**(${dateParts.koreanFull} 발행)입니다.

### 이달의 핵심 3줄 인사이트
1. **글로벌 성장 지형**: 한국 실질 GDP 성장률은 **${snap.gdpGrowth?.value ?? '-'}%**(${snap.gdpGrowth?.year ?? ''}년 확정), 소비자물가(CPI) **${snap.cpiInflation?.value ?? '-'}%**, 실업률 **${snap.unemployment?.value ?? '-'}%**, 수출 증가율 **${snap.exportGrowth ? `${snap.exportGrowth.value > 0 ? '+' : ''}${snap.exportGrowth.value}%` : '-'}**를 기록했습니다. ${growthDiffComment}
2. **월간 자산군 순환매**: 최근 1개월(30일) 기준 최강세 자산은 **${bestSector?.name || '-'} (${bestSector ? `${bestSector.momPct > 0 ? '+' : ''}${bestSector.momPct.toFixed(1)}%` : '-'})**, 가장 큰 조정을 받은 자산은 **${worstSector?.name || '-'} (${worstSector ? `${worstSector.momPct.toFixed(1)}%` : '-'})**로 자산군 간 명암이 뚜렷하게 엇갈렸습니다.
3. **대형 정책·인프라 동향**: "${policyData.items?.[0]?.title || '주요 정책 이슈'}"를 포함해 교통망(GTX·공항)·고용·재정 분야 4대 핵심 발표가 이달의 주요 정책 변수로 떠올랐습니다.

---

## 1. 주요국·OECD 실질 경제성장률 비교 & 한국 거시 스냅샷

![${dateParts.year}년 ${dateParts.month}월 한국 미국 일본 중국 유로존 OECD 실질 GDP 경제성장률 비교 차트 - 꽃길 월간 인사이트](./${imageFiles.macroGdp})

세계은행(World Bank Open Data) 공식 확정 통계를 기준으로 한국·미국·일본·중국·유로존 및 OECD 평균의 최근 2개년 실질 GDP 성장률을 비교했습니다. 각국의 경기 모멘텀 차이는 통화정책(기준금리) 속도 차이와 환율 방향성을 결정짓는 핵심 배경이 됩니다.

| 국가·권역 | 직전 확정치 | 최신 확정치 | 전년 대비 증감 |
|---|---:|---:|---:|
${gdpRows}

---

## 2. 월간 주요 12대 업종·자산군 수익률 비교 (1개월 vs 1년)

![${dateParts.year}년 ${dateParts.month}월 미국 반도체 나스닥 코스피 코스닥 금 원유 비트코인 환율 12대 자산군 월간 수익률 양방향 막대 차트](./${imageFiles.sectorDiverging})

단기 1개월(MoM) 흐름과 중기 1년(YoY) 추세를 함께 살펴보면 최근 자금이 방어적 섹터(산업재·에너지·헬스케어 등)로 이동하고 있는지, 혹은 성장주·대체자산의 과열 해소 국면인지 입체적으로 파악할 수 있습니다.

| 업종·자산군 (티커) | 분류 | 최근 1개월 (MoM) | 최근 1년 (YoY) |
|---|---|---:|---:|
${sectorRows}

---

## 3. 대한민국 소득·고용 및 성장·물가 장기 추이

![${dateParts.year}년 ${dateParts.month}월 대한민국 1인당 GDP 실업률 복합 차트 및 실질 GDP 성장률 소비자물가 CPI 장기 추이](./${imageFiles.macroEmployment})

가계 체감 경기와 자산 시장의 기초 체력을 확인하기 위해 **1인당 GDP(달러)·실업률(%)**과 **실질 GDP 성장률·소비자물가 상승률(CPI)**의 다년간 흐름을 함께 점검했습니다. 물가 상승률이 실질 성장률을 웃도는 구간에서는 가계 실질 구매력 부담이 커지므로, 성장과 물가의 스프레드 변화가 매우 중요합니다.

### 최근 6개년 1인당 GDP & 실업률 추이
| 연도 | 1인당 GDP (USD) | 실업률 |
|---|---:|---:|
${incomeRows}

### 최근 7개년 실질 GDP 성장률 vs 소비자물가(CPI)
| 연도 | 실질 GDP 성장률 | 소비자물가 상승률(CPI) | 성장-물가 격차 |
|---|---:|---:|---:|
${trendRows}

---

## 4. GDP 내수 지출 구성 & 이달의 대형 인프라·정책 이슈 4선

![${dateParts.year}년 ${dateParts.month}월 대한민국 GDP 민간소비 정부소비 총투자 3단 누적 막대 차트 및 대형 인프라 정책 4선](./${imageFiles.infraPolicy})

대한민국 경제의 내수 기반(민간소비·정부소비·총고정투자 비중)이 최근 5년간 어떻게 변화했는지 3단 누적 막대로 확인하고, 이달 발표된 대형 교통망·인프라·재정·고용 정책 4선을 정리했습니다.

### 대한민국 GDP 내수 지출 구성 (GDP 대비 %)
| 연도 | 민간소비 | 정부소비 | 총고정·자본투자 | 내수 합계 |
|---|---:|---:|---:|---:|
${compRows}

### 이달의 대형 인프라·재정·고용 정책 발표 4선
${policySections}

---

## 5. 월간 자산배분 & 재테크 전략 체크포인트

- **분산 포트폴리오 점검**: 월간 1개월 수익률 상위 자산(${bestSector?.name || '강세 섹터'})과 하락 폭이 컸던 자산(${worstSector?.name || '조정 자산'})의 1년 누적 수익률을 비교해 리밸런싱 시점을 가늠해 보세요.
- **거시 환경과 현금흐름 관리**: 물가와 금리 수준이 가계 실질소득에 미치는 영향을 감안해 고정비·대출 이자 부담을 월 단위로 점검하는 습관이 중요합니다.
- **인프라·정책 수혜 장기 관찰**: GTX 연장·공항 개발·정비사업·고용 제도 개편 등 대형 정책은 발표 직후 단기 변동성보다 실제 예산 반영과 착공·시행 일정 확인이 핵심입니다.

---

## 데이터 출처 및 투자 유의사항 (Disclaimer)

- **주요 데이터 출처**: World Bank Open Data API v2, Yahoo Finance, 연합뉴스, 매일경제, 뉴시스
- **면책 안내**: 본 리포트(**꽃길만 걷자 · 꽃길 월간 인사이트**)는 공개된 공식 거시 통계 및 시세·언론 보도를 토대로 정보 제공 목적으로 작성되었습니다. 특정 금융상품·종목·부동산의 매매를 권유하지 않으며, 모든 투자 판단의 최종 책임은 본인에게 있습니다.
`;
}
