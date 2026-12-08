import {
  BRAND,
  escapeHtml,
  getBaseCss,
  getSemanticTone,
  renderAtlasHeaderHtml,
} from '../../common/templates/baseStyles.mjs';

/**
 * '꽃길만 걷자' UI/UX 아틀라스 v1.2 기준 — 주간 핵심 증시·산업 이슈 요약 카드 (1000px)
 * - 리드 이슈 콜아웃 및 핵심 4선 각 행을 5대 시맨틱 색상(getSemanticTone)으로 자동 매핑
 */

function highlightNumbers(text) {
  let count = 0;
  return escapeHtml(text).replace(
    /(\d[\d,.]*\s*(?:조\s*\d[\d,.]*억|조|억|만|%|bp|원|달러|포인트|시간)|반도체|AI|FOMC|코스피|나스닥|삼성전자|SK하이닉스|금리)/g,
    (m) => {
      if (count >= 2) return m;
      count++;
      return `<strong class="hl-num">${m}</strong>`;
    }
  );
}

export function renderWeeklyIndustryIssuesHtml({ dateParts, issuesData }) {
  const lead = issuesData.leadIssue;
  const subs = issuesData.subIssues || [];
  const leadTone = lead
    ? getSemanticTone({ text: `${lead.title} ${lead.leadSummary}` })
    : getSemanticTone();

  const leadBulletsHtml = (lead?.bullets || [])
    .slice(1, 3)
    .map((b) => `<li>${highlightNumbers(b)}</li>`)
    .join('');

  const subRowsHtml = subs
    .map((item) => {
      const tone = getSemanticTone({
        text: `${item.title} ${(item.bullets || []).join(' ')}`,
      });
      return `
        <tr>
          <td class="td-theme">
            <span class="theme-pill" style="background:${tone.bg}; color:${tone.text}; border-color:${tone.border};">${escapeHtml(item.theme.label)}</span>
            <div class="tone-mini" style="background:${tone.badgeBg}; color:${tone.text};">${escapeHtml(tone.label)}</div>
            <div class="td-src">${escapeHtml(item.source)}</div>
          </td>
          <td class="td-content">
            <div class="sub-title">${escapeHtml(item.title)}</div>
            <ul class="sub-bullets">
              ${item.bullets
                .slice(0, 2)
                .map((b) => `<li>${highlightNumbers(b)}</li>`)
                .join('')}
            </ul>
          </td>
        </tr>
      `;
    })
    .join('');

  const sourcesText = (issuesData.sources || []).join(' · ') || '국내 주요 경제지';

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>꽃길 주간 리포트 - 핵심 증시·산업 이슈</title>
  <style>
    ${getBaseCss()}
    body {
      width: 1000px;
      color: #2f241f;
    }
    .sheet {
      width: 1000px;
      padding: 28px 36px 26px;
      display: flex;
      flex-direction: column;
      gap: 22px;
    }
    .lead-card {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .lead-title-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .lead-tag {
      font-size: 14px;
      font-weight: 900;
      padding: 5px 13px;
      border-radius: 999px;
      border: 1.5px solid;
      flex-shrink: 0;
    }
    .lead-title {
      font-size: 26px;
      font-weight: 900;
      color: #2f241f;
      letter-spacing: -0.03em;
      line-height: 1.28;
    }
    .callout-box {
      border: 2px solid;
      padding: 20px 24px 18px;
      border-radius: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: 0 4px 12px rgba(47, 36, 31, 0.05);
    }
    .callout-text {
      font-size: 20.5px;
      font-weight: 800;
      color: #2f241f;
      line-height: 1.5;
      letter-spacing: -0.02em;
    }
    .callout-meta {
      text-align: right;
      font-size: 14.5px;
      font-weight: 800;
    }
    .lead-points {
      background: #ffffff;
      border: 1.6px solid #e6ddd0;
      border-radius: 14px;
      padding: 16px 22px;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .lead-points li {
      position: relative;
      padding-left: 18px;
      font-size: 17.5px;
      font-weight: 500;
      color: #2f241f;
      line-height: 1.5;
    }
    .lead-points li::before {
      content: '▸';
      position: absolute;
      left: 0;
      color: #c43641;
      font-weight: 900;
    }

    .table-sec {
      background: #ffffff;
      border: 1.6px solid #e6ddd0;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(47, 36, 31, 0.05);
    }
    .bar-head {
      background: #bbdcef;
      color: #2f241f;
      font-size: 19.5px;
      font-weight: 900;
      padding: 12px 18px;
    }
    .issue-table {
      width: 100%;
      border-collapse: collapse;
    }
    .issue-table thead th {
      background: #f7e0b2;
      color: #2f241f;
      font-size: 15.5px;
      font-weight: 800;
      padding: 9px 14px;
      text-align: left;
      border-bottom: 1.5px solid #e3c78a;
    }
    .issue-table tbody td {
      padding: 15px 14px;
      border-bottom: 1px solid #efe8dd;
      vertical-align: top;
    }
    .issue-table tbody tr:nth-child(even) td { background: #faf8f4; }
    .td-theme {
      width: 152px;
      text-align: center !important;
    }
    .theme-pill {
      display: inline-block;
      border: 1.4px solid;
      font-size: 13.5px;
      font-weight: 800;
      padding: 4px 11px;
      border-radius: 8px;
      margin-bottom: 6px;
    }
    .tone-mini {
      display: inline-block;
      font-size: 12.5px;
      font-weight: 900;
      padding: 2px 10px;
      border-radius: 999px;
      margin-bottom: 5px;
    }
    .td-src { font-size: 12.5px; font-weight: 600; color: #7b6e66; }
    .sub-title {
      font-size: 18.5px;
      font-weight: 900;
      color: #2f241f;
      margin-bottom: 7px;
      line-height: 1.32;
    }
    .sub-bullets {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .sub-bullets li {
      position: relative;
      padding-left: 14px;
      font-size: 15.5px;
      font-weight: 500;
      color: #3f342f;
      line-height: 1.46;
    }
    .sub-bullets li::before {
      content: '·';
      position: absolute;
      left: 2px;
      font-weight: 900;
      color: #5a4d46;
    }
    strong.hl-num {
      background: #f7e0b2;
      color: #2f241f;
      font-weight: 800;
      padding: 0 3px;
      border-radius: 3px;
    }
  </style>
</head>
<body>
  <div class="sheet atlas-bg" id="capture-root">
    ${renderAtlasHeaderHtml({
      trackTitle: BRAND.tracks.weekly.title,
      mainTitle: '주간 핵심 증시·산업 이슈 요약',
      subtitle: `${dateParts.koreanFull} · 이번 주 시장이 주목한 핵심 5대 이슈`,
      dateLabel: dateParts.isoWeek,
    })}

    ${
      lead
        ? `
      <section class="lead-card">
        <div class="lead-title-row">
          <span class="lead-tag" style="background:${leadTone.badgeBg}; color:${leadTone.text}; border-color:${leadTone.border};">주간 리드 · ${escapeHtml(leadTone.label)}</span>
          <h2 class="lead-title">${escapeHtml(lead.title)}</h2>
        </div>
        <div class="callout-box" style="background:${leadTone.bg}; border-color:${leadTone.border};">
          <p class="callout-text">${escapeHtml(lead.leadSummary)}</p>
          <div class="callout-meta" style="color:${leadTone.text};">${escapeHtml(lead.theme.label)} | 보도: ${escapeHtml(lead.source)}</div>
        </div>
        ${leadBulletsHtml ? `<ul class="lead-points">${leadBulletsHtml}</ul>` : ''}
      </section>
    `
        : ''
    }

    <section class="table-sec">
      <div class="bar-head">이번 주 놓치지 말아야 할 핵심 이슈 4선</div>
      <table class="issue-table">
        <thead>
          <tr>
            <th style="text-align:center;">분야 · 상태</th>
            <th>핵심 이슈 및 주요 내용</th>
          </tr>
        </thead>
        <tbody>
          ${subRowsHtml}
        </tbody>
      </table>
    </section>

    <footer class="atlas-footer">
      <span>자료: ${escapeHtml(sourcesText)}</span>
      <span class="atlas-footer-brand">${escapeHtml(BRAND.blogName)} · ${escapeHtml(BRAND.tracks.weekly.title)}</span>
    </footer>
  </div>
</body>
</html>`;
}
