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
 * - 월간 주요 12대 업종·자산군 등락률 양방향 가로 막대 차트
 * - 시맨틱 규칙 엄격 적용: 상승(+) 블루(#2F7BBF) / 하락(-) 레드(#D94854)
 */

export function renderSectorDivergingBarHtml({ dateParts, sectorData }) {
  const chartJsCode = getChartJsInlineSource();
  const items = sectorData.items || [];

  const chartPayload = JSON.stringify({
    labels: items.map((i) => i.name),
    values: items.map((i) => i.momPct),
    // 아틀라스 02번 규칙: 상승(+) = 블루(#2F7BBF), 하락(-) = 레드(#D94854), 보합 = 골드(#D9A648)
    colors: items.map((i) => getSemanticTone({ value: i.momPct }).solid),
    textColors: items.map((i) => getSemanticTone({ value: i.momPct }).text),
  });

  const best = items[0];
  const worst = items[items.length - 1];
  const bestTone = best ? getSemanticTone({ value: best.momPct }) : SEMANTIC_TONES.neutral;
  const worstTone = worst ? getSemanticTone({ value: worst.momPct }) : SEMANTIC_TONES.neutral;

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>월간 주요 업종·자산군 수익률 비교</title>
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
      gap: 18px;
    }
    .chart-panel {
      background: #FFFFFF;
      border: 2px solid #E7DFD3;
      border-radius: 20px;
      padding: 18px 24px 16px;
      box-shadow: 0 4px 14px rgba(47, 36, 31, 0.05);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 10px;
      border-bottom: 1.5px solid #EFE8DC;
      font-size: 15.5px;
      font-weight: 700;
      color: #5A4D46;
    }
    .legend {
      display: flex;
      align-items: center;
      gap: 14px;
      font-size: 14.5px;
      font-weight: 800;
    }
    .leg-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 999px;
      border: 1.5px solid transparent;
    }
    .leg-dot {
      display: inline-block;
      width: 11px;
      height: 11px;
      border-radius: 3px;
    }
    .chart-box {
      width: 100%;
      height: 650px;
      position: relative;
    }

    .summary-strip {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    .sum-card {
      border: 2px solid #E7DFD3;
      border-radius: 14px;
      padding: 14px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      box-shadow: 0 3px 10px rgba(47, 36, 31, 0.04);
    }
    .sum-lbl {
      font-size: 15px;
      font-weight: 800;
      color: #5A4D46;
    }
    .sum-val {
      font-size: 19px;
      font-weight: 900;
    }
  </style>
</head>
<body>
  <div class="sheet atlas-bg" id="capture-root">
    ${renderAtlasHeaderHtml({
      trackTitle: BRAND.tracks.monthly.title,
      mainTitle: `${dateParts.year}년 ${dateParts.month}월 업종·자산군 등락률`,
      subtitle: '글로벌·국내 12대 주요 자산군 최근 1개월(30일) 종가 대비 수익률',
      dateLabel: dateParts.isoMonth,
      extraPill: '월간 자산배분',
    })}

    <section class="chart-panel">
      <div class="meta-row">
        <span>최근 1개월(30일) 종가 대비 등락률 (단위: %)</span>
        <div class="legend">
          <span class="leg-pill" style="background:${SEMANTIC_TONES.rise.bg}; border-color:${SEMANTIC_TONES.rise.border}; color:${SEMANTIC_TONES.rise.text};">
            <i class="leg-dot" style="background:${SEMANTIC_TONES.rise.solid};"></i>상승 (▲)
          </span>
          <span class="leg-pill" style="background:${SEMANTIC_TONES.fall.bg}; border-color:${SEMANTIC_TONES.fall.border}; color:${SEMANTIC_TONES.fall.text};">
            <i class="leg-dot" style="background:${SEMANTIC_TONES.fall.solid};"></i>하락 (▼)
          </span>
        </div>
      </div>

      <div class="chart-box">
        <canvas id="divergingChart"></canvas>
      </div>
    </section>

    ${
      best && worst
        ? `
      <section class="summary-strip">
        <div class="sum-card" style="background:${bestTone.bg}; border-color:${bestTone.border};">
          <span class="sum-lbl">월간 최강세 자산</span>
          <span class="sum-val tabular" style="color:${bestTone.text};">${escapeHtml(best.name)} (${best.momPct > 0 ? '+' : ''}${best.momPct.toFixed(1)}%)</span>
        </div>
        <div class="sum-card" style="background:${worstTone.bg}; border-color:${worstTone.border};">
          <span class="sum-lbl">월간 최대 조정 자산</span>
          <span class="sum-val tabular" style="color:${worstTone.text};">${escapeHtml(worst.name)} (${worst.momPct > 0 ? '+' : ''}${worst.momPct.toFixed(1)}%)</span>
        </div>
      </section>
    `
        : ''
    }

    <footer class="atlas-footer">
      <span class="atlas-footer-brand">${escapeHtml(BRAND.blogName)} | ${escapeHtml(BRAND.tracks.monthly.title)}</span>
      <span>자료: Yahoo Finance 월간 시세 | ${escapeHtml(dateParts.isoMonth)} (${escapeHtml(dateParts.dottedFull)})</span>
    </footer>
  </div>

  <script>${chartJsCode}</script>
  <script>
    const payload = ${chartPayload};
    Chart.defaults.font.family = "'Noto Sans KR', 'Malgun Gothic', sans-serif";

    const maxAbs = Math.max(...payload.values.map((v) => Math.abs(v)), 5);
    const axisBound = Math.ceil((maxAbs * 1.32) / 5) * 5;

    const valueLabelPlugin = {
      id: 'valueLabelPlugin',
      afterDatasetsDraw(chart) {
        const { ctx } = chart;
        ctx.save();
        const meta = chart.getDatasetMeta(0);
        ctx.font = '800 18.5px "Noto Sans KR", sans-serif';
        ctx.textBaseline = 'middle';

        meta.data.forEach((bar, idx) => {
          const val = payload.values[idx];
          const text = val > 0 ? '+' + val.toFixed(1) + '%' : val.toFixed(1) + '%';
          ctx.fillStyle = payload.textColors[idx] || '#2F241F';
          if (val >= 0) {
            ctx.textAlign = 'left';
            ctx.fillText(text, bar.x + 10, bar.y + 1);
          } else {
            ctx.textAlign = 'right';
            ctx.fillText(text, bar.x - 10, bar.y + 1);
          }
        });
        ctx.restore();
      }
    };

    new Chart(document.getElementById('divergingChart'), {
      type: 'bar',
      data: {
        labels: payload.labels,
        datasets: [
          {
            data: payload.values,
            backgroundColor: payload.colors,
            barThickness: 30,
            borderRadius: 6,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: { left: 10, right: 42, top: 8, bottom: 8 },
        },
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false },
        },
        scales: {
          x: {
            min: -axisBound,
            max: axisBound,
            grid: {
              color: (ctx) => (ctx.tick.value === 0 ? '#7B6E66' : 'rgba(186, 171, 152, 0.25)'),
              lineWidth: (ctx) => (ctx.tick.value === 0 ? 2 : 1),
            },
            border: { display: false },
            ticks: {
              color: '#6E5F56',
              font: { size: 14.5, weight: '700' },
              callback: (v) => (v > 0 ? '+' + v + '%' : v + '%'),
            },
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: '#2F241F',
              font: { size: 18, weight: '800' },
              padding: 12,
            },
          },
        },
      },
      plugins: [valueLabelPlugin],
    });
  </script>
</body>
</html>`;
}
