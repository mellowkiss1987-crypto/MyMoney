/**
 * '꽃길만 걷자' 일간 블로그 SEO·애드센스 최적화 마크다운 원고 생성기
 * - 본문 1,500자 이상 풍부한 데이터 해설 + 핵심 3줄 도입부 + H2/H3 계층
 * - 모든 이미지에 구체적 SEO alt 속성 부여 + 원문 출처 링크 + 투자 면책 문구
 */

function describeDirection(item) {
  if (!item || !item.ok) return '보합 흐름';
  if (item.changePct > 1.5) return `${item.formattedChange} 강세`;
  if (item.changePct > 0.05) return `${item.formattedChange} 상승`;
  if (item.changePct < -1.5) return `${item.formattedChange} 약세`;
  if (item.changePct < -0.05) return `${item.formattedChange} 하락`;
  return '보합권';
}

export function buildDailyMarkdown({
  dateParts,
  marketData,
  newsData,
  weatherData,
  fortuneData,
  imageFiles,
}) {
  const byId = Object.fromEntries((marketData?.items || []).map((i) => [i.id, i]));
  const kospi = byId.kospi;
  const kosdaq = byId.kosdaq;
  const usdkrw = byId.usdkrw;
  const gold = byId.gold;
  const btc = byId.btc;
  const nasdaq = byId.nasdaq;
  const sp500 = byId.sp500;

  const baseLabels = ['꽃길 모닝 브리핑', '경제 브리핑', '증시 시황'];
  const extraTags = (newsData?.hashtags || []).slice(0, 6);
  const allLabels = [...new Set([...baseLabels, ...extraTags])];
  const tagLine = allLabels.map((t) => `#${t}`).join(' ');

  // 1) 도입부 핵심 3줄 요약 (실시간 수치 기반 자동 문장 구성)
  const introLine1 = `**금융시장 흐름**: 코스피는 ${kospi?.formattedPrice || '-'} (${describeDirection(kospi)}), 코스닥은 ${kosdaq?.formattedPrice || '-'} (${describeDirection(kosdaq)})을 기록했으며, 미국 나스닥(${nasdaq?.formattedChange || '-'})과 S&P 500(${sp500?.formattedChange || '-'}) 흐름이 국내 증시 투자심리에 영향을 미치고 있습니다.`;
  const introLine2 = `**환율·대체자산**: 원·달러 환율은 ${usdkrw?.tablePrice || '-'}원 (${describeDirection(usdkrw)}) 수준에서 움직이고 있으며, 안전자산인 국제 금은 ${gold?.formattedPrice || '-'}달러/온스(${gold?.formattedChange || '-'}), 비트코인은 ${btc?.formattedPrice || '-'}원(${btc?.formattedChange || '-'})에 거래되고 있습니다.`;
  const introLine3 = weatherData
    ? `**오늘의 핵심 이슈·날씨**: "${newsData?.items?.[0]?.title || '주요 거시·증시 이슈'}" 등 10대 경제 뉴스와 함께, ${weatherData.summary}`
    : `**오늘의 핵심 이슈**: "${newsData?.items?.[0]?.title || '주요 거시·증시 이슈'}"를 비롯한 국내외 10대 경제·금융 소식을 한눈에 정리했습니다.`;

  // 2) 시장 지표 분석 코멘트
  const fxComment =
    usdkrw && usdkrw.changePct < 0
      ? `원·달러 환율이 전일 대비 하락(${usdkrw.formattedChange})하며 원화 강세 압력이 나타난 점은 외국인 수급 안정에 우호적인 신호로 볼 수 있습니다.`
      : `원·달러 환율이 상승 또는 보합권(${usdkrw?.formattedChange || '-'})을 유지하고 있어 수출주 실적 기대와 외국인 자금 유출입을 함께 점검해야 합니다.`;

  const assetComment =
    btc && gold
      ? `위험자산 선호도를 가늠하는 비트코인(${btc.formattedChange})과 대표 안전자산인 국제 금(${gold.formattedChange})의 온도 차를 통해 글로벌 자금이 방어적 포지션으로 이동 중인지, 저가 매수에 나서는지 가늠해 볼 수 있습니다.`
      : '';

  const marketRows = (marketData?.items || [])
    .map((m) => {
      const valueText = m.unit ? `${m.tablePrice}${m.unit}` : m.tablePrice;
      const badge =
        m.direction === 'down'
          ? `🔴 ${m.formattedChange}`
          : m.direction === 'up'
          ? `🔵 ${m.formattedChange}`
          : `🟡 ${m.formattedChange}`;
      return `| **${m.label}** | ${valueText} | ${badge} | ${m.source} |`;
    })
    .join('\n');

  const formatNewsItemMd = (n) => {
    const bulletMd = n.bullets.map((b) => `- ${b}`).join('\n');
    const contextNote = `- **브리핑 포인트**: \`${n.category.label}\` 분야에서 주목할 소식으로, 관련 업종 주가와 거시경제 지표 연동 여부를 함께 지켜볼 필요가 있습니다.`;
    const linkLine = n.link ? `- **출처**: [${n.source} 원문 기사 바로가기](${n.link})` : '';
    return `### ${n.rank}. ${n.title} (${n.source})\n${bulletMd}\n${contextNote}\n${linkLine}`;
  };

  const newsPart1Sections = (newsData?.items || []).slice(0, 5).map(formatNewsItemMd).join('\n\n');
  const newsPart2Sections = (newsData?.items || []).slice(5, 10).map(formatNewsItemMd).join('\n\n');

  const checkpointsMd = (newsData?.checkpoints || [])
    .map((c) => `- **${c.category}**: ${c.summary}`)
    .join('\n');

  const implicationsMd = (newsData?.implications || [])
    .map((i) => `- ${i}`)
    .join('\n');

  const seoulWeather = (weatherData?.cities || []).find((c) => c.id === 'seoul');
  const weatherTip = seoulWeather
    ? seoulWeather.amProb >= 50 || seoulWeather.pmProb >= 50
      ? `서울 기준 강수확률이 오전 ${seoulWeather.amProb}% · 오후 ${seoulWeather.pmProb}%로 예보되어 있어 외출 시 접이식 우산을 챙기시는 것이 좋습니다.`
      : `서울 기준 낮 최고기온 ${seoulWeather.maxTemp}℃, 아침 최저기온 ${seoulWeather.minTemp}℃로 일교차에 대비한 겉옷을 준비하시기 바랍니다.`
    : '';

  const weatherSection = weatherData
    ? `
## 4. 오늘의 전국 날씨 및 미세먼지 예보

![${dateParts.koreanFull} 서울 부산 대구 제주 전국 날씨 기온 강수확률 미세먼지 예보 - 꽃길 모닝 브리핑](./${imageFiles.weatherAir})

${weatherData.summary} 서울 기준 일출 시각은 **${weatherData.sunrise}**, 일몰 시각은 **${weatherData.sunset}**이며 최대 풍속은 ${weatherData.seoulWindMax.toFixed(1)} km/h로 관측됩니다. ${weatherTip}

| 주요 도시 | 하늘 상태 | 최저 / 최고 기온 | 강수확률 (오전 / 오후) |
|---|---|---:|---:|
${(weatherData.cities || [])
  .slice(0, 10)
  .map(
    (c) =>
      `| **${c.name}** | ${c.weather.label} | ${c.minTemp}℃ / ${c.maxTemp}℃ | ${c.amProb}% / ${c.pmProb}% |`
  )
  .join('\n')}
`
    : '';

  const fortuneSection = fortuneData
    ? `
## 5. 오늘의 띠별 운세 & 별자리 운세 (${fortuneData.ganji})

![${dateParts.koreanFull} 오늘의 띠별 운세 12간지 출생연도별 요약 - 꽃길 모닝 브리핑](./${imageFiles.zodiacFortune})

![${dateParts.koreanFull} 오늘의 별자리 운세 12궁 행운의 아이템 색상 숫자 - 꽃길 모닝 브리핑](./${imageFiles.horoscopeFortune})

오늘(${dateParts.koreanFull})은 전통 60갑자 기준 **${fortuneData.ganji}**입니다. 하루를 시작하며 가볍게 참고해 볼 수 있는 12별자리 핵심 메시지와 행운의 포인트를 정리했습니다.

| 별자리 | 오늘의 한 줄 운세 | 행운의 아이템 · 색상 · 숫자 |
|---|---|---|
${(fortuneData.horoscopeItems || [])
  .map(
    (h) =>
      `| **${h.name}** (${h.period}) | ${h.message} | ${h.luckyItem} · ${h.luckyColor} · ${h.luckyNumber} |`
  )
  .join('\n')}
`
    : '';

  return `---
title: "[꽃길 모닝 브리핑] ${dateParts.koreanFull} 코스피·환율·미국증시 시장 지표 & 핵심 경제 뉴스 10선"
date: "${dateParts.isoDate}"
category: "꽃길 모닝 브리핑"
tags: [${allLabels.map((t) => `"${t}"`).join(', ')}]
---

![${dateParts.koreanFull} 꽃길만 걷자 꽃길 모닝 브리핑 경제 재테크 표지](./${imageFiles.cover})

# ${dateParts.koreanFull} 꽃길 모닝 브리핑: 오늘 꼭 봐야 할 경제·증시·생활 정보

안녕하세요, **꽃길만 걷자(경제·재테크 브리핑)**입니다. ${dateParts.koreanFull} 아침(${dateParts.timeStr} 수집 기준), 출근길과 장 시작 전에 꼭 확인해야 할 국내외 금융 지표 9종, 핵심 경제 뉴스 10선, 전국 날씨·미세먼지, 그리고 오늘의 운세를 알차게 정리해 드립니다.

### 오늘의 핵심 3줄 요약
1. ${introLine1}
2. ${introLine2}
3. ${introLine3}

> 오늘의 핵심 키워드: ${tagLine}

---

## 1. 오늘의 주요 시장 지표 3×3 (코스피·코스닥·환율·미국증시·비트코인)

![${dateParts.koreanFull} 코스피 코스닥 코스피100 원달러 환율 국제 금 비트코인 나스닥 S&P500 다우지수 주요 시장 지표 3x3 요약](./${imageFiles.marketGrid})

국내외 증시와 외환·원자재·가상자산 시세를 한눈에 비교할 수 있는 9대 핵심 지표입니다. ${fxComment} ${assetComment}

| 지표명 | 최신 수치 | 전일 대비 등락률 | 데이터 출처 |
|---|---:|---:|---|
${marketRows}

---

## 2. 오늘의 핵심 경제 뉴스 10선 심층 브리핑

국내 주요 경제 매체(연합뉴스·매일경제·뉴시스 등)에서 보도된 당일 핵심 경제·금융·증시 기사 중 중복을 제거하고 투자자와 가계 경제에 직접적인 영향을 미치는 10대 이슈를 1~5번, 6~10번 두 파트로 나누어 정리했습니다.

![${dateParts.koreanFull} 주요 경제 뉴스 10선 파트1 핵심 이슈 1번부터 5번 요약 - 꽃길 모닝 브리핑](./${imageFiles.morningBriefingPart1})

${newsPart1Sections}

---

![${dateParts.koreanFull} 주요 경제 뉴스 10선 파트2 핵심 이슈 6번부터 10번 및 시장 영향 요약 - 꽃길 모닝 브리핑](./${imageFiles.morningBriefingPart2})

${newsPart2Sections}

---

## 3. 오늘의 시장 영향 및 투자·생활 체크포인트

오늘 수집된 금융 지표와 10대 경제 뉴스를 분야별로 종합하면 아래와 같은 관전 포인트가 도출됩니다.

### 분야별 체크포인트
${checkpointsMd}

### 오늘 장전·생활 핵심 시사점
${implicationsMd}

---
${weatherSection}
---
${fortuneSection}
---

## 데이터 출처 및 투자 유의사항 (Disclaimer)

- **주요 데이터 출처**: 네이버 금융, Yahoo Finance, 업비트(Upbit), 연합뉴스, 매일경제, 뉴시스, Open-Meteo 기상·대기질 API
- **면책 안내**: 본 블로그(**꽃길만 걷자**)의 모든 경제 브리핑과 인포그래픽은 공개된 시세·통계 및 언론 보도를 기반으로 정보 제공 목적으로 작성되었습니다. 특정 종목의 매수·매도를 권유하지 않으며, 모든 투자 판단과 그에 따른 결과의 최종 책임은 투자자 본인에게 있습니다.
`;
}
