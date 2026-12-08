import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validateDataStage,
  validateArtifactsStage,
  writeVerificationReport,
} from './validator.mjs';

/**
 * 이미 생성된 output/(daily|weekly|monthly) 결과물을 즉시 재검증하는 독립 CLI (네트워크·AI 토큰 미사용)
 * 사용법:
 *   node src/common/verify_outputs.mjs                (3개 트랙 최신 폴더 일괄 검증)
 *   node src/common/verify_outputs.mjs daily 2026-12-08
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..', '..');

const TRACK_CONFIG = {
  daily: {
    dataFile: 'daily_data.json',
    markdownFile: 'daily_briefing.md',
    expectedImages: [
      '00_daily_cover.png',
      '01_market_indicators_3x3.png',
      '02_morning_economic_briefing_part1.png',
      '02_morning_economic_briefing_part2.png',
      '03_weather_air_quality.png',
      '04_zodiac_fortune.png',
      '05_horoscope_fortune.png',
    ],
  },
  weekly: {
    dataFile: 'weekly_data.json',
    markdownFile: 'weekly_briefing.md',
    expectedImages: [
      '00_weekly_cover.png',
      '01_weekly_semi_bigtech_returns.png',
      '02_weekly_industry_issues.png',
      '03_weekly_realestate_experts.png',
    ],
  },
  monthly: {
    dataFile: 'monthly_data.json',
    markdownFile: 'monthly_briefing.md',
    expectedImages: [
      '00_monthly_cover.png',
      '01_monthly_macro_gdp_comparison.png',
      '02_monthly_sector_asset_diverging.png',
      '03_monthly_macro_employment_trend.png',
      '04_monthly_infra_policy_brief.png',
    ],
  },
};

function findLatestSubdir(trackDir) {
  if (!fs.existsSync(trackDir)) return null;
  const dirs = fs
    .readdirSync(trackDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  return dirs.length > 0 ? dirs[dirs.length - 1] : null;
}

function verifyTrack(track, explicitTarget = null) {
  const cfg = TRACK_CONFIG[track];
  const baseDir = path.join(ROOT_DIR, 'output', track);
  const targetLabel = explicitTarget || findLatestSubdir(baseDir);

  if (!targetLabel) {
    console.log(`[VERIFY] ${track} 트랙에 검증할 출력 폴더가 없습니다.`);
    return null;
  }

  const outputDir = path.join(baseDir, targetLabel);
  const dataPath = path.join(outputDir, cfg.dataFile);
  if (!fs.existsSync(dataPath)) {
    console.error(`[VERIFY] 데이터 스냅샷 누락: ${dataPath}`);
    return null;
  }

  const data = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
  const dataResult = validateDataStage(track, data);
  const artifactResult = validateArtifactsStage({
    outputDir,
    expectedImages: cfg.expectedImages,
    markdownFile: cfg.markdownFile,
  });

  return writeVerificationReport({
    track,
    targetLabel,
    outputDir,
    dataResult,
    artifactResult,
  });
}

function main() {
  const argTrack = process.argv[2];
  const argTarget = process.argv[3];

  const results = [];
  if (argTrack && TRACK_CONFIG[argTrack]) {
    results.push(verifyTrack(argTrack, argTarget));
  } else {
    for (const track of ['daily', 'weekly', 'monthly']) {
      results.push(verifyTrack(track));
    }
  }

  const hasFail = results.some((r) => r && r.status === 'FAIL');
  if (hasFail) {
    process.exitCode = 2;
  }
}

main();
