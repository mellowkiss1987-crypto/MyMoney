import { fetchJson } from '../../common/http.mjs';

/**
 * Open-Meteo 무료 API 기반 전국 날씨·미세먼지·세계날씨·주간날씨 일괄 수집기 (API 키 불필요)
 * - 13개 국내 주요 도시: 당일 최저/최고 기온, 오전/오후 강수확률, 일출/일몰, 7일 주간 예보
 * - 11개 국내 권역: 실시간 PM10 / PM2.5 기반 미세먼지 등급
 * - 14개 세계 주요 도시: 오늘/내일 2일 예보
 */

// 지도 배치 좌표(map-panel 556x500 기준) 포함 국내 주요 도시
const KR_CITIES = [
  { id: 'seoul', name: '서울', region: '서울', lat: 37.5665, lon: 126.978, mx: 138, my: 118, weeklyRegion: '서울·경기' },
  { id: 'chuncheon', name: '춘천', region: '강원', lat: 37.8813, lon: 127.7298, mx: 204, my: 78 },
  { id: 'gangneung', name: '강릉', region: '강원', lat: 37.7519, lon: 128.8761, mx: 314, my: 106, weeklyRegion: '영동' },
  { id: 'incheon', name: '인천', region: '인천', lat: 37.4563, lon: 126.7052, mx: 96, my: 150 },
  { id: 'cheongju', name: '충주', region: '세종·충북', lat: 36.991, lon: 127.9259, mx: 214, my: 178 },
  { id: 'daejeon', name: '대전', region: '대전·충남', lat: 36.3504, lon: 127.3845, mx: 162, my: 222, weeklyRegion: '충청' },
  { id: 'ulleung', name: '울릉·독도', region: '대구·경북', lat: 37.4844, lon: 130.9057, mx: 444, my: 194 },
  { id: 'daegu', name: '대구', region: '대구·경북', lat: 35.8714, lon: 128.6014, mx: 274, my: 272 },
  { id: 'jeonju', name: '전주', region: '전북', lat: 35.8242, lon: 127.148, mx: 146, my: 292 },
  { id: 'gwangju', name: '광주', region: '전남·광주', lat: 35.1595, lon: 126.8526, mx: 128, my: 344, weeklyRegion: '호남' },
  { id: 'busan', name: '부산', region: '부산·경남', lat: 35.1796, lon: 129.0756, mx: 298, my: 344, weeklyRegion: '영남' },
  { id: 'mokpo', name: '목포', region: '전남·광주', lat: 34.8118, lon: 126.3922, mx: 98, my: 392 },
  { id: 'jeju', name: '제주', region: '제주', lat: 33.4996, lon: 126.5312, mx: 258, my: 454, weeklyRegion: '제주' },
];

const DUST_REGIONS = [
  { label: '서울', lat: 37.5665, lon: 126.978 },
  { label: '인천', lat: 37.4563, lon: 126.7052 },
  { label: '경기', lat: 37.2636, lon: 127.0286 },
  { label: '강원', lat: 37.8813, lon: 127.7298 },
  { label: '대전·충남', lat: 36.3504, lon: 127.3845 },
  { label: '세종·충북', lat: 36.6424, lon: 127.489 },
  { label: '전북', lat: 35.8242, lon: 127.148 },
  { label: '전남·광주', lat: 35.1595, lon: 126.8526 },
  { label: '대구·경북', lat: 35.8714, lon: 128.6014 },
  { label: '부산·경남', lat: 35.1796, lon: 129.0756 },
  { label: '제주', lat: 33.4996, lon: 126.5312 },
];

const WORLD_CITIES = [
  { name: '뉴욕', lat: 40.7128, lon: -74.006 },
  { name: 'LA', lat: 34.0522, lon: -118.2437 },
  { name: '베이징', lat: 39.9042, lon: 116.4074 },
  { name: '도쿄', lat: 35.6762, lon: 139.6503 },
  { name: '홍콩', lat: 22.3193, lon: 114.1694 },
  { name: '방콕', lat: 13.7563, lon: 100.5018 },
  { name: '모스크바', lat: 55.7558, lon: 37.6173 },
  { name: '런던', lat: 51.5072, lon: -0.1276 },
  { name: '파리', lat: 48.8566, lon: 2.3522 },
  { name: '로마', lat: 41.9028, lon: 12.4964 },
  { name: '카이로', lat: 30.0444, lon: 31.2357 },
  { name: '시드니', lat: -33.8688, lon: 151.2093 },
  { name: '싱가포르', lat: 1.3521, lon: 103.8198 },
  { name: '토론토', lat: 43.6532, lon: -79.3832 },
];

const DAY_NAMES_KO = ['일', '월', '화', '수', '목', '금', '토'];

