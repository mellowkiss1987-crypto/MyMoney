import { BRAND, escapeHtml, getBaseCss, getBrandLogoSvg } from '../../common/templates/baseStyles.mjs';

/**
 * 레퍼런스 KakaoTalk_20261207_090519623_20.jpg 스타일의 '오늘의 별자리 운세' (2열 x 6행)
 * - 12궁 파스텔 귀여운 캐릭터 SVG 아바타 + 2줄 운세 + 행운의 아이템/색상/숫자
 */

function horoscopeSvg(id) {
  const S = '#5A4A42';
  const faceBase = `
    <ellipse cx="50" cy="56" rx="23" ry="20" fill="#FFF3E6" stroke="${S}" stroke-width="2.4"/>
    <circle cx="42" cy="56" r="2.7" fill="#3B2F2F"/><circle cx="58" cy="56" r="2.7" fill="#3B2F2F"/>
    <circle cx="41" cy="55" r="0.9" fill="#FFFFFF"/><circle cx="57" cy="55" r="0.9" fill="#FFFFFF"/>
    <ellipse cx="35" cy="61" rx="4.2" ry="2.5" fill="#FCA5A5" opacity="0.72"/>
    <ellipse cx="65" cy="61" rx="4.2" ry="2.5" fill="#FCA5A5" opacity="0.72"/>
    <path d="M46 61 Q50 65 54 61" fill="none" stroke="${S}" stroke-width="2" stroke-linecap="round"/>
  `;

  const styles = {
    aries: `
      <path d="M22 44 C14 28 28 18 35 28" fill="#D6B59C" stroke="${S}" stroke-width="2.4"/>
      <path d="M78 44 C86 28 72 18 65 28" fill="#D6B59C" stroke="${S}" stroke-width="2.4"/>
      <circle cx="32" cy="36" r="12" fill="#F8FAFC" stroke="${S}" stroke-width="2.4"/>
      <circle cx="50" cy="30" r="13" fill="#F8FAFC" stroke="${S}" stroke-width="2.4"/>
      <circle cx="68" cy="36" r="12" fill="#F8FAFC" stroke="${S}" stroke-width="2.4"/>
      <circle cx="24" cy="54" r="11" fill="#F8FAFC" stroke="${S}" stroke-width="2.4"/>
      <circle cx="76" cy="54" r="11" fill="#F8FAFC" stroke="${S}" stroke-width="2.4"/>
      ${faceBase}
    `,
    taurus: `
      <path d="M26 32 Q18 18 30 16 L36 28" fill="#FEF08A" stroke="${S}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M74 32 Q82 18 70 16 L64 28" fill="#FEF08A" stroke="${S}" stroke-width="2.4" stroke-linejoin="round"/>
      <ellipse cx="50" cy="52" rx="31" ry="27" fill="#FDE68A" stroke="${S}" stroke-width="2.5"/>
      <ellipse cx="50" cy="34" rx="11" ry="6" fill="#FDE2E4" stroke="${S}" stroke-width="2"/>
      ${faceBase}
    `,
    gemini: `
      <circle cx="34" cy="52" r="21" fill="#DDD6FE" stroke="${S}" stroke-width="2.4"/>
      <circle cx="66" cy="52" r="21" fill="#FBCFE8" stroke="${S}" stroke-width="2.4"/>
      <ellipse cx="34" cy="56" rx="15" ry="14" fill="#FFF3E6" stroke="${S}" stroke-width="2"/>
      <ellipse cx="66" cy="56" rx="15" ry="14" fill="#FFF3E6" stroke="${S}" stroke-width="2"/>
      <circle cx="29" cy="55" r="2.2" fill="#3B2F2F"/><circle cx="39" cy="55" r="2.2" fill="#3B2F2F"/>
      <circle cx="61" cy="55" r="2.2" fill="#3B2F2F"/><circle cx="71" cy="55" r="2.2" fill="#3B2F2F"/>
      <path d="M31 60 Q34 63 37 60" fill="none" stroke="${S}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M63 60 Q66 63 69 60" fill="none" stroke="${S}" stroke-width="1.8" stroke-linecap="round"/>
    `,
    cancer: `
      <circle cx="24" cy="30" r="9" fill="#FCA5A5" stroke="${S}" stroke-width="2.4"/>
      <circle cx="76" cy="30" r="9" fill="#FCA5A5" stroke="${S}" stroke-width="2.4"/>
      <ellipse cx="50" cy="52" rx="31" ry="27" fill="#FECACA" stroke="${S}" stroke-width="2.5"/>
      <circle cx="44" cy="24" r="4" fill="#FFFFFF" stroke="${S}" stroke-width="2"/>
      <circle cx="56" cy="24" r="4" fill="#FFFFFF" stroke="${S}" stroke-width="2"/>
      ${faceBase}
    `,
    leo: `
      <g fill="#FBBF24" stroke="${S}" stroke-width="2.3">
        <circle cx="24" cy="40" r="11"/><circle cx="34" cy="26" r="11"/><circle cx="50" cy="22" r="11"/>
        <circle cx="66" cy="26" r="11"/><circle cx="76" cy="40" r="11"/><circle cx="78" cy="56" r="11"/>
        <circle cx="22" cy="56" r="11"/><circle cx="30" cy="70" r="11"/><circle cx="70" cy="70" r="11"/>
      </g>
      ${faceBase}
    `,
    virgo: `
      <ellipse cx="50" cy="52" rx="30" ry="27" fill="#FDE68A" stroke="${S}" stroke-width="2.5"/>
      <g stroke="${S}" stroke-width="2">
        <circle cx="33" cy="32" r="6" fill="#FCA5A5"/>
        <circle cx="44" cy="27" r="6.5" fill="#FDE047"/>
        <circle cx="56" cy="27" r="6.5" fill="#F9A8D4"/>
        <circle cx="67" cy="32" r="6" fill="#86EFAC"/>
      </g>
      ${faceBase}
    `,
    libra: `
      <line x1="36" y1="22" x2="64" y2="22" stroke="#D97706" stroke-width="3" stroke-linecap="round"/>
      <line x1="50" y1="16" x2="50" y2="28" stroke="#D97706" stroke-width="3" stroke-linecap="round"/>
      <circle cx="36" cy="27" r="4" fill="#FDE047" stroke="${S}" stroke-width="1.8"/>
      <circle cx="64" cy="27" r="4" fill="#FDE047" stroke="${S}" stroke-width="1.8"/>
      <path d="M22 52 C22 28 78 28 78 52 L78 72 L22 72 Z" fill="#A89282" stroke="${S}" stroke-width="2.5"/>
      ${faceBase}
    `,
    scorpio: `
      <ellipse cx="22" cy="38" rx="9" ry="6" fill="#FDA4AF" stroke="${S}" stroke-width="2.4"/>
      <ellipse cx="78" cy="38" rx="9" ry="6" fill="#FDA4AF" stroke="${S}" stroke-width="2.4"/>
      <ellipse cx="50" cy="53" rx="30" ry="26" fill="#FECDD3" stroke="${S}" stroke-width="2.5"/>
      <circle cx="45" cy="28" r="3.5" fill="#FFFFFF" stroke="${S}" stroke-width="1.8"/>
      <circle cx="55" cy="28" r="3.5" fill="#FFFFFF" stroke="${S}" stroke-width="1.8"/>
      ${faceBase}
    `,
    sagittarius: `
      <path d="M22 44 C26 18 70 14 78 36 Z" fill="#F9A8D4" stroke="${S}" stroke-width="2.5"/>
      <ellipse cx="50" cy="54" rx="29" ry="24" fill="#D6B59C" stroke="${S}" stroke-width="2.5"/>
      ${faceBase}
    `,
    capricorn: `
      <path d="M28 32 Q20 18 32 18 L38 28" fill="#99F6E4" stroke="${S}" stroke-width="2.4"/>
      <path d="M72 32 Q80 18 68 18 L62 28" fill="#99F6E4" stroke="${S}" stroke-width="2.4"/>
      <ellipse cx="50" cy="53" rx="30" ry="26" fill="#CCFBF1" stroke="${S}" stroke-width="2.5"/>
      ${faceBase}
    `,
    aquarius: `
      <path d="M36 28 Q50 10 64 28 Z" fill="#A5F3FC" stroke="${S}" stroke-width="2.4"/>
      <ellipse cx="50" cy="54" rx="30" ry="25" fill="#CFFAFE" stroke="${S}" stroke-width="2.5"/>
      <path d="M24 44 Q37 36 50 44 T76 44" fill="none" stroke="#0891B2" stroke-width="2.5"/>
      ${faceBase}
    `,
    pisces: `
      <circle cx="24" cy="60" r="10" fill="#B89B87" stroke="${S}" stroke-width="2.4"/>
      <circle cx="76" cy="60" r="10" fill="#B89B87" stroke="${S}" stroke-width="2.4"/>
      <ellipse cx="50" cy="52" rx="28" ry="25" fill="#B89B87" stroke="${S}" stroke-width="2.5"/>
      <ellipse cx="52" cy="24" rx="8" ry="5" fill="#7DD3FC" stroke="${S}" stroke-width="2"/>
      <polygon points="44,24 38,20 38,28" fill="#7DD3FC" stroke="${S}" stroke-width="1.8"/>
      ${faceBase}
    `,
  };

  return `<svg width="92" height="92" viewBox="0 0 100 90" xmlns="http://www.w3.org/2000/svg">${styles[id] || styles.aries}</svg>`;
}

