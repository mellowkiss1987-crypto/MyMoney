import Parser from 'rss-parser';
import { fetchText, fetchWithTimeout } from '../../common/http.mjs';

/**
 * 국내외 주요 경제 뉴스 10선 자동 수집·중복제거·카테고리화·본문 3줄 요약 모듈
 * - 무료 공식 RSS 피드(연합뉴스 경제/마켓, 매일경제 경제/증권/부동산, 뉴시스 경제, Google News KR 경제) 병렬 수집
 * - 거시·금융·증시 중요도 스코어링 + 언론사/카테고리 다양성 제약으로 균형 잡힌 10선 선정
 * - 각 기사 원문에서 실제 본문 핵심 문장 3줄과 썸네일(og:image)을 추출해 고밀도 보드 구성
 */

const RSS_FEEDS = [
  { name: '연합뉴스', url: 'https://www.yna.co.kr/rss/economy.xml', priority: 8 },
  { name: '연합뉴스', url: 'https://www.yna.co.kr/rss/market.xml', priority: 9 },
  { name: '매일경제', url: 'https://www.mk.co.kr/rss/30100041/', priority: 8 },
  { name: '매일경제', url: 'https://www.mk.co.kr/rss/50200011/', priority: 9 },
  { name: '매일경제', url: 'https://www.mk.co.kr/rss/50300009/', priority: 8 },
  { name: '뉴시스', url: 'https://www.newsis.com/RSS/economy.xml', priority: 8 },
  {
    name: 'Google뉴스',
    url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=ko&gl=KR&ceid=KR:ko',
    priority: 9,
    isGoogleNews: true,
  },
];

const CATEGORIES = [
  {
    id: 'monetary',
    label: '통화정책',
    color: '#1D4ED8',
    keywords: [
      '연준', 'FOMC', '기준금리', '금리', '국고채', '채권', '한은', '한국은행',
      'CPI', '물가', '인플레', '긴축', '금리인상', '금리인하', '통화정책', '점도표',
    ],
  },
  {
    id: 'stock',
    label: '증시',
    color: '#0369A1',
    keywords: [
      '코스피', '코스닥', '나스닥', 'S&P', '다우', '증시', '주식', '주가', '외국인',
      '순매수', '순매도', 'ETF', 'IPO', '상장', '증권', '거래소', '공매도', '배당',
      '자산운용', '펀드', '자본시장', '공개매수',
    ],
  },
  {
    id: 'fx',
    label: '환율',
    color: '#0F766E',
    keywords: ['환율', '원·달러', '원/달러', '달러', '외환', '외환보유', '엔화', '엔저', '강달러', '위안화'],
  },
  {
    id: 'finance_realestate',
    label: '금융·부동산',
    color: '#B45309',
    keywords: [
      '주담대', '대출', 'DSR', '은행', '금융위', '금감원', '부동산', '아파트', '집값',
      '전세', '월세', '청약', '분양', '매매', '가계부채', '보금자리론', '재건축', '재개발',
    ],
  },
  {
    id: 'policy',
    label: '재정·정책',
    color: '#4338CA',
    keywords: [
      '예산', '추경', '재정', '관세', '세제', '세금', '국회', 'OECD', 'IMF',
      '성장률', 'GDP', '규제', '정책', '고용', '실업률', '임금', '정년', '무역수지',
    ],
  },
  {
    id: 'industry',
    label: '산업·수출',
    color: '#1E40AF',
    keywords: [
      '반도체', 'AI', '수출', '무역', '삼성전자', 'SK하이닉스', '하이닉스', '현대차',
      '기아', 'LG엔솔', 'LG에너지솔루션', '조선', '배터리', '이차전지', 'HBM', 'SSD',
      '전기차', '바이오', '방산', '철강', '노조',
    ],
  },
  {
    id: 'global',
    label: '글로벌 이슈',
    color: '#7C2D12',
    keywords: [
      '미국', '뉴욕증시', '월가', '트럼프', '중국', '유럽', '일본', '유가', '국제유가',
      '원유', '금값', '금 선물', '비트코인', '가상자산', '코인', '테슬라', '엔비디아',
      '오픈AI', '빅테크', '스페이스X', '합병',
    ],
  },
];

