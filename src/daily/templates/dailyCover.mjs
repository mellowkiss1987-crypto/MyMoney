import { escapeHtml, getBaseCss } from '../../common/templates/baseStyles.mjs';

/**
 * 레퍼런스 KakaoTalk_20261207_090519623.png 스타일의 DAILY BRIEFING 표지 썸네일 (1080x1080)
 * - 실제 서울 스카이라인 사진이 있으면 배경으로 사용하고, 없을 경우 계절감이 반영된 고화질 서울/롯데타워 SVG 배경 렌더링
 */

function buildSeasonalSeoulSvg(season) {
  const palettes = {
    winter: {
      skyTop: '#0E64C8',
      skyMid: '#58A7E8',
      skyLow: '#CBE6FA',
      mountain: '#5B7FA8',
      river: '#3D84C6',
      accent: '#E2F1FC',
      cityDark: '#334E6E',
      cityMid: '#567496',
      cityLight: '#8CA6C2',
    },
    spring: {
      skyTop: '#2482D6',
      skyMid: '#76BCEF',
      skyLow: '#FDE8EF',
      mountain: '#6B88A8',
      river: '#4998D8',
      accent: '#FBCFE8',
      cityDark: '#3B4F6B',
      cityMid: '#647C99',
      cityLight: '#A8B8CC',
    },
    summer: {
      skyTop: '#0B5ED7',
      skyMid: '#3BA3EC',
      skyLow: '#B8E5FC',
      mountain: '#407A74',
      river: '#2385C7',
      accent: '#A7F3D0',
      cityDark: '#2A4666',
      cityMid: '#4C6E91',
      cityLight: '#89A9C7',
    },
    autumn: {
      skyTop: '#1D5EA8',
      skyMid: '#639BD4',
      skyLow: '#FBD9B8',
      mountain: '#7B6860',
      river: '#4A7FB5',
      accent: '#FDBA74',
      cityDark: '#473D47',
      cityMid: '#736570',
      cityLight: '#B09FA6',
    },
  };
  const p = palettes[season] || palettes.winter;

  return `
    <svg class="bg-svg" viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p.skyTop}" />
          <stop offset="42%" stop-color="${p.skyMid}" />
          <stop offset="72%" stop-color="${p.skyLow}" />
          <stop offset="100%" stop-color="#D7E6F5" />
        </linearGradient>
        <linearGradient id="towerGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#EAF4FF" />
          <stop offset="45%" stop-color="#B6D3EE" />
          <stop offset="100%" stop-color="#6B8FB5" />
        </linearGradient>
        <linearGradient id="lakeGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#68B0E4" />
          <stop offset="100%" stop-color="${p.river}" />
        </linearGradient>
        <filter id="cloudBlur" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>

      <!-- 하늘 -->
      <rect width="1080" height="1080" fill="url(#skyGrad)" />

      <!-- 뭉게구름 -->
      <g fill="#FFFFFF" opacity="0.86" filter="url(#cloudBlur)">
        <ellipse cx="140" cy="180" rx="165" ry="52" />
        <ellipse cx="260" cy="145" rx="135" ry="58" />
        <ellipse cx="380" cy="185" rx="120" ry="42" />
        <ellipse cx="760" cy="155" rx="180" ry="55" />
        <ellipse cx="920" cy="190" rx="150" ry="50" />
        <ellipse cx="590" cy="240" rx="110" ry="32" opacity="0.65" />
      </g>

      <!-- 원경 산맥 (북한산·남한산성 실루엣) -->
      <path d="M0 435 Q120 375 245 415 T520 405 T820 390 T1080 420 L1080 560 L0 560 Z" fill="${p.mountain}" opacity="0.58" />
      <path d="M0 470 Q180 430 340 465 T710 445 T1080 460 L1080 610 L0 610 Z" fill="${p.cityLight}" opacity="0.52" />

      <!-- 원경 한강 -->
      <path d="M0 500 Q260 480 540 505 T1080 495 L1080 560 Q780 570 520 550 T0 565 Z" fill="#89C2EB" opacity="0.78" />

      <!-- 도시 스카이라인 (배경 빌딩군) -->
      <g fill="${p.cityMid}" opacity="0.72">
        <rect x="20" y="470" width="46" height="190" />
        <rect x="78" y="445" width="38" height="215" />
        <rect x="130" y="485" width="55" height="175" />
        <rect x="205" y="455" width="44" height="205" />
        <rect x="262" y="430" width="52" height="230" />
        <rect x="330" y="465" width="46" height="195" />
        <rect x="390" y="450" width="42" height="210" />
        <rect x="650" y="455" width="48" height="205" />
        <rect x="710" y="435" width="56" height="225" />
        <rect x="780" y="468" width="44" height="192" />
        <rect x="838" y="442" width="52" height="218" />
        <rect x="905" y="472" width="48" height="188" />
        <rect x="965" y="435" width="60" height="225" />
      </g>

      <!-- 중앙 랜드마크: 롯데월드타워 실루엣 -->
      <g>
        <polygon points="540,86 556,118 598,585 482,585 524,118" fill="url(#towerGrad)" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="2" />
        <!-- 타워 중앙 슬릿 & 유리 반사선 -->
        <line x1="540" y1="92" x2="540" y2="575" stroke="#FFFFFF" stroke-width="3" stroke-opacity="0.7" />
        <g stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5">
          <line x1="523" y1="160" x2="557" y2="160" />
          <line x1="518" y1="220" x2="562" y2="220" />
          <line x1="512" y1="280" x2="568" y2="280" />
          <line x1="506" y1="340" x2="574" y2="340" />
          <line x1="500" y1="400" x2="580" y2="400" />
          <line x1="494" y1="460" x2="586" y2="460" />
          <line x1="488" y1="520" x2="592" y2="520" />
        </g>
      </g>

      <!-- 석촌호수 & 공원 전경 -->
      <ellipse cx="555" cy="765" rx="345" ry="165" fill="url(#lakeGrad)" opacity="0.92" />
      <ellipse cx="555" cy="755" rx="315" ry="135" fill="none" stroke="${p.accent}" stroke-width="14" opacity="0.6" />
      <!-- 호수 위 반사광 -->
      <ellipse cx="540" cy="740" rx="185" ry="52" fill="#FFFFFF" opacity="0.18" />

      <!-- 근경 고층 아파트/빌딩 프레임 (좌/우 입체감) -->
      <g fill="${p.cityDark}" opacity="0.88">
        <rect x="-10" y="615" width="95" height="465" rx="4" />
        <rect x="98" y="680" width="84" height="400" rx="4" />
        <rect x="194" y="790" width="76" height="290" rx="4" />
        <rect x="835" y="750" width="86" height="330" rx="4" />
        <rect x="932" y="660" width="78" height="420" rx="4" />
        <rect x="1020" y="595" width="70" height="485" rx="4" />
      </g>
      <!-- 근경 빌딩 창문 그리드 -->
      <g fill="#E2EEFA" opacity="0.45">
        <rect x="12" y="645" width="18" height="24" /><rect x="44" y="645" width="18" height="24" />
        <rect x="12" y="695" width="18" height="24" /><rect x="44" y="695" width="18" height="24" />
        <rect x="12" y="745" width="18" height="24" /><rect x="44" y="745" width="18" height="24" />
        <rect x="118" y="715" width="16" height="22" /><rect x="148" y="715" width="16" height="22" />
        <rect x="118" y="760" width="16" height="22" /><rect x="148" y="760" width="16" height="22" />
        <rect x="950" y="695" width="16" height="22" /><rect x="978" y="695" width="16" height="22" />
        <rect x="950" y="740" width="16" height="22" /><rect x="978" y="740" width="16" height="22" />
        <rect x="855" y="785" width="16" height="22" /><rect x="885" y="785" width="16" height="22" />
      </g>

      <!-- 하단 따뜻한 산책로 & 계절 포인트 -->
      <path d="M250 1080 Q540 930 850 1080 Z" fill="#233952" opacity="0.65" />
      <circle cx="385" cy="955" r="24" fill="${p.accent}" opacity="0.82" />
      <circle cx="430" cy="975" r="18" fill="${p.accent}" opacity="0.72" />
      <circle cx="675" cy="965" r="22" fill="${p.accent}" opacity="0.82" />
    </svg>
  `;
}

