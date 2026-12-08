import fs from 'node:fs';
import path from 'node:path';
import { fetchWithTimeout } from '../../common/http.mjs';

/**
 * DAILY BRIEFING 표지 배경 이미지 수집기
 * 1순위: 사용자가 assets/covers/ 폴더에 넣어둔 배경 사진 (날짜 기반 로테이션)
 * 2순위: Wikimedia Commons 무료 고화질 서울 스카이라인·롯데월드타워·한강 사진 (CC 라이선스)
 * 3순위: 네트워크 불가 시 템플릿 내 계절별 고화질 SVG 서울 시티스케이프 자동 렌더링
 */

// Wikimedia Commons 공개 서울 스카이라인/한강/잠실 사진 후보 (1280px 썸네일)
const FREE_SEOUL_COVERS = [
  'https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/Lotte_World_Tower_and_Seokchon_Lake.jpg/1280px-Lotte_World_Tower_and_Seokchon_Lake.jpg',
  'https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/Seoul_skyline_from_N_Seoul_Tower.jpg/1280px-Seoul_skyline_from_N_Seoul_Tower.jpg',
  'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Seoul_Yeouido_skyline.jpg/1280px-Seoul_Yeouido_skyline.jpg',
  'https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Lotte_World_Tower_in_Seoul.jpg/1280px-Lotte_World_Tower_in_Seoul.jpg',
];

const GREETINGS_BY_DOW = [
  '편안한 일요일 보내세요!',
  '즐거운 한 주 보내세요!',
  '활기찬 화요일 보내세요!',
  '오늘도 힘찬 하루 보내세요!',
  '여유로운 목요일 보내세요!',
  '신나는 금요일 보내세요!',
  '행복한 주말 보내세요!',
];

export function getSeasonInfo(month) {
  if (month >= 3 && month <= 5) return { season: 'spring', label: '봄' };
  if (month >= 6 && month <= 8) return { season: 'summer', label: '여름' };
  if (month >= 9 && month <= 11) return { season: 'autumn', label: '가을' };
  return { season: 'winter', label: '겨울' };
}

function loadLocalCoverImage(rootDir, day) {
  const coversDir = path.join(rootDir, 'assets', 'covers');
  if (!fs.existsSync(coversDir)) return null;
  const files = fs
    .readdirSync(coversDir)
    .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
    .sort();
  if (files.length === 0) return null;

  const chosen = files[day % files.length];
  const fullPath = path.join(coversDir, chosen);
  const ext = path.extname(chosen).toLowerCase().replace('.', '');
  const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
  const b64 = fs.readFileSync(fullPath).toString('base64');
  return {
    dataUri: `data:${mime};base64,${b64}`,
    source: `local:${chosen}`,
  };
}

async function fetchRemoteSeoulCover(day) {
  const ordered = [
    ...FREE_SEOUL_COVERS.slice(day % FREE_SEOUL_COVERS.length),
    ...FREE_SEOUL_COVERS.slice(0, day % FREE_SEOUL_COVERS.length),
  ];

  for (const url of ordered) {
    try {
      const res = await fetchWithTimeout(
        url,
        {
          headers: {
            'User-Agent': 'MyMoneyBlogPipeline/1.0 (https://localhost; educational)',
          },
        },
        6000
      );
      const ct = res.headers.get('content-type') || 'image/jpeg';
      if (!ct.startsWith('image/')) continue;
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 15000) continue;
      return {
        dataUri: `data:${ct.split(';')[0]};base64,${Buffer.from(buf).toString('base64')}`,
        source: url,
      };
    } catch {
      // 다음 후보 시도
    }
  }
  return null;
}

export async function collectCoverAsset({ rootDir, dateParts }) {
  const greeting = GREETINGS_BY_DOW[dateParts.dow] || '좋은 하루 보내세요!';
  const seasonInfo = getSeasonInfo(dateParts.month);

  const local = loadLocalCoverImage(rootDir, dateParts.day);
  if (local) {
    return { ...local, greeting, ...seasonInfo };
  }

  const remote = await fetchRemoteSeoulCover(dateParts.day);
  if (remote) {
    return { ...remote, greeting, ...seasonInfo };
  }

  return {
    dataUri: null,
    source: 'svg-seoul-skyline',
    greeting,
    ...seasonInfo,
  };
}
