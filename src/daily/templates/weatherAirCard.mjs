import { BRAND, escapeHtml, getBaseCss, getBrandLogoSvg } from '../../common/templates/baseStyles.mjs';

/**
 * 레퍼런스 KakaoTalk_20261207_090519623_18.jpg 스타일의 '오늘의 날씨 & 미세먼지' 인포그래픽 보드
 * - 민트그린(#55B8A0) 헤더, 당일 전국 날씨 요약
 * - 좌측 정보 패널(해뜸/해짐·범례·11개 권역 미세먼지 이모지 등급) + 우측 대한민국 지도 13개 도시 기온/강수확률
 * - 하단 2열 표(세계 14대 도시 날씨 / 6개 권역 주간 6일 날씨)
 */

function weatherIconSvg(key, size = 28) {
  switch (key) {
    case 'clear':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
        <circle cx="18" cy="18" r="8" fill="#FBBF24" stroke="#EA580C" stroke-width="1.5"/>
        <g stroke="#F59E0B" stroke-width="2.2" stroke-linecap="round">
          <line x1="18" y1="3" x2="18" y2="7"/><line x1="18" y1="29" x2="18" y2="33"/>
          <line x1="3" y1="18" x2="7" y2="18"/><line x1="29" y1="18" x2="33" y2="18"/>
          <line x1="7.4" y1="7.4" x2="10.2" y2="10.2"/><line x1="25.8" y1="25.8" x2="28.6" y2="28.6"/>
          <line x1="28.6" y1="7.4" x2="25.8" y2="10.2"/><line x1="10.2" y1="25.8" x2="7.4" y2="28.6"/>
        </g>
      </svg>`;
    case 'partly':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
        <circle cx="14" cy="13" r="6" fill="#FBBF24" stroke="#EA580C" stroke-width="1.3"/>
        <path d="M12 27H26.5C29.5 27 32 24.7 32 21.8C32 19.1 29.9 16.9 27.2 16.7C26.4 13.4 23.4 11 19.8 11C15.9 11 12.7 13.9 12.2 17.6C9.7 18.1 7.8 20.3 7.8 22.8C7.8 25.1 9.7 27 12 27Z" fill="#94A3B8" stroke="#64748B" stroke-width="1.2"/>
      </svg>`;
    case 'cloudy':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 26H26.5C29.8 26 32.5 23.5 32.5 20.3C32.5 17.4 30.2 15 27.2 14.8C26.3 11.2 23 8.5 19 8.5C14.7 8.5 11.2 11.7 10.6 15.8C7.8 16.3 5.5 18.7 5.5 21.5C5.5 24 7.5 26 10 26Z" fill="#829AB1" stroke="#526D82" stroke-width="1.3"/>
      </svg>`;
    case 'rain':
    case 'shower':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
        <path d="M18 6C10.5 6 5 11.2 4.5 18.5H31.5C31 11.2 25.5 6 18 6Z" fill="#0EA5E9" stroke="#0369A1" stroke-width="1.3"/>
        <path d="M18 18.5V28.5C18 30.5 16.5 31.8 14.8 31.8C13.3 31.8 12.2 30.7 12.2 29.4" fill="none" stroke="#1E40AF" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="18" y1="4" x2="18" y2="6.5" stroke="#0369A1" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    case 'snow':
      return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
        <path d="M9.5 21.5H26.5C29.5 21.5 32 19.2 32 16.3C32 13.7 29.9 11.6 27.2 11.4C26.3 8.2 23.3 6 19.6 6C15.6 6 12.4 8.9 11.9 12.6C9.3 13.1 7.2 15.2 7.2 17.7C7.2 19.8 8.2 21.5 9.5 21.5Z" fill="#94A3B8" stroke="#64748B" stroke-width="1.2"/>
        <circle cx="13" cy="27" r="2.2" fill="#38BDF8"/>
        <circle cx="19" cy="30" r="2.2" fill="#38BDF8"/>
        <circle cx="25" cy="27" r="2.2" fill="#38BDF8"/>
      </svg>`;
    default:
      return weatherIconSvg('partly', size);
  }
}

