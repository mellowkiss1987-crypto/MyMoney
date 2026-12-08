import fs from 'node:fs';
import path from 'node:path';
import { jaccard, tokenize } from './newsUtils.mjs';

/**
 * 100% 로컬 Node.js 기반 무토큰(Zero-AI) 자동 데이터·산출물 검증 모듈
 * - 1단계 (데이터 수집 직후): 수치 무결성·이상치·신선도·뉴스 출처/중복/노이즈 검사
 * - 2단계 (PNG/MD 생성 직후): PNG 파일 크기·헤더 무결성, 마크다운 빈 섹션·undefined/NaN 전수 검사
 * - 결과: 출력 폴더에 verification_report.md 자동 생성 및 최종 판정(PASS / WARN / FAIL) 반환
 */

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MIN_PNG_BYTES = 20 * 1024; // 20 KB

const NOISE_RULES = [
  {
    id: 'html_tag',
    severity: 'FAIL',
    label: 'HTML 태그 잔존',
    regex: /<\/?[a-z][a-z0-9]*(?:\s[^>]*)?>/i,
    fix: 'stripHtml() 정제 로직을 통과하도록 수집기 확인',
  },
  {
    id: 'email',
    severity: 'WARN',
    label: '기자 이메일 포함',
    regex: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
    fix: '이메일 패턴 제거 필터 적용',
  },
  {
    id: 'byline',
    severity: 'WARN',
    label: '기자 바이라인 잔존',
    regex: /(\([가-힣\s]+=(?:연합뉴스|뉴스1)\)|\[[가-힣\s]+=뉴시스\]|[가-힣]{2,4}\s*기자\s*=)/,
    fix: '바이라인 정규식 치환 규칙 보강',
  },
  {
    id: 'copyright_ad',
    severity: 'WARN',
    label: '저작권·구독·광고 문구 혼입',
    regex: /(무단\s*전재|재배포\s*금지|재판매\s*및\s*DB|자료사진|Google\s*검색에서|더\s*자주\s*볼\s*수|구독\s*신청|보도\s*기준\s*당일|후속\s*일정\s*점검\s*필요)/i,
    fix: '노이즈 문단 필터 키워드 목록에 추가',
  },
  {
    id: 'truncation',
    severity: 'WARN',
    label: '단어 중간 잘림(.../…)',
    regex: /(\.{3}|…)\s*$/,
    fix: '어절·문장 경계 기반 자연 절단(trimNaturally) 적용',
  },
];

function createBucket() {
  const issues = [];
  let passedChecks = 0;

  return {
    pass() {
      passedChecks++;
    },
    fail(category, target, reason, fix) {
      issues.push({ severity: 'FAIL', category, target, reason, fix });
    },
    warn(category, target, reason, fix) {
      issues.push({ severity: 'WARN', category, target, reason, fix });
    },
    getSummary() {
      return { passedChecks, issues };
    },
  };
}

function isInvalidNumber(v) {
  return v === null || v === undefined || typeof v !== 'number' || !Number.isFinite(v);
}

function isWeekdayKst(date = new Date()) {
  const dayStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    weekday: 'short',
  }).format(date);
  return !['Sat', 'Sun'].includes(dayStr);
}

