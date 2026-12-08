/**
 * '꽃길만 걷자' UI/UX 디자인 아틀라스 v1.2 기반 브랜드 디자인 토큰 & 5대 시맨틱 색상 엔진
 *
 * [01. 브랜드 컬러 팔레트]
 * - 배경 크림 (Warm Cream)       : #FAF8F4
 * - 포인트 핑크 (Blossom Pink)   : #F5C2C2
 * - 포인트 하늘 (Pastel Sky Blue): #BBDCEF
 * - 포인트 연노랑 (Butter Gold)  : #F7E0B2
 * - 본문 브라운 (Dark Coffee)    : #2F241F
 *
 * [02. 5대 시맨틱 상태별 색상 규칙]
 * 1) 하락 (fall)     : 로즈 배경 (#FDEEEF) + 선명한 레드 (#C43641 / 막대 #D94854)
 * 2) 상승 (rise)     : 스카이 배경 (#EBF5FC) + 선명한 블루 (#20639B / 막대 #2F7BBF)
 * 3) 긍정 (positive) : 민트 배경 (#ECF7EE) + 차분한 그린 (#2E6B3E / 막대 #4F9A62)
 * 4) 부정 (negative) : 라벤더 배경 (#F3EEF9) + 차분한 퍼플 (#62438F / 막대 #7D5BA6)
 * 5) 중립 (neutral)  : 버터 배경 (#FDF6E2) + 차분한 브라운/머스타드 (#7A5714 / 막대 #D9A648)
 */

export const BRAND = {
  blogName: '꽃길만 걷자',
  tagline: '경제·재테크 브리핑',
  tracks: {
    daily: {
      title: '꽃길 모닝 브리핑',
      label: '꽃길 모닝 브리핑',
    },
    weekly: {
      title: '꽃길 주간 리포트',
      label: '꽃길 주간 리포트',
    },
    monthly: {
      title: '꽃길 월간 인사이트',
      label: '꽃길 월간 인사이트',
    },
  },
  colors: {
    cream: '#FAF8F4',
    pink: '#F5C2C2',
    pinkSoft: '#FBE8E8',
    pinkBorder: '#E5AAAA',
    sky: '#BBDCEF',
    skySoft: '#EBF5FC',
    skyBorder: '#9AC4DE',
    gold: '#F7E0B2',
    goldSoft: '#FDF6E2',
    goldBorder: '#E2C58A',
    coffee: '#2F241F',
    coffeeSub: '#5A4D46',
    muted: '#7B6E66',
    cardBorder: '#E7DFD3',
  },
};

export const SEMANTIC_TONES = {
  fall: {
    key: 'fall',
    label: '하락',
    shortLabel: '하락',
    arrow: '▼',
    bg: '#FDEEEF',
    badgeBg: '#F8D4D8',
    border: '#E9AAB2',
    text: '#C43641',
    solid: '#D94854',
  },
  rise: {
    key: 'rise',
    label: '상승',
    shortLabel: '상승',
    arrow: '▲',
    bg: '#EBF5FC',
    badgeBg: '#CCE5F6',
    border: '#9DC7E3',
    text: '#20639B',
    solid: '#2F7BBF',
  },
  positive: {
    key: 'positive',
    label: '호재',
    shortLabel: '긍정',
    arrow: '●',
    bg: '#ECF7EE',
    badgeBg: '#CEE9D3',
    border: '#9FCDA9',
    text: '#2E6B3E',
    solid: '#4F9A62',
  },
  negative: {
    key: 'negative',
    label: '우려',
    shortLabel: '부정',
    arrow: '●',
    bg: '#F3EEF9',
    badgeBg: '#DFD3F0',
    border: '#C1ACDD',
    text: '#62438F',
    solid: '#7D5BA6',
  },
  neutral: {
    key: 'neutral',
    label: '이슈',
    shortLabel: '중립',
    arrow: '─',
    bg: '#FDF6E2',
    badgeBg: '#F7E0B2',
    border: '#E3C78A',
    text: '#7A5714',
    solid: '#D9A648',
  },
};

const FALL_KW = [
  '하락', '급락', '약세', '감소', '폭락', '후퇴', '최저', '휘청', '뚝', '내린',
  '내려', '떨어', '줄자', '축소', '하회', '반토막', '↓', '▼',
];
const RISE_KW = [
  '상승', '급등', '강세', '반등', '돌파', '신고가', '최고', '급증', '오른',
  '올랐', '올라', '강보합', '↑', '▲', '전고점', '두 배', '2배',
];
const POSITIVE_KW = [
  '호재', '흑자', '개선', '성장', '확대', '수출 호조', '호황', '지원', '확보',
  '매력', '수혜', '투자개시', '개통', '설치', '협력', '면책', '기회', '도전',
  '역대 최대', '상장', '신설', '완화',
];
const NEGATIVE_KW = [
  '우려', '리스크', '압박', '둔화', '적자', '위기', '충격', '경고', '비상',
  '악화', '불안', '진통', '부담', '갈등', '반발', '위축', '제동', '불발',
  '무산', '전월세난', '관망세', '이중 부담', '역전',
];

