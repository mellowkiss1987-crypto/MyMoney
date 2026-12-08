import {
  BRAND,
  SEMANTIC_TONES,
  escapeHtml,
  getBaseCss,
  renderAtlasHeaderHtml,
} from '../../common/templates/baseStyles.mjs';
import { getChartJsInlineSource } from '../../common/chartjs.mjs';

/**
 * '꽃길만 걷자' UI/UX 디자인 아틀라스 v1.2 적용
 * - 상단 Chart.js 복합 차트: 한국 1인당 GDP(버터 골드 막대) & 실업률(스카이 블루 꺾은선)
 * - 하단 Chart.js 이중 꺾은선 차트: 한국 실질 GDP 성장률(블루) vs 소비자물가 상승률(레드)
 */

export function renderMacroEmploymentComboHtml({ dateParts, macroData }) {
  const chartJsCode = getChartJsInlineSource();
  const combo = macroData.incomeEmploymentTrend || [];
  const dual = macroData.macroTrendYears || [];

  const comboPayload = JSON.stringify({
    labels: combo.map((r) => `${r.year}년`),
    gdpPerCapita: combo.map((r) => r.gdpPerCapitaUsd),
    unemployment: combo.map((r) => r.unemploymentPct),
  });

  const dualPayload = JSON.stringify({
    labels: dual.map((r) => `${r.year}년`),
    gdpGrowth: dual.map((r) => r.gdpGrowth),
    cpiInflation: dual.map((r) => r.cpiInflation),
  });

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>한국 소득·고용 및 성장·물가 장기 추이</title>
  <style>
    ${getBaseCss()}
    body {
      width: 980px;
      background: #FAF8F4;
      color: #2F241F;
    }
    .sheet {
      width: 980px;
      padding: 30px 38px 26px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .panel {
      background: #FFFFFF;
      border: 2px solid #E7DFD3;
      border-radius: 20px;
      padding: 20px 24px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: 0 4px 14px rgba(47, 36, 31, 0.05);
    }
    .panel-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 12px;
      padding-bottom: 10px;
      border-bottom: 1.5px solid #EFE8DC;
    }
    .h-title {
      font-size: 26px;
      font-weight: 900;
      color: #2F241F;
      letter-spacing: -0.03em;
      line-height: 1.22;
    }
    .h-sub {
      font-size: 14.5px;
      font-weight: 700;
      color: #7B6E66;
      margin-top: 3px;
    }
    .bubble-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }
    .speech-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 14px;
      font-weight: 800;
      padding: 5px 13px;
      border-radius: 999px;
      border: 1.5px solid transparent;
      white-space: nowrap;
    }
    .line-legend {
      display: flex;
      align-items: center;
      gap: 14px;
      font-size: 15px;
      font-weight: 800;
      color: #2F241F;
      flex-shrink: 0;
    }
    .ll-bar {
      display: inline-block;
      width: 20px;
      height: 5px;
      border-radius: 3px;
      margin-right: 6px;
      vertical-align: 3px;
    }
    .chart-wrap {
      width: 100%;
      height: 345px;
      position: relative;
    }
  </style>
