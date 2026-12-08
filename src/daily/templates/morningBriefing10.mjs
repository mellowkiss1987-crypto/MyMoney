import {
  BRAND,
  escapeHtml,
  getBaseCss,
  getSemanticTone,
  renderAtlasHeaderHtml,
} from '../../common/templates/baseStyles.mjs';

/**
 * '꽃길만 걷자' UI/UX 아틀라스 v1.2 기준 — 주요 경제 뉴스 10선 2장 분할 보드 (1040px 단일 컬럼)
 * - 아틀라스 03번 '뉴스 카드 컴포넌트' 구조 완벽 반영:
 *     1) 핑크 둥근 사각 넘버 배지(#F5C2C2) + [카테고리] 제목 (언론사)
 *     2) 좌측 시맨틱 상태 박스(또는 썸네일 + 시맨틱 배지)
 *     3) 우측 19px 대형 다크커피 본문 + 시맨틱 체크마크 + 하단 미니 해시태그 칩
 * - 5대 시맨틱 색상 자동 매핑(getSemanticTone):
 *     하락(레드) · 상승(블루) · 긍정/호재(그린) · 부정/우려(퍼플) · 중립/이슈(옐로우)
 */

function renderSemanticCheckSvg(color) {
  return `<svg class="chk-icon" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4.5 10.5L8.2 14.2L15.8 6.2" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function highlightKeyPhrases(text) {
  const escaped = escapeHtml(text);
  let count = 0;
  return escaped.replace(
    /(\d[\d,.]*\s*(?:조\s*\d[\d,.]*억|조|억|만|%|bp|원|달러|포인트)|기준금리|추가경정예산|FOMC|코스피|코스닥|반도체|원·달러|원\/달러|주담대|비트코인)/g,
    (match) => {
      if (count >= 2) return match;
      count++;
      return `<mark class="hl">${match}</mark>`;
    }
  );
}

/**
 * 기사 제목·본문에서 아틀라스 03번 하단용 미니 해시태그 3~4개 추출
 */
function extractMiniTags(item, tone) {
  const pool = [
    '코스피', '코스닥', '뉴욕증시', '나스닥', '반도체', 'AI', '환율', '수출',
    '금리', '국고채', '예산', '부동산', '전세', '아파트', '비트코인', '국제금',
    '삼성전자', 'SK하이닉스', '엔비디아', '테슬라', '스페이스X', '관세', '경상수지',
  ];
  const combined = `${item.title} ${(item.bullets || []).join(' ')}`;
  const tags = [];
  for (const kw of pool) {
    if (combined.includes(kw) && !tags.includes(kw)) {
      tags.push(kw);
      if (tags.length >= 3) break;
    }
  }
  if (!tags.includes(tone.label)) tags.push(tone.label);
  return tags.slice(0, 4);
}

function renderSemanticMetricVisual(item, tone) {
  const numMatch = item.title.match(/([+-]?\d[\d,.]*\s*(?:%|조|억|만|달러|원|bp))/);
  const bigMetric = numMatch ? numMatch[1] : tone.label;

  return `
    <div class="semantic-box" style="background:${tone.bg}; border-color:${tone.border};">
      <div class="sb-cat" style="color:#5A4D46;">${escapeHtml(item.category.label)}</div>
      <div class="sb-val tabular" style="color:${tone.text};">${escapeHtml(bigMetric)}</div>
      <div class="sb-status" style="background:${tone.badgeBg}; color:${tone.text};">${escapeHtml(tone.label)}</div>
    </div>
  `;
}

function renderWideNewsCard(item) {
  const tone = getSemanticTone({
    text: `${item.title} ${(item.bullets || []).join(' ')}`,
  });
  const miniTags = extractMiniTags(item, tone);

  const visualHtml = item.imageDataUri
    ? `<div class="thumb-box" style="border-color:${tone.border};">
         <img src="${item.imageDataUri}" alt="" />
         <span class="thumb-status" style="background:${tone.badgeBg}; color:${tone.text}; border-color:${tone.border};">${escapeHtml(tone.label)}</span>
       </div>`
    : renderSemanticMetricVisual(item, tone);

  const bulletsHtml = item.bullets
    .slice(0, 3)
    .map(
      (b) => `
        <li>
          ${renderSemanticCheckSvg(tone.text)}
          <span>${highlightKeyPhrases(b)}</span>
        </li>
      `
    )
    .join('');

  const tagsHtml = miniTags
    .map((t) => `<span class="mini-tag">#${escapeHtml(t)}</span>`)
    .join('');

  return `
    <article class="news-card" style="border-left: 5px solid ${tone.border};">
      <header class="news-head">
        <span class="rank-badge tabular">${item.rank}</span>
        <h2 class="news-title">
          <span class="cat-prefix" style="color:${tone.text};">[${escapeHtml(item.category.label)}]</span>
          ${escapeHtml(item.title)}
          <span class="news-src">(${escapeHtml(item.source)})</span>
        </h2>
      </header>
      <div class="news-body">
        ${visualHtml}
        <div class="news-right">
          <ul class="bullet-list">
            ${bulletsHtml}
          </ul>
          <div class="mini-tags">${tagsHtml}</div>
        </div>
      </div>
    </article>
  `;
}

