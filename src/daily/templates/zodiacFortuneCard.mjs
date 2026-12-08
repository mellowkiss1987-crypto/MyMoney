import { BRAND, escapeHtml, getBaseCss, getBrandLogoSvg } from '../../common/templates/baseStyles.mjs';

/**
 * 레퍼런스 KakaoTalk_20261207_090519623_19.jpg 스타일의 '오늘의 띠별 운세' (2열 x 6행)
 * - 12간지 파스텔 귀여운 캐릭터 SVG 아바타 + 출생연도별 5줄 운세
 */

function zodiacSvg(id) {
  const S = '#5A4A42'; // 따뜻한 브라운 외곽선
  const blush = `<ellipse cx="32" cy="59" rx="5" ry="3" fill="#FCA5A5" opacity="0.72"/><ellipse cx="68" cy="59" rx="5" ry="3" fill="#FCA5A5" opacity="0.72"/>`;
  const eyes = `<circle cx="40" cy="53" r="3" fill="#3B2F2F"/><circle cx="60" cy="53" r="3" fill="#3B2F2F"/><circle cx="39" cy="52" r="1" fill="#FFFFFF"/><circle cx="59" cy="52" r="1" fill="#FFFFFF"/>`;
  const smile = `<path d="M46 58 Q50 62 54 58" fill="none" stroke="${S}" stroke-width="2.2" stroke-linecap="round"/>`;

  const bodies = {
    rat: `
      <circle cx="24" cy="30" r="15" fill="#CFEAE6" stroke="${S}" stroke-width="2.6"/>
      <circle cx="24" cy="30" r="8" fill="#FDE2E4"/>
      <circle cx="76" cy="30" r="15" fill="#CFEAE6" stroke="${S}" stroke-width="2.6"/>
      <circle cx="76" cy="30" r="8" fill="#FDE2E4"/>
      <ellipse cx="50" cy="54" rx="30" ry="26" fill="#CFEAE6" stroke="${S}" stroke-width="2.6"/>
      ${eyes}${blush}
      <ellipse cx="50" cy="56" rx="3.2" ry="2.2" fill="#F472B6"/>
      <path d="M46 61 Q50 64 54 61" fill="none" stroke="${S}" stroke-width="2" stroke-linecap="round"/>
    `,
    ox: `
      <path d="M26 32 Q16 18 28 16 Q32 22 36 28" fill="#E8D5B7" stroke="${S}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M74 32 Q84 18 72 16 Q68 22 64 28" fill="#E8D5B7" stroke="${S}" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="22" cy="40" rx="8" ry="5" fill="#C7B6B1" stroke="${S}" stroke-width="2.4"/>
      <ellipse cx="78" cy="40" rx="8" ry="5" fill="#C7B6B1" stroke="${S}" stroke-width="2.4"/>
      <ellipse cx="50" cy="54" rx="30" ry="26" fill="#C7B6B1" stroke="${S}" stroke-width="2.6"/>
      <ellipse cx="50" cy="64" rx="16" ry="11" fill="#F5DDD8" stroke="${S}" stroke-width="2"/>
      <circle cx="44" cy="63" r="2" fill="${S}"/><circle cx="56" cy="63" r="2" fill="${S}"/>
      ${eyes}${blush}
    `,
    tiger: `
      <circle cx="25" cy="31" r="11" fill="#FDE68A" stroke="${S}" stroke-width="2.5"/>
      <circle cx="75" cy="31" r="11" fill="#FDE68A" stroke="${S}" stroke-width="2.5"/>
      <ellipse cx="50" cy="54" rx="30" ry="26" fill="#FFF7ED" stroke="${S}" stroke-width="2.6"/>
      <path d="M44 30 L56 30 M46 35 L54 35 M50 28 L50 38" stroke="${S}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M22 50 L29 52 M22 56 L29 56 M78 50 L71 52 M78 56 L71 56" stroke="${S}" stroke-width="2.2" stroke-linecap="round"/>
      ${eyes}${blush}
      <polygon points="47,56 53,56 50,60" fill="${S}"/>
      ${smile}
    `,
    rabbit: `
      <ellipse cx="35" cy="24" rx="9" ry="20" transform="rotate(-8 35 24)" fill="#FBCFE8" stroke="${S}" stroke-width="2.5"/>
      <ellipse cx="35" cy="25" rx="4.5" ry="12" transform="rotate(-8 35 25)" fill="#F9A8D4"/>
      <ellipse cx="65" cy="24" rx="9" ry="20" transform="rotate(8 65 24)" fill="#FBCFE8" stroke="${S}" stroke-width="2.5"/>
      <ellipse cx="65" cy="25" rx="4.5" ry="12" transform="rotate(8 65 25)" fill="#F9A8D4"/>
      <ellipse cx="50" cy="57" rx="30" ry="25" fill="#FBCFE8" stroke="${S}" stroke-width="2.6"/>
      ${eyes}${blush}
      <circle cx="50" cy="56" r="2.2" fill="#DB2777"/>
      <path d="M46 61 Q50 64 54 61" fill="none" stroke="${S}" stroke-width="2" stroke-linecap="round"/>
    `,
    dragon: `
      <path d="M32 32 L24 14 M28 22 L20 20 M68 32 L76 14 M72 22 L80 20" stroke="#B45309" stroke-width="3.2" stroke-linecap="round"/>
      <ellipse cx="50" cy="55" rx="30" ry="26" fill="#FDE68A" stroke="${S}" stroke-width="2.6"/>
      <ellipse cx="50" cy="40" rx="18" ry="6" fill="#F59E0B" opacity="0.45"/>
      ${eyes}${blush}${smile}
    `,
    snake: `
      <ellipse cx="50" cy="54" rx="30" ry="26" fill="#F8FAFC" stroke="${S}" stroke-width="2.6"/>
      <path d="M38 30 Q43 22 48 29 Q53 22 58 30" fill="#E2E8F0" stroke="${S}" stroke-width="2.2" stroke-linejoin="round"/>
      ${eyes}${blush}
      <path d="M46 58 Q50 61 54 58" fill="none" stroke="${S}" stroke-width="2" stroke-linecap="round"/>
      <path d="M50 60 L50 68 M50 68 L47 71 M50 68 L53 71" stroke="#F43F5E" stroke-width="2" stroke-linecap="round"/>
    `,
    horse: `
      <ellipse cx="28" cy="30" rx="7" ry="13" transform="rotate(-14 28 30)" fill="#F9C5D1" stroke="${S}" stroke-width="2.5"/>
      <ellipse cx="72" cy="30" rx="7" ry="13" transform="rotate(14 72 30)" fill="#F9C5D1" stroke="${S}" stroke-width="2.5"/>
      <ellipse cx="50" cy="56" rx="29" ry="25" fill="#F9C5D1" stroke="${S}" stroke-width="2.6"/>
      <path d="M40 31 Q50 20 60 31 Q55 38 50 34 Q45 38 40 31 Z" fill="#F472B6" stroke="${S}" stroke-width="2.2"/>
      ${eyes}${blush}${smile}
    `,
    sheep: `
      <g fill="#E0F2FE" stroke="${S}" stroke-width="2.4">
        <circle cx="28" cy="36" r="11"/><circle cx="42" cy="27" r="11"/><circle cx="58" cy="27" r="11"/>
        <circle cx="72" cy="36" r="11"/><circle cx="23" cy="52" r="11"/><circle cx="77" cy="52" r="11"/>
        <circle cx="30" cy="68" r="11"/><circle cx="70" cy="68" r="11"/><circle cx="50" cy="74" r="12"/>
      </g>
      <ellipse cx="50" cy="53" rx="22" ry="19" fill="#FFF7ED" stroke="${S}" stroke-width="2.2"/>
      ${eyes}${blush}${smile}
    `,
    monkey: `
      <circle cx="20" cy="50" r="10" fill="#FDE68A" stroke="${S}" stroke-width="2.5"/>
      <circle cx="20" cy="50" r="5" fill="#FDBA74"/>
      <circle cx="80" cy="50" r="10" fill="#FDE68A" stroke="${S}" stroke-width="2.5"/>
      <circle cx="80" cy="50" r="5" fill="#FDBA74"/>
      <ellipse cx="50" cy="54" rx="29" ry="26" fill="#FDE68A" stroke="${S}" stroke-width="2.6"/>
      <path d="M27 52 C27 40 42 40 50 46 C58 40 73 40 73 52 C73 68 62 76 50 76 C38 76 27 68 27 52 Z" fill="#FFFBEB"/>
      ${eyes}${blush}${smile}
    `,
    rooster: `
      <path d="M42 29 Q42 16 50 22 Q55 13 60 24 Q64 20 62 31 Z" fill="#F87171" stroke="${S}" stroke-width="2.3" stroke-linejoin="round"/>
      <ellipse cx="50" cy="56" rx="29" ry="25" fill="#D6CCC2" stroke="${S}" stroke-width="2.6"/>
      ${eyes}${blush}
      <polygon points="45,56 55,56 50,64" fill="#FBBF24" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
    `,
    dog: `
      <polygon points="24,42 30,20 44,34" fill="#E7D8C9" stroke="${S}" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="76,42 70,20 56,34" fill="#E7D8C9" stroke="${S}" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="50" cy="56" rx="29" ry="25" fill="#F5EBE0" stroke="${S}" stroke-width="2.6"/>
      ${eyes}${blush}
      <ellipse cx="50" cy="56" rx="3.4" ry="2.4" fill="${S}"/>
      ${smile}
    `,
    pig: `
      <polygon points="23,40 24,22 40,32" fill="#FECDD3" stroke="${S}" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="77,40 76,22 60,32" fill="#FECDD3" stroke="${S}" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="50" cy="55" rx="30" ry="26" fill="#FECDD3" stroke="${S}" stroke-width="2.6"/>
      <ellipse cx="50" cy="58" rx="9" ry="6.5" fill="#FDA4AF" stroke="${S}" stroke-width="2"/>
      <circle cx="47" cy="58" r="1.5" fill="${S}"/><circle cx="53" cy="58" r="1.5" fill="${S}"/>
      ${eyes}${blush}
    `,
  };

  return `<svg width="92" height="92" viewBox="0 0 100 94" xmlns="http://www.w3.org/2000/svg">${bodies[id] || bodies.rat}</svg>`;
}

