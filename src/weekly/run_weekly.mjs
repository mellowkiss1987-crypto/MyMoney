import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getKstDateParts } from '../common/dateUtils.mjs';
import { renderHtmlListToPng } from '../common/browser.mjs';
import {
  validateDataStage,
  validateArtifactsStage,
  writeVerificationReport,
} from '../common/validator.mjs';
import { handleBloggerPublishing } from '../common/bloggerPublisher.mjs';
import { renderBrandCoverHtml } from '../common/templates/brandCover.mjs';
import { collectWeeklyStocks } from './collectors/weeklyStocks.mjs';
import { collectWeeklyIssues } from './collectors/weeklyIssues.mjs';
import { collectWeeklyRealEstate } from './collectors/weeklyRealEstate.mjs';
import { renderWeeklyStockArrowChartHtml } from './templates/stockArrowBarChart.mjs';
import { renderWeeklyIndustryIssuesHtml } from './templates/industryIssuesCard.mjs';
import { renderRealEstateExpertsHtml } from './templates/realEstateExpertsCard.mjs';
import { buildWeeklyMarkdown } from './templates/weeklyMarkdown.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..', '..');

async function main() {
  const dateParts = getKstDateParts();
  const outputDir = path.join(ROOT_DIR, 'output', 'weekly', dateParts.isoWeek);
  fs.mkdirSync(outputDir, { recursive: true });

  console.log(`\n[WEEKLY] ${dateParts.isoWeek} (${dateParts.koreanFull}) 주간 브리핑 파이프라인 시작`);
  console.log(`[WEEKLY] 저장 경로: ${outputDir}\n`);

  // 1. 병렬 데이터 수집: 반도체·빅테크 주간 등락률 + 핵심 산업 이슈 + 주간 부동산 동향
  console.log('1) 반도체·빅테크 5거래일 등락률 · 주간 산업 이슈 · 부동산 동향 병렬 수집 중...');
  const [stockData, issuesData, realEstateData] = await Promise.all([
    collectWeeklyStocks(),
    collectWeeklyIssues(),
    collectWeeklyRealEstate(),
  ]);

  console.log(
    `   -> 주간 종목 등락률: ${stockData.successCount}/${stockData.totalCount} 성공 (${stockData.periodLabel})`
  );
  for (const s of [...stockData.semiconductors, ...stockData.bigtech, ...stockData.krChips]) {
    const sign = s.weeklyChangePct > 0 ? '+' : '';
    console.log(
      `      - ${s.name.padEnd(8)} (${s.symbol.padEnd(9)}): ${sign}${s.weeklyChangePct.toFixed(2)}%`
    );
  }

  console.log(
    `   -> 주간 산업 이슈: 리드 1건 + 핵심 ${issuesData.subIssues.length}건 선정 (후보 ${issuesData.totalCandidates}건)`
  );
  if (issuesData.leadIssue) {
    console.log(`      [LEAD] ${issuesData.leadIssue.title} (${issuesData.leadIssue.source})`);
  }
  for (const item of issuesData.subIssues) {
    console.log(`      - [${item.theme.label}] ${item.title} (${item.source})`);
  }

  console.log(
    `   -> 주간 부동산: 카드 ${realEstateData.cards.length}개 생성 (실명 전문가 인용 ${realEstateData.namedExpertCount}건)`
  );
  for (const c of realEstateData.cards) {
    console.log(`      - ${c.name} (${c.role}) [${c.source}]`);
  }

  if (stockData.successCount === 0 && !issuesData.leadIssue && realEstateData.cards.length === 0) {
    throw new Error('외부 금융 API 및 RSS 피드에 연결할 수 없습니다. 네트워크 접근 권한을 확인해 주세요.');
  }

  // 1-2. [1단계 자동 검증] 수집 데이터 무결성·이상치·출처 검사
  const dataCheckResult = validateDataStage('weekly', {
    dateParts,
    stockData,
    issuesData,
    realEstateData,
  });
  const dataFailCnt = dataCheckResult.issues.filter((i) => i.severity === 'FAIL').length;
  const dataWarnCnt = dataCheckResult.issues.filter((i) => i.severity === 'WARN').length;
  console.log(
    `   -> [1단계 데이터 검증] 통과 ${dataCheckResult.passedChecks} / 경고 ${dataWarnCnt} / 실패 ${dataFailCnt}`
  );

  // 2. 원본 스냅샷 JSON 저장
  const snapshotPath = path.join(outputDir, 'weekly_data.json');
  fs.writeFileSync(
    snapshotPath,
    JSON.stringify({ dateParts, stockData, issuesData, realEstateData }, null, 2),
    'utf-8'
  );

  // 3. 주간 인포그래픽 4종 (전용 커버 포함) 고해상도 PNG 캡처
  console.log('\n2) 꽃길 주간 리포트 인포그래픽 4종 렌더링 및 고해상도 PNG 캡처 중...');
  const imageFiles = {
    cover: '00_weekly_cover.png',
    stockArrows: '01_weekly_semi_bigtech_returns.png',
    industryIssues: '02_weekly_industry_issues.png',
    realEstateExperts: '03_weekly_realestate_experts.png',
  };

  const nvda = (stockData.semiconductors || []).find((s) => s.symbol === 'NVDA');
  const hynix = (stockData.krChips || []).find((s) => s.symbol === '000660.KS');
  const weeklyCoverHighlights = [
    nvda?.ok ? `엔비디아 ${nvda.weeklyChangePct > 0 ? '+' : ''}${nvda.weeklyChangePct.toFixed(1)}%` : null,
    hynix?.ok ? `SK하이닉스 ${hynix.weeklyChangePct > 0 ? '+' : ''}${hynix.weeklyChangePct.toFixed(1)}%` : null,
    realEstateData.headlineTheme ? `부동산: ${realEstateData.headlineTheme}` : null,
  ].filter(Boolean);

  const renderResults = await renderHtmlListToPng([
    {
      html: renderBrandCoverHtml({
        track: 'weekly',
        dateLabel: dateParts.isoWeek,
        periodBadge: `${dateParts.koreanFull} · 꽃길 주간 리포트`,
        greeting: '한 주를 정리하는 든든한 투자 인사이트',
        highlights: weeklyCoverHighlights,
      }),
      outputPath: path.join(outputDir, imageFiles.cover),
      width: 1080,
      height: 1080,
      deviceScaleFactor: 2,
      fullPage: false,
      selector: '#capture-root',
    },
    {
      html: renderWeeklyStockArrowChartHtml({ dateParts, stockData }),
      outputPath: path.join(outputDir, imageFiles.stockArrows),
      width: 960,
      height: 1200,
      deviceScaleFactor: 2,
      fullPage: true,
      selector: '#capture-root',
    },
    {
      html: renderWeeklyIndustryIssuesHtml({ dateParts, issuesData }),
      outputPath: path.join(outputDir, imageFiles.industryIssues),
      width: 1000,
      height: 1300,
      deviceScaleFactor: 2,
      fullPage: true,
      selector: '#capture-root',
    },
    {
      html: renderRealEstateExpertsHtml({ dateParts, realEstateData }),
      outputPath: path.join(outputDir, imageFiles.realEstateExperts),
      width: 1080,
      height: 820,
      deviceScaleFactor: 2,
      fullPage: true,
      selector: '#capture-root',
    },
  ]);

  for (const r of renderResults) {
    console.log(
      `   -> 생성 완료: ${path.basename(r.outputPath)} (${(r.bytes / 1024).toFixed(1)} KB)`
    );
  }

  // 4. 주간 블로그 원고(.md) 생성
  const mdPath = path.join(outputDir, 'weekly_briefing.md');
  const mdContent = buildWeeklyMarkdown({
    dateParts,
    stockData,
    issuesData,
    realEstateData,
    imageFiles,
  });
  fs.writeFileSync(mdPath, mdContent, 'utf-8');
  console.log(`   -> 원고 저장: ${path.basename(mdPath)}`);

  // 5. [2단계 자동 검증] 산출물(PNG/MD) 무결성 검사 및 verification_report.md 작성
  const artifactCheckResult = validateArtifactsStage({
    outputDir,
    expectedImages: Object.values(imageFiles),
    markdownFile: 'weekly_briefing.md',
  });
  const verdict = writeVerificationReport({
    track: 'weekly',
    targetLabel: dateParts.isoWeek,
    outputDir,
    dataResult: dataCheckResult,
    artifactResult: artifactCheckResult,
  });
  if (verdict.status === 'FAIL') {
    process.exitCode = 2;
  }

  // 6. 블로거 HTML 미리보기 생성 및 (--publish 시) 검증 게이트 기반 자동 발행
  const shouldPublish =
    process.argv.includes('--publish') || process.env.AUTO_PUBLISH_BLOGGER === 'true';
  await handleBloggerPublishing({
    rootDir: ROOT_DIR,
    outputDir,
    markdownFile: 'weekly_briefing.md',
    imageFiles: Object.values(imageFiles),
    verdict,
    shouldPublish,
  });

  console.log(`[WEEKLY] 작업 완료 -> ${outputDir}\n`);
}

main().catch((err) => {
  console.error('\n[WEEKLY] 실행 중 오류 발생:', err);
  process.exit(1);
});