export function mapWmoCode(code) {
  const c = Number(code ?? 0);
  if (c === 0) return { key: 'clear', label: '맑음' };
  if (c === 1 || c === 2) return { key: 'partly', label: '구름 조금' };
  if (c === 3) return { key: 'cloudy', label: '흐림' };
  if (c === 45 || c === 48) return { key: 'cloudy', label: '안개·흐림' };
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67].includes(c)) return { key: 'rain', label: '흐리고 비' };
  if ([71, 73, 75, 77, 85, 86].includes(c)) return { key: 'snow', label: '눈' };
  if ([80, 81, 82].includes(c)) return { key: 'shower', label: '소나기' };
  if ([95, 96, 99].includes(c)) return { key: 'rain', label: '뇌우·비' };
  return { key: 'partly', label: '구름 많음' };
}

export function classifyDust(pm10, pm25) {
  // 한국 환경부 기준 (PM10 / PM2.5 중 더 나쁜 등급 채택)
  const rank10 =
    pm10 == null ? 1 : pm10 <= 30 ? 0 : pm10 <= 80 ? 1 : pm10 <= 120 ? 2 : pm10 <= 150 ? 3 : 4;
  const rank25 =
    pm25 == null ? 1 : pm25 <= 15 ? 0 : pm25 <= 35 ? 1 : pm25 <= 55 ? 2 : pm25 <= 75 ? 3 : 4;
  const rank = Math.max(rank10, rank25);
  const table = [
    { key: 'good', label: '좋음', color: '#4FB8F0' },
    { key: 'normal', label: '보통', color: '#64C77B' },
    { key: 'slight', label: '한때 나쁨', color: '#F4B63B' },
    { key: 'bad', label: '나쁨', color: '#F07834' },
    { key: 'very_bad', label: '매우 나쁨', color: '#E03E3E' },
  ];
  return table[rank] || table[1];
}

