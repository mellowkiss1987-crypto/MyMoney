import Parser from 'rss-parser';
import { fetchText } from '../../common/http.mjs';
import {
  cleanHeadline,
  fetchArticleParagraphs,
  jaccard,
  stripHtml,
  tokenize,
  trimNaturally,
} from '../../common/newsUtils.mjs';

/**
 * 주간 부동산 시장 동향 및 전문가·기관 4인 코멘트 수집기
 * - 매일경제 부동산 RSS, 연합뉴스·뉴시스 경제 RSS(부동산 필터)에서 최신 부동산 기사 수집
 * - 기사 본문 내 실명 전문가 인용문(은행·연구원·교수·소장 등)을 최우선으로 추출하며,
 *   인용문이 부족한 슬롯은 허구 인물을 만들지 않고 실제 보도 기관/언론사의 시장 진단을 출처와 함께 배치
 */

const RE_FEEDS = [
  { name: '매일경제', url: 'https://www.mk.co.kr/rss/50300009/', isRealEstateFeed: true },
  { name: '연합뉴스', url: 'https://www.yna.co.kr/rss/economy.xml', isRealEstateFeed: false },
  { name: '뉴시스', url: 'https://www.newsis.com/RSS/economy.xml', isRealEstateFeed: false },
];

const RE_KEYWORDS = [
  '부동산', '아파트', '집값', '매매', '전세', '월세', '청약', '분양',
  '재건축', '재개발', '주담대', '대출', '강남', '서울', '수도권', '임대',
  '공인중개', '미분양', '주택', '정비사업', '토지거래', '실거래',
];

const parser = new Parser({ timeout: 10000 });

/**
 * 본문 문단에서 "OO 소속 홍길동 위원/교수/연구원" 형태의 실명 전문가 인용문 탐색
 */
