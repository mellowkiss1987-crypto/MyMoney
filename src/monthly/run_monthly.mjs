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
import { collectWorldBankMacro } from './collectors/worldBankMacro.mjs';
import { collectMonthlySectors } from './collectors/monthlySectors.mjs';
import { collectMonthlyPolicyInfra } from './collectors/monthlyPolicyInfra.mjs';
import { renderMacroGdpComparisonHtml } from './templates/macroGdpComparison.mjs';
import { renderSectorDivergingBarHtml } from './templates/sectorDivergingBar.mjs';
import { renderMacroEmploymentComboHtml } from './templates/macroEmploymentCombo.mjs';
import { renderInfraPolicyBriefHtml } from './templates/infraPolicyBrief.mjs';
import { buildMonthlyMarkdown } from './templates/monthlyMarkdown.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..', '..');

async function main() {
  const dateParts = getKstDateParts();
  const outputDir = path.join(ROOT_DIR, 'output', 'monthly', dateParts.isoMonth);
  fs.mkdirSync(outputDir, { recursive: true });

  console.log(`\n[MONTHLY] ${dateParts.isoMonth} (${dateParts.koreanFull}) 월간 심층 리포트 파이프라인 시작`);
  console.log(`[MONTHLY] 저장 경로: ${outputDir}\n`);

  // 1. 병렬 수집: World Bank 거시·고용 통계 + Yahoo Finance 12대 업종·자산 월간 수익률 + 대형 정책·인프라 RSS
  console.log('1) World Bank 거시·고용 통계 · 월간 12대 업종 수익률 · 대형 정책·인프라 이슈 병렬 수집 중...');
  const [macroRes, sectorRes, policyRes] = await Promise.allSettled([
    collectWorldBankMacro(),
    collectMonthlySectors(),
    collectMonthlyPolicyInfra(),
  ]);

  const macroData = macroRes.status === 'fulfilled' ? macroRes.value : null;
  const sectorData = sectorRes.status === 'fulfilled' ? sectorRes.value : null;
  const policyData = policyRes.status === 'fulfilled' ? policyRes.value : null;

  if (macroRes.status === 'rejected') {
    console.warn(`   [WARN] World Bank 수집 실패: ${macroRes.reason?.message}`);
  } else {
    const kor = macroData.koreaSnapshot;
    console.log(
      `   -> World Bank 거시 통계 완료 (주요국 ${macroData.gdpComparison.length}개국, 한국 GDP ${kor.gdpGrowth?.value}% / CPI ${kor.cpiInflation?.value}% / 실업률 ${kor.unemployment?.value}%)`
    );
  }

  if (sectorRes.status === 'rejected') {
    console.warn(`   [WARN] 업종·자산 수익률 수집 실패: ${sectorRes.reason?.message}`);
  } else {
    console.log(
      `   -> 월간 12대 업종·자산 수익률 완료 (${sectorData.successCount}/${sectorData.totalCount} 성공)`
    );
    for (const s of sectorData.items) {
      const sign = s.momPct > 0 ? '+' : '';
      console.log(`      - ${s.name.padEnd(10)} (${s.symbol.padEnd(7)}): 1M ${sign}${s.momPct.toFixed(1)}% / 1Y ${s.yoyPct > 0 ? '+' : ''}${s.yoyPct.toFixed(1)}%`);
    }
  }

  if (policyRes.status === 'rejected') {
    console.warn(`   [WARN] 정책·인프라 RSS 수집 실패: ${policyRes.reason?.message}`);
  } else {
    console.log(
      `   -> 대형 인프라·정책 이슈 완료 (후보 ${policyData.totalCandidates}건 중 ${policyData.items.length}선 선정)`
    );
    for (const p of policyData.items) {
      console.log(`      - [${p.theme.label}] ${p.title} (${p.source})`);
    }
  }

  if (!macroData && (!sectorData || sectorData.successCount === 0) && (!policyData || policyData.items.length === 0)) {
    throw new Error('외부 통계 API 및 RSS 피드에 연결할 수 없습니다. 네트워크 접근 권한을 확인해 주세요.');
  }

  // 1-2. [1단계 자동 검증] 수집 데이터 무결성·이상치·출처 검사
  const dataCheckResult = validateDataStage('monthly', {
    dateParts,
    macroData,
    sectorData,
    policyData,
  });
  const dataFailCnt = dataCheckResult.issues.filter((i) => i.severity === 'FAIL').length;
  const dataWarnCnt = dataCheckResult.issues.filter((i) => i.severity === 'WARN').length;
  console.log(
    `   -> [1단계 데이터 검증] 통과 ${dataCheckResult.passedChecks} / 경고 ${dataWarnCnt} / 실패 ${dataFailCnt}`
  );

  // 2. 원본 스냅샷 JSON 저장
  const snapshotPath = path.join(outputDir, 'monthly_data.json');
  fs.writeFileSync(
    snapshotPath,
    JSON.stringify({ dateParts, macroData, sectorData, policyData }, null, 2),
    'utf-8'
  );

  // 3. Chart.js 기반 월간 인포그래픽 5종 (전용 커버 포함) 고해상도 PNG 캡처
  console.log('\n2) 꽃길 월간 인사이트 인포그래픽 5종 렌더링 및 고해상도 PNG 캡처 중...');
  const imageFiles = {
    cover: '00_monthly_cover.png',
    macroGdp: '01_monthly_macro_gdp_comparison.png',
    sectorDiverging: '02_monthly_sector_asset_diverging.png',
    macroEmployment: '03_monthly_macro_employment_trend.png',
    infraPolicy: '04_monthly_infra_policy_brief.png',
  };

  const snap = macroData?.koreaSnapshot || {};
  const topSec = sectorData?.items?.[0];
  const monthlyCoverHighlights = [
    snap.gdpGrowth ? `한국 GDP ${snap.gdpGrowth.value}%` : null,
    snap.cpiInflation ? `물가(CPI) ${snap.cpiInflation.value}%` : null,
    topSec ? `1M 최강세 ${topSec.name} (${topSec.momPct > 0 ? '+' : ''}${topSec.momPct}%)` : null,
  ].filter(Boolean);

  const renderJobs = [
    {
      html: renderBrandCoverHtml({
        track: 'monthly',
        dateLabel: `${dateParts.year}. ${dateParts.mm}`,
        periodBadge: `${dateParts.year}년 ${dateParts.month}월 · 꽃길 월간 인사이트`,
        greeting: '큰 흐름을 읽는 월간 거시·자산 리포트',
        highlights: monthlyCoverHighlights,
      }),
      outputPath: path.join(outputDir, imageFiles.cover),
      width: 1080,
      height: 1080,
      deviceScaleFactor: 2,
      fullPage: false,
      selector: '#capture-root',
    },
  ];
  if (macroData) {
    renderJobs.push({
      html: renderMacroGdpComparisonHtml({ dateParts, macroData }),
      outputPath: path.join(outputDir, imageFiles.macroGdp),
      width: 1120,
      height: 920,
      deviceScaleFactor: 2,
      fullPage: true,
      selector: '#capture-root',
    });
  }
  if (sectorData && sectorData.successCount > 0) {
    renderJobs.push({
      html: renderSectorDivergingBarHtml({ dateParts, sectorData }),
      outputPath: path.join(outputDir, imageFiles.sectorDiverging),
      width: 960,
      height: 1050,
      deviceScaleFactor: 2,
      fullPage: true,
      selector: '#capture-root',
    });
  }
  if (macroData) {
    renderJobs.push({
      html: renderMacroEmploymentComboHtml({ dateParts, macroData }),
      outputPath: path.join(outputDir, imageFiles.macroEmployment),
      width: 980,
      height: 1150,
      deviceScaleFactor: 2,
      fullPage: true,
      selector: '#capture-root',
    });
  }
  if (macroData && policyData) {
    renderJobs.push({
      html: renderInfraPolicyBriefHtml({ dateParts, macroData, policyData }),
      outputPath: path.join(outputDir, imageFiles.infraPolicy),
      width: 1040,
      height: 1200,
      deviceScaleFactor: 2,
      fullPage: true,
      selector: '#capture-root',
    });
  }

  const renderResults = await renderHtmlListToPng(renderJobs);
  for (const r of renderResults) {
    console.log(
      `   -> 생성 완료: ${path.basename(r.outputPath)} (${(r.bytes / 1024).toFixed(1)} KB)`
    );
  }

  // 4. 월간 심층 칼럼형 마크다운 원고 생성
  const mdPath = path.join(outputDir, 'monthly_briefing.md');
  const mdContent = buildMonthlyMarkdown({
    dateParts,
    macroData: macroData || { gdpComparison: [], macroTrendYears: [], gdpComposition: [], koreaSnapshot: {} },
    sectorData: sectorData || { items: [] },
    policyData: policyData || { items: [] },
    imageFiles,
  });
  fs.writeFileSync(mdPath, mdContent, 'utf-8');
  console.log(`   -> 원고 저장: ${path.basename(mdPath)}`);

  // 5. [2단계 자동 검증] 산출물(PNG/MD) 무결성 검사 및 verification_report.md 작성
  const artifactCheckResult = validateArtifactsStage({
    outputDir,
    expectedImages: Object.values(imageFiles),
    markdownFile: 'monthly_briefing.md',
  });
  const verdict = writeVerificationReport({
    track: 'monthly',
    targetLabel: dateParts.isoMonth,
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
    markdownFile: 'monthly_briefing.md',
    imageFiles: Object.values(imageFiles),
    verdict,
    shouldPublish,
  });

  console.log(`[MONTHLY] 작업 완료 -> ${outputDir}\n`);
}

main().catch((err) => {
  console.error('\n[MONTHLY] 실행 중 오류 발생:', err);
  process.exit(1);
});
