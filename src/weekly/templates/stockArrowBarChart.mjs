import {
  BRAND,
  escapeHtml,
  getBaseCss,
  getSemanticTone,
  renderAtlasHeaderHtml,
} from '../../common/templates/baseStyles.mjs';

/**
 * 레퍼런스 KakaoTalk_20261207_090519623_05.jpg (연합뉴스 스타일) 재현
 * - 미국 주요 반도체주 6선 + 주요 빅테크주 6선 주간(5거래일) 등락률 화살표 막대 차트
 * - 하락: 딥 블루(#2461A8) 하향 화살표 막대 / 상승: 코랄 레드(#D9444B) 상향 화살표 막대
 * - 하단 국내 반도체 대표주(삼성전자·SK하이닉스) 주간 비교 스트립 포함
 */

function buildArrowChartSvg(items, chartId) {
  const width = 880;
  const count = items.length || 6;
  const colW = width / count;
  const barW = 68;
  const headExtra = 15;
  const headH = 26;

  const vals = items.map((i) => Number(i.weeklyChangePct || 0));
  const maxPos = Math.max(0, ...vals);
  const maxNeg = Math.max(0, ...vals.map((v) => (v < 0 ? -v : 0)));
  const hasPos = maxPos > 0.01;
  const hasNeg = maxNeg > 0.01;

  // 상승/하락 비율에 따라 0 기준선(zeroY)과 상/하 여백을 동적 배분해 불필요한 빈 공간 제거
  const topPad = 42;
  const bottomPad = 44;
  const totalChartH = 265;
  let upArea = 0;
  let downArea = 0;

  if (hasPos && hasNeg) {
    const posRatio = maxPos / (maxPos + maxNeg);
    upArea = Math.max(82, Math.min(200, Math.round(totalChartH * posRatio) + 34));
    downArea = Math.max(96, Math.min(230, Math.round(totalChartH * (1 - posRatio)) + 34));
  } else if (hasPos) {
    upArea = 250;
  } else if (hasNeg) {
    downArea = 250;
  } else {
    upArea = 70;
    downArea = 70;
  }

  const labelGap = 38;
  const zeroY = hasPos ? topPad + upArea : topPad + labelGap;
  const svgH = zeroY + (hasNeg ? downArea + bottomPad : 56);

  const scaleMax = Math.max(maxPos, maxNeg, 1);

  const elements = items
    .map((item, idx) => {
      const cx = colW * idx + colW / 2;
      const v = Number(item.weeklyChangePct || 0);
      const isNeg = v < -0.004;
      const isPos = v > 0.004;
      const absV = Math.abs(v);
      const avail = isPos ? upArea - 38 : downArea - 38;
      const groupMax = isPos ? Math.max(maxPos, 0.5) : Math.max(maxNeg, 0.5);
      // 양수·음수가 혼조이고 한쪽 규모가 극히 작을 때도 비율을 유지하되 시인성 확보
      const ratio = absV / scaleMax;
      const totalLen = Math.max(
        34,
        Math.min(avail, Math.round(ratio * Math.max(avail, 60) + (absV / groupMax) * 14))
      );
      const shaftLen = Math.max(8, totalLen - headH);
      const valStr = isPos ? `+${v.toFixed(2)}` : v.toFixed(2);

      // 종목명 위치: 전원 하락이면 기준선 위, 전원 상승이면 기준선 아래, 혼조면 막대 반대쪽
      const nameY = isPos ? zeroY + 26 : zeroY - 14;
      const tickerY = isPos ? zeroY + 44 : zeroY - 34;

      let shape = '';
      let numY = zeroY;
      let numColor = '#111827';

      if (isNeg) {
        const yShaftEnd = zeroY + shaftLen;
        const yTip = zeroY + totalLen;
        const xL = cx - barW / 2;
        const xR = cx + barW / 2;
        shape = `<polygon points="${xL},${zeroY} ${xR},${zeroY} ${xR},${yShaftEnd} ${xR + headExtra},${yShaftEnd} ${cx},${yTip} ${xL - headExtra},${yShaftEnd} ${xL},${yShaftEnd}" fill="#D94854" />`;
        numY = yTip + 28;
        numColor = '#C43641';
      } else if (isPos) {
        const yShaftEnd = zeroY - shaftLen;
        const yTip = zeroY - totalLen;
        const xL = cx - barW / 2;
        const xR = cx + barW / 2;
        shape = `<polygon points="${xL},${zeroY} ${xR},${zeroY} ${xR},${yShaftEnd} ${xR + headExtra},${yShaftEnd} ${cx},${yTip} ${xL - headExtra},${yShaftEnd} ${xL},${yShaftEnd}" fill="#2F7BBF" />`;
        numY = yTip - 12;
        numColor = '#20639B';
      } else {
        shape = `<rect x="${cx - barW / 2}" y="${zeroY - 4}" width="${barW}" height="8" rx="3" fill="#D9A648" />`;
        numY = zeroY - 14;
        numColor = '#7A5714';
      }

      return `
        <g>
          ${shape}
          <text x="${cx}" y="${nameY}" text-anchor="middle" font-size="21" font-weight="700" fill="#111827">${escapeHtml(item.name)}</text>
          <text x="${cx}" y="${tickerY}" text-anchor="middle" font-size="13" font-weight="600" fill="#64748B">${escapeHtml(item.symbol)}</text>
          <text x="${cx}" y="${numY}" text-anchor="middle" font-size="23" font-weight="900" fill="${numColor}" class="tabular">${escapeHtml(valStr)}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg id="${chartId}" width="${width}" height="${svgH}" viewBox="0 0 ${width} ${svgH}" xmlns="http://www.w3.org/2000/svg">
      ${elements}
      <line x1="12" y1="${zeroY}" x2="${width - 12}" y2="${zeroY}" stroke="#475569" stroke-width="1.8" />
    </svg>
  `;
}

export function renderWeeklyStockArrowChartHtml({ dateParts, stockData }) {
  const semiSvg = buildArrowChartSvg(stockData.semiconductors || [], 'semi-chart');
  const bigtechSvg = buildArrowChartSvg(stockData.bigtech || [], 'bigtech-chart');

  const krChipsHtml = (stockData.krChips || [])
    .map((k) => {
      const tone = getSemanticTone({ value: Number(k.weeklyChangePct || 0) });
      const sign = k.weeklyChangePct > 0 ? '+' : '';
      const closeStr = k.latestClose
        ? `${Math.round(k.latestClose).toLocaleString('en-US')}원`
        : '-';
      return `
        <div class="kr-chip-card" style="background:${tone.bg}; border-color:${tone.border};">
          <div>
            <span class="kr-name">${escapeHtml(k.name)}</span>
            <span class="kr-price tabular">${escapeHtml(closeStr)}</span>
          </div>
          <span class="kr-badge tabular" style="background:${tone.badgeBg}; color:${tone.text};">${sign}${k.weeklyChangePct.toFixed(2)}%</span>
        </div>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>주간 주요 반도체·빅테크주 등락률</title>
  <style>
    ${getBaseCss()}
    body {
      width: 960px;
      background: #faf8f4;
      color: #2f241f;
    }
    .sheet {
      width: 960px;
      padding: 28px 36px 26px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .sec-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: #f5c2c2;
      color: #2f241f;
      font-size: 17px;
      font-weight: 900;
      padding: 6px 18px;
      border-radius: 999px;
      letter-spacing: -0.02em;
    }
    .sec-pill.tech {
      background: #bbdcef;
      color: #2f241f;
    }
    .legend {
      display: flex;
      align-items: center;
      gap: 14px;
      font-size: 14.5px;
      font-weight: 800;
      color: #5a4d46;
    }
    .dot-up {
      display: inline-block;
      width: 11px;
      height: 11px;
      border-radius: 2px;
      background: #2f7bbf;
      margin-right: 5px;
    }
    .dot-down {
      display: inline-block;
      width: 11px;
      height: 11px;
      border-radius: 2px;
      background: #d94854;
      margin-right: 5px;
    }
    .chart-wrap {
      display: flex;
      justify-content: center;
      background: #ffffff;
      border: 1.6px solid #e6ddd0;
      border-radius: 16px;
      padding: 10px 0 6px;
      box-shadow: 0 3px 10px rgba(47, 36, 31, 0.05);
    }

    .kr-strip {
      display: grid;
      grid-template-columns: 160px 1fr 1fr;
      align-items: center;
      gap: 14px;
      background: #fdf6e2;
      border: 1.6px solid #e3c78a;
      border-radius: 14px;
      padding: 12px 18px;
    }
    .kr-strip-title {
      font-size: 16px;
      font-weight: 800;
      color: #2f241f;
      line-height: 1.3;
    }
    .kr-chip-card {
      border: 1.5px solid;
      border-radius: 11px;
      padding: 10px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .kr-name {
      font-size: 17px;
      font-weight: 800;
      color: #2f241f;
      margin-right: 8px;
    }
    .kr-price {
      font-size: 15px;
      font-weight: 600;
      color: #5a4d46;
    }
    .kr-badge {
      font-size: 17px;
      font-weight: 900;
      padding: 4px 12px;
      border-radius: 8px;
    }
  </style>
</head>
<body>
  <div class="sheet atlas-bg" id="capture-root">
    ${renderAtlasHeaderHtml({
      trackTitle: BRAND.tracks.weekly.title,
      mainTitle: '미국 주요 반도체·빅테크주 주간 등락률',
      subtitle: `${stockData.periodLabel} · 단위: %`,
      dateLabel: dateParts.isoWeek,
      extraPill: '▲ 상승(블루) · ▼ 하락(레드)',
    })}

    <section class="section-block" style="display:flex;flex-direction:column;gap:8px;">
      <div class="sec-head" style="display:flex;align-items:center;justify-content:space-between;">
        <span class="sec-pill">주요 반도체주 6선</span>
        <div class="legend">
          <span><i class="dot-up"></i>상승(+)</span>
          <span><i class="dot-down"></i>하락(-)</span>
        </div>
      </div>
      <div class="chart-wrap">
        ${semiSvg}
      </div>
    </section>

    <section class="section-block" style="display:flex;flex-direction:column;gap:8px;">
      <div class="sec-head" style="display:flex;align-items:center;justify-content:space-between;">
        <span class="sec-pill tech">주요 빅테크주 6선</span>
        <span style="font-size:14px;color:#5a4d46;font-weight:700;">최근 5거래일 종가 수익률</span>
      </div>
      <div class="chart-wrap">
        ${bigtechSvg}
      </div>
    </section>

    <section class="kr-strip">
      <div class="kr-strip-title">국내 반도체<br/>주간 비교 (5D)</div>
      ${krChipsHtml}
    </section>

    <footer class="atlas-footer">
      <span class="atlas-footer-brand">${escapeHtml(BRAND.blogName)} · ${escapeHtml(BRAND.tracks.weekly.title)}</span>
      <span>자료: Yahoo Finance (NYSE·NASDAQ·KRX) | ${escapeHtml(dateParts.isoWeek)}</span>
    </footer>
  </div>
</body>
</html>`;
}