function checkNewsItemCredibility(bucket, item, { labelPrefix, checkAge48h = false, refNowMs }) {
  const title = item.title || item.articleTitle || item.name || '(제목 없음)';
  const tag = `${labelPrefix} ${title.slice(0, 28)}`;

  // 1) 언론사명 필수
  if (!item.source || String(item.source).trim().length < 2 || item.source === '수집 실패') {
    bucket.fail('뉴스 신뢰도', tag, '언론사명(source) 누락', 'RSS 파서에서 언론사명을 명시적으로 매핑');
  } else {
    bucket.pass();
  }

  // 2) 원문 URL(https://) 필수
  const link = item.link || '';
  if (!/^https:\/\/\S+/i.test(link)) {
    bucket.fail('뉴스 신뢰도', tag, `유효한 원문 URL(https://) 누락 (${link || '없음'})`, 'RSS item.link 수집 여부 확인');
  } else {
    bucket.pass();
  }

  // 3) 발행일시(pubDate) 존재 및 일간 48시간 이내 여부
  if (!item.pubDate || Number.isNaN(new Date(item.pubDate).getTime())) {
    bucket.warn('뉴스 신뢰도', tag, '발행일시(pubDate) 누락', '수집기 결과 객체에 item.pubDate(ISO 문자열) 포함');
  } else {
    const ageHours = (refNowMs - new Date(item.pubDate).getTime()) / 3_600_000;
    if (checkAge48h && ageHours > 48) {
      bucket.warn(
        '뉴스 신선도',
        tag,
        `발행 후 ${ageHours.toFixed(1)}시간 경과 (48시간 초과 구기사)`,
        '최근 48시간 이내 기사만 통과하도록 필터링 기준 강화'
      );
    } else {
      bucket.pass();
    }
  }

  // 4) 요약 텍스트 노이즈 전수 검사
  const texts = [];
  if (Array.isArray(item.bullets)) texts.push(...item.bullets);
  if (typeof item.summary === 'string') texts.push(item.summary);
  if (typeof item.detail === 'string' && item.detail) texts.push(item.detail);
  if (typeof item.quote === 'string') texts.push(item.quote);
  if (typeof item.leadSummary === 'string') texts.push(item.leadSummary);

  if (texts.length === 0) {
    bucket.fail('텍스트 무결성', tag, '요약 본문 텍스트가 비어 있음', '본문 문단 또는 RSS 요약 추출 확인');
    return;
  }

  for (const t of texts) {
    const str = String(t || '');
    for (const rule of NOISE_RULES) {
      if (rule.regex.test(str)) {
        const snippet = str.length > 52 ? `${str.slice(0, 52)}...` : str;
        if (rule.severity === 'FAIL') {
          bucket.fail('텍스트 노이즈', tag, `${rule.label} 감지 ("${snippet}")`, rule.fix);
        } else {
          bucket.warn('텍스트 노이즈', tag, `${rule.label} 감지 ("${snippet}")`, rule.fix);
        }
      }
    }
  }
  bucket.pass();
}

function checkDuplicateHeadlines(bucket, items, label) {
  const tokenSets = items.map((it) => tokenize(it.title || it.articleTitle || ''));
  let dupFound = false;
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const sim = jaccard(tokenSets[i], tokenSets[j]);
      if (sim >= 0.5) {
        dupFound = true;
        bucket.warn(
          '중복 기사',
          `${label} #${i + 1} ↔ #${j + 1}`,
          `유사도 ${(sim * 100).toFixed(0)}% 중복 의심 ("${(items[i].title || '').slice(0, 24)}" / "${(items[j].title || '').slice(0, 24)}")`,
          '중복 제거 Jaccard 임계값을 0.30~0.35 수준으로 유지'
        );
      }
    }
  }
  if (!dupFound && items.length > 0) bucket.pass();
}

/**
 * 1단계 검증: 트랙별 수집 데이터 무결성·이상치·신뢰도 검사
 */