function renderMarketTableRows(marketData) {
  const items = marketData?.items || [];
  return items
    .map((m) => {
      const tone = getSemanticTone({ value: Number(m.changePct || 0) });
      const valueText = m.unit ? `${m.tablePrice}${m.unit}` : m.tablePrice;
      const arrow = tone.key === 'rise' ? '▲' : tone.key === 'fall' ? '▼' : '─';
      const pctText =
        tone.key === 'rise' && !String(m.formattedChange).startsWith('+')
          ? `+${m.formattedChange}`
          : m.formattedChange;
      return `
        <tr>
          <td class="td-name">${escapeHtml(m.label)}</td>
          <td class="td-val tabular">${escapeHtml(valueText)}</td>
          <td class="td-chg tabular" style="color:${tone.text};">${arrow} ${escapeHtml(pctText)}</td>
        </tr>
      `;
    })
    .join('');
}

function getSharedBoardCss() {
  return `
    ${getBaseCss()}
    body {
      width: 1040px;
      color: #2f241f;
    }
    .board {
      width: 1040px;
      padding: 24px 28px 24px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    /* Part 1 오늘의 핵심 요약 (버터 골드 소프트 카드) */
    .summary-banner {
      background: #fdf6e2;
      border: 1.8px solid #e3c78a;
      border-radius: 16px;
      padding: 15px 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .banner-title {
      font-size: 18.5px;
      font-weight: 900;
      color: #2f241f;
    }
    .banner-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 18px;
    }
    .hl-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 17px;
      font-weight: 700;
      color: #2f241f;
    }
    .hl-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    /* 아틀라스 03번 스타일 뉴스 카드 */
    .news-stack {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .news-card {
      background: #ffffff;
      border: 1.6px solid #e6ddd0;
      border-radius: 18px;
      padding: 16px 20px 16px;
      box-shadow: 0 4px 12px rgba(47, 36, 31, 0.06);
      display: flex;
      flex-direction: column;
      gap: 13px;
    }
    .news-head {
      display: flex;
      align-items: center;
      gap: 11px;
    }
    .rank-badge {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      background: #f5c2c2;
      color: #2f241f;
      font-size: 18px;
      font-weight: 900;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .news-title {
      color: #2f241f;
      font-size: 21px;
      font-weight: 900;
      letter-spacing: -0.03em;
      line-height: 1.32;
      word-break: keep-all;
    }
    .cat-prefix {
      margin-right: 4px;
    }
    .news-src {
      font-size: 15.5px;
      font-weight: 600;
      color: #7b6e66;
      margin-left: 5px;
    }
    .news-body {
      display: grid;
      grid-template-columns: 222px 1fr;
      gap: 18px;
      align-items: stretch;
    }
    .thumb-box {
      width: 222px;
      height: 146px;
      border-radius: 12px;
      overflow: hidden;
      position: relative;
      border: 1.8px solid #e6ddd0;
      background: #faf8f4;
      flex-shrink: 0;
    }
    .thumb-box img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .thumb-status {
      position: absolute;
      left: 8px;
      bottom: 8px;
      border: 1.2px solid;
      font-size: 13px;
      font-weight: 900;
      padding: 3px 10px;
      border-radius: 999px;
    }
    /* 아틀라스 03번 시맨틱 상태 박스 */
    .semantic-box {
      width: 222px;
      height: 146px;
      border-radius: 12px;
      border: 1.8px solid;
      padding: 14px 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      text-align: center;
      flex-shrink: 0;
    }
    .sb-cat { font-size: 15px; font-weight: 800; }
    .sb-val { font-size: 32px; font-weight: 900; line-height: 1.1; }
    .sb-status {
      font-size: 13.5px;
      font-weight: 900;
      padding: 3px 12px;
      border-radius: 999px;
    }

    .news-right {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 10px;
    }
    .bullet-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .bullet-list li {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 19px;
      font-weight: 500;
      color: #2f241f;
      line-height: 1.48;
      letter-spacing: -0.02em;
      word-break: keep-all;
    }
    .chk-icon {
      width: 19px;
      height: 19px;
      margin-top: 5px;
      flex-shrink: 0;
    }
    mark.hl {
      background: #f7e0b2;
      color: #2f241f;
      font-weight: 800;
      padding: 0 4px;
      border-radius: 4px;
    }
    .mini-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
    }
    .mini-tag {
      background: #f3eee5;
      color: #5a4d46;
      font-size: 13.5px;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 7px;
    }

    /* Part 2 하단 종합 요약 대시보드 */
    .summary-top-grid {
      display: grid;
      grid-template-columns: 1.1fr 0.95fr;
      gap: 16px;
      margin-top: 4px;
    }
    .panel {
      background: #ffffff;
      border: 1.6px solid #e6ddd0;
      border-radius: 16px;
      padding: 15px 18px 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-shadow: 0 3px 10px rgba(47, 36, 31, 0.05);
    }
    .panel-head {
      background: #bbdcef;
      color: #2f241f;
      border-radius: 10px;
      padding: 8px 14px;
      font-size: 18.5px;
      font-weight: 900;
      letter-spacing: -0.02em;
    }
    .panel-head.gold { background: #f7e0b2; }
    .panel-head.pink { background: #f5c2c2; }

    .cp-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .cp-row {
      display: grid;
      grid-template-columns: 112px 1fr;
      align-items: center;
      gap: 10px;
      padding-bottom: 7px;
      border-bottom: 1px dashed #e6ddd0;
      font-size: 16px;
    }
    .cp-row:last-child { border-bottom: none; padding-bottom: 0; }
    .cp-cat {
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 7px;
      text-align: center;
      font-size: 14px;
      border: 1px solid;
    }
    .cp-desc {
      color: #2f241f;
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .metric-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 15.5px;
    }
    .metric-table th {
      background: #faf8f4;
      color: #5a4d46;
      font-weight: 800;
      padding: 7px 10px;
      border-bottom: 1.5px solid #e6ddd0;
      text-align: center;
    }
    .metric-table td {
      padding: 6px 10px;
      border-bottom: 1px solid #f0e9dd;
    }
    .metric-table tr:nth-child(even) td { background: #faf8f4; }
    .td-name { font-weight: 700; color: #2f241f; }
    .td-val { text-align: right; font-weight: 800; color: #2f241f; }
    .td-chg { text-align: right; font-weight: 900; white-space: nowrap; }

    .tag-cloud {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .tag-pill {
      background: #fdf6e2;
      border: 1.5px solid #e3c78a;
      color: #2f241f;
      font-size: 15px;
      font-weight: 800;
      padding: 4px 12px;
      border-radius: 999px;
    }
    .imp-list {
      list-style: none;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 18px;
    }
    .imp-list li {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 16.5px;
      font-weight: 600;
      color: #2f241f;
      line-height: 1.45;
      word-break: keep-all;
    }
  `;
}

