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
import { collectMarketIndicators } from './collectors/marketIndicators.mjs';
import { collectMorningNews } from './collectors/morningNews.mjs';
import { collectWeatherAndAir } from './collectors/weatherAir.mjs';
import { generateDailyFortunes } from './collectors/fortune.mjs';
import { collectCoverAsset } from './collectors/coverImage.mjs';
import { renderMarketGrid3x3Html } from './templates/marketGrid3x3.mjs';
import {
  renderMorningBriefingPart1Html,
  renderMorningBriefingPart2Html,
} from './templates/morningBriefing10.mjs';
import { renderWeatherAirHtml } from './templates/weatherAirCard.mjs';
import { renderZodiacFortuneHtml } from './templates/zodiacFortuneCard.mjs';
import { renderHoroscopeFortuneHtml } from './templates/horoscopeFortuneCard.mjs';
import { buildDailyMarkdown } from './templates/markdownPost.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..', '..');

async function main() {
  const dateParts = getKstDateParts();
  const outputDir = path.join(ROOT_DIR, 'output', 'daily', dateParts.isoDate);
  fs.mkdirSync(outputDir, { recursive: true });

  console.log(`\n[DAILY] ${dateParts.koreanFull} 전체 데일리 브리핑 파이프라인 시작`);
  console.log(`[DAILY] 저장 경로: ${outputDir}\n`);

  // 1. 병렬 수집: 9대 시장 지표 + 표지 배경 + 전국/세계 날씨 & 미세먼지
  console.log('1) 주요 시장 지표 · 전국 날씨/미세먼지 · 표지 배경 병렬 수집 중...');
  const [marketData, coverAsset, weatherResult] = await Promise.all([
    collectMarketIndicators(),
    collectCoverAsset({ rootDir: ROOT_DIR, dateParts }),
    collectWeatherAndAir(dateParts).catch((err) => {
      console.warn(`   [WARN] 날씨/미세먼지 수집 실패: ${err.message}`);
      return null;
    }),
  ]);

  console.log(
    `   -> 시장 지표: ${marketData.successCount}/${marketData.totalCount} 성공`
  );
  for (const item of marketData.items) {
    const status = item.ok ? 'OK' : `FAIL (${item.error})`;
    console.log(
      `      - ${item.label.padEnd(8)} : ${String(item.formattedPrice).padStart(12)} (${item.formattedChange}) [${item.source}] ${status}`
    );
  }
  console.log(`   -> 표지 배경: ${coverAsset.source} (${coverAsset.greeting})`);
  if (weatherResult) {
    console.log(
      `   -> 전국 날씨/미세먼지: 국내 ${weatherResult.cities.length}개 도시 · 대기질 ${weatherResult.dustRegions.length}개 권역 · 세계 ${weatherResult.worldCities.length}개 도시 수집 완료`
    );
  }

  // 2. 최신 경제 뉴스 10선 수집
  console.log('\n2) 국내외 주요 경제 뉴스 10선 RSS 수집 중...');
  const newsData = await collectMorningNews(marketData);
  const okFeeds = newsData.feedStats.filter((f) => f.ok).length;
  console.log(
    `   -> 완료 (RSS ${okFeeds}/${newsData.feedStats.length}개 연결, 후보 ${newsData.totalCollected}건 중 핵심 ${newsData.items.length}선 선정)`
  );
  for (const n of newsData.items) {
    console.log(`      ${String(n.rank).padStart(2, '0')}. [${n.category.label}] ${n.title} (${n.source})`);
  }

  if (marketData.successCount === 0 && newsData.items.length === 0) {
    throw new Error('외부 금융 API 및 RSS 피드에 연결할 수 없습니다. 네트워크 접근 권한을 확인해 주세요.');
  }

  // 3. 오늘의 띠별·별자리 운세 생성
  console.log('\n3) 오늘의 띠별·별자리 운세 생성 중...');
  const fortuneData = generateDailyFortunes(dateParts);
  console.log(
    `   -> 완료 (일진: ${fortuneData.ganji}, 12간지 60줄 + 12별자리 생성)`
  );

  // 3-2. [1단계 자동 검증] 수집 데이터 무결성·이상치·뉴스 신뢰도 검사
  const dataCheckResult = validateDataStage('daily', {
    dateParts,
    marketData,
    newsData,
    weatherData: weatherResult,
    fortuneData,
  });
  const dataFailCnt = dataCheckResult.issues.filter((i) => i.severity === 'FAIL').length;
  const dataWarnCnt = dataCheckResult.issues.filter((i) => i.severity === 'WARN').length;
  console.log(
    `   -> [1단계 데이터 검증] 통과 ${dataCheckResult.passedChecks} / 경고 ${dataWarnCnt} / 실패 ${dataFailCnt}`
  );

  // 4. 수집 스냅샷 JSON 저장 (이미지 바이너리 제외해 용량 경량화)
  const snapshotPath = path.join(outputDir, 'daily_data.json');
  const slimNews = {
    ...newsData,
    items: newsData.items.map(({ imageDataUri, ...rest }) => ({
      ...rest,
      hasThumbnail: Boolean(imageDataUri),
    })),
  };
  fs.writeFileSync(
    snapshotPath,
    JSON.stringify(
      {
        dateParts,
        coverMeta: { source: coverAsset.source, greeting: coverAsset.greeting, season: coverAsset.season },
        marketData,
        newsData: slimNews,
        weatherData: weatherResult,
        fortuneData,
      },
      null,
      2
    ),
    'utf-8'
  );

  // 5. 전체 7종 HTML 템플릿 -> Playwright 고해상도 PNG 일괄 렌더링 (뉴스 10선 2장 분할)
  console.log('\n4) 꽃길 모닝 브리핑 인포그래픽 7종 렌더링 및 고해상도 PNG 캡처 중...');
  const imageFiles = {
    cover: '00_daily_cover.png',
    marketGrid: '01_market_indicators_3x3.png',
    morningBriefingPart1: '02_morning_economic_briefing_part1.png',
    morningBriefingPart2: '02_morning_economic_briefing_part2.png',
    weatherAir: '03_weather_air_quality.png',
    zodiacFortune: '04_zodiac_fortune.png',
    horoscopeFortune: '05_horoscope_fortune.png',
  };

  const kospiItem = marketData.items.find((i) => i.id === 'kospi');
  const fxItem = marketData.items.find((i) => i.id === 'usdkrw');
  const btcItem = marketData.items.find((i) => i.id === 'btc');
  const coverHighlights = [
    kospiItem?.ok ? `코스피 ${kospiItem.formattedPrice} (${kospiItem.formattedChange})` : null,
    fxItem?.ok ? `원·달러 ${fxItem.tablePrice}원` : null,
    btcItem?.ok ? `비트코인 ${btcItem.formattedChange}` : null,
  ].filter(Boolean);

  const renderJobs = [
    {
      html: renderBrandCoverHtml({
        track: 'daily',
        dateLabel: dateParts.coverHeader,
        periodBadge: '매일 아침 7시 · 꽃길 모닝 브리핑',
        greeting: coverAsset.greeting,
        highlights: coverHighlights,
        bgPhotoDataUri: coverAsset.dataUri,
      }),
      outputPath: path.join(outputDir, imageFiles.cover),
      width: 1080,
      height: 1080,
      deviceScaleFactor: 2,
      fullPage: false,
      selector: '#capture-root',
    },
    {
      html: renderMarketGrid3x3Html(marketData, dateParts),
      outputPath: path.join(outputDir, imageFiles.marketGrid),
      width: 1080,
      height: 1080,
      deviceScaleFactor: 2,
      fullPage: false,
      selector: '#capture-root',
    },
    {
      html: renderMorningBriefingPart1Html({ dateParts, newsData }),
      outputPath: path.join(outputDir, imageFiles.morningBriefingPart1),
      width: 1040,
      height: 1500,
      deviceScaleFactor: 2,
      fullPage: true,
      selector: '#capture-root',
    },
    {
      html: renderMorningBriefingPart2Html({ dateParts, marketData, newsData }),
      outputPath: path.join(outputDir, imageFiles.morningBriefingPart2),
      width: 1040,
      height: 1700,
      deviceScaleFactor: 2,
      fullPage: true,
      selector: '#capture-root',
    },
  ];

  if (weatherResult) {
    renderJobs.push({
      html: renderWeatherAirHtml({ dateParts, weatherData: weatherResult }),
      outputPath: path.join(outputDir, imageFiles.weatherAir),
      width: 920,
      height: 1400,
      deviceScaleFactor: 2,
      fullPage: true,
      selector: '#capture-root',
    });
  }

  renderJobs.push(
    {
      html: renderZodiacFortuneHtml({ dateParts, fortuneData }),
      outputPath: path.join(outputDir, imageFiles.zodiacFortune),
      width: 1080,
      height: 1320,
      deviceScaleFactor: 2,
      fullPage: true,
      selector: '#capture-root',
    },
    {
      html: renderHoroscopeFortuneHtml({ dateParts, fortuneData }),
      outputPath: path.join(outputDir, imageFiles.horoscopeFortune),
      width: 1080,
      height: 1320,
      deviceScaleFactor: 2,
      fullPage: true,
      selector: '#capture-root',
    }
  );

  const renderResults = await renderHtmlListToPng(renderJobs);
  for (const r of renderResults) {
    console.log(
      `   -> 생성 완료: ${path.basename(r.outputPath)} (${(r.bytes / 1024).toFixed(1)} KB)`
    );
  }

  // 6. 블로그 발행용 Markdown 원고 생성
  const mdPath = path.join(outputDir, 'daily_briefing.md');
  const mdContent = buildDailyMarkdown({
    dateParts,
    marketData,
    newsData,
    weatherData: weatherResult,
    fortuneData,
    imageFiles,
  });
  fs.writeFileSync(mdPath, mdContent, 'utf-8');
  console.log(`   -> 원고 저장: ${path.basename(mdPath)}`);

  // 7. [2단계 자동 검증] 산출물(PNG/MD) 무결성 검사 및 verification_report.md 작성
  const expectedImages = weatherResult
    ? Object.values(imageFiles)
    : Object.entries(imageFiles)
        .filter(([k]) => k !== 'weatherAir')
        .map(([, v]) => v);
  const artifactCheckResult = validateArtifactsStage({
    outputDir,
    expectedImages,
    markdownFile: 'daily_briefing.md',
  });
  const verdict = writeVerificationReport({
    track: 'daily',
    targetLabel: dateParts.isoDate,
    outputDir,
    dataResult: dataCheckResult,
    artifactResult: artifactCheckResult,
  });
  if (verdict.status === 'FAIL') {
    process.exitCode = 2;
  }

  // 8. 블로거 HTML 미리보기 생성 및 (--publish 시) 검증 게이트 기반 자동 발행
  const shouldPublish =
    process.argv.includes('--publish') || process.env.AUTO_PUBLISH_BLOGGER === 'true';
  await handleBloggerPublishing({
    rootDir: ROOT_DIR,
    outputDir,
    markdownFile: 'daily_briefing.md',
    imageFiles: expectedImages,
    verdict,
    shouldPublish,
  });

  console.log(`[DAILY] 작업 완료 -> ${outputDir}\n`);
}

main().catch((err) => {
  console.error('\n[DAILY] 실행 중 오류 발생:', err);
  process.exit(1);
});