/**
 * 5대 시맨틱 색상 자동 판별 헬퍼
 * - 1순위: 명시적 수치(value) 부호 (< 0 하락 레드 / > 0 상승 블루 / === 0 중립 옐로우)
 * - 2순위: 텍스트 내 명시적 등락 기호(-X%, +X%, ▼, ▲) 및 하락/상승 키워드
 * - 3순위: 긍정(호재·흑자·성장) / 부정(우려·리스크·부담) 키워드
 * - 4순위: 중립(보합·관망·발표·이슈)
 */
export function getSemanticTone({ value = null, text = '' } = {}) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (value < -0.0049) return SEMANTIC_TONES.fall;
    if (value > 0.0049) return SEMANTIC_TONES.rise;
    return SEMANTIC_TONES.neutral;
  }

  const str = String(text || '');
  if (!str.trim()) return SEMANTIC_TONES.neutral;

  // 명시적 등락 수치 패턴 검사
  const hasNegSign = /(?:▼|-\s*\d+(?:\.\d+)?\s*%)/.test(str);
  const hasPosSign = /(?:▲|\+\s*\d+(?:\.\d+)?\s*%)/.test(str);
  if (hasNegSign && !hasPosSign) return SEMANTIC_TONES.fall;
  if (hasPosSign && !hasNegSign) return SEMANTIC_TONES.rise;

  const countMatches = (list) =>
    list.reduce((acc, kw) => acc + (str.includes(kw) ? 1 : 0), 0);

  const fallScore = countMatches(FALL_KW);
  const riseScore = countMatches(RISE_KW);
  const posScore = countMatches(POSITIVE_KW);
  const negScore = countMatches(NEGATIVE_KW);

  // 하락/상승 방향성이 명확하면 최우선
  if (fallScore > 0 || riseScore > 0) {
    if (fallScore > riseScore) return SEMANTIC_TONES.fall;
    if (riseScore > fallScore) return SEMANTIC_TONES.rise;
    // 동점이면 먼저 등장한 방향 우선
    const firstFall = Math.min(
      ...FALL_KW.map((k) => (str.includes(k) ? str.indexOf(k) : Infinity))
    );
    const firstRise = Math.min(
      ...RISE_KW.map((k) => (str.includes(k) ? str.indexOf(k) : Infinity))
    );
    return firstFall <= firstRise ? SEMANTIC_TONES.fall : SEMANTIC_TONES.rise;
  }

  // 긍정 vs 부정 (부정·우려 신호가 동점이면 리스크 안내 우선)
  if (negScore > 0 || posScore > 0) {
    if (negScore >= posScore) return SEMANTIC_TONES.negative;
    return SEMANTIC_TONES.positive;
  }

  return SEMANTIC_TONES.neutral;
}

/**
 * 아틀라스 감성의 꽃잎 엠블럼 SVG
 */
export function getBrandLogoSvg(size = 36) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="20" cy="20" r="18.5" fill="#FAF8F4" stroke="#E5BABA" stroke-width="1.8"/>
    <circle cx="20" cy="11.8" r="4.4" fill="#F5C2C2"/>
    <circle cx="27.8" cy="17.5" r="4.4" fill="#F5C2C2"/>
    <circle cx="24.8" cy="26.5" r="4.4" fill="#F5C2C2"/>
    <circle cx="15.2" cy="26.5" r="4.4" fill="#F5C2C2"/>
    <circle cx="12.2" cy="17.5" r="4.4" fill="#F5C2C2"/>
    <circle cx="20" cy="19.6" r="4.6" fill="#F7E0B2"/>
    <path d="M13 32 Q20 28.5 27 32" stroke="#85B88E" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;
}

/**
 * 아틀라스 상단 핑크 꽃잎 리본 헤더 HTML
 */
