import {
  BRAND,
  escapeHtml,
  getBaseCss,
  getSemanticTone,
  renderAtlasHeaderHtml,
} from '../../common/templates/baseStyles.mjs';

/**
 * '꽃길만 걷자' UI/UX 아틀라스 v1.2 기준 — 주간 부동산 동향 & 전문가 4인 코멘트 그리드 (1080px)
 * - 각 전문가/기관 카드 색상을 임의 순서가 아닌 발언 내용의 5대 시맨틱(getSemanticTone)으로 자동 매핑
 */

function highlightRealEstateTerms(text, accentColor) {
  let count = 0;
  return escapeHtml(text).replace(
    /(금리\s*부담|거래\s*위축|매물\s*부족|전월세|전세\s*부족|대출\s*규제|대출\s*한도|집값\s*하락|집값\s*상승|유동성|약보합|강보합|재건축|재개발|실거래|신고가|미분양|매수세|서울\s*아파트|강남|수도권|주담대|\d[\d,.]*\s*(?:%|억원|억|만원|가구|건))/g,
    (match) => {
      if (count >= 3) return match;
      count++;
      return `<strong style="color:${accentColor}; font-weight:900;">${match}</strong>`;
    }
  );
}

function buildAvatarBadge(card, tone) {
  const initials = card.name.slice(0, 2);
  if (card.isNamedExpert) {
    return `
      <div class="avatar-box">
        <svg width="54" height="54" viewBox="0 0 56 56" xmlns="http://www.w3.org/2000/svg">
          <rect width="56" height="56" rx="28" fill="#FAF8F4" stroke="${tone.border}" stroke-width="1.8"/>
          <circle cx="28" cy="21" r="10" fill="${tone.text}" opacity="0.82"/>
          <path d="M12 49 C13 37 20 33 28 33 C36 33 43 37 44 49" fill="${tone.text}" opacity="0.82"/>
        </svg>
      </div>
    `;
  }
  return `
    <div class="avatar-box">
      <div class="org-badge" style="background:#FAF8F4; color:${tone.text}; border-color:${tone.border};">${escapeHtml(initials)}</div>
    </div>
  `;
}

export function renderRealEstateExpertsHtml({ dateParts, realEstateData }) {
  const cards = (realEstateData.cards || []).slice(0, 4);

  const cardsHtml = cards
    .map((c) => {
      const tone = getSemanticTone({
        text: `${c.articleTitle || ''} ${c.quote || ''}`,
      });
      return `
        <article class="exp-card" style="border-color:${tone.border};">
          <header class="exp-head" style="background:${tone.bg}; border-bottom:1.5px solid ${tone.border};">
            <div class="exp-meta">
              <div class="exp-name-row">
                <span class="exp-name">${escapeHtml(c.name)}</span>
                <span class="tone-pill" style="background:${tone.badgeBg}; color:${tone.text};">${escapeHtml(tone.label)}</span>
              </div>
              <div class="exp-role">${escapeHtml(c.role)}</div>
            </div>
            ${buildAvatarBadge(c, tone)}
          </header>
          <div class="exp-body">
            <p class="exp-quote">${highlightRealEstateTerms(c.quote, tone.text)}</p>
            <div class="exp-ref">보도 출처: ${escapeHtml(c.source)}</div>
          </div>
        </article>
      `;
    })
    .join('');

  const sourcesText = (realEstateData.sources || []).join(' · ') || '국내 주요 경제지';

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>꽃길 주간 리포트 - 부동산 전문가·시장 시선</title>
  <style>
    ${getBaseCss()}
    body {
      width: 1080px;
      color: #2f241f;
    }
    .board {
      width: 1080px;
      padding: 28px 34px 26px;
      display: flex;
      flex-direction: column;
      gap: 22px;
    }
    .grid-2x2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px 22px;
    }
    .exp-card {
      background: #ffffff;
      border: 1.8px solid;
      border-radius: 18px;
      box-shadow: 0 4px 12px rgba(47, 36, 31, 0.06);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .exp-head {
      padding: 14px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 82px;
    }
    .exp-meta {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .exp-name-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .exp-name {
      font-size: 22px;
      font-weight: 900;
      color: #2f241f;
      letter-spacing: -0.02em;
    }
    .tone-pill {
      font-size: 13px;
      font-weight: 900;
      padding: 3px 10px;
      border-radius: 999px;
    }
    .exp-role {
      font-size: 14.5px;
      font-weight: 700;
      color: #5a4d46;
    }
    .avatar-box { flex-shrink: 0; }
    .org-badge {
      width: 52px;
      height: 52px;
      border-radius: 50%;
      font-size: 16.5px;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid;
    }
    .exp-body {
      padding: 20px 22px 16px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
      flex: 1;
    }
    .exp-quote {
      font-size: 20px;
      font-weight: 500;
      color: #2f241f;
      line-height: 1.54;
      letter-spacing: -0.03em;
      word-break: keep-all;
    }
    .exp-ref {
      text-align: right;
      font-size: 13px;
      font-weight: 600;
      color: #7b6e66;
    }
  </style>
</head>
<body>
  <div class="board atlas-bg" id="capture-root">
    ${renderAtlasHeaderHtml({
      trackTitle: BRAND.tracks.weekly.title,
      mainTitle: `부동산 시선: ‘${realEstateData.headlineTheme}’`,
      subtitle: `${dateParts.isoWeek} 주간 부동산 전문가·기관 핵심 코멘트 (${dateParts.koreanFull})`,
      dateLabel: dateParts.isoWeek,
    })}

    <main class="grid-2x2">
      ${cardsHtml}
    </main>

    <footer class="atlas-footer">
      <span>자료: ${escapeHtml(sourcesText)} 보도 종합</span>
      <span class="atlas-footer-brand">${escapeHtml(BRAND.blogName)} · ${escapeHtml(BRAND.tracks.weekly.title)}</span>
    </footer>
  </div>
</body>
</html>`;
}
