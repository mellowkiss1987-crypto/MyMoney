/**
 * '꽃길만 걷자' 주간 블로그 SEO·애드센스 최적화 마크다운 원고 생성기
 * - 본문 1,500자 이상 풍부한 분석 + 핵심 3줄 도입부 + H2/H3 구조 + 구체적 alt 속성
 */

export function buildWeeklyMarkdown({
  dateParts,
  stockData,
  issuesData,
  realEstateData,
  imageFiles,
}) {
  const semis = stockData.semiconductors || [];
  const techs = stockData.bigtech || [];
  const krChips = stockData.krChips || [];

  const allUs = [...semis, ...techs].filter((s) => s.ok);
  const topWinner = [...allUs].sort((a, b) => b.weeklyChangePct - a.weeklyChangePct)[0];
  const topLoser = [...allUs].sort((a, b) => a.weeklyChangePct - b.weeklyChangePct)[0];
  const avgSemi = semis.length
    ? (semis.reduce((acc, s) => acc + s.weeklyChangePct, 0) / semis.length).toFixed(2)
    : '0.00';
  const avgTech = techs.length
    ? (techs.reduce((acc, s) => acc + s.weeklyChangePct, 0) / techs.length).toFixed(2)
    : '0.00';

  const labels = ['꽃길 주간 리포트', '주간 증시', '반도체주', '빅테크', '부동산 전망', '서울 집값'];

  const formatRow = (s) => {
    const sign = s.weeklyChangePct > 0 ? '+' : '';
    const badge =
      s.weeklyChangePct < -0.0049
        ? `🔴 ${sign}${s.weeklyChangePct.toFixed(2)}%`
        : s.weeklyChangePct > 0.0049
        ? `🔵 ${sign}${s.weeklyChangePct.toFixed(2)}%`
        : `🟡 ${sign}${s.weeklyChangePct.toFixed(2)}%`;
    const price =
      s.latestClose == null
        ? '-'
        : s.currency === 'KRW'
        ? `${Math.round(s.latestClose).toLocaleString('en-US')}원`
        : `$${s.latestClose.toFixed(2)}`;
    return `| **${s.name}** (\`${s.symbol}\`) | ${price} | ${badge} |`;
  };

  const semiRows = semis.map(formatRow).join('\n');
  const techRows = techs.map(formatRow).join('\n');
  const krRows = krChips.map(formatRow).join('\n');

  const leadMd = issuesData.leadIssue
    ? `### [주간 리드 이슈] ${issuesData.leadIssue.title} (${issuesData.leadIssue.source})
${issuesData.leadIssue.bullets.map((b) => `- ${b}`).join('\n')}
- **맥락 해설**: 이번 주 시장의 핵심 화두인 \`${issuesData.leadIssue.theme.label}\` 영역의 대표 이슈로, 단기 등락뿐만 아니라 중기적인 공급망·실적 가시성 변화에 주목할 필요가 있습니다.
- **출처**: [${issuesData.leadIssue.source} 원문 기사 보기](${issuesData.leadIssue.link})`
    : '';

  const subIssuesMd = (issuesData.subIssues || [])
    .map(
      (item, idx) =>
        `### ${idx + 1}. [${item.theme.label}] ${item.title} (${item.source})\n` +
        item.bullets.slice(0, 2).map((b) => `- ${b}`).join('\n') +
        `\n- **관전 포인트**: \`${item.theme.label}\` 부문의 정책·수급 변화가 다음 주 국내외 증시 섹터 순환매에 어떤 영향을 줄지 체크해야 합니다.` +
        (item.link ? `\n- **출처**: [${item.source} 원문 기사 보기](${item.link})` : '')
    )
    .join('\n\n');

  const expertMd = (realEstateData.cards || [])
    .map(
      (c, idx) =>
        `### ${idx + 1}. ${c.name} (${c.role})\n> "${c.quote}"\n- **관련 보도**: [${c.source} 원문 기사 바로가기](${c.link})`
    )
    .join('\n\n');

  const krChipSummary = krChips
    .map((k) => `${k.name}(${k.weeklyChangePct > 0 ? '+' : ''}${k.weeklyChangePct.toFixed(2)}%)`)
    .join(' · ');

  return `---
title: "[꽃길 주간 리포트] ${dateParts.isoWeek} 미국 반도체·빅테크 주간 등락률 · 핵심 산업 이슈 · 서울 부동산 전문가 시선"
date: "${dateParts.isoDate}"
week: "${dateParts.isoWeek}"
category: "꽃길 주간 리포트"
tags: [${labels.map((t) => `"${t}"`).join(', ')}]
---

![${dateParts.isoWeek} 꽃길만 걷자 꽃길 주간 리포트 증시 반도체 부동산 표지](./${imageFiles.cover})

# ${dateParts.isoWeek} 꽃길 주간 리포트: 반도체·빅테크 성적표와 부동산 시장 점검

안녕하세요, **꽃길만 걷자(경제·재테크 브리핑)**입니다. 한 주간의 글로벌 증시 흐름과 핵심 산업 이슈, 그리고 서울·수도권 부동산 시장에 대한 전문가들의 시선을 한데 모은 **${dateParts.isoWeek} 꽃길 주간 리포트**(${dateParts.koreanFull} 기준)를 전해드립니다.

### 이번 주 핵심 3줄 브리핑
1. **미국 반도체·빅테크 5거래일 성적표**: 미국 주요 반도체 6개 종목 평균 수익률은 **${Number(avgSemi) > 0 ? '+' : ''}${avgSemi}%**, 빅테크 6개 종목 평균은 **${Number(avgTech) > 0 ? '+' : ''}${avgTech}%**를 기록했습니다. ${topWinner ? `최고 강세는 **${topWinner.name}(${topWinner.weeklyChangePct > 0 ? '+' : ''}${topWinner.weeklyChangePct.toFixed(2)}%)**` : ''}, ${topLoser ? `최대 조정은 **${topLoser.name}(${topLoser.weeklyChangePct.toFixed(2)}%)**` : ''}였습니다.
2. **국내 반도체 대표주 & 산업 화두**: 국내 대표 반도체주(${krChipSummary}) 흐름과 함께 "${issuesData.leadIssue?.title || '핵심 산업 이슈'}"가 주간 핵심 이슈로 부각되었습니다.
3. **부동산 시장 시선**: 이번 주 부동산 시장은 **‘${realEstateData.headlineTheme}’**을 중심으로 금리·대출 규제와 전월세 수급 변화에 대한 시장 진단이 이어졌습니다.

---

## 1. 미국 주요 반도체·빅테크주 주간 등락률 비교 (최근 5거래일)

![${dateParts.isoWeek} 미국 뉴욕증시 엔비디아 AMD 브로드컴 인텔 마이크론 퀄컴 애플 마이크로소프트 테슬라 주간 등락률 화살표 차트](./${imageFiles.stockArrows})

> 기준 구간: ${stockData.periodLabel}

이번 주 미국 기술주 시장은 AI 수익성 점검, 연준(Fed) 금리 경로, 주요 기업 실적 전망에 따라 종목별 차별화가 뚜렷하게 나타났습니다. 미국 반도체·빅테크 12개 종목과 국내 대표 반도체 2개 종목의 최근 5거래일 종가 기준 수익률을 표로 정리했습니다.

### 미국 주요 반도체주 6선
| 종목명 (티커) | 최근 종가 | 최근 5거래일 등락률 |
|---|---:|---:|
${semiRows}

### 미국 주요 빅테크주 6선
| 종목명 (티커) | 최근 종가 | 최근 5거래일 등락률 |
|---|---:|---:|
${techRows}

### 국내 반도체 대표주 주간 비교
미국 반도체주 변동성과 달리 국내 반도체 대형주(${krChipSummary})가 어떤 상대 강도를 보이는지 비교해 보면 외국인 수급 방향을 읽는 데 큰 도움이 됩니다.

| 종목명 (티커) | 최근 종가 | 최근 5거래일 등락률 |
|---|---:|---:|
${krRows}

---

## 2. 이번 주 핵심 증시·반도체·제도 이슈 심층 요약

![${dateParts.isoWeek} 주간 핵심 증시 반도체 AI 금융제도 산업 이슈 요약 카드 - 꽃길 주간 리포트](./${imageFiles.industryIssues})

한 주 동안 국내 주요 경제지에서 집중 조명된 반도체·AI·자본시장 제도·통상 정책 관련 핵심 이슈 5건을 선별해 정리했습니다.

${leadMd}

${subIssuesMd}

---

## 3. 주간 부동산 동향 & 전문가·시장 4인 시선

![${dateParts.isoWeek} 서울 수도권 아파트 전월세 대출 규제 부동산 전문가 시장 진단 4인 코멘트 그리드](./${imageFiles.realEstateExperts})

최근 서울 및 수도권 주택 시장은 금리·세 부담, 정책대출 요건 변화, 입주 물량 감소에 따른 전월세 흐름이 복합적으로 맞물려 있습니다. 이번 주 주요 언론에 보도된 부동산 전문가 및 시장 진단을 4가지 핵심 시선으로 정리했습니다.

${expertMd}

---

## 4. 다음 주 투자·재테크 체크포인트

- **미국 기술주 변동성 관리**: 최근 5거래일 변동 폭이 컸던 반도체·AI 종목군은 실적 발표 및 거시 이벤트 전후로 변동성이 커질 수 있으므로 분할 접근과 비중 조절이 중요합니다.
- **국내외 반도체 디커플링 점검**: 미국 필라델피아 반도체 종목과 삼성전자·SK하이닉스 간 주간 수익률 괴리가 외국인 수급으로 이어지는지 확인하세요.
- **부동산 실수요자 체크사항**: 전월세 매물 추이와 정책대출(디딤돌·보금자리론 등) 한도·DSR 규제 적용 기준을 사전에 점검해 자금 계획을 세우는 것이 안전합니다.

---

## 데이터 출처 및 투자 유의사항 (Disclaimer)

- **주요 데이터 출처**: Yahoo Finance(NYSE·NASDAQ·KRX), 연합뉴스, 매일경제, 뉴시스
- **면책 안내**: 본 콘텐츠(**꽃길만 걷자 · 꽃길 주간 리포트**)는 공개 시세 및 언론 보도를 토대로 작성된 정보 제공용 자료입니다. 특정 자산이나 부동산의 매매를 권유하지 않으며, 모든 투자 의사결정의 최종 책임은 본인에게 있습니다.
`;
}