export function renderAtlasHeaderHtml({ trackTitle, mainTitle, subtitle, dateLabel, extraPill = '' }) {
  return `
    <header class="atlas-header">
      <div class="atlas-header-top">
        <div class="atlas-brand-chip">
          ${getBrandLogoSvg(28)}
          <span>${escapeHtml(BRAND.blogName)} · ${escapeHtml(trackTitle)}</span>
        </div>
        <div class="atlas-date-wrap">
          <span class="atlas-date-pill tabular">${escapeHtml(dateLabel)}</span>
          ${extraPill ? `<span class="atlas-extra-pill">${escapeHtml(extraPill)}</span>` : ''}
        </div>
      </div>
      <div class="atlas-ribbon-row">
        <svg class="leaf-deco" width="44" height="36" viewBox="0 0 44 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M40 28 C28 24 18 16 10 8" stroke="#7AA882" stroke-width="2" stroke-linecap="round"/>
          <ellipse cx="18" cy="12" rx="7" ry="3.5" transform="rotate(-25 18 12)" fill="#C6E2C4" stroke="#7AA882" stroke-width="1.3"/>
          <ellipse cx="27" cy="20" rx="7" ry="3.5" transform="rotate(15 27 20)" fill="#C6E2C4" stroke="#7AA882" stroke-width="1.3"/>
          <circle cx="9" cy="23" r="5" fill="#F5C2C2"/><circle cx="9" cy="23" r="2" fill="#F7E0B2"/>
        </svg>
        <div class="atlas-ribbon">
          <h1 class="atlas-main-title">${escapeHtml(mainTitle)}</h1>
        </div>
        <svg class="leaf-deco" width="44" height="36" viewBox="0 0 44 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="transform:scaleX(-1);">
          <path d="M40 28 C28 24 18 16 10 8" stroke="#7AA882" stroke-width="2" stroke-linecap="round"/>
          <ellipse cx="18" cy="12" rx="7" ry="3.5" transform="rotate(-25 18 12)" fill="#C6E2C4" stroke="#7AA882" stroke-width="1.3"/>
          <ellipse cx="27" cy="20" rx="7" ry="3.5" transform="rotate(15 27 20)" fill="#C6E2C4" stroke="#7AA882" stroke-width="1.3"/>
          <circle cx="9" cy="23" r="5" fill="#F5C2C2"/><circle cx="9" cy="23" r="2" fill="#F7E0B2"/>
        </svg>
      </div>
      ${subtitle ? `<p class="atlas-subtitle">${escapeHtml(subtitle)}</p>` : ''}
    </header>
  `;
}

/**
 * 아틀라스 공통 CSS (스토리북 모눈 크림 배경 + 리본 헤더 + 푸터)
 */
export function getBaseCss() {
  return `
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    html, body {
      font-family: 'Noto Sans KR', 'Noto Sans CJK KR', 'Malgun Gothic', 'Apple SD Gothic Neo', -apple-system, BlinkMacSystemFont, sans-serif;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      text-rendering: optimizeLegibility;
      color: #2F241F;
      background-color: #FAF8F4;
    }
    .atlas-bg {
      background-color: #FAF8F4;
      background-image:
        linear-gradient(to right, rgba(226, 217, 202, 0.36) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(226, 217, 202, 0.36) 1px, transparent 1px);
      background-size: 36px 36px;
    }
    .tabular {
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.02em;
    }
    .atlas-header {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .atlas-header-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .atlas-brand-chip {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      background: #FFFFFF;
      border: 1.6px solid #E7DFD3;
      border-radius: 999px;
      padding: 6px 16px 6px 8px;
      font-size: 15.5px;
      font-weight: 800;
      color: #2F241F;
      box-shadow: 0 2px 6px rgba(47, 36, 31, 0.04);
    }
    .atlas-date-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .atlas-date-pill {
      background: #FFFFFF;
      border: 1.8px solid #E5BABA;
      color: #2F241F;
      font-size: 16.5px;
      font-weight: 800;
      padding: 6px 16px;
      border-radius: 999px;
    }
    .atlas-extra-pill {
      background: #BBDCEF;
      border: 1.5px solid #9AC4DE;
      color: #204E73;
      font-size: 14px;
      font-weight: 800;
      padding: 6px 14px;
      border-radius: 999px;
    }
    .atlas-ribbon-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
    }
    .atlas-ribbon {
      background: linear-gradient(180deg, #FBE6E6 0%, #F5C2C2 100%);
      border: 2px solid #DFA9A9;
      border-radius: 18px;
      padding: 13px 34px;
      box-shadow: 0 5px 14px rgba(196, 120, 120, 0.16);
      text-align: center;
    }
    .atlas-main-title {
      font-size: 32px;
      font-weight: 900;
      color: #2F241F;
      letter-spacing: -0.04em;
      line-height: 1.18;
    }
    .atlas-subtitle {
      text-align: center;
      font-size: 16px;
      font-weight: 600;
      color: #5A4D46;
      letter-spacing: -0.02em;
    }
    .atlas-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 18px;
      background: #F4EFE6;
      border: 1.5px solid #E6DDD0;
      border-radius: 12px;
      font-size: 14.5px;
      font-weight: 700;
      color: #5A4D46;
    }
    .atlas-footer-brand {
      color: #2F241F;
      font-weight: 900;
    }
  `;
}

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
