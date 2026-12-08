import {
  BRAND,
  escapeHtml,
  getBaseCss,
  getSemanticTone,
  renderAtlasHeaderHtml,
} from '../../common/templates/baseStyles.mjs';
import { getChartJsInlineSource } from '../../common/chartjs.mjs';

/**
 * '꽃길만 걷자' UI/UX 디자인 아틀라스 v1.2 적용
 * - 상단 Chart.js 3단 누적 막대 차트: 아틀라스 브랜드 3색(버터 골드 #F7E0B2 · 파스텔 스카이 #BBDCEF · 블라썸 핑크 #F5C2C2)
 * - 하단 대형 정책·인프라 핵심 이슈 4선: 5대 시맨틱 색상(getSemanticTone) 자동 매핑
 */

export function renderInfraPolicyBriefHtml({ dateParts, macroData, policyData }) {
  const chartJsCode = getChartJsInlineSource();
  const comp = macroData.gdpComposition || [];
  const policies = (policyData.items || []).slice(0, 4);

  const stackPayload = JSON.stringify({
    labels: comp.map((c) => `${c.year}년`),
    priv: comp.map((c) => c.privateConsumption),
    gov: comp.map((c) => c.governmentConsumption),
    inv: comp.map((c) => c.grossInvestment),
    totals: comp.map((c) => c.domesticDemandTotal),
  });

  const policyCardsHtml = policies
    .map((p) => {
      const tone = getSemanticTone({ text: `${p.title} ${p.summary}` });
      return `
        <article class="pol-card" style="border-color:${tone.border}; border-left:5px solid ${tone.solid};">
          <div class="pol-head">
            <div class="pol-badges">
              <span class="pol-theme">${escapeHtml(p.theme.label)}</span>
              <span class="pol-tone" style="background:${tone.badgeBg}; color:${tone.text};">${escapeHtml(tone.label)}</span>
            </div>
            <span class="pol-src">${escapeHtml(p.source)}</span>
          </div>
          <h3 class="pol-title">${escapeHtml(p.title)}</h3>
          <p class="pol-desc">${escapeHtml(p.summary)}</p>
        </article>
      `;
    })
    .join('');

  const sourcesText = (policyData.sources || []).join(' · ') || '국내 주요 경제지';

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>한국 경제 지출 구조 및 월간 대형 정책·인프라 브리핑</title>
  <style>
    ${getBaseCss()}
    body {
      width: 1040px;
      background: #FAF8F4;
      color: #2F241F;
    }
    .sheet {
      width: 1040px;
      padding: 30px 38px 26px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    /* 상단 3단 누적 막대 패널 */
    .stack-panel {
      background: #FFFFFF;
      border: 2px solid #E7DFD3;
      border-radius: 20px;
      padding: 20px 26px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-shadow: 0 4px 14px rgba(47, 36, 31, 0.05);
    }
    .stack-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 10px;
      border-bottom: 1.5px solid #EFE8DC;
    }
    .stack-title {
      font-size: 26px;
      font-weight: 900;
      color: #2F241F;
      letter-spacing: -0.03em;
    }
    .stack-unit {
      background: #FDF6E2;
      border: 1.5px solid #E3C78A;
      color: #7A5714;
      font-size: 14px;
      font-weight: 800;
      padding: 4px 12px;
      border-radius: 999px;
    }
    .stack-legend {
      display: flex;
      align-items: center;
      gap: 18px;
      font-size: 15.5px;
      font-weight: 800;
      color: #2F241F;
    }
    .sl-box {
      display: inline-block;
      width: 16px;
      height: 16px;
      border-radius: 4px;
      margin-right: 6px;
      vertical-align: -2px;
    }
    .chart-wrap {
      width: 100%;
      height: 340px;
      position: relative;
    }

    /* 하단 대형 교통망·인프라·정책 4선 그리드 */
    .policy-sec {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .sec-bar {
      background: #EBF5FC;
      border: 1.8px solid #9AC4DE;
      color: #2F241F;
      border-radius: 14px;
      padding: 12px 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .sec-bar h2 {
      font-size: 20px;
      font-weight: 900;
      color: #2F241F;
      letter-spacing: -0.02em;
    }
    .sec-bar span {
      font-size: 14px;
      font-weight: 800;
      color: #20639B;
      background: #FFFFFF;
      border: 1.5px solid #9AC4DE;
      padding: 4px 12px;
      border-radius: 999px;
    }
    .pol-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    .pol-card {
      background: #FFFFFF;
      border: 1.8px solid #E7DFD3;
      border-radius: 14px;
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      box-shadow: 0 3px 10px rgba(47, 36, 31, 0.04);
    }
    .pol-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .pol-badges {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .pol-theme {
      background: #F7E0B2;
      color: #2F241F;
      font-size: 12.5px;
      font-weight: 900;
      padding: 3px 10px;
      border-radius: 6px;
    }
    .pol-tone {
      font-size: 12px;
      font-weight: 900;
      padding: 3px 9px;
      border-radius: 999px;
    }
    .pol-src {
      font-size: 13px;
      font-weight: 700;
      color: #7B6E66;
    }
    .pol-title {
      font-size: 18.5px;
      font-weight: 900;
      color: #2F241F;
      line-height: 1.34;
      letter-spacing: -0.03em;
      word-break: keep-all;
    }
    .pol-desc {
      font-size: 15px;
      font-weight: 600;
      color: #5A4D46;
      line-height: 1.5;
      letter-spacing: -0.02em;
      word-break: keep-all;
    }
  </style>
</head>
<body>
  <div class="sheet atlas-bg" id="capture-root">
    ${renderAtlasHeaderHtml({
      trackTitle: BRAND.tracks.monthly.title,
      mainTitle: '내수 지출 구조 & 대형 정책·인프라',
      subtitle: '대한민국 GDP 내수 지출 구성 추이 및 이달의 주요 교통·재정 정책 발표 4선',
      dateLabel: dateParts.isoMonth,
      extraPill: '정책·인프라',
    })}

    <section class="stack-panel">
      <div class="stack-head">
        <h2 class="stack-title">대한민국 GDP 내수 지출 구성 추이</h2>
        <span class="stack-unit">단위: GDP 대비 %</span>
      </div>
      <div class="stack-legend">
        <span><i class="sl-box" style="background:#F7E0B2; border:1.5px solid #D9A648;"></i>민간소비</span>
        <span><i class="sl-box" style="background:#BBDCEF; border:1.5px solid #74B0D8;"></i>정부소비</span>
        <span><i class="sl-box" style="background:#F5C2C2; border:1.5px solid #DFA9A9;"></i>총고정·자본투자</span>
      </div>
      <div class="chart-wrap">
        <canvas id="stackedChart"></canvas>
      </div>
    </section>

    <section class="policy-sec">
      <div class="sec-bar">
        <h2>월간 대형 인프라·재정·정책 핵심 이슈 4선</h2>
        <span>${escapeHtml(dateParts.isoMonth)} 주요 발표 요약</span>
      </div>
      <div class="pol-grid">
        ${policyCardsHtml}
      </div>
    </section>

    <footer class="atlas-footer">
      <span>자료: World Bank Open Data · ${escapeHtml(sourcesText)}</span>
      <span class="atlas-footer-brand">${escapeHtml(BRAND.blogName)} | ${escapeHtml(BRAND.tracks.monthly.title)} · ${escapeHtml(dateParts.dottedFull)}</span>
    </footer>
  </div>

  <script>${chartJsCode}</script>
  <script>
    Chart.defaults.font.family = "'Noto Sans KR', 'Malgun Gothic', sans-serif";
    const sData = ${stackPayload};

    const stackLabelPlugin = {
      id: 'stackLabelPlugin',
      afterDatasetsDraw(chart) {
        const { ctx } = chart;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        chart.data.datasets.forEach((ds, dsIdx) => {
          const meta = chart.getDatasetMeta(dsIdx);
          meta.data.forEach((bar, idx) => {
            const val = ds.data[idx];
            const midY = (bar.y + bar.base) / 2;
            const segH = Math.abs(bar.base - bar.y);
            if (segH < 22) return;
            ctx.font = '800 17.5px "Noto Sans KR", sans-serif';
            ctx.fillStyle = '#2F241F';
            ctx.fillText(Number(val).toFixed(1), bar.x, midY);
          });
        });

        const topMeta = chart.getDatasetMeta(2);
        ctx.font = '900 21px "Noto Sans KR", sans-serif';
        ctx.fillStyle = '#2F241F';
        topMeta.data.forEach((bar, idx) => {
          ctx.fillText(Number(sData.totals[idx]).toFixed(1) + '%', bar.x, bar.y - 16);
        });

        ctx.restore();
      }
    };

    const maxTotal = Math.max(...sData.totals, 100);

    new Chart(document.getElementById('stackedChart'), {
      type: 'bar',
      data: {
        labels: sData.labels,
        datasets: [
          {
            label: '민간소비',
            data: sData.priv,
            backgroundColor: '#F7E0B2',
            borderColor: '#FFFFFF',
            borderWidth: 1.5,
            barPercentage: 0.62,
          },
          {
            label: '정부소비',
            data: sData.gov,
            backgroundColor: '#BBDCEF',
            borderColor: '#FFFFFF',
            borderWidth: 1.5,
            barPercentage: 0.62,
          },
          {
            label: '총투자',
            data: sData.inv,
            backgroundColor: '#F5C2C2',
            borderColor: '#FFFFFF',
            borderWidth: 1.5,
            borderRadius: { topLeft: 8, topRight: 8 },
            barPercentage: 0.62,
          },
        ],
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 32, left: 10, right: 10 } },
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          x: {
            stacked: true,
            grid: { display: false },
            border: { color: '#D7CBB9', width: 2 },
            ticks: { color: '#2F241F', font: { size: 17.5, weight: '800' }, padding: 8 },
          },
          y: {
            stacked: true,
            min: 0,
            max: Math.ceil((maxTotal + 16) / 10) * 10,
            display: false,
          },
        },
      },
      plugins: [stackLabelPlugin],
    });
  </script>
</body>
</html>`;
}
