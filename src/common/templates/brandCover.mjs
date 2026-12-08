import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRAND, escapeHtml, getBaseCss, getBrandLogoSvg } from './baseStyles.mjs';

/**
 * '꽃길만 걷자' 전용 통일 커버 템플릿 (1080×1080)
 * - 1순위: references/cover_daily.png, cover_weekly.png, cover_monthly.png 원본 일러스트를
 *          그대로 배경으로 사용하고, 이미지가 가려지지 않는 우측 상단 빈 여백에
 *          최소한의 날짜/주차/월 배지만 조화로운 톤으로 배치
 * - 2순위(폴백): 해당 파일이 없을 경우 브랜드 딥 포레스트 그린 SVG 커버 렌더링
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

const CUSTOM_COVER_FILES = {
  daily: 'cover_daily.png',
  weekly: 'cover_weekly.png',
  monthly: 'cover_monthly.png',
};

const TRACK_BADGE_STYLES = {
  daily: {
    prefix: 'DAILY',
    dotColor: '#E88B84',
    borderColor: '#DCA094',
  },
  weekly: {
    prefix: 'WEEKLY',
    dotColor: '#D4A34A',
    borderColor: '#D8B470',
  },
  monthly: {
    prefix: 'MONTHLY',
    dotColor: '#6AA382',
    borderColor: '#8FB79E',
  },
};

function loadCustomCoverDataUri(track) {
  const fileName = CUSTOM_COVER_FILES[track];
  if (!fileName) return null;
  const fullPath = path.join(ROOT_DIR, 'references', fileName);
  if (!fs.existsSync(fullPath)) return null;
  const ext = path.extname(fileName).toLowerCase().replace('.', '');
  const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
  const b64 = fs.readFileSync(fullPath).toString('base64');
  return `data:${mime};base64,${b64}`;
}

function renderCustomImageCoverHtml({ track, dateLabel, imageDataUri }) {
  const st = TRACK_BADGE_STYLES[track] || TRACK_BADGE_STYLES.daily;

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>꽃길만 걷자 커버 (${escapeHtml(track)})</title>
  <style>
    ${getBaseCss()}
    body {
      width: 1080px;
      height: 1080px;
      overflow: hidden;
      background: #fdf9f3;
    }
    .cover {
      position: relative;
      width: 1080px;
      height: 1080px;
      overflow: hidden;
    }
    .cover-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    /* 일러스트를 가리지 않는 우측 상단 여백용 미니멀 날짜 배지 */
    .date-badge {
      position: absolute;
      top: 28px;
      right: 30px;
      z-index: 3;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      background: rgba(255, 250, 242, 0.93);
      border: 2.5px solid ${st.borderColor};
      border-radius: 999px;
      padding: 10px 22px 11px 18px;
      box-shadow: 0 6px 18px rgba(84, 57, 49, 0.14);
      backdrop-filter: blur(4px);
    }
    .badge-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: ${st.dotColor};
      flex-shrink: 0;
    }
    .badge-text {
      font-size: 24px;
      font-weight: 800;
      color: #543931;
      letter-spacing: -0.02em;
      line-height: 1;
    }
  </style>
</head>
<body>
  <div class="cover" id="capture-root">
    <img class="cover-img" src="${imageDataUri}" alt="" />
    <div class="date-badge">
      <span class="badge-dot"></span>
      <span class="badge-text tabular">${escapeHtml(dateLabel)}</span>
    </div>
  </div>