export function renderZodiacFortuneHtml({ dateParts, fortuneData }) {
  const items = fortuneData?.zodiacItems || [];

  const cardsHtml = items
    .map(
      (z) => `
        <article class="z-card">
          <div class="z-avatar">
            ${zodiacSvg(z.id)}
            <div class="z-name">${escapeHtml(z.name)}</div>
          </div>
          <ul class="z-lines">
            ${z.entries
              .map(
                (e) => `
                  <li>
                    <span class="z-year tabular">${escapeHtml(e.year)}</span>
                    <span class="z-text">${escapeHtml(e.text)}</span>
                  </li>
                `
              )
              .join('')}
          </ul>
        </article>
      `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>오늘의 띠별 운세</title>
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
      padding: 40px 46px 34px;
      display: flex;
      flex-direction: column;
      gap: 30px;
    }
    .header {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      padding: 20px 24px 22px;
      background: linear-gradient(90deg, #fbe6e6 0%, #f7e0b2 50%, #bbdcef 100%);
      border: 2px solid #e6c9c9;
      border-radius: 20px;
    }
    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: #faf8f4;
      border: 1.8px solid #e5baba;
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
      gap: 32px 34px;
    }
    .z-card {
      display: grid;
      grid-template-columns: 112px 1fr;
      align-items: center;
      gap: 14px;
    }
    .z-avatar {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }
    .z-name {
      font-size: 24px;
      font-weight: 900;
      color: #2b2523;
      letter-spacing: -0.03em;
    }
    .z-lines {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .z-lines li {
      display: grid;
      grid-template-columns: 52px 1fr;
      align-items: baseline;
      gap: 8px;
      font-size: 18.5px;
      line-height: 1.3;
      letter-spacing: -0.03em;
    }
    .z-year {
      font-weight: 800;
      color: #2b2523;
    }
    .z-text {
      font-weight: 500;
      color: #3f3632;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  </style>
</head>
<body>
  <div class="sheet" id="capture-root">
    <header class="header">
      <div class="brand-pill">${getBrandLogoSvg(24)}<span>${escapeHtml(BRAND.blogName)} · ${escapeHtml(BRAND.tracks.daily.title)}</span></div>
      <h1 class="title tabular">${dateParts.month}월 ${dateParts.dd}일 오늘의 띠별 운세</h1>
      <p class="subtitle">${escapeHtml(dateParts.koreanFull)} · 오늘의 일진 ${escapeHtml(fortuneData.ganji)}</p>
    </header>
    <main class="grid">
      ${cardsHtml}
    </main>
    <footer class="wm-footer">
      <span>재미로 보는 오늘의 하루 운세 (전통 60갑자 일진 기준)</span>
      <span class="wm-brand">${escapeHtml(BRAND.blogName)} | ${escapeHtml(BRAND.tracks.daily.title)}</span>
    </footer>
  </div>
</body>
</html>`;
}