export function renderDailyCoverHtml({ dateParts, coverAsset }) {
  const bgHtml = coverAsset?.dataUri
    ? `<img class="bg-photo" src="${coverAsset.dataUri}" alt="" />`
    : buildSeasonalSeoulSvg(coverAsset?.season || 'winter');

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>DAILY BRIEFING 표지</title>
  <style>
    ${getBaseCss()}
    body {
      width: 1080px;
      height: 1080px;
      overflow: hidden;
      background: #1d4ed8;
    }
    .cover {
      position: relative;
      width: 1080px;
      height: 1080px;
      overflow: hidden;
      color: #ffffff;
    }
    .bg-photo, .bg-svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    /* 텍스트 가독성을 위한 자연스러운 상·중·하단 소프트 비네팅 */
    .scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        180deg,
        rgba(8, 24, 52, 0.34) 0%,
        rgba(8, 24, 52, 0.14) 26%,
        rgba(8, 24, 52, 0.28) 52%,
        rgba(8, 24, 52, 0.18) 78%,
        rgba(8, 24, 52, 0.44) 100%
      );
    }

    /* 상단 날짜 & 데일리 브리핑 바 */
    .top-bar {
      position: absolute;
      top: 24px;
      left: 64px;
      right: 64px;
      z-index: 4;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .top-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 31px;
      font-weight: 800;
      letter-spacing: -0.01em;
      text-shadow: 0 3px 10px rgba(0, 0, 0, 0.55);
    }
    .divider-line {
      height: 5px;
      width: 100%;
      background: rgba(255, 255, 255, 0.58);
      border-radius: 3px;
    }

    /* 중앙 반투명 직사각형 프레임 (레퍼런스 시그니처) */
    .inner-frame {
      position: absolute;
      top: 185px;
      left: 102px;
      right: 102px;
      bottom: 185px;
      border: 18px solid rgba(255, 255, 255, 0.36);
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
      z-index: 2;
      pointer-events: none;
    }

    /* 중앙 대형 타이틀 */
    .hero {
      position: absolute;
      inset: 0;
      z-index: 4;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding-bottom: 14px;
    }
    .hero-en {
      font-size: 146px;
      font-weight: 900;
      line-height: 0.94;
      letter-spacing: -0.03em;
      color: #ffffff;
      text-shadow:
        0 8px 24px rgba(10, 20, 40, 0.52),
        0 2px 6px rgba(0, 0, 0, 0.4);
    }
    .hero-ko {
      margin: 12px 0 14px;
      font-size: 46px;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: #ffffff;
      text-shadow:
        0 4px 16px rgba(10, 20, 40, 0.68),
        0 2px 5px rgba(0, 0, 0, 0.5);
    }

    /* 하단 인사말 & 라인 */
    .bottom-bar {
      position: absolute;
      bottom: 52px;
      left: 64px;
      right: 64px;
      z-index: 4;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 12px;
    }
    .greeting {
      font-size: 42px;
      font-weight: 900;
      letter-spacing: -0.03em;
      color: #ffffff;
      text-shadow:
        0 4px 14px rgba(0, 0, 0, 0.65),
        0 1px 4px rgba(0, 0, 0, 0.45);
    }
  </style>
</head>
<body>
  <div class="cover" id="capture-root">
    ${bgHtml}
    <div class="scrim"></div>

    <header class="top-bar">
      <div class="top-row">
        <span class="tabular">${escapeHtml(dateParts.coverHeader)}</span>
        <span>데일리 브리핑</span>
      </div>
      <div class="divider-line"></div>
    </header>

    <div class="inner-frame"></div>

    <main class="hero">
      <div class="hero-en">DAILY</div>
      <div class="hero-ko">주요 뉴스와 정보를 한눈에</div>
      <div class="hero-en">BRIEFING</div>
    </main>

    <footer class="bottom-bar">
      <div class="greeting">${escapeHtml(coverAsset?.greeting || '좋은 하루 보내세요!')}</div>
      <div class="divider-line"></div>
    </footer>
  </div>
</body>
</html>`;
}