export function validateDataStage(track, data) {
  const bucket = createBucket();
  const collectedRefMs = new Date(
    data?.marketData?.collectedAt ||
      data?.stockData?.collectedAt ||
      data?.macroData?.collectedAt ||
      Date.now()
  ).getTime();
  const weekday = isWeekdayKst(new Date(collectedRefMs));

  if (track === 'daily') {
    const items = data?.marketData?.items || [];
    if (items.length !== 9) {
      bucket.fail('수치 무결성', '3x3 시장 지표', `기대 9개 지표 중 ${items.length}개만 존재`, 'marketIndicators.mjs 수집 대상 확인');
    }

    for (const m of items) {
      const target = `시장지표[${m.label}]`;
      if (!m.ok || isInvalidNumber(m.price) || m.price <= 0) {
        bucket.fail('수치 무결성', target, `비정상 가격 값 (${m.price})`, `${m.source} API 응답 및 폴백 점검`);
        continue;
      }
      if (isInvalidNumber(m.changePct)) {
        bucket.fail('수치 무결성', target, `등락률 누락/NaN (${m.changePct})`, '전일 종가 계산 로직 점검');
        continue;
      }
      bucket.pass();

      // 이상치 검사
      const isEquityIndex = ['kospi', 'kosdaq', 'kospi100', 'nasdaq', 'sp500', 'dow'].includes(m.id);
      if (isEquityIndex && Math.abs(m.changePct) > 15) {
        bucket.warn('이상치 감지', target, `일간 등락률 ${m.changePct.toFixed(2)}% (±15% 초과)`, '주식 분할·API 전일 종가 오류 여부 확인');
      } else if (m.id === 'usdkrw' && Math.abs(m.changePct) > 5) {
        bucket.warn('이상치 감지', target, `환율 일간 변동 ${m.changePct.toFixed(2)}% (±5% 초과)`, '환율 시세 소스 교차 검증 필요');
      } else if (m.id === 'usdkrw' && (m.price < 900 || m.price > 2000)) {
        bucket.warn('이상치 감지', target, `원/달러 환율 범위 이탈 (${m.price}원)`, '환율 단위/심볼(KRW=X) 확인');
      } else if (['gold', 'btc'].includes(m.id) && Math.abs(m.changePct) > 25) {
        bucket.warn('이상치 감지', target, `원자재·암호화폐 일간 급변 ${m.changePct.toFixed(2)}% (±25% 초과)`, '거래소 시세 이상 여부 확인');
      } else {
        bucket.pass();
      }

      // 신선도 검사 (평일 기준 72시간 초과 경고, 월요일 오전 등 주말 경과 감안 시 84시간)
      if (m.asOf && !Number.isNaN(new Date(m.asOf).getTime())) {
        const lagHours = (collectedRefMs - new Date(m.asOf).getTime()) / 3_600_000;
        const limitHours = weekday ? 72 : 96;
        if (lagHours > limitHours) {
          bucket.warn(
            '데이터 신선도',
            target,
            `지표 기준 시각이 수집 시점보다 ${lagHours.toFixed(1)}시간 지연됨 (기준: ${limitHours}h)`,
            '휴장일 여부 확인 또는 최신 거래일 API 엔드포인트 점검'
          );
        } else {
          bucket.pass();
        }
      }
    }

    // 날씨 & 미세먼지 검사
    const weather = data?.weatherData;
    if (!weather) {
      bucket.warn('날씨 무결성', '전국 날씨/미세먼지', '날씨 데이터 수집 누락', 'Open-Meteo API 연결 상태 확인');
    } else {
      const cities = weather.cities || [];
      if (cities.length < 10) {
        bucket.fail('날씨 무결성', '국내 도시 날씨', `국내 도시 수 부족 (${cities.length}개)`, 'weatherAir.mjs KR_CITIES 수집 확인');
      }
      for (const c of cities) {
        if (isInvalidNumber(c.minTemp) || isInvalidNumber(c.maxTemp)) {
          bucket.fail('날씨 무결성', `날씨[${c.name}]`, `기온 값 누락/NaN (${c.minTemp}~${c.maxTemp})`, 'Open-Meteo daily 응답 확인');
        } else if (c.minTemp > c.maxTemp) {
          bucket.fail('날씨 무결성', `날씨[${c.name}]`, `최저기온(${c.minTemp}℃)이 최고기온(${c.maxTemp}℃)보다 높음`, '기온 필드 매핑 확인');
        } else if (c.minTemp < -35 || c.maxTemp > 45) {
          bucket.warn('이상치 감지', `날씨[${c.name}]`, `비정상 기온 감지 (${c.minTemp}~${c.maxTemp}℃)`, 'Open-Meteo 좌표/단위 확인');
        } else {
          bucket.pass();
        }
      }
      const dustRegions = weather.dustRegions || [];
      for (const r of dustRegions) {
        if (r.pm10 === null || r.pm10 === undefined || !Number.isFinite(r.pm10)) {
          bucket.warn('날씨 무결성', `미세먼지[${r.label}]`, 'PM10 실측값 누락', 'Open-Meteo Air Quality API 확인');
        } else {
          bucket.pass();
        }
      }
    }

    // 일간 경제 뉴스 10선 검사
    const newsItems = data?.newsData?.items || [];
    if (newsItems.length < 10) {
      bucket.warn('뉴스 수량', '경제 뉴스 10선', `선정 기사 수 ${newsItems.length}건 (10건 미만)`, 'RSS 피드 연결 수 및 중복 임계값 점검');
    }
    for (const n of newsItems) {
      checkNewsItemCredibility(bucket, n, {
        labelPrefix: `[뉴스 #${n.rank}]`,
        checkAge48h: true,
        refNowMs: collectedRefMs,
      });
    }
    checkDuplicateHeadlines(bucket, newsItems, '일간 뉴스');
  }

  if (track === 'weekly') {
    const stocks = [
      ...(data?.stockData?.semiconductors || []),
      ...(data?.stockData?.bigtech || []),
      ...(data?.stockData?.krChips || []),
    ];
    if (stocks.length === 0) {
      bucket.fail('수치 무결성', '주간 반도체·빅테크 종목', '수집된 종목 데이터가 0건', 'weeklyStocks.mjs Yahoo Finance 연결 점검');
    }
    for (const s of stocks) {
      const target = `주간종목[${s.name}]`;
      if (!s.ok || isInvalidNumber(s.latestClose) || s.latestClose <= 0 || isInvalidNumber(s.weeklyChangePct)) {
        bucket.fail('수치 무결성', target, `종가(${s.latestClose}) 또는 주간 등락률(${s.weeklyChangePct}) 오류`, 'Yahoo Finance 심볼 및 응답 확인');
      } else if (Math.abs(s.weeklyChangePct) > 40) {
        bucket.warn('이상치 감지', target, `주간 등락률 ${s.weeklyChangePct.toFixed(2)}% (±40% 초과)`, '액면분할/급변동 사실 여부 확인');
      } else {
        bucket.pass();
      }
    }

    const issueItems = [
      ...(data?.issuesData?.leadIssue ? [data.issuesData.leadIssue] : []),
      ...(data?.issuesData?.subIssues || []),
    ];
    if (issueItems.length < 3) {
      bucket.warn('뉴스 수량', '주간 핵심 산업 이슈', `선정 이슈 ${issueItems.length}건 (최소 3건 권장)`, 'weeklyIssues.mjs RSS 피드 점검');
    }
    for (let i = 0; i < issueItems.length; i++) {
      checkNewsItemCredibility(bucket, issueItems[i], {
        labelPrefix: `[주간이슈 #${i + 1}]`,
        checkAge48h: false,
        refNowMs: collectedRefMs,
      });
    }
    checkDuplicateHeadlines(bucket, issueItems, '주간 이슈');

    const reCards = data?.realEstateData?.cards || [];
    if (reCards.length < 4) {
      bucket.warn('뉴스 수량', '주간 부동산 전문가 카드', `카드 ${reCards.length}개 (4개 미만)`, 'weeklyRealEstate.mjs 수집 범위 확인');
    }
    for (let i = 0; i < reCards.length; i++) {
      checkNewsItemCredibility(bucket, reCards[i], {
        labelPrefix: `[부동산 #${i + 1}]`,
        checkAge48h: false,
        refNowMs: collectedRefMs,
      });
    }
  }

  if (track === 'monthly') {
    const macro = data?.macroData;
    if (!macro) {
      bucket.fail('수치 무결성', 'World Bank 거시통계', '거시경제 데이터 객체 누락', 'worldBankMacro.mjs API 연결 확인');
    } else {
      for (const g of macro.gdpComparison || []) {
        const target = `GDP비교[${g.name}]`;
        if (isInvalidNumber(g.prevValue) || isInvalidNumber(g.latestValue)) {
          bucket.fail('수치 무결성', target, `GDP 성장률 누락/NaN (${g.prevValue}, ${g.latestValue})`, 'World Bank 지표 파싱 확인');
        } else if (g.prevValue === 0 && g.latestValue === 0) {
          bucket.fail('수치 무결성', target, '직전·최신 GDP 성장률이 모두 0.0% (API 누락 의심)', 'World Bank 연도 범위/페이지네이션 확인');
        } else if (Math.abs(g.latestValue) > 25) {
          bucket.warn('이상치 감지', target, `연간 GDP 성장률 ${g.latestValue}% (±25% 초과)`, 'World Bank 원천 통계 확인');
        } else {
          bucket.pass();
        }
      }

      if ((macro.macroTrendYears || []).length < 5) {
        bucket.fail('수치 무결성', '한국 GDP·물가 장기 추이', `연도 시계열 부족 (${(macro.macroTrendYears || []).length}개년)`, 'World Bank KOR GDP/CPI 연도 매칭 확인');
      } else {
        bucket.pass();
      }

      for (const t of macro.incomeEmploymentTrend || []) {
        if (isInvalidNumber(t.gdpPerCapitaUsd) || t.gdpPerCapitaUsd <= 0 || isInvalidNumber(t.unemploymentPct) || t.unemploymentPct <= 0) {
          bucket.fail('수치 무결성', `소득·고용[${t.year}]`, `1인당 GDP(${t.gdpPerCapitaUsd}) 또는 실업률(${t.unemploymentPct}) 비정상`, 'World Bank KOR 시계열 확인');
        } else {
          bucket.pass();
        }
      }

      for (const c of macro.gdpComposition || []) {
        if (
          isInvalidNumber(c.privateConsumption) || c.privateConsumption <= 0 ||
          isInvalidNumber(c.governmentConsumption) || c.governmentConsumption <= 0 ||
          isInvalidNumber(c.grossInvestment) || c.grossInvestment <= 0
        ) {
          bucket.fail('수치 무결성', `GDP지출구성[${c.year}]`, '소비·투자 구성비 중 0 이하/누락 존재', 'World Bank 지출 구성 지표 확인');
        } else {
          bucket.pass();
        }
      }
    }

    const sectors = data?.sectorData?.items || [];
    if (sectors.length < 10) {
      bucket.fail('수치 무결성', '월간 업종·자산군', `수집 항목 부족 (${sectors.length}개)`, 'monthlySectors.mjs 확인');
    }
    for (const s of sectors) {
      const target = `월간자산[${s.name}]`;
      if (!s.ok || isInvalidNumber(s.latestClose) || s.latestClose <= 0 || isInvalidNumber(s.momPct)) {
        bucket.fail('수치 무결성', target, `종가(${s.latestClose}) 또는 월간 수익률(${s.momPct}) 오류`, 'Yahoo Finance 심볼 확인');
      } else if (Math.abs(s.momPct) > 50) {
        bucket.warn('이상치 감지', target, `월간 등락률 ${s.momPct}% (±50% 초과)`, '고변동 자산 시세 재확인');
      } else {
        bucket.pass();
      }
    }

    const policies = data?.policyData?.items || [];
    if (policies.length < 4) {
      bucket.warn('뉴스 수량', '월간 정책·인프라 이슈', `선정 이슈 ${policies.length}건 (4건 미만)`, 'monthlyPolicyInfra.mjs RSS 점검');
    }
    for (let i = 0; i < policies.length; i++) {
      checkNewsItemCredibility(bucket, policies[i], {
        labelPrefix: `[월간정책 #${i + 1}]`,
        checkAge48h: false,
        refNowMs: collectedRefMs,
      });
    }
    checkDuplicateHeadlines(bucket, policies, '월간 정책');
  }

  return bucket.getSummary();
}