</head>
<body>
  <div class="sheet atlas-bg" id="capture-root">
    ${renderAtlasHeaderHtml({
      trackTitle: BRAND.tracks.monthly.title,
      mainTitle: '한국 소득·고용 & 성장·물가 장기 추이',
      subtitle: '대한민국 1인당 GDP·실업률 복합 흐름과 실질 성장률·소비자물가(CPI) 궤적',
      dateLabel: dateParts.isoMonth,
      extraPill: '고용·물가 통계',
    })}

    <!-- 상단: 복합(막대+꺾은선) 차트 -->
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2 class="h-title">1인당 GDP · 실업률 복합 추이</h2>
          <p class="h-sub">연간 확정 통계 기준 (단위: 달러 / %)</p>
        </div>
        <div class="bubble-row">
          <span class="speech-pill" style="background:#FDF6E2; color:#7A5714; border-color:#E3C78A;">■ 1인당 GDP (USD)</span>
          <span class="speech-pill" style="background:${SEMANTIC_TONES.rise.bg}; color:${SEMANTIC_TONES.rise.text}; border-color:${SEMANTIC_TONES.rise.border};">● 실업률 (%)</span>
        </div>
      </div>
      <div class="chart-wrap">
        <canvas id="comboChart"></canvas>
      </div>
    </section>

    <!-- 하단: 2계열 꺾은선 차트 -->
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2 class="h-title">실질 GDP 성장률 · 소비자물가(CPI) 추이</h2>
          <p class="h-sub">연도별 전년 대비 증감률 (단위: %)</p>
        </div>
        <div class="line-legend">
          <span style="color:${SEMANTIC_TONES.rise.text};"><i class="ll-bar" style="background:${SEMANTIC_TONES.rise.solid};"></i>실질 GDP 성장률</span>
          <span style="color:${SEMANTIC_TONES.fall.text};"><i class="ll-bar" style="background:${SEMANTIC_TONES.fall.solid};"></i>소비자물가(CPI)</span>
        </div>
      </div>
      <div class="chart-wrap">
        <canvas id="dualLineChart"></canvas>
      </div>
    </section>

    <footer class="atlas-footer">
      <span class="atlas-footer-brand">${escapeHtml(BRAND.blogName)} | ${escapeHtml(BRAND.tracks.monthly.title)}</span>
      <span>자료: World Bank Open Data (대한민국) | ${escapeHtml(dateParts.isoMonth)} (${escapeHtml(dateParts.dottedFull)})</span>
    </footer>
  </div>

  <script>${chartJsCode}</script>
  <script>
    Chart.defaults.font.family = "'Noto Sans KR', 'Malgun Gothic', sans-serif";
    const comboData = ${comboPayload};
    const dualData = ${dualPayload};

    // 1. 복합 차트 데이터 라벨 플러그인
    const comboLabelPlugin = {
      id: 'comboLabelPlugin',
      afterDatasetsDraw(chart) {
        const { ctx } = chart;
        ctx.save();
        ctx.textAlign = 'center';

        const barMeta = chart.getDatasetMeta(0);
        ctx.font = '800 16.5px "Noto Sans KR", sans-serif';
        ctx.fillStyle = '#2F241F';
        barMeta.data.forEach((bar, idx) => {
          const v = comboData.gdpPerCapita[idx];
          ctx.fillText('$' + Number(v).toLocaleString('en-US'), bar.x, bar.y - 10);
        });

        const lineMeta = chart.getDatasetMeta(1);
        ctx.font = '800 16.5px "Noto Sans KR", sans-serif';
        ctx.fillStyle = '#20639B';
        lineMeta.data.forEach((pt, idx) => {
          const v = comboData.unemployment[idx];
          ctx.fillText(Number(v).toFixed(1) + '%', pt.x, pt.y - 14);
        });

        ctx.restore();
      }
    };

    const maxPc = Math.max(...comboData.gdpPerCapita, 35000);
    const maxUnemp = Math.max(...comboData.unemployment, 4.5);

    new Chart(document.getElementById('comboChart'), {
      data: {
        labels: comboData.labels,
        datasets: [
          {
            type: 'bar',
            label: '1인당 GDP',
            data: comboData.gdpPerCapita,
            yAxisID: 'y',
            order: 2,
            backgroundColor: '#F7E0B2',
            borderColor: '#D9A648',
            borderWidth: 1.5,
            borderRadius: { topLeft: 8, topRight: 8 },
            barPercentage: 0.62,
          },
          {
            type: 'line',
            label: '실업률',
            data: comboData.unemployment,
            yAxisID: 'y1',
            order: 1,
            borderColor: '#2F7BBF',
            backgroundColor: '#2F7BBF',
            borderWidth: 4,
            pointRadius: 6,
            pointBackgroundColor: '#FFFFFF',
            pointBorderColor: '#20639B',
            pointBorderWidth: 3,
            tension: 0.15,
          },
        ],
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 28, right: 16, left: 10 } },
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          x: {
            grid: { display: false },
            border: { color: '#D7CBB9', width: 1.8 },
            ticks: { color: '#2F241F', font: { size: 16.5, weight: '800' }, padding: 8 },
          },
          y: {
            position: 'left',
            min: 0,
            max: Math.ceil((maxPc * 1.24) / 5000) * 5000,
            grid: { color: 'rgba(186, 171, 152, 0.24)' },
            border: { display: false },
            ticks: {
              color: '#6E5F56',
              font: { size: 14, weight: '700' },
              callback: (v) => '$' + (v / 1000).toFixed(0) + 'k',
            },
          },
          y1: {
            position: 'right',
            min: 0,
            max: Math.ceil(maxUnemp * 2.1),
            grid: { drawOnChartArea: false },
            border: { display: false },
            ticks: {
              color: '#20639B',
              font: { size: 14, weight: '800' },
              callback: (v) => v + '%',
            },
          },
        },
      },
      plugins: [comboLabelPlugin],
    });

    // 2. 이중 꺾은선 차트 데이터 라벨 플러그인
    const dualLabelPlugin = {
      id: 'dualLabelPlugin',
      afterDatasetsDraw(chart) {
        const { ctx } = chart;
        ctx.save();
        ctx.font = '800 17.5px "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center';

        const meta0 = chart.getDatasetMeta(0);
        const meta1 = chart.getDatasetMeta(1);

        meta0.data.forEach((pt0, idx) => {
          const pt1 = meta1.data[idx];
          const v0 = dualData.gdpGrowth[idx];
          const v1 = dualData.cpiInflation[idx];

          const gdpHigher = v0 >= v1;
          ctx.fillStyle = '#20639B';
          ctx.fillText(Number(v0).toFixed(1), pt0.x, gdpHigher ? pt0.y - 14 : pt0.y + 24);

          ctx.fillStyle = '#C43641';
          ctx.fillText(Number(v1).toFixed(1), pt1.x, gdpHigher ? pt1.y + 24 : pt1.y - 14);
        });

        ctx.restore();
      }
    };

    const allDual = [...dualData.gdpGrowth, ...dualData.cpiInflation];
    const minDual = Math.floor(Math.min(...allDual, 0) - 1.5);
    const maxDual = Math.ceil(Math.max(...allDual, 5) + 1.5);

    new Chart(document.getElementById('dualLineChart'), {
      type: 'line',
      data: {
        labels: dualData.labels,
        datasets: [
          {
            label: '실질 GDP 성장률',
            data: dualData.gdpGrowth,
            borderColor: '#2F7BBF',
            backgroundColor: '#2F7BBF',
            borderWidth: 4.5,
            pointRadius: 5.5,
            pointBackgroundColor: '#FFFFFF',
            pointBorderColor: '#20639B',
            pointBorderWidth: 3,
            tension: 0.08,
          },
          {
            label: '소비자물가 상승률',
            data: dualData.cpiInflation,
            borderColor: '#D94854',
            backgroundColor: '#D94854',
            borderWidth: 4.5,
            pointRadius: 5.5,
            pointBackgroundColor: '#FFFFFF',
            pointBorderColor: '#C43641',
            pointBorderWidth: 3,
            tension: 0.08,
          },
        ],
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 26, bottom: 10, left: 10, right: 18 } },
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          x: {
            offset: true,
            grid: { color: 'rgba(186, 171, 152, 0.22)' },
            border: { color: '#D7CBB9', width: 1.8 },
            ticks: { color: '#2F241F', font: { size: 16.5, weight: '800' }, padding: 8 },
          },
          y: {
            min: minDual,
            max: maxDual,
            grid: {
              color: (ctx) => (ctx.tick.value === 0 ? '#7B6E66' : 'rgba(186, 171, 152, 0.28)'),
              lineWidth: (ctx) => (ctx.tick.value === 0 ? 1.8 : 1),
            },
            border: { display: false },
            ticks: {
              color: '#6E5F56',
              font: { size: 14.5, weight: '700' },
              stepSize: 2,
            },
          },
        },
      },
      plugins: [dualLabelPlugin],
    });
  </script>
</body>
</html>`;
}