// 거시경제·시장 파급력이 높은 핵심 키워드 가산점
const HIGH_IMPACT_KEYWORDS = [
  'FOMC', '연준', '기준금리', '금리', 'CPI', '코스피', '코스닥', '나스닥', '뉴욕증시',
  '환율', '달러', '외환', '반도체', 'AI', '삼성전자', 'SK하이닉스', '수출', '무역',
  '예산', '추경', '부동산', '아파트', '집값', '주담대', '대출', '비트코인', '금값',
  '국제금', '유가', '엔비디아', '테슬라', '오픈AI', '국고채', '관세', 'OECD', 'IMF',
  '성장률', 'GDP', 'LG엔솔', '현대차', '배터리', '조선',
];

// 지엽적/비시장 기사 감점 키워드
const LOW_IMPACT_KEYWORDS = [
  '충남도', '경북도', '경남도', '전남도', '전북도', '강원도', '군수', '도의회',
  '시의회', '축제', '박람회', '기부', '봉사', '캠페인', '모집', '개최', '수상',
  '동창회', '부고', '인사', '포토', '화보', '근로복지공단',
];

const STOPWORDS = new Set([
  '기자', '뉴스', '속보', '종합', '단독', '영상', '포토', '오늘', '내일', '올해', '내년',
  '지난해', '이번', '최근', '관련', '대한', '통해', '위해', '따른', '대비', '기준', '이후',
  '전망', '우려', '가능성', '확대', '강화', '가운데', '것으로', '있는', '했다', '밝혔다',
  '직전', '인상', '인하', '급증', '급락', '하락', '상승', '연속', '역대', '최대', '최저',
]);

const parser = new Parser({
  timeout: 10000,
  customFields: {
    item: [
      ['media:content', 'mediaContent'],
      ['media:thumbnail', 'mediaThumbnail'],
      ['dc:creator', 'creator'],
    ],
  },
});