function dustFaceSvg(gradeKey, color, size = 22) {
  let mouth;
  if (gradeKey === 'good') {
    mouth = `<path d="M7.5 13.5Q11 17 14.5 13.5" fill="none" stroke="#1E3A5F" stroke-width="1.6" stroke-linecap="round"/>`;
  } else if (gradeKey === 'normal') {
    mouth = `<line x1="8" y1="14.5" x2="14" y2="14.5" stroke="#1B4332" stroke-width="1.6" stroke-linecap="round"/>`;
  } else if (gradeKey === 'slight') {
    mouth = `<path d="M8 15Q11 13.2 14 15" fill="none" stroke="#78350F" stroke-width="1.6" stroke-linecap="round"/>`;
  } else {
    mouth = `<path d="M7.5 16Q11 12.2 14.5 16" fill="none" stroke="#450A0A" stroke-width="1.7" stroke-linecap="round"/>`;
  }

  return `<svg width="${size}" height="${size}" viewBox="0 0 22 22" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="11" r="10" fill="${color}"/>
    <circle cx="7.6" cy="9.2" r="1.25" fill="#1F2937"/>
    <circle cx="14.4" cy="9.2" r="1.25" fill="#1F2937"/>
    ${mouth}
  </svg>`;
}

const DUST_LEGEND_ITEMS = [
  { key: 'good', label: '좋음', color: '#4FB8F0' },
  { key: 'normal', label: '보통', color: '#64C77B' },
  { key: 'slight', label: '한때 나쁨', color: '#F4B63B' },
  { key: 'bad', label: '나쁨', color: '#F07834' },
  { key: 'very_bad', label: '매우 나쁨', color: '#E03E3E' },
];

