import {
  BRAND,
  escapeHtml,
  getBaseCss,
  getSemanticTone,
  renderAtlasHeaderHtml,
} from '../../common/templates/baseStyles.mjs';

/**
 * '꽃길만 걷자' UI/UX 아틀라스 v1.2 기준 3×3 주요 시장 지표 카드 (1080×1080)
 * - 아틀라스 02번 시맨틱 상태별 카드 적용:
 *     상승(+) -> 스카이블루 카드(#EBF5FC) + 선명한 블루(#20639B)
 *     하락(-) -> 로즈 카드(#FDEEEF) + 선명한 레드(#C43641)
 *     보합(0) -> 버터옐로우 카드(#FDF6E2) + 브라운(#7A5714)
 */
export function renderMarketGrid3x3Html(marketData, dateParts = null) {
  const cards = (marketData?.items || []).slice(0, 9);
  const dateText = dateParts?.dottedFull || '';

  const cardHtml = cards
    .map((item) => {
      const tone = getSemanticTone({ value: Number(item.changePct || 0) });
      const priceStr = item.formattedPrice || '-';
      const priceLen = priceStr.length;
      const priceSize =
        priceLen >= 11 ? 37 : priceLen >= 9 ? 43 : priceLen >= 7 ? 49 : 53;

      const statusText =
        tone.key === 'rise' ? '상승' : tone.key === 'fall' ? '하락' : '보합';
      const arrow =
        tone.key === 'rise' ? '▲ ' : tone.key === 'fall' ? '▼ ' : '';
      const pctText =
        tone.key === 'rise' && !String(item.formattedChange).startsWith('+')
          ? `+${item.formattedChange}`
          : item.formattedChange;

      return `
        <article class="card" style="background:${tone.bg}; border-color:${tone.border};">
          <div class="card-top">
            <span class="card-label">${escapeHtml(item.label)}</span>
            <span class="status-pill" style="background:${tone.badgeBg}; color:${tone.text};">${statusText}</span>
          </div>
          <div class="card-value tabular" style="font-size:${priceSize}px;">${escapeHtml(priceStr)}</div>
          <div class="card-change tabular" style="color:${tone.text};">
            ${arrow}${escapeHtml(pctText)}
          </div>
        </article>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>꽃길 모닝 브리핑 - 주요 시장 지표 3x3</title>
  <style>
    ${getBaseCss()}
    body {
      width: 1080px;
      height: 1080px;
      overflow: hidden;
    }
    .canvas {
      width: 1080px;
      height: 1080px;
      padding: 24px 32px 22px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .atlas-ribbon { padding: 10px 30px; }
    .atlas-main-title { font-size: 30px; }

    .grid {
      flex: 1;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      grid-template-rows: repeat(3, 1fr);
      gap: 18px;
    }
    .card {
      border-width: 2px;
      border-style: solid;
      border-radius: 22px;
      padding: 22px 22px 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: flex-start;
      box-shadow: 0 4px 12px rgba(47, 36, 31, 0.06);
    }
    .card-top {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .card-label {
      font-size: 24px;
      font-weight: 800;
      color: #5a4d46;
      letter-spacing: -0.02em;
    }
    .status-pill {
      font-size: 14.5px;
      font-weight: 900;
      padding: 4px 11px;
      border-radius: 999px;
      flex-shrink: 0;
    }
    .card-value {
      font-weight: 900;
      color: #2f241f;
      line-height: 1.08;
      white-space: nowrap;
    }
    .card-change {
      font-size: 28px;
      font-weight: 900;
      line-height: 1.1;
      letter-spacing: -0.02em;
    }
  </style>
</head>
<body>
  <div class="canvas atlas-bg" id="capture-root">
    ${renderAtlasHeaderHtml({
      trackTitle: BRAND.tracks.daily.title,
      mainTitle: '오늘의 9대 주요 시장 지표',
      dateLabel: dateText || 'DAILY BRIEFING',
      extraPill: '▲ 상승(블루) · ▼ 하락(레드)',
    })}

    <main class="grid">
      ${cardHtml}
    </main>

    <footer class="atlas-footer">
      <span>자료: 네이버 금융 · Yahoo Finance · 업비트</span>
      <span class="atlas-footer-brand">${escapeHtml(BRAND.blogName)} · ${escapeHtml(BRAND.tracks.daily.title)}</span>
    </footer>
  </div>
</body>
</html>`;
}