function stripHtml(text = '') {
  return String(text)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanTitleAndSource(rawTitle, defaultSource, isGoogleNews = false) {
  let title = stripHtml(rawTitle);
  let source = defaultSource;

  if (isGoogleNews && title.includes(' - ')) {
    const idx = title.lastIndexOf(' - ');
    const maybeSource = title.slice(idx + 3).trim();
    if (maybeSource.length >= 2 && maybeSource.length <= 18) {
      source = maybeSource;
      title = title.slice(0, idx).trim();
    }
  }

  title = title
    .replace(/^\[(속보|단독|종합|특징주|마켓인사이트|기고|사설|포토|영상|취재후|기자수첩)\]\s*/g, '')
    .replace(/\((종합\d*보?|상보|\d보)\)\s*$/g, '')
    .trim();

  return { title, source };
}

function tokenizeKorean(text) {
  const tokens = String(text)
    .replace(/[^가-힣a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
  return new Set(tokens);
}

function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const t of setA) {
    if (setB.has(t)) inter++;
  }
  return inter / (setA.size + setB.size - inter);
}

function classifyCategory(title, snippet) {
  const combined = `${title} ${snippet}`;
  let best = CATEGORIES[5]; // 산업·수출
  let bestScore = 0;

  for (const cat of CATEGORIES) {
    let score = 0;
    for (const kw of cat.keywords) {
      if (title.includes(kw)) score += 4;
      else if (combined.includes(kw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = cat;
    }
  }
  return best;
}

function extractImageFromItem(item) {
  if (item.enclosure?.url && /\.(jpg|jpeg|png|webp)/i.test(item.enclosure.url)) {
    return item.enclosure.url;
  }
  const mc = item.mediaContent?.$?.url || item.mediaContent?.url;
  if (mc) return mc;
  const mt = item.mediaThumbnail?.$?.url || item.mediaThumbnail?.url;
  if (mt) return mt;
  const html = item.content || item['content:encoded'] || '';
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (match && match[1]?.startsWith('http')) return match[1];
  return null;
}

/**
 * 기사 HTML 본문에서 실제 뉴스 문단(<p>)만 정밀 추출
 * - 사이드바/인기기사 링크 및 언론사 배너·사진 캡션 차단
 * - <article>에서 충분한 문단을 못 얻으면 전체 본문 div로 한 번 더 폴백
 */
function parseParagraphsFromHtml(rawHtml) {
  const cleanedHtml = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<header[\s\S]*?<\/header>/gi, '')
    .replace(/<footer[\s\S]*?<\/footer>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<aside[\s\S]*?<\/aside>/gi, '')
    .replace(/<figure[\s\S]*?<\/figure>/gi, '')
    .replace(/<figcaption[\s\S]*?<\/figcaption>/gi, '');

  const paragraphs = [];
  const pRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let match;

  while ((match = pRegex.exec(cleanedHtml)) !== null) {
    let text = stripHtml(match[1])
      .replace(/^\([가-힣\s]+=(?:연합뉴스|뉴스1)\)\s*(?:[^=]{0,45}기자\s*=\s*)?/g, '')
      .replace(/^\[[가-힣\s]+=(?:뉴시스|뉴스1|연합뉴스)\]\s*(?:[^=]{0,45}기자\s*=\s*)?/g, '')
      .replace(/^[가-힣\s,·]{2,25}기자\s*=\s*/g, '')
      .replace(/\[사진\s*=[^\]]*\]/g, '')
      .trim();

    if (text.length < 26 || text.length > 460) continue;
    // 실제 기사 서술 문장만 채택 (사이드바 기사 제목 리스트 제외)
    if (
      !/(다\.|요\.|했다|밝혔다|전했다|나타났다|분석된다|전망된다|설명했다|보인다|것이다|수준이다|기록했다|마감했다|하락했다|상승했다|급증했다|감소했다|예정이다|전망이다|평가했다|지적했다|강조했다|풀이된다|관측된다|우려했다|집계됐다|발표했다)["”’']?\s*$/.test(
        text
      )
    ) {
      continue;
    }
    if (
      /무단\s*전재|재배포\s*금지|재판매\s*및\s*DB|자료사진|연합뉴스\s*제공|뉴시스\s*제공|Google\s*검색에서|더\s*자주\s*볼\s*수|저작권|구독|제보|기사\s*문의|이메일|@yna\.co\.kr|@mk\.co\.kr|@newsis\.com|Copyright|All rights reserved|로그인|회원가입|댓글|공유하기|폰트|인쇄|\[AP=|\[로이터=|\[EPA=/i.test(
        text
      )
    ) {
      continue;
    }
    if (!/[가-힣]{4,}/.test(text)) continue;

    paragraphs.push(text);
    if (paragraphs.length >= 8) break;
  }

  return paragraphs;
}

function extractBodyParagraphs(html) {
  const candidates = [];
  const storyMatch = html.match(
    /<div[^>]+class=["'][^"']*(?:story-news|news_cnt_detail_wrap|article_body|article-body|art_txt)[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*(?:<div|<section|<footer)/i
  );
  if (storyMatch && storyMatch[1].length > 250) {
    candidates.push(...parseParagraphsFromHtml(storyMatch[1]));
  }
  if (candidates.length < 3) {
    const articleMatch = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
    if (articleMatch && articleMatch[1].length > 250) {
      for (const p of parseParagraphsFromHtml(articleMatch[1])) {
        if (!candidates.includes(p)) candidates.push(p);
      }
    }
  }
  if (candidates.length < 2) {
    for (const p of parseParagraphsFromHtml(html)) {
      if (!candidates.includes(p)) candidates.push(p);
      if (candidates.length >= 6) break;
    }
  }
  return candidates;
}

function cleanSentence(s) {
  return s
    .replace(/^\([가-힣\s]+=(?:연합뉴스|뉴스1)\)\s*(?:[^=]{0,45}기자\s*=\s*)?/g, '')
    .replace(/^\[[가-힣\s]+=(?:뉴시스|뉴스1|연합뉴스)\]\s*(?:[^=]{0,45}기자\s*=\s*)?/g, '')
    .replace(/^[가-힣\s,·]{2,25}기자\s*=\s*/g, '')
    .replace(/무단\s*전재.*$/g, '')
    .replace(/재배포\s*금지.*$/g, '')
    .replace(/\.{2,}|…$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 단어 중간이 '...'으로 잘리지 않도록 괄호 부가설명을 우선 정리하고,
 * 문장·어절 단위로 자연스럽게 마무리
 */
function formatNaturalBullet(sentence, maxLen = 84) {
  let text = cleanSentence(sentence);
  if (text.length <= maxLen) return text;

  // 1단계: 긴 괄호 부가설명(예: (1bp=0.01%포인트))을 제거해 본문 핵심 유지
  const withoutParens = text.replace(/\s*\([^)]{8,}\)/g, '').replace(/\s+/g, ' ').trim();
  if (withoutParens.length <= maxLen) return withoutParens;
  text = withoutParens;

  // 2단계: maxLen 이내의 자연스러운 절 경계(쉼표·종결) 탐색
  const slice = text.slice(0, maxLen);
  const commaIdx = slice.lastIndexOf(', ');
  if (commaIdx >= Math.floor(maxLen * 0.58)) {
    return slice.slice(0, commaIdx).trim();
  }

  // 3단계: 마지막 공백(어절 경계)에서 절단하고 불완전 조사/접속어 제거 (단어 중간 잘림 방지)
  const spaceIdx = slice.lastIndexOf(' ');
  let cut = spaceIdx >= Math.floor(maxLen * 0.5) ? slice.slice(0, spaceIdx).trim() : slice.trim();
  cut = cut.replace(/[,·\-–—:;]+$/, '').trim();
  return cut;
}

function splitToBullets(title, bodyParagraphs, rawSummary) {
  const cleanedSummary = stripHtml(rawSummary || '');
  const summarySentences = [];
  if (cleanedSummary.length >= 20) {
    const parts = cleanedSummary.split(/(?<=다\.)\s+|(?<=요\.)\s+/);
    for (const p of parts) {
      const trimmed = p.trim();
      // RSS에서 이미 중략(...)된 불완전 문장은 본문이 충분할 때 후순위로 미룸
      const isTruncated = /(\.{2,}|…)$/.test(trimmed);
      const c = cleanSentence(trimmed);
      if (
        c.length >= 18 &&
        !/자료사진|재판매\s*및\s*DB|Google\s*검색에서/i.test(c)
      ) {
        summarySentences.push({ text: c, isTruncated });
      }
    }
  }

  const bodySentences = [];
  for (const para of bodyParagraphs || []) {
    const parts = para.split(/(?<=다\.)\s+|(?<=요\.)\s+/);
    for (const p of parts) {
      const trimmed = p.trim();
      const c = cleanSentence(trimmed);
      if (c.length >= 18 && !/(\.{2,}|…)$/.test(trimmed)) {
        bodySentences.push({ text: c, isTruncated: false });
      }
    }
  }

  const completeSummary = summarySentences.filter((s) => !s.isTruncated);
  const truncatedSummary = summarySentences.filter((s) => s.isTruncated);

  // 완전한 본문 문장 우선 -> 완전한 RSS 문장 -> 불가피할 때만 요약 문장 사용 (고정 채움 문구 없음)
  const candidateSentences =
    completeSummary.length >= 3
      ? [...completeSummary, ...bodySentences]
      : [...bodySentences, ...completeSummary, ...truncatedSummary];

  const bullets = [];
  for (const item of candidateSentences) {
    if (item.text === title) continue;
    const concise = formatNaturalBullet(item.text, 84);
    if (concise.length < 14) continue;
    const dup = bullets.some(
      (b) => jaccardSimilarity(tokenizeKorean(b), tokenizeKorean(concise)) > 0.52
    );
    if (!dup) bullets.push(concise);
    if (bullets.length === 3) break;
  }

  // 실제 기사 문장만으로 1~3줄 구성 (고정 보일러플레이트 문구 미사용)
  if (bullets.length === 0) {
    bullets.push(formatNaturalBullet(title, 84));
  }

  return bullets.slice(0, 3);
}

/**
 * 기사 페이지 HTML에서 본문 문단·og:description·og:image 병렬 보강
 */
async function enrichArticleMeta(article) {
  if (!article.link || article.link.includes('news.google.com')) {
    return { ...article, bodyParagraphs: [] };
  }
  try {
    const html = await fetchText(article.link, {}, 5500);
    const bodyParagraphs = extractBodyParagraphs(html);

    const descMatch =
      html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i) ||
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    const imgMatch =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);

    const ogDesc = descMatch ? stripHtml(descMatch[1]) : '';
    const ogImg = imgMatch ? imgMatch[1].trim() : null;

    const mergedSummary =
      ogDesc.length > (article.rawSummary || '').length ? ogDesc : article.rawSummary;

    return {
      ...article,
      bodyParagraphs,
      rawSummary: mergedSummary,
      imageUrl: article.imageUrl || (ogImg && ogImg.startsWith('http') ? ogImg : null),
    };
  } catch {
    return { ...article, bodyParagraphs: [] };
  }
}

async function fetchImageAsDataUri(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith('http')) return null;
  try {
    const res = await fetchWithTimeout(imageUrl, {}, 4500);
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) return null;
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength < 2000 || arrayBuf.byteLength > 2_500_000) return null;
    const base64 = Buffer.from(arrayBuf).toString('base64');
    return `data:${contentType.split(';')[0]};base64,${base64}`;
  } catch {
    return null;
  }
}

function extractHashtags(articles) {
  const keywordPool = [
    'FOMC', '기준금리', '국고채', '코스피', '코스닥', '나스닥', '환율', '외환보유액',
    '반도체', 'AI', '수출', '삼성전자', 'SK하이닉스', 'LG엔솔', '부동산', '아파트',
    '주담대', '대출규제', '비트코인', '국제금', '유가', '관세', '예산', '추경',
    '연준', '엔비디아', '테슬라', '물가', 'CPI', '자본시장', '외국인', '은행',
    '배터리', '조선', '전기차', '증권', '자산운용', '금매입', 'SSD',
  ];

  const found = [];
  const allText = articles.map((a) => `${a.title} ${a.bullets.join(' ')}`).join(' ');

  for (const kw of keywordPool) {
    if (allText.includes(kw) && !found.includes(kw)) {
      found.push(kw);
    }
    if (found.length >= 10) break;
  }

  // 부족할 경우 카테고리 대표 키워드 보충
  const fallbackTags = ['증시', '금융시장', '거시경제', '통화정책', '재정정책', '글로벌경제'];
  for (const t of fallbackTags) {
    if (found.length >= 10) break;
    if (!found.includes(t)) found.push(t);
  }

  return found.slice(0, 10);
}

function buildShortSummaryTitle(title) {
  let short = title.replace(/["'‘’“”]/g, '').trim();
  if (short.includes('…')) short = short.split('…')[0].trim();
  if (short.length > 28) {
    const cut = short.slice(0, 28);
    const sp = cut.lastIndexOf(' ');
    short = sp >= 14 ? cut.slice(0, sp).trim() : cut.trim();
  }
  return short;
}

export async function collectMorningNews(marketData = null) {
  const feedResults = await Promise.allSettled(
    RSS_FEEDS.map(async (feed) => {
      const xml = await fetchText(feed.url, {}, 10000);
      const parsed = await parser.parseString(xml);
      return (parsed.items || []).slice(0, 25).map((item) => {
        const { title, source } = cleanTitleAndSource(
          item.title || '',
          feed.name,
          feed.isGoogleNews
        );
        const pubTime = item.isoDate
          ? new Date(item.isoDate).getTime()
          : item.pubDate
          ? new Date(item.pubDate).getTime()
          : Date.now();
        const rawSummary = stripHtml(
          item.contentSnippet || item.content || item.summary || ''
        );
        const category = classifyCategory(title, rawSummary);

        return {
          title,
          source,
          link: item.link || '',
          pubTime: Number.isFinite(pubTime) ? pubTime : Date.now(),
          rawSummary,
          imageUrl: extractImageFromItem(item),
          category,
          priority: feed.priority,
          isGoogleNews: Boolean(feed.isGoogleNews),
          tokens: tokenizeKorean(title),
        };
      });
    })
  );

  const feedStats = RSS_FEEDS.map((f, i) => ({
    name: f.name,
    url: f.url,
    ok: feedResults[i].status === 'fulfilled',
    count: feedResults[i].status === 'fulfilled' ? feedResults[i].value.length : 0,
    error: feedResults[i].status === 'rejected' ? feedResults[i].reason?.message : undefined,
  }));

  const allCandidates = feedResults
    .filter((r) => r.status === 'fulfilled')
    .flatMap((r) => r.value)
    .filter((a) => a.title.length >= 12 && a.title.length <= 92);

  const now = Date.now();
  const scored = allCandidates
    .map((item) => {
      const ageHours = Math.max(0, (now - item.pubTime) / 3_600_000);
      const recencyScore = Math.max(0, 30 - ageHours) * 0.45;

      let macroBoost = 0;
      for (const kw of HIGH_IMPACT_KEYWORDS) {
        if (item.title.includes(kw)) macroBoost += 4.5;
      }
      let lowPenalty = 0;
      for (const kw of LOW_IMPACT_KEYWORDS) {
        if (item.title.includes(kw)) lowPenalty += 9;
      }

      // Google News 링크는 리다이렉트라 본문 추출이 불가하므로 직접 RSS 기사 강하게 우대
      const directBodyBonus = item.isGoogleNews ? -5.5 : 3.5;
      const summaryBonus = item.rawSummary.length > 45 ? 3 : 0;
      const hasNumberBonus = /\d+(\.\d+)?(%|조|억|만|달러|원|bp)/.test(item.title) ? 2.5 : 0;

      return {
        ...item,
        score:
          item.priority +
          recencyScore +
          macroBoost -
          lowPenalty +
          directBodyBonus +
          summaryBonus +
          hasNumberBonus,
      };
    })
    .sort((a, b) => b.score - a.score);

  // 중복 제거 + 언론사 편중 방지(최대 3건) + 카테고리 균형(최대 2건)
  const selected = [];
  const categoryCount = new Map();
  const sourceCount = new Map();

  for (const candidate of scored) {
    if (selected.length >= 10) break;
    const isDuplicate = selected.some(
      (s) => jaccardSimilarity(s.tokens, candidate.tokens) >= 0.35
    );
    if (isDuplicate) continue;

    const srcUsed = sourceCount.get(candidate.source) || 0;
    if (srcUsed >= 3) continue;

    const catUsed = categoryCount.get(candidate.category.id) || 0;
    if (catUsed >= 2 && scored.length > 30) continue;

    selected.push(candidate);
    sourceCount.set(candidate.source, srcUsed + 1);
    categoryCount.set(candidate.category.id, catUsed + 1);
  }

  // 10선 미만 시 제약 완화해 채움
  if (selected.length < 10) {
    for (const candidate of scored) {
      if (selected.length >= 10) break;
      if (selected.includes(candidate)) continue;
      const isDuplicate = selected.some(
        (s) => jaccardSimilarity(s.tokens, candidate.tokens) >= 0.42
      );
      if (!isDuplicate) selected.push(candidate);
    }
  }

  // 본문 문단 및 썸네일 병렬 수집
  const enriched = await Promise.all(selected.map((item) => enrichArticleMeta(item)));
  const dataUris = await Promise.all(
    enriched.map((item) => fetchImageAsDataUri(item.imageUrl))
  );

  const newsItems = enriched.map((item, idx) => {
    const bullets = splitToBullets(
      item.title,
      item.bodyParagraphs,
      item.rawSummary
    );
    return {
      rank: idx + 1,
      title: item.title,
      source: item.source,
      link: item.link,
      pubDate: new Date(item.pubTime).toISOString(),
      category: item.category,
      bullets,
      imageDataUri: dataUris[idx],
    };
  });

  const topHighlights = newsItems.slice(0, 5).map((n) => buildShortSummaryTitle(n.title));

  const checkpoints = CATEGORIES.map((cat) => {
    const matched = newsItems.find((n) => n.category.id === cat.id);
    if (matched) {
      return {
        category: cat.label,
        summary: buildShortSummaryTitle(matched.title),
      };
    }
    if (cat.id === 'stock' && marketData) {
      const kospi = marketData.items.find((i) => i.id === 'kospi');
      return {
        category: cat.label,
        summary: kospi?.ok
          ? `코스피 ${kospi.formattedPrice} (${kospi.formattedChange}) 흐름 주시`
          : '국내외 증시 수급 및 변동성 점검',
      };
    }
    if (cat.id === 'fx' && marketData) {
      const fx = marketData.items.find((i) => i.id === 'usdkrw');
      return {
        category: cat.label,
        summary: fx?.ok
          ? `원·달러 환율 ${fx.tablePrice}원대 변동성 체크`
          : '원·달러 환율 및 외국인 수급 연동 점검',
      };
    }
    return {
      category: cat.label,
      summary: '주요 거시 지표 및 글로벌 이슈 파급력 지속 모니터링',
    };
  });

  const hashtags = extractHashtags(newsItems);
  const sources = [...new Set(newsItems.map((n) => n.source))];

  const implications = [];
  if (marketData) {
    const kospi = marketData.items.find((i) => i.id === 'kospi');
    const nasdaq = marketData.items.find((i) => i.id === 'nasdaq');
    const fx = marketData.items.find((i) => i.id === 'usdkrw');
    const btc = marketData.items.find((i) => i.id === 'btc');
    if (kospi?.ok && nasdaq?.ok) {
      implications.push(
        `국내 코스피(${kospi.formattedChange})와 미 나스닥(${nasdaq.formattedChange}) 연동 변동성 점검`
      );
    }
    if (fx?.ok) {
      implications.push(
        `원·달러 환율 ${fx.tablePrice}원(${fx.formattedChange}) 수준에 따른 외국인 수급 변화 주시`
      );
    }
    if (btc?.ok) {
      implications.push(
        `비트코인(${btc.formattedChange})·국제 금 등 대체자산 자금 흐름 병행 확인`
      );
    }
  }
  for (const item of newsItems) {
    if (implications.length >= 4) break;
    implications.push(`[${item.category.label}] ${buildShortSummaryTitle(item.title)}`);
  }

  return {
    collectedAt: new Date().toISOString(),
    feedStats,
    totalCollected: allCandidates.length,
    items: newsItems,
    topHighlights,
    checkpoints,
    hashtags,
    implications: implications.slice(0, 4),
    sources,
  };
}