export function renderWeatherAirHtml({ dateParts, weatherData }) {
  const legendHtml = (weatherData.activeLegends || [])
    .slice(0, 4)
    .map(
      (lg) => `
        <div class="legend-row">
          ${weatherIconSvg(lg.key, 24)}
          <span>${escapeHtml(lg.label)}</span>
        </div>
      `
    )
    .join('');

  const dustLegendHtml = DUST_LEGEND_ITEMS.map(
    (d) => `
      <div class="dust-legend-row">
        ${dustFaceSvg(d.key, d.color, 21)}
        <span>${escapeHtml(d.label)}</span>
      </div>
    `
  ).join('');

  const dustRegionHtml = (weatherData.dustRegions || [])
    .map(
      (r) => `
        <div class="dust-region-row">
          <span class="dr-name">${escapeHtml(r.label)}</span>
          <span class="dr-icon">${dustFaceSvg(r.grade.key, r.grade.color, 21)}</span>
        </div>
      `
    )
    .join('');

  const cityMarkersHtml = (weatherData.cities || [])
    .map((c) => {
      // 울릉·독도·목포·인천 등은 라벨 정렬 방향 조정
      const isRightStack = c.id === 'ulleung';
      return `
        <div class="city-pin ${isRightStack ? 'pin-stack' : ''}" style="left: ${c.mx}px; top: ${c.my}px;">
          <div class="pin-icon">${weatherIconSvg(c.weather.key, 26)}</div>
          <div class="pin-text">
            <span class="pin-name">${escapeHtml(c.name)}</span>
            <span class="pin-temp tabular">${c.minTemp}~${c.maxTemp}</span>
            <span class="pin-prob tabular">(${c.amProb}/${c.pmProb})</span>
          </div>
        </div>
      `;
    })
    .join('');

  const worldRowsHtml = (weatherData.worldCities || [])
    .map(
      (wc) => `
        <tr>
          <td class="w-city">${escapeHtml(wc.name)}</td>
          <td class="w-sky">${escapeHtml(wc.day1.weather)}</td>
          <td class="w-tmp tabular">${wc.day1.minTemp}~${wc.day1.maxTemp}</td>
          <td class="w-sky">${escapeHtml(wc.day2.weather)}</td>
          <td class="w-tmp tabular">${wc.day2.minTemp}~${wc.day2.maxTemp}</td>
        </tr>
      `
    )
    .join('');

  const weeklyHeadersHtml = (weatherData.weeklyHeaders || [])
    .map((h) => `<th>${escapeHtml(h)}</th>`)
    .join('');

  const weeklyRowsHtml = (weatherData.weeklyRegions || [])
    .map(
      (wr) => `
        <tr>
          <td class="wk-reg">${escapeHtml(wr.region)}</td>
          ${wr.days
            .map(
              (d) => `
                <td class="wk-cell">
                  <div class="wk-inner">
                    ${weatherIconSvg(d.weather.key, 24)}
                    <span class="wk-tmp tabular">${d.minTemp}/${d.maxTemp}</span>
                  </div>
                </td>
              `
            )
            .join('')}
        </tr>
      `
    )
    .join('');

  // 주요 권역 PM10 / PM2.5 수치 미니 요약표 (4개 핵심 도시)
  const pmSummaryTargets = ['서울', '대전·충남', '전남·광주', '부산·경남'];
  const pmRowsHtml = (weatherData.dustRegions || [])
    .filter((r) => pmSummaryTargets.includes(r.label))
    .map(
      (r) => `
        <tr>
          <td class="pm-name">${escapeHtml(r.label)}</td>
          <td class="tabular">${r.pm10 ?? '-'} ㎍/㎥</td>
          <td class="tabular">${r.pm25 ?? '-'} ㎍/㎥</td>
          <td><span class="pm-pill" style="background: ${r.grade.color};">${escapeHtml(r.grade.label)}</span></td>
        </tr>
      `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>오늘의 날씨 &amp; 미세먼지</title>
  <style>
    ${getBaseCss()}
    body {
      width: 920px;
      background: #faf8f4;
      color: #2f241f;
    }
    .sheet {
      width: 920px;
      background-color: #faf8f4;
      background-image:
        linear-gradient(to right, rgba(226, 217, 202, 0.36) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(226, 217, 202, 0.36) 1px, transparent 1px);
      background-size: 36px 36px;
      padding: 18px 20px 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    /* 1. 아틀라스 핑크·하늘 파스텔 상단 바 */
    .mint-header {
      background: linear-gradient(90deg, #fbe6e6 0%, #f7e0b2 52%, #bbdcef 100%);
      border: 2px solid #e5c9c9;
      color: #2f241f;
      font-size: 23px;
      font-weight: 900;
      padding: 12px 18px;
      border-radius: 16px;
      letter-spacing: -0.02em;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .header-brand {
      font-size: 14.5px;
      font-weight: 800;
      color: #5a4d46;
    }

    /* 2. 날짜 & 전국 요약 */
    .summary-row {
      display: grid;
      grid-template-columns: 165px 1fr;
      align-items: center;
      gap: 16px;
      padding: 2px 6px 8px;
      border-bottom: 1.5px solid #e2e8f0;
    }
    .big-date {
      display: flex;
      align-items: baseline;
      gap: 5px;
      color: #111827;
    }
    .big-date .num {
      font-size: 46px;
      font-weight: 900;
      line-height: 1;
      letter-spacing: -0.04em;
    }
    .big-date .dow {
      font-size: 28px;
      font-weight: 800;
    }
    .summary-text {
      font-size: 16.5px;
      font-weight: 500;
      color: #1f2937;
      line-height: 1.5;
      letter-spacing: -0.02em;
    }

    /* 3. 메인 지도 & 사이드바 패널 */
    .main-panel {
      display: grid;
      grid-template-columns: 324px 1fr;
      border: 2px solid #e7dfce;
      border-radius: 14px;
      background: #fdf8ea;
      overflow: hidden;
    }
    .left-sidebar {
      padding: 16px 14px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      border-right: 1.5px solid #e7dfce;
      background: #fdf8ea;
    }
    .astro-box {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 14px;
      padding-bottom: 12px;
      border-bottom: 1px solid #d1d8df;
      font-size: 15px;
    }
    .astro-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .astro-label {
      font-weight: 700;
      color: #334155;
    }
    .astro-val {
      font-weight: 800;
      color: #0f172a;
    }
    .sidebar-cols {
      display: grid;
      grid-template-columns: 1fr 1.15fr;
      gap: 12px;
      flex: 1;
    }
    .side-col-title {
      font-size: 15.5px;
      font-weight: 800;
      color: #1e293b;
      margin-bottom: 8px;
    }
    .legend-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
      margin-bottom: 14px;
    }
    .legend-row {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 13.5px;
      font-weight: 600;
      color: #334155;
    }
    .prob-note {
      font-size: 11.8px;
      color: #475569;
      line-height: 1.4;
      margin-bottom: 12px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
    }
    .dust-legend-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .dust-legend-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 13.5px;
      font-weight: 600;
      color: #334155;
      padding-right: 4px;
    }
    .dust-col {
      border-left: 1px solid #d1d8df;
      padding-left: 12px;
    }
    .dust-region-list {
      display: flex;
      flex-direction: column;
      gap: 7.5px;
    }
    .dust-region-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 14px;
      font-weight: 600;
      color: #1f2937;
    }

    /* 우측 대한민국 지도 */
    .map-panel {
      position: relative;
      height: 500px;
      background: #d3e3ee;
      overflow: hidden;
    }
    .korea-svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    .city-pin {
      position: absolute;
      transform: translate(-14px, -16px);
      display: flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
      z-index: 3;
    }
    .city-pin.pin-stack {
      flex-direction: column;
      align-items: center;
      transform: translate(-50%, -18px);
      gap: 1px;
    }
    .pin-icon {
      flex-shrink: 0;
      filter: drop-shadow(0 1px 2px rgba(15, 23, 42, 0.16));
    }
    .pin-text {
      background: rgba(255, 255, 255, 0.84);
      padding: 1px 5px;
      border-radius: 5px;
      font-size: 13px;
      line-height: 1.25;
      color: #0f172a;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
    }
    .pin-name {
      font-weight: 800;
      margin-right: 3px;
    }
    .pin-temp {
      font-weight: 700;
      color: #111827;
    }
    .pin-prob {
      font-size: 11.8px;
      font-weight: 600;
      color: #475569;
      margin-left: 2px;
    }

    .source-strip {
      text-align: right;
      font-size: 12.5px;
      font-weight: 600;
      color: #64748b;
      margin-top: -8px;
    }

    /* 4. 하단 세계날씨 / 주간날씨 2열 */
    .bottom-tables {
      display: grid;
      grid-template-columns: 1fr 1.12fr;
      gap: 20px;
      align-items: start;
    }
    .sec-title {
      font-size: 16.5px;
      font-weight: 900;
      color: #2f241f;
      margin-bottom: 6px;
      padding-bottom: 5px;
      border-bottom: 2.5px solid #f5c2c2;
    }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
      background: #ffffff;
    }
    .data-table th {
      background: #f7e0b2;
      color: #2f241f;
      font-weight: 800;
      padding: 6px 5px;
      border-bottom: 1.5px solid #e3c78a;
      text-align: center;
    }
    .data-table td {
      padding: 5.5px 5px;
      border-bottom: 1px solid #e2e8f0;
      text-align: center;
      color: #1f2937;
    }
    .data-table tbody tr:nth-child(even) td {
      background: #f8fafc;
    }
    .w-city {
      font-weight: 800;
      text-align: left !important;
      padding-left: 8px !important;
    }
    .w-sky {
      font-weight: 500;
      color: #334155;
    }
    .w-tmp {
      font-weight: 700;
      color: #0f172a;
    }

    .right-stack {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .wk-reg {
      font-weight: 800;
      color: #0f172a;
      white-space: nowrap;
      padding: 6px 6px !important;
    }
    .wk-cell {
      padding: 5px 3px !important;
    }
    .wk-inner {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }
    .wk-tmp {
      font-size: 12px;
      font-weight: 700;
      color: #1f2937;
    }

    .pm-name {
      font-weight: 800;
      text-align: left !important;
      padding-left: 8px !important;
    }
    .pm-pill {
      display: inline-block;
      color: #ffffff;
      font-size: 11.5px;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
    }
  </style>
</head>
<body>
  <div class="sheet" id="capture-root">
    <header class="mint-header">
      <div class="header-left">
        ${getBrandLogoSvg(32)}
        <span>오늘의 전국 날씨 &amp; 미세먼지</span>
      </div>
      <span class="header-brand">${escapeHtml(BRAND.blogName)} · ${escapeHtml(BRAND.tracks.daily.title)}</span>
    </header>

    <section class="summary-row">
      <div class="big-date">
        <span class="num tabular">${dateParts.day}일</span>
        <span class="dow">${escapeHtml(dateParts.dayKo)}</span>
      </div>
      <p class="summary-text">${escapeHtml(weatherData.summary)}</p>
    </section>

    <section class="main-panel">
      <aside class="left-sidebar">
        <div class="astro-box">
          <div class="astro-item">
            <span class="astro-label">해뜸</span>
            <span class="astro-val tabular">${escapeHtml(weatherData.sunrise)}</span>
          </div>
          <div class="astro-item">
            <span class="astro-label">최대풍속</span>
            <span class="astro-val tabular">${weatherData.seoulWindMax.toFixed(1)} km/h</span>
          </div>
          <div class="astro-item">
            <span class="astro-label">해짐</span>
            <span class="astro-val tabular">${escapeHtml(weatherData.sunset)}</span>
          </div>
          <div class="astro-item">
            <span class="astro-label">기준일</span>
            <span class="astro-val tabular">${dateParts.mm}.${dateParts.dd}</span>
          </div>
        </div>

        <div class="sidebar-cols">
          <div>
            <div class="side-col-title">범례</div>
            <div class="legend-list">${legendHtml}</div>
            <div class="prob-note">괄호 안은 강수 확률<br/>(오전/오후 %)</div>
            <div class="dust-legend-list">${dustLegendHtml}</div>
          </div>
          <div class="dust-col">
            <div class="side-col-title">미세먼지</div>
            <div class="dust-region-list">${dustRegionHtml}</div>
          </div>
        </div>
      </aside>

      <div class="map-panel">
        <!-- 깔끔한 대한민국 본토 + 제주 + 울릉도/독도 SVG 실루엣 -->
        <svg class="korea-svg" viewBox="0 0 556 500" xmlns="http://www.w3.org/2000/svg">
          <!-- 북한 접경 연회색 -->
          <path d="M95,0 L280,0 L292,58 L242,68 L185,78 L128,82 L88,62 Z" fill="#E6EEF4" />
          <!-- 대한민국 본토 -->
          <path d="M108,82 L152,72 L205,58 L254,48 L292,58 L314,96 L332,142 L346,192 L352,248 L356,304 L344,344 L312,374 L274,394 L236,396 L195,408 L145,420 L110,414 L98,382 L114,344 L106,306 L124,274 L112,238 L100,204 L114,174 L94,142 L106,112 Z"
                fill="#FFFFFF" stroke="#B7CADB" stroke-width="2" stroke-linejoin="round" />
          <!-- 제주도 -->
          <ellipse cx="268" cy="456" rx="34" ry="15" transform="rotate(-12 268 456)" fill="#FFFFFF" stroke="#B7CADB" stroke-width="1.8" />
          <!-- 제주 구분 박스 선 -->
          <path d="M214,488 L214,432 L322,432" fill="none" stroke="#9DB5C8" stroke-width="1.4" />
          <!-- 울릉도 & 독도 -->
          <circle cx="430" cy="194" r="6" fill="#FFFFFF" stroke="#B7CADB" stroke-width="1.5" />
          <circle cx="452" cy="202" r="2.5" fill="#FFFFFF" stroke="#B7CADB" stroke-width="1.2" />
        </svg>

        ${cityMarkersHtml}
      </div>
    </section>

    <div class="source-strip">${escapeHtml(BRAND.blogName)} · ${escapeHtml(BRAND.tracks.daily.title)} | 자료: Open-Meteo 기상·대기질 API (${escapeHtml(dateParts.koreanFull)})</div>

    <section class="bottom-tables">
      <div>
        <h2 class="sec-title">세계날씨</h2>
        <table class="data-table">
          <thead>
            <tr>
              <th>지역</th>
              <th colspan="2">${escapeHtml(weatherData.worldDayHeaders?.[0] || '오늘')}</th>
              <th colspan="2">${escapeHtml(weatherData.worldDayHeaders?.[1] || '내일')}</th>
            </tr>
          </thead>
          <tbody>
            ${worldRowsHtml}
          </tbody>
        </table>
      </div>

      <div class="right-stack">
        <div>
          <h2 class="sec-title">지역별 주간 날씨</h2>
          <table class="data-table">
            <thead>
              <tr>
                <th>지역</th>
                ${weeklyHeadersHtml}
              </tr>
            </thead>
            <tbody>
              ${weeklyRowsHtml}
            </tbody>
          </table>
        </div>

        <div>
          <h2 class="sec-title">주요 권역 미세먼지 실측</h2>
          <table class="data-table">
            <thead>
              <tr>
                <th>권역</th>
                <th>미세먼지(PM10)</th>
                <th>초미세먼지(PM2.5)</th>
                <th>등급</th>
              </tr>
            </thead>
            <tbody>
              ${pmRowsHtml}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  </div>
</body>
</html>`;
}