function extractNamedExpertQuote(paragraphs, source, link, title) {
  const expertRegex =
    /([가-힣A-Za-z0-9·]{2,14}(?:은행|연구원|연구소|대학교|대|부동산|증권|협회|공단|건설|R114))\s*([가-힣\s]{0,14}(?:연구원|연구위원|수석전문위원|전문위원|교수|소장|팀장|센터장|위원|대표|본부장))\s*([가-힣]{2,4})/;
  const altRegex =
    /([가-힣]{2,4})\s+([가-힣A-Za-z0-9·]{2,14}(?:은행|연구원|연구소|대학교|대|부동산|증권|협회|건설|R114)\s*[가-힣]{2,10}(?:연구원|연구위원|수석전문위원|전문위원|교수|소장|팀장|센터장|위원|대표|본부장))/;

  for (let i = 0; i < paragraphs.length; i++) {
    const p = paragraphs[i];
    let name = null;
    let role = null;

    const m1 = p.match(expertRegex);
    const m2 = !m1 ? p.match(altRegex) : null;
    if (m1) {
      name = m1[3].trim();
      role = `${m1[1]} ${m1[2]}`.replace(/\s+/g, ' ').trim();
    } else if (m2) {
      name = m2[1].trim();
      role = m2[2].replace(/\s+/g, ' ').trim();
    }

    if (name && role) {
      // 따옴표 안 발언이 있으면 우선 추출, 없으면 해당 문단의 완전한 첫 1~2문장 추출
      const quoteMatch = p.match(/[“"]([^“”"]{24,220})[”"]/);
      const baseText = quoteMatch ? quoteMatch[1] : p;
      const completeParts = baseText
        .split(/(?<=다\.)\s+|(?<=요\.)\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 18);
      let rawQuote = completeParts[0] || baseText;
      if (completeParts[1] && (rawQuote.length + completeParts[1].length) <= 165) {
        rawQuote = `${rawQuote} ${completeParts[1]}`;
      }
      const quote = trimNaturally(rawQuote, 165);
      if (quote.length >= 24) {
        return {
          name,
          role,
          quote,
          source,
          link,
          pubDate: null,
          articleTitle: title,
          isNamedExpert: true,
        };
      }
    }
  }
  return null;
}

/**
 * 기사 본문에서 시장 진단 핵심 2문장 추출 (기관·언론 분석 카드용)
 */
function buildMarketViewCard(article, paragraphs) {
  const sentences = [];
  for (const para of paragraphs) {
    const parts = para.split(/(?<=다\.)\s+|(?<=요\.)\s+/);
    for (const p of parts) {
      const trimmed = p.trim();
      if (!/(다\.|요\.)$/.test(trimmed)) continue;
      const c = trimNaturally(trimmed, 150);
      if (c.length >= 22 && !sentences.includes(c)) {
        sentences.push(c);
      }
      if (sentences.length >= 2) break;
    }
    if (sentences.length >= 2) break;
  }

  let quote = sentences[0] || '';
  if (sentences[1] && (quote.length + sentences[1].length) <= 155) {
    quote = `${quote} ${sentences[1]}`;
  }
  if (!quote || quote.length < 20) {
    quote = trimNaturally(article.rawSummary || article.title, 145);
  }

  // 기사 핵심 주제 라벨 도출
  let topicTag = '주간 부동산 시장 분석';
  if (/전세|월세|임대/.test(article.title)) topicTag = '전월세·임대차 시장 동향';
  else if (/대출|금리|주담대|DSR/.test(article.title)) topicTag = '금리·대출 규제 영향 진단';
  else if (/재건축|재개발|정비|분양|청약/.test(article.title)) topicTag = '공급·청약·정비사업 점검';
  else if (/강남|서울|집값|매매|아파트/.test(article.title)) topicTag = '서울·수도권 매매 시황';

  return {
    name: `${article.source} 시장 진단`,
    role: topicTag,
    quote,
    source: article.source,
    link: article.link,
    pubDate: article.pubDate,
    articleTitle: article.title,
    isNamedExpert: false,
  };
}

export async function collectWeeklyRealEstate() {
  const settled = await Promise.allSettled(
    RE_FEEDS.map(async (feed) => {
      const xml = await fetchText(feed.url, {}, 10000);
      const parsed = await parser.parseString(xml);
      return (parsed.items || []).slice(0, 30).map((item) => {
        const { title, source } = cleanHeadline(item.title || '', feed.name);
        const rawSummary = stripHtml(item.contentSnippet || item.content || '');
        const text = `${title} ${rawSummary}`;
        let reScore = feed.isRealEstateFeed ? 4 : 0;
        for (const kw of RE_KEYWORDS) {
          if (title.includes(kw)) reScore += 3;
          else if (text.includes(kw)) reScore += 1;
        }
        const pubDate = item.isoDate
          ? new Date(item.isoDate).toISOString()
          : item.pubDate
          ? new Date(item.pubDate).toISOString()
          : new Date().toISOString();
        return {
          title,
          source,
          link: item.link || '',
          pubDate,
          rawSummary,
          reScore,
          tokens: tokenize(title),
        };
      });
    })
  );

  const candidates = settled
    .filter((r) => r.status === 'fulfilled')
    .flatMap((r) => r.value)
    .filter((a) => a.reScore >= 5 && a.title.length >= 10)
    .sort((a, b) => b.reScore - a.reScore);

  // 중복 제거하며 상위 10건 본문 확보
  const uniqueArticles = [];
  for (const c of candidates) {
    if (uniqueArticles.length >= 10) break;
    if (uniqueArticles.some((u) => jaccard(u.tokens, c.tokens) >= 0.35)) continue;
    uniqueArticles.push(c);
  }

  const paraLists = await Promise.all(
    uniqueArticles.map((a) => fetchArticleParagraphs(a.link))
  );

  const cards = [];
  const usedNames = new Set();
  const usedArticleIdx = new Set();

  // 1순위: 실제 기사 본문에서 발견된 실명 부동산 전문가 인용문
  uniqueArticles.forEach((article, idx) => {
    if (cards.length >= 4) return;
    const expert = extractNamedExpertQuote(
      paraLists[idx],
      article.source,
      article.link,
      article.title
    );
    if (expert && !usedNames.has(expert.name)) {
      expert.pubDate = article.pubDate;
      usedNames.add(expert.name);
      usedArticleIdx.add(idx);
      cards.push(expert);
    }
  });

  // 2순위: 남은 슬롯은 실제 부동산 기사 기반 시장 진단 카드로 채움 (허구 인물 미생성)
  uniqueArticles.forEach((article, idx) => {
    if (cards.length >= 4) return;
    if (usedArticleIdx.has(idx)) return;
    usedArticleIdx.add(idx);
    cards.push(buildMarketViewCard(article, paraLists[idx]));
  });

  // 카드 상단 헤드라인 테마 자동 결정
  const topTitle = uniqueArticles[0]?.title || '서울·수도권 부동산 시장 흐름';
  let headlineTheme = '서울·수도권 부동산 시장 흐름';
  if (/하락|조정|위축|급감/.test(topTitle)) headlineTheme = '주택시장 조정과 거래 흐름';
  else if (/상승|반등|신고가|급등/.test(topTitle)) headlineTheme = '서울 집값 반등과 매수세 변수';
  else if (/전세|월세|임대/.test(topTitle)) headlineTheme = '전월세 시장과 매매 파급 전망';
  else if (/대출|금리|규제/.test(topTitle)) headlineTheme = '대출 규제·금리 속 주택시장';

  return {
    collectedAt: new Date().toISOString(),
    headlineTheme,
    namedExpertCount: cards.filter((c) => c.isNamedExpert).length,
    cards: cards.slice(0, 4),
    topHeadlines: uniqueArticles.slice(0, 5).map((a) => ({
      title: a.title,
      source: a.source,
      link: a.link,
    })),
    sources: [...new Set(cards.map((c) => c.source))],
  };
}
