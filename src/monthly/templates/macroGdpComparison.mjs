import {
  BRAND,
  SEMANTIC_TONES,
  escapeHtml,
  getBaseCss,
  getSemanticTone,
  renderAtlasHeaderHtml,
} from '../../common/templates/baseStyles.mjs';
import { getChartJsInlineSource } from '../../common/chartjs.mjs';

/**
 * '꽃길만 걷자' UI/UX 디자인 아틀라스 v1.2 적용
 * - 주요국·OECD 실질 경제성장률 비교 (Chart.js 그룹 쌍 막대 차트)
 * - 하단 대한민국 4대 핵심 거시 KPI 카드 (5대 시맨틱 색상 자동 매핑)
 */

export function renderMacroGdpComparisonHtml({ dateParts, macroData }) {
  const chartJsCode = getChartJsInlineSource();
  const rows = macroData.gdpComparison || [];
  const snap = macroData.koreaSnapshot || {};

  const prevYear = rows[0]?.prevYear || 2023;
  const latestYear = rows[0]?.latestYear || 2024;

  const chartPayload = JSON.stringify({
    labels: rows.map((r) => r.name),
    prevLabel: `${prevYear}년`,
    latestLabel: `${latestYear}년`,
    prevValues: rows.map((r) => r.prevValue),
    latestValues: rows.map((r) => r.latestValue),
  });

  const cpiTone =
    snap.cpiInflation?.value > 3.0
      ? SEMANTIC_TONES.negative
      : snap.cpiInflation?.value <= 2.5
      ? SEMANTIC_TONES.positive
      : SEMANTIC_TONES.neutral;

  const unempTone =
    snap.unemployment?.value >= 4.0
      ? SEMANTIC_TONES.negative
      : snap.unemployment?.value <= 3.2
      ? SEMANTIC_TONES.positive
      : SEMANTIC_TONES.neutral;

  const kpis = [
    {
      label: '한국 실질 GDP 성장률',
      val: snap.gdpGrowth ? `${snap.gdpGrowth.value > 0 ? '+' : ''}${snap.gdpGrowth.value}%` : '-',
      sub: snap.gdpGrowth ? `${snap.gdpGrowth.year}년 확정` : '',
      tone: getSemanticTone({ value: snap.gdpGrowth?.value }),
      tag: snap.gdpGrowth?.value > 0 ? '성장' : snap.gdpGrowth?.value < 0 ? '역성장' : '보합',
    },
    {
      label: '소비자물가 상승률(CPI)',
      val: snap.cpiInflation ? `${snap.cpiInflation.value}%` : '-',
      sub: snap.cpiInflation ? `${snap.cpiInflation.year}년 기준` : '',
      tone: cpiTone,
      tag: snap.cpiInflation?.value > 3.0 ? '부담' : snap.cpiInflation?.value <= 2.5 ? '안정' : '주의',
    },
    {
      label: '실업률',
      val: snap.unemployment ? `${snap.unemployment.value}%` : '-',
      sub: snap.unemployment ? `${snap.unemployment.year}년 기준` : '',
      tone: unempTone,
      tag: snap.unemployment?.value >= 4.0 ? '우려' : snap.unemployment?.value <= 3.2 ? '양호' : '보통',
    },
    {
      label: '재화·서비스 수출 증가율',
      val: snap.exportGrowth ? `${snap.exportGrowth.value > 0 ? '+' : ''}${snap.exportGrowth.value}%` : '-',
      sub: snap.exportGrowth ? `${snap.exportGrowth.year}년 기준` : '',
      tone: getSemanticTone({ value: snap.exportGrowth?.value }),
      tag: snap.exportGrowth?.value > 0 ? '상승' : snap.exportGrowth?.value < 0 ? '하락' : '보합',
    },
  ];

  const kpiHtml = kpis
    .map(
      (k) => `
        <div class="kpi-card" style="background:${k.tone.bg}; border-color:${k.tone.border};">
          <div class="kpi-top">
            <span class="kpi-label">${escapeHtml(k.label)}</span>
            <span class="kpi-pill" style="background:${k.tone.badgeBg}; color:${k.tone.text};">${escapeHtml(k.tag)}</span>
          </div>
          <div class="kpi-val tabular" style="color:${k.tone.text};">${escapeHtml(k.val)}</div>
          <div class="kpi-sub">${escapeHtml(k.sub)}</div>
        </div>
      `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>주요국 실질 경제성장률 비교</title>
  <style>
    ${getBaseCss()}
    body {
      width: 1120px;
      background: #FAF8F4;
      color: #2F241F;
    }
    .sheet {
      width: 1120px;
      padding: 30px 42px 26px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .chart-panel {
      background: #FFFFFF;
      border: 2px solid #E7DFD3;
      border-radius: 20px;
      padding: 20px 26px 18px;
      box-shadow: 0 4px 14px rgba(47, 36, 31, 0.05);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .panel-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 10px;
      border-bottom: 1.5px solid #EFE8DC;
    }
    .legend-row {
      display: flex;
      align-items: center;
      gap: 20px;
      font-size: 17.5px;
      font-weight: 800;
      color: #2F241F;
    }
    .leg-item {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .leg-box {
      width: 18px;
      height: 18px;
      border-radius: 5px;
    }
    .unit-chip {
      background: #FDF6E2;
      border: 1.5px solid #E3C78A;
      color: #7A5714;
      font-size: 14.5px;
      font-weight: 800;
      padding: 4px 12px;
      border-radius: 999px;
    }
    .chart-box {
      height: 440px;
      width: 100%;
      position: relative;
      padding: 6px 4px 2px;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
    }
    .kpi-card {
      border: 2px solid #E7DFD3;
      border-radius: 16px;
      padding: 15px 17px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      box-shadow: 0 3px 10px rgba(47, 36, 31, 0.04);
    }
    .kpi-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
    }
    .kpi-label {
      font-size: 13.5px;
      font-weight: 800;
      color: #5A4D46;
    }
    .kpi-pill {
      font-size: 12px;
      font-weight: 900;
      padding: 2px 9px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .kpi-val {
      font-size: 29px;
      font-weight: 900;
      line-height: 1.15;
    }
    .kpi-sub {
      font-size: 12.5px;
      font-weight: 700;
      color: #7B6E66;
    }
  </style>
</head>
<body>
  <div class="sheet atlas-bg" id="capture-root">
    ${renderAtlasHeaderHtml({
      trackTitle: BRAND.tracks.monthly.title,
      mainTitle: '주요국·OECD 실질 경제성장률 비교',
      subtitle: `전년 대비 연간 실질 GDP 성장률 (${prevYear}년 vs ${latestYear}년 World Bank 확정치)`,
      dateLabel: dateParts.isoMonth,
      extraPill: '거시경제 비교',
    })}

    <section class="chart-panel">
      <div class="panel-bar">
        <div class="legend-row">
          <span class="leg-item"><i class="leg-box" style="background:#F7E0B2; border:1.5px solid #D9A648;"></i>${prevYear}년 확정</span>
          <span class="leg-item"><i class="leg-box" style="background:#8BC4E6; border:1.5px solid #4A8DC0;"></i>${latestYear}년 최신</span>
        </div>
        <span class="unit-chip">단위: %</span>
      </div>
      <div class="chart-box">
        <canvas id="gdpChart"></canvas>
      </div>
    </section>

    <section class="kpi-grid">
      ${kpiHtml}
    </section>

    <footer class="atlas-footer">
      <span>자료: World Bank Open Data API (${escapeHtml(dateParts.isoMonth)} 수집 기준)</span>
      <span class="atlas-footer-brand">${escapeHtml(BRAND.blogName)} | ${escapeHtml(BRAND.tracks.monthly.title)}</span>
    </footer>
  </div>

  <script>${chartJsCode}</script>
  <script>
    const payload = ${chartPayload};
    Chart.defaults.font.family = "'Noto Sans KR', 'Malgun Gothic', sans-serif";

    const barLabelPlugin = {
      id: 'barLabelPlugin',
      afterDatasetsDraw(chart) {
        const { ctx } = chart;
        ctx.save();
        chart.data.datasets.forEach((dataset, dsIdx) => {
          const meta = chart.getDatasetMeta(dsIdx);
          meta.data.forEach((bar, idx) => {
            const val = dataset.data[idx];
            if (val == null) return;
            const text = Number(val).toFixed(1);
            const barHeight = Math.abs(bar.base - bar.y);
            ctx.textAlign = 'center';
            ctx.font = '800 20px "Noto Sans KR", sans-serif';
            if (val >= 0 && barHeight >= 48) {
              ctx.fillStyle = '#2F241F';
              ctx.fillText(text, bar.x, bar.y + 28);
            } else if (val >= 0) {
              ctx.fillStyle = '#2F241F';
              ctx.fillText(text, bar.x, bar.y - 10);
            } else {
              // 아틀라스 하락 = 레드 (#C43641)
              ctx.fillStyle = '#C43641';
              ctx.fillText(text, bar.x, bar.y + 24);
            }
          });
        });
        ctx.restore();
      }
    };

    const allVals = [...payload.prevValues, ...payload.latestValues];
    const maxVal = Math.max(...allVals, 4);
    const minVal = Math.min(...allVals, 0);

    new Chart(document.getElementById('gdpChart'), {
      type: 'bar',
      data: {
        labels: payload.labels,
        datasets: [
          {
            label: payload.prevLabel,
            data: payload.prevValues,
            backgroundColor: '#F7E0B2',
            borderColor: '#D9A648',
            borderWidth: 1.5,
            borderRadius: { topLeft: 8, topRight: 8 },
            barPercentage: 0.84,
            categoryPercentage: 0.72,
          },
          {
            label: payload.latestLabel,
            data: payload.latestValues,
            backgroundColor: '#8BC4E6',
            borderColor: '#4A8DC0',
            borderWidth: 1.5,
            borderRadius: { topLeft: 8, topRight: 8 },
            barPercentage: 0.84,
            categoryPercentage: 0.72,
          },
        ],
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 18 } },
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { color: '#D7CBB9', width: 2 },
            ticks: {
              color: '#2F241F',
              font: { size: 18, weight: '800' },
              padding: 10,
            },
          },
          y: {
            suggestedMin: minVal < 0 ? Math.floor(minVal - 0.5) : 0,
            suggestedMax: Math.ceil(maxVal + 0.8),
            grid: {
              color: (ctx) => (ctx.tick.value === 0 ? '#8C7B6B' : 'rgba(186, 171, 152, 0.28)'),
              lineWidth: (ctx) => (ctx.tick.value === 0 ? 1.8 : 1),
            },
            border: { display: false },
            ticks: {
              color: '#6E5F56',
              font: { size: 15, weight: '700' },
              stepSize: 1,
              callback: (v) => Number(v).toFixed(1),
            },
          },
        },
      },
      plugins: [barLabelPlugin],
    });
  </script>
</body>
</html>`;
}