/**
 * 2단계 검증: 산출물(PNG / Markdown) 무결성 검사
 */
export function validateArtifactsStage({ outputDir, expectedImages = [], markdownFile }) {
  const bucket = createBucket();

  // 1) PNG 파일 존재, 시그니처, 최소 20KB 용량 검증
  for (const imgName of expectedImages) {
    const fullPath = path.join(outputDir, imgName);
    if (!fs.existsSync(fullPath)) {
      bucket.fail('산출물(PNG)', imgName, 'PNG 파일이 생성되지 않음', 'Playwright 렌더링 로그 확인');
      continue;
    }
    const stat = fs.statSync(fullPath);
    if (stat.size < MIN_PNG_BYTES) {
      bucket.fail(
        '산출물(PNG)',
        imgName,
        `파일 용량 미달 (${(stat.size / 1024).toFixed(1)} KB < 20 KB, 빈 화면 의심)`,
        '템플릿 CSS/Chart.js 렌더링 오류 점검'
      );
      continue;
    }
    const headerBuf = Buffer.alloc(8);
    const fd = fs.openSync(fullPath, 'r');
    try {
      fs.readSync(fd, headerBuf, 0, 8, 0);
    } finally {
      fs.closeSync(fd);
    }
    if (!headerBuf.equals(PNG_MAGIC)) {
      bucket.fail('산출물(PNG)', imgName, '유효한 PNG 파일 헤더가 아님', '이미지 저장 로직 확인');
      continue;
    }
    bucket.pass();
  }

  // 2) 마크다운 원고 전수 검사 (SEO 분량·alt 속성·오류 토큰·빈 섹션)
  const mdPath = path.join(outputDir, markdownFile);
  if (!fs.existsSync(mdPath)) {
    bucket.fail('산출물(MD)', markdownFile, '마크다운 원고 파일이 생성되지 않음', '마크다운 생성기 호출 확인');
    return bucket.getSummary();
  }

  const mdContent = fs.readFileSync(mdPath, 'utf-8');
  // 프론트매터 제외한 순수 본문 글자 수 확인 (구글 SEO 권장 최소 1,500자)
  const bodyOnly = mdContent.replace(/^---[\s\S]*?---\s*/, '').trim();
  if (bodyOnly.length < 300) {
    bucket.fail('산출물(MD)', markdownFile, `마크다운 본문이 비정상적으로 짧음 (${bodyOnly.length}자)`, '마크다운 템플릿 확인');
  } else if (bodyOnly.length < 1500) {
    bucket.warn('SEO 품질', markdownFile, `본문 텍스트 분량 부족 (${bodyOnly.length}자 < 권장 1,500자)`, '도입부·해설·체크포인트 보강 필요');
  } else {
    bucket.pass();
  }

  // 모든 이미지에 구체적 SEO alt 속성(최소 10자 이상) 존재 확인
  const altRegex = /!\[([^\]]*)\]\(\.\/([^)]+\.png)\)/g;
  let altMatch;
  while ((altMatch = altRegex.exec(mdContent)) !== null) {
    const altText = altMatch[1].trim();
    const imgFile = altMatch[2];
    if (altText.length < 10) {
      bucket.warn('SEO 접근성', `${markdownFile} (${imgFile})`, `이미지 alt 설명이 너무 짧음 ("${altText}")`, '날짜·핵심 키워드가 포함된 구체적 alt 작성');
    } else {
      bucket.pass();
    }
  }

  // undefined / NaN / [object Object] / N/A 잔존 여부
  const badTokenPatterns = [
    { token: 'undefined', regex: /\bundefined\b/ },
    { token: 'NaN', regex: /\bNaN\b/ },
    { token: '[object Object]', regex: /\[object Object\]/ },
    { token: 'N/A', regex: /\|\s*N\/A\s*\|/ },
  ];
  for (const bp of badTokenPatterns) {
    if (bp.regex.test(mdContent)) {
      bucket.fail(
        '산출물(MD)',
        markdownFile,
        `원고 내 비정상 문자열("${bp.token}") 출력 감지`,
        '데이터 누락 필드 및 마크다운 템플릿 문자열 보간 확인'
      );
    } else {
      bucket.pass();
    }
  }

  // 마크다운 내 빈 섹션(내용 없이 바로 다음 ## 헤더가 오는 경우) 검사
  const sections = mdContent.split(/\n(?=##\s+)/);
  for (const sec of sections) {
    if (!sec.startsWith('## ')) continue;
    const lines = sec
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && l !== '---');
    if (lines.length <= 1) {
      bucket.fail(
        '산출물(MD)',
        markdownFile,
        `빈 섹션 감지: "${lines[0]}"`,
        '해당 섹션의 수집 데이터 및 렌더링 조건 점검'
      );
    }
  }
  bucket.pass();

  // 마크다운에 임베딩된 상대 경로 이미지(./*.png) 실존 여부 검사
  const imgLinkRegex = /!\[[^\]]*\]\(\.\/([^)]+\.png)\)/g;
  let m;
  while ((m = imgLinkRegex.exec(mdContent)) !== null) {
    const linked = m[1];
    if (!fs.existsSync(path.join(outputDir, linked))) {
      bucket.fail(
        '산출물(MD)',
        markdownFile,
        `본문에 링크된 이미지 파일 누락: ./${linked}`,
        'PNG 생성 파일명과 마크다운 이미지 경로 일치 확인'
      );
    } else {
      bucket.pass();
    }
  }

  return bucket.getSummary();
}

