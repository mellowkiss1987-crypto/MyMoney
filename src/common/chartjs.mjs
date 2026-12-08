import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHART_UMD_PATH = path.resolve(
  __dirname,
  '..',
  '..',
  'node_modules',
  'chart.js',
  'dist',
  'chart.umd.js'
);

let cachedScript = null;

/**
 * 로컬에 설치된 Chart.js v4 UMD 번들을 인라인 <script>용 문자열로 반환
 * - 외부 CDN 장애/지연 없이 Playwright 헤드리스에서 100% 안정 렌더링
 */
export function getChartJsInlineSource() {
  if (!cachedScript) {
    cachedScript = fs.readFileSync(CHART_UMD_PATH, 'utf-8');
  }
  return cachedScript;
}