export function renderHoroscopeFortuneHtml({ dateParts, fortuneData }) {
  const items = fortuneData?.horoscopeItems || [];

  const cardsHtml = items
    .map(
      (h) => `
        <article class="h-card">
          <div class="h-avatar">
            ${horoscopeSvg(h.id)}
            <div class="h-name">${escapeHtml(h.name)}</div>
          </div>
          <div class="h-body">
            <p class="h-msg">${escapeHtml(h.message)}</p>
            <p class="h-lucky">행운의 아이템 : ${escapeHtml(h.luckyItem)}, ${escapeHtml(h.luckyColor)}, ${h.luckyNumber}</p>
          </div>
        </article>
      `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>오늘의 별자리 운세</title>
  <style>
    ${getBaseCss()}
    body {
      width: 1080px;
      background: #faf8f4;
      color: #2f241f;
    }
    .sheet {
      width: 1080px;
      background-color: #faf8f4;
      background-image:
        linear-gradient(to right, rgba(226, 217, 202, 0.36) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(226, 217, 202, 0.36) 1px, transparent 1px);
      background-size: 36px 36px;
      padding: 40px 48px 34px;
      display: flex;
      flex-direction: column;
      gap: 32px;
    }
    .header {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      padding: 20px 24px 22px;
      background: linear-gradient(90deg, #bbdcef 0%, #f5c2c2 50%, #f7e0b2 100%);
      border: 2px solid #e6c9c9;
      border-radius: 20px;
    }
    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: #faf8f4;
      border: 1.8px solid #9ac4de;
      color: #2f241f;
      font-size: 15.5px;
      font-weight: 800;
      padding: 5px 18px;
      border-radius: 999px;
    }
    .title {
      font-size: 44px;
      font-weight: 900;
      color: #2f241f;
      letter-spacing: -0.04em;
    }
    .subtitle {
      font-size: 17px;
      font-weight: 700;
      color: #5a4d46;
    }
    .wm-footer {
      margin-top: 6px;
      padding: 12px 18px;
      background: #f4efe6;
      border: 1.5px solid #e6ddd0;
      border-radius: 12px;
      display: flex;
      justify-content: space-between;
      font-size: 14.5px;
      font-weight: 700;
      color: #5a4d46;
    }
    .wm-brand { color: #2f241f; font-weight: 900; }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 36px 40px;
    }
    .h-card {
      display: grid;
      grid-template-columns: 120px 1fr;
      align-items: center;
      gap: 18px;
    }
    .h-avatar {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }
    .h-name {
      font-size: 23px;
      font-weight: 900;
      color: #2b2523;
      letter-spacing: -0.03em;
      white-space: nowrap;
    }
    .h-body {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .h-msg {
      font-size: 22.5px;
      font-weight: 700;
      color: #2b2523;
      line-height: 1.38;
      letter-spacing: -0.03em;
      word-break: keep-all;
    }
    .h-lucky {
      font-size: 16.5px;
      font-weight: 500;
      color: #6b5e58;
      letter-spacing: -0.02em;
    }
  </style>
</head>
<body>
  <div class="sheet" id="capture-root">
    <header class="header">
      <div class="brand-pill">${getBrandLogoSvg(24)}<span>${escapeHtml(BRAND.blogName)} · ${escapeHtml(BRAND.tracks.daily.title)}</span></div>
      <h1 class="title tabular">${dateParts.month}월 ${dateParts.dd}일 오늘의 별자리 운세</h1>
      <p class="subtitle">${escapeHtml(dateParts.koreanFull)} · 12별자리 한 줄 운세 &amp; 행운의 아이템</p>
    </header>
    <main class="grid">
      ${cardsHtml}
    </main>
    <footer class="wm-footer">
      <span>오늘의 기분 좋은 시작을 응원합니다</span>
      <span class="wm-brand">${escapeHtml(BRAND.blogName)} | ${escapeHtml(BRAND.tracks.daily.title)}</span>
    </footer>
  </div>
</body>
</html>`;
}