export function renderMorningBriefingPart1Html({ dateParts, newsData }) {
  const items1to5 = (newsData?.items || []).slice(0, 5);
  const highlightsHtml = (newsData?.topHighlights || [])
    .map((h) => {
      const tone = getSemanticTone({ text: h });
      return `<div class="hl-item"><span class="hl-dot" style="background:${tone.solid};"></span><span>${escapeHtml(h)}</span></div>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>꽃길 모닝 브리핑 - 주요 경제 뉴스 (1~5번)</title>
  <style>${getSharedBoardCss()}</style>
</head>
<body>
  <div class="board atlas-bg" id="capture-root">
    ${renderAtlasHeaderHtml({
      trackTitle: BRAND.tracks.daily.title,
      mainTitle: '주요 경제 뉴스 10선 한눈에 보기',
      subtitle: `${dateParts.koreanFull} · 국내외 경제·금융·증시 핵심 이슈 (1~5번)`,
      dateLabel: dateParts.dottedFull,
      extraPill: 'PART 1 · 1~5번',
    })}

    <section class="summary-banner">
      <div class="banner-title">오늘 아침 핵심 요약</div>
      <div class="banner-grid">${highlightsHtml}</div>
    </section>

    <main class="news-stack">
      ${items1to5.map(renderWideNewsCard).join('')}
    </main>

    <footer class="atlas-footer">
      <span>6~10번 뉴스 및 시장 종합 체크포인트는 다음 카드(Part 2)에서 이어집니다.</span>
      <span class="atlas-footer-brand">${escapeHtml(BRAND.blogName)} · ${escapeHtml(BRAND.tracks.daily.title)} (1/2)</span>
    </footer>
  </div>
</body>
</html>`;
}

export function renderMorningBriefingPart2Html({ dateParts, marketData, newsData }) {
  const items6to10 = (newsData?.items || []).slice(5, 10);

  const checkpointsHtml = (newsData?.checkpoints || [])
    .slice(0, 7)
    .map((cp) => {
      const tone = getSemanticTone({ text: cp.summary });
      return `
        <div class="cp-row">
          <div class="cp-cat" style="background:${tone.bg}; color:${tone.text}; border-color:${tone.border};">${escapeHtml(cp.category)}</div>
          <div class="cp-desc">${escapeHtml(cp.summary)}</div>
        </div>
      `;
    })
    .join('');

  const hashtagsHtml = (newsData?.hashtags || [])
    .map((tag) => `<span class="tag-pill">#${escapeHtml(tag)}</span>`)
    .join('');

  const implicationsHtml = (newsData?.implications || [])
    .map((imp) => {
      const tone = getSemanticTone({ text: imp });
      return `<li>${renderSemanticCheckSvg(tone.text)}<span>${escapeHtml(imp)}</span></li>`;
    })
    .join('');

  const sourcesText = (newsData?.sources || []).join(' · ') || '국내 주요 경제지 RSS';

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>꽃길 모닝 브리핑 - 주요 경제 뉴스 (6~10번 & 종합)</title>
  <style>${getSharedBoardCss()}</style>
</head>
<body>
  <div class="board atlas-bg" id="capture-root">
    ${renderAtlasHeaderHtml({
      trackTitle: BRAND.tracks.daily.title,
      mainTitle: '주요 경제 뉴스 10선 & 시장 요약',
      subtitle: `${dateParts.koreanFull} · 핵심 이슈 (6~10번) 및 분야별 체크포인트`,
      dateLabel: dateParts.dottedFull,
      extraPill: 'PART 2 · 6~10번',
    })}

    <main class="news-stack">
      ${items6to10.map(renderWideNewsCard).join('')}
    </main>

    <section class="summary-top-grid">
      <div class="panel">
        <div class="panel-head gold">시장 영향 및 체크포인트</div>
        <div class="cp-list">${checkpointsHtml}</div>
      </div>

      <div class="panel">
        <div class="panel-head">주요 시장 수치 한눈에 보기</div>
        <table class="metric-table">
          <thead>
            <tr>
              <th>지표</th>
              <th>수치</th>
              <th>등락률</th>
            </tr>
          </thead>
          <tbody>
            ${renderMarketTableRows(marketData)}
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head pink">오늘의 핵심 키워드 &amp; 시사점</div>
      <div class="tag-cloud">${hashtagsHtml}</div>
      <ul class="imp-list">${implicationsHtml}</ul>
    </section>

    <footer class="atlas-footer">
      <span>주요 출처: ${escapeHtml(sourcesText)}</span>
      <span class="atlas-footer-brand">${escapeHtml(BRAND.blogName)} · ${escapeHtml(BRAND.tracks.daily.title)} (2/2)</span>
    </footer>
  </div>
</body>
</html>`;
}