function formatIsoToDayLabel(isoDateStr) {
  const [y, m, d] = isoDateStr.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${d}(${DAY_NAMES_KO[dow]})`;
}

function extractTimeHHMM(isoDateTime = '') {
  const m = String(isoDateTime).match(/T(\d{2}:\d{2})/);
  return m ? m[1] : '-';
}

function buildNationalSummary(cities, dateParts) {
  const mins = cities.map((c) => c.minTemp).filter(Number.isFinite);
  const maxs = cities.map((c) => c.maxTemp).filter(Number.isFinite);
  const minAll = mins.length ? Math.min(...mins) : 0;
  const maxAll = maxs.length ? Math.max(...maxs) : 10;

  const rainCities = cities.filter((c) => ['rain', 'shower'].includes(c.weather.key)).length;
  const snowCities = cities.filter((c) => c.weather.key === 'snow').length;
  const clearCities = cities.filter((c) => ['clear', 'partly'].includes(c.weather.key)).length;

  let skySentence;
  if (snowCities >= 3) {
    skySentence = `${dateParts.day}일은 전국 곳곳에 눈 또는 비가 내리며 쌀쌀하겠습니다.`;
  } else if (rainCities >= 4) {
    skySentence = `${dateParts.day}일은 전국이 대체로 흐리고 곳곳에 비가 내리겠습니다.`;
  } else if (rainCities >= 1) {
    skySentence = `${dateParts.day}일은 전국에 구름이 많겠으며 일부 지역에 비 소식이 있겠습니다.`;
  } else if (clearCities >= 8) {
    skySentence = `${dateParts.day}일은 전국이 대체로 맑거나 가끔 구름 많겠습니다.`;
  } else {
    skySentence = `${dateParts.day}일은 전국이 대체로 흐리거나 구름 많은 날씨를 보이겠습니다.`;
  }

  return `${skySentence} 아침 최저기온은 ${minAll}~${Math.max(...mins)}도, 낮 최고기온은 ${Math.min(...maxs)}~${maxAll}도.`;
}

export async function collectWeatherAndAir(dateParts) {
  const krLats = KR_CITIES.map((c) => c.lat).join(',');
  const krLons = KR_CITIES.map((c) => c.lon).join(',');
  const dustLats = DUST_REGIONS.map((c) => c.lat).join(',');
  const dustLons = DUST_REGIONS.map((c) => c.lon).join(',');
  const worldLats = WORLD_CITIES.map((c) => c.lat).join(',');
  const worldLons = WORLD_CITIES.map((c) => c.lon).join(',');

  const krWeatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${krLats}&longitude=${krLons}` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,wind_speed_10m_max` +
    `&hourly=precipitation_probability` +
    `&timezone=Asia%2FSeoul&forecast_days=7`;

  const krAirUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${dustLats}&longitude=${dustLons}` +
    `&current=pm10,pm2_5&timezone=Asia%2FSeoul`;

  const worldWeatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${worldLats}&longitude=${worldLons}` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&timezone=auto&forecast_days=2`;

  const [krRes, airRes, worldRes] = await Promise.all([
    fetchJson(krWeatherUrl, {}, 15000),
    fetchJson(krAirUrl, {}, 15000),
    fetchJson(worldWeatherUrl, {}, 15000),
  ]);

  const krList = Array.isArray(krRes) ? krRes : [krRes];
  const airList = Array.isArray(airRes) ? airRes : [airRes];
  const worldList = Array.isArray(worldRes) ? worldRes : [worldRes];

  // 1. 국내 13개 도시 당일 예보
  const cities = KR_CITIES.map((city, idx) => {
    const item = krList[idx] || {};
    const d = item.daily || {};
    const hourlyPrecip = item.hourly?.precipitation_probability || [];
    const amSlice = hourlyPrecip.slice(0, 12).filter(Number.isFinite);
    const pmSlice = hourlyPrecip.slice(12, 24).filter(Number.isFinite);
    const fallbackProb = Math.round(d.precipitation_probability_max?.[0] ?? 0);
    const amProb = amSlice.length ? Math.round(Math.max(...amSlice) / 10) * 10 : fallbackProb;
    const pmProb = pmSlice.length ? Math.round(Math.max(...pmSlice) / 10) * 10 : fallbackProb;

    const weather = mapWmoCode(d.weather_code?.[0]);
    return {
      ...city,
      minTemp: Math.round(d.temperature_2m_min?.[0] ?? 0),
      maxTemp: Math.round(d.temperature_2m_max?.[0] ?? 0),
      amProb,
      pmProb,
      windMax: Number(d.wind_speed_10m_max?.[0] ?? 0),
      sunrise: extractTimeHHMM(d.sunrise?.[0]),
      sunset: extractTimeHHMM(d.sunset?.[0]),
      weather,
      daily: d,
    };
  });

  // 서울 기준 일출·일몰
  const seoul = cities.find((c) => c.id === 'seoul') || cities[0];

  // 2. 권역별 미세먼지 11곳
  const dustRegions = DUST_REGIONS.map((reg, idx) => {
    const cur = airList[idx]?.current || {};
    const pm10 = cur.pm10 != null ? Math.round(cur.pm10) : null;
    const pm25 = cur.pm2_5 != null ? Math.round(cur.pm2_5) : null;
    return {
      label: reg.label,
      pm10,
      pm25,
      grade: classifyDust(pm10, pm25),
    };
  });

  // 3. 지역별 주간 날씨 (내일부터 6일간)
  const weeklyDates = (seoul.daily?.time || []).slice(1, 7);
  const weeklyHeaders = weeklyDates.map(formatIsoToDayLabel);
  const weeklyRegions = cities
    .filter((c) => Boolean(c.weeklyRegion))
    .map((c) => {
      const days = weeklyDates.map((_, i) => {
        const dIdx = i + 1;
        return {
          minTemp: Math.round(c.daily?.temperature_2m_min?.[dIdx] ?? 0),
          maxTemp: Math.round(c.daily?.temperature_2m_max?.[dIdx] ?? 0),
          weather: mapWmoCode(c.daily?.weather_code?.[dIdx]),
        };
      });
      return {
        region: c.weeklyRegion,
        days,
      };
    });

  // 4. 세계 주요 도시 2일 날씨
  const worldDayHeaders = (seoul.daily?.time || []).slice(0, 2).map(formatIsoToDayLabel);
  const worldCities = WORLD_CITIES.map((wc, idx) => {
    const d = worldList[idx]?.daily || {};
    return {
      name: wc.name,
      day1: {
        weather: mapWmoCode(d.weather_code?.[0]).label,
        minTemp: Math.round(d.temperature_2m_min?.[0] ?? 0),
        maxTemp: Math.round(d.temperature_2m_max?.[0] ?? 0),
      },
      day2: {
        weather: mapWmoCode(d.weather_code?.[1]).label,
        minTemp: Math.round(d.temperature_2m_min?.[1] ?? 0),
        maxTemp: Math.round(d.temperature_2m_max?.[1] ?? 0),
      },
    };
  });

  // 오늘 지도에 등장한 날씨 아이콘 범례 추출
  const legendMap = new Map();
  for (const c of cities) {
    if (!legendMap.has(c.weather.key)) {
      legendMap.set(c.weather.key, c.weather.label);
    }
  }
  const activeLegends = [...legendMap.entries()].map(([key, label]) => ({ key, label }));

  return {
    collectedAt: new Date().toISOString(),
    summary: buildNationalSummary(cities, dateParts),
    sunrise: seoul.sunrise,
    sunset: seoul.sunset,
    seoulWindMax: seoul.windMax,
    activeLegends,
    cities,
    dustRegions,
    weeklyHeaders,
    weeklyRegions,
    worldDayHeaders,
    worldCities,
  };
}