/**
 * 1~2단계 검증 결과를 취합해 verification_report.md 작성 및 콘솔 배너 출력
 */
export function writeVerificationReport({
  track,
  targetLabel,
  outputDir,
  dataResult,
  artifactResult,
}) {
  const allIssues = [
    ...(dataResult?.issues || []),
    ...(artifactResult?.issues || []),
  ];
  const failIssues = allIssues.filter((i) => i.severity === 'FAIL');
  const warnIssues = allIssues.filter((i) => i.severity === 'WARN');
  const passedChecks =
    (dataResult?.passedChecks || 0) + (artifactResult?.passedChecks || 0);

  let status = 'PASS';
  let verdictBanner = '✅ PASS (발행 가능)';
  if (failIssues.length > 0) {
    status = 'FAIL';
    verdictBanner = '❌ FAIL (발행 중단)';
  } else if (warnIssues.length > 0) {
    status = 'WARN';
    verdictBanner = '⚠️ WARN (확인 후 발행)';
  }

  const nowKst = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date());

  let issueSectionMd = '모든 자동 검증 항목을 이상 없이 통과했습니다. 바로 블로그 발행이 가능합니다.\n';
  if (allIssues.length > 0) {
    const rows = allIssues
      .map((i, idx) => {
        const badge = i.severity === 'FAIL' ? '❌ FAIL' : '⚠️ WARN';
        return `| ${idx + 1} | ${badge} | ${i.category} | ${i.target} | ${i.reason} | ${i.fix} |`;
      })
      .join('\n');
    issueSectionMd = `| # | 등급 | 분류 | 대상 | 감지 원인 | 수정 포인트 |\n|---:|---|---|---|---|---|\n${rows}\n`;
  }

  const md = `# 자동 데이터 검증 리포트 (${track.toUpperCase()} · ${targetLabel})

## 최종 판정: ${verdictBanner}

- **검증 시각**: ${nowKst} (KST)
- **검증 방식**: 100% 로컬 Node.js 규칙 기반 자동 검증 (AI 토큰 사용 0)
- **통과 항목**: ${passedChecks}건
- **경고(WARN)**: ${warnIssues.length}건
- **실패(FAIL)**: ${failIssues.length}건

---

## 문제 감지 항목 및 수정 포인트

${issueSectionMd}
`;

  const reportPath = path.join(outputDir, 'verification_report.md');
  fs.writeFileSync(reportPath, md, 'utf-8');

  // 콘솔 최종 판정 배너 출력
  console.log('\n============================================================');
  console.log(`  [검증 최종 판정] ${verdictBanner}`);
  console.log(`  트랙: ${track.toUpperCase()} (${targetLabel}) | 통과: ${passedChecks} / 경고: ${warnIssues.length} / 실패: ${failIssues.length}`);
  if (failIssues.length > 0) {
    console.log('  --- 주요 FAIL 항목 ---');
    for (const f of failIssues.slice(0, 5)) {
      console.log(`   [FAIL] ${f.target}: ${f.reason}`);
    }
  }
  if (warnIssues.length > 0) {
    console.log('  --- 주요 WARN 항목 ---');
    for (const w of warnIssues.slice(0, 5)) {
      console.log(`   [WARN] ${w.target}: ${w.reason}`);
    }
  }
  console.log(`  리포트 저장: ${reportPath}`);
  console.log('============================================================\n');

  return {
    status,
    verdictBanner,
    passedChecks,
    warnCount: warnIssues.length,
    failCount: failIssues.length,
    issues: allIssues,
    reportPath,
  };
}