</body>
</html>`;
}

const TRACK_THEMES = {
  daily: {
    trackName: '꽃길 모닝 브리핑',
    enTag: 'DAILY ECONOMY BRIEFING',
    bgGrad: 'linear-gradient(145deg, #143628 0%, #1F4E3A 48%, #2B674C 100%)',
    accent: '#E06D53',
    gold: '#F3D58D',
    heroTop: '꽃길 모닝',
    heroMain: '경제 브리핑',
    subLine: '오늘의 시장 지표 · 핵심 뉴스 10선 · 날씨 · 운세',
    pillText: '매일 아침 7시 발행',
  },
  weekly: {
    trackName: '꽃길 주간 리포트',
    enTag: 'WEEKLY MARKET REPORT',
    bgGrad: 'linear-gradient(145deg, #123329 0%, #1C4D40 48%, #266454 100%)',
    accent: '#D4A34A',
    gold: '#F6E0A8',
    heroTop: '꽃길 주간',
    heroMain: '증시·부동산 리포트',
    subLine: '반도체·빅테크 5일 등락률 · 핵심 산업 이슈 · 전문가 시선',
    pillText: '매주 일요일 정기 발행',
  },
  monthly: {
    trackName: '꽃길 월간 인사이트',
    enTag: 'MONTHLY MACRO INSIGHT',
    bgGrad: 'linear-gradient(145deg, #102B22 0%, #1A4033 50%, #275845 100%)',
    accent: '#D97B59',
    gold: '#ECC978',
    heroTop: '꽃길 월간',
    heroMain: '거시·정책 인사이트',
    subLine: '주요국 GDP 비교 · 12대 자산 수익률 · 고용·물가 · 대형 정책',
    pillText: '매월 1일 심층 발행',
  },
};

export function renderBrandCoverHtml({
  track = 'daily',
  dateLabel,
  periodBadge,
  greeting,
  highlights = [],
  bgPhotoDataUri = null,
}) {
  // 1순위: references/cover_{daily|weekly|monthly}.png 전용 커버 이미지 사용
  const customCoverUri = loadCustomCoverDataUri(track);
  if (customCoverUri) {
    return renderCustomImageCoverHtml({
      track,
      dateLabel,
      imageDataUri: customCoverUri,
    });
  }

  // 2순위(폴백): SVG 브랜드 커버
  const th = TRACK_THEMES[track] || TRACK_THEMES.daily;
  const chipsHtml = highlights
    .slice(0, 3)
    .map((h) => `<span class="hl-chip">${escapeHtml(h)}</span>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(th.trackName)} 커버</title>
  <style>
    ${getBaseCss()}
    body { width: 1080px; height: 1080px; overflow: hidden; background: #143628; }
    .cover {
      position: relative; width: 1080px; height: 1080px; background: ${th.bgGrad};
      color: #ffffff; overflow: hidden; display: flex; flex-direction: column;
      justify-content: space-between; padding: 64px 70px 60px;
    }
    .bg-photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.22; }
    .inner-border { position: absolute; inset: 30px; border: 2px solid rgba(243, 213, 141, 0.34); border-radius: 24px; pointer-events: none; }
    .top-row { position: relative; z-index: 3; display: flex; justify-content: space-between; align-items: center; padding-bottom: 22px; border-bottom: 1.5px solid rgba(243, 213, 141, 0.32); }
    .brand-id { display: flex; align-items: center; gap: 14px; }
    .brand-name { font-size: 30px; font-weight: 900; color: #faf8f4; }
    .brand-sub { font-size: 16px; font-weight: 600; color: ${th.gold}; margin-top: 2px; }
    .date-pill { background: rgba(250, 248, 244, 0.14); border: 1.5px solid rgba(243, 213, 141, 0.52); color: #faf8f4; font-size: 24px; font-weight: 800; padding: 10px 24px; border-radius: 999px; }
    .center-hero { position: relative; z-index: 3; display: flex; flex-direction: column; align-items: flex-start; gap: 20px; padding: 20px 6px; }
    .track-badge { background: ${th.accent}; color: #ffffff; font-size: 23px; font-weight: 900; padding: 10px 26px; border-radius: 999px; }
    .hero-line-1 { font-size: 74px; font-weight: 800; color: rgba(250, 248, 244, 0.92); line-height: 1.08; }
    .hero-line-2 { font-size: 98px; font-weight: 900; color: #ffffff; line-height: 1.06; }
    .hero-sub { font-size: 27px; font-weight: 600; color: rgba(250, 248, 244, 0.88); }
    .chips-row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 10px; }
    .hl-chip { background: rgba(250, 248, 244, 0.13); border: 1px solid rgba(250, 248, 244, 0.28); color: #faf8f4; font-size: 21px; font-weight: 700; padding: 10px 20px; border-radius: 12px; }
    .bottom-row { position: relative; z-index: 3; display: flex; justify-content: space-between; align-items: flex-end; padding-top: 22px; border-top: 1.5px solid rgba(243, 213, 141, 0.32); }
    .greeting { font-size: 32px; font-weight: 800; color: ${th.gold}; }
    .period-note { font-size: 20px; font-weight: 700; color: rgba(250, 248, 244, 0.8); }
  </style>
</head>
<body>
  <div class="cover" id="capture-root">
    ${bgPhotoDataUri ? `<img class="bg-photo" src="${bgPhotoDataUri}" alt="" />` : ''}
    <div class="inner-border"></div>
    <header class="top-row">
      <div class="brand-id">
        ${getBrandLogoSvg(54, th.gold, th.accent)}
        <div>
          <div class="brand-name">${escapeHtml(BRAND.blogName)}</div>
          <div class="brand-sub">${escapeHtml(BRAND.tagline)}</div>
        </div>
      </div>
      <div class="date-pill tabular">${escapeHtml(dateLabel)}</div>
    </header>
    <main class="center-hero">
      <div class="track-badge">${escapeHtml(th.trackName)}</div>
      <div><div class="hero-line-1">${escapeHtml(th.heroTop)}</div><div class="hero-line-2">${escapeHtml(th.heroMain)}</div></div>
      <p class="hero-sub">${escapeHtml(th.subLine)}</p>
      ${chipsHtml ? `<div class="chips-row">${chipsHtml}</div>` : ''}
    </main>
    <footer class="bottom-row">
      <div class="greeting">${escapeHtml(greeting || '오늘도 든든한 경제 꽃길 걸으세요!')}</div>
      <div class="period-note">${escapeHtml(periodBadge || th.pillText)}</div>
    </footer>
  </div>
</body>
</html>`;
}
