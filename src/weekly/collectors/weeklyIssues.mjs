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
 * 주간 핵심 증시·반도체·AI·금융제도 이슈 자동 수집기
 * - 연합뉴스 경제/마켓, 매일경제 증권/경제, 뉴시스 경제 RSS에서
 *   반도체·AI·증시·금융제도 중심의 주간 대표 이슈 1건(리드 딥다이브) + 4건(핵심 이슈 테이블) 선정
 */

const FEEDS = [
  { name: '연합뉴스', url: 'https://www.yna.co.kr/rss/market.xml' },
  { name: '연합뉴스', url: 'https://www.yna.co.kr/rss/economy.xml' },
  { name: '매일경제', url: 'https://www.mk.co.kr/rss/50200011/' },
  { name: '매일경제', url: 'https://www.mk.co.kr/rss/30100041/' },
  { name: '뉴시스', url: 'https://www.newsis.com/RSS/economy.xml' },
];

const THEMES = [
  {
    id: 'semi_ai',
    label: '반도체·AI',
    color: '#9E351B',
    keywords: ['반도체', 'AI', 'HBM', '파운드리', '삼성전자', 'SK하이닉스', '하이닉스', '엔비디아', '브로드컴', 'SSD', '오픈AI', '빅테크', '데이터센터'],
  },
  {
    id: 'market_rule',
    label: '증시·제도',
    color: '#1D4ED8',
    keywords: ['코스피', '코스닥', '뉴욕증시', '나스닥', '거래소', '23시간', '공개매수', '자본시장', '공매도', 'ETF', '배당', '증권', '상장'],
  },
  {
    id: 'macro_fx',
    label: '금리·환율',
    color: '#0F766E',
    keywords: ['FOMC', '연준', '기준금리', '국고채', '환율', '달러', '외환', '유가', '브렌트유', '금값', '인플레', 'CPI'],
  },
  {
    id: 'industry_policy',
    label: '산업·정책',
    color: '#4338CA',
    keywords: ['수출', '배터리', 'LG엔솔', '현대차', '전기차', '조선', '예산', '추경', '규제', '금융위', '면책', '관세'],
  },
];

const parser = new Parser({ timeout: 10000 });

function detectTheme(title, summary) {
  const combined = `${title} ${summary}`;
  let best = THEMES[0];
  let bestScore = -1;
  for (const th of THEMES) {
    let score = 0;
    for (const kw of th.keywords) {
      if (title.includes(kw)) score += 4;
      else if (combined.includes(kw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = th;
    }
  }
  return { theme: best, score: bestScore };
}

function extractSentencesFromRaw(rawSummary, paragraphs, title) {
  const list = [];
  const pushSentences = (text) => {
    const parts = stripHtml(text).split(/(?<=다\.)\s+|(?<=요\.)\s+/);
    for (const p of parts) {
      const trimmed = p.trim();
      if (/(\.{2,}|…)$/.test(trimmed)) continue;
      const clean = trimNaturally(trimmed, 150);
      if (clean.length >= 20 && clean !== title) {
        if (!list.some((x) => jaccard(tokenize(x), tokenize(clean)) > 0.5)) {
          list.push(clean);
        }
      }
    }
  };

  for (const para of paragraphs) pushSentences(para);
  pushSentences(rawSummary);

  if (list.length === 0) {
    const fallback = trimNaturally(stripHtml(rawSummary) || title, 150);
    if (fallback.length >= 12) list.push(fallback);
  }
  return list;
}

export async function collectWeeklyIssues() {
  const settled = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      const xml = await fetchText(feed.url, {}, 10000);
      const parsed = await parser.parseString(xml);
      return (parsed.items || []).slice(0, 25).map((item) => {
        const { title, source } = cleanHeadline(item.title || '', feed.name);
        const rawSummary = stripHtml(item.contentSnippet || item.content || '');
        const { theme, score: themeScore } = detectTheme(title, rawSummary);
        const pubTime = item.isoDate ? new Date(item.isoDate).getTime() : Date.now();
        return {
          title,
          source,
          link: item.link || '',
          rawSummary,
          pubTime,
          theme,
          themeScore,
          tokens: tokenize(title),
        };
      });
    })
  );

  const candidates = settled
    .filter((r) => r.status === 'fulfilled')
    .flatMap((r) => r.value)
    .filter((a) => a.title.length >= 12 && a.themeScore >= 4);

  const scored = candidates
    .map((a) => {
      const hasNumbers = /\d+(\.\d+)?(%|조|억|만|달러|원|bp|시간)/.test(a.title) ? 3 : 0;
      const semiLeadBonus = a.theme.id === 'semi_ai' ? 3 : 0;
      return { ...a, score: a.themeScore + hasNumbers + semiLeadBonus };
    })
    .sort((a, b) => b.score - a.score);

  const selected = [];
  const themeCounts = new Map();
  const sourceCounts = new Map();

  for (const c of scored) {
    if (selected.length >= 5) break;
    if (selected.some((s) => jaccard(s.tokens, c.tokens) >= 0.35)) continue;
    const tUsed = themeCounts.get(c.theme.id) || 0;
    const sUsed = sourceCounts.get(c.source) || 0;
    if (tUsed >= 2 && selected.length >= 1) continue;
    if (sUsed >= 2 && scored.length > 20) continue;

    selected.push(c);
    themeCounts.set(c.theme.id, tUsed + 1);
    sourceCounts.set(c.source, sUsed + 1);
  }

  // 본문 문단 병렬 수집
  const paraLists = await Promise.all(selected.map((s) => fetchArticleParagraphs(s.link)));

  const items = selected.map((s, idx) => {
    const sentences = extractSentencesFromRaw(s.rawSummary, paraLists[idx], s.title);
    return {
      rank: idx + 1,
      title: s.title,
      source: s.source,
      link: s.link,
      pubDate: new Date(s.pubTime).toISOString(),
      theme: s.theme,
      leadSummary: sentences[0] || s.title,
      bullets: sentences.slice(0, 3),
    };
  });

  const leadIssue = items[0] || null;
  const subIssues = items.slice(1, 5);

  return {
    collectedAt: new Date().toISOString(),
    totalCandidates: candidates.length,
    leadIssue,
    subIssues,
    sources: [...new Set(items.map((i) => i.source))],
  };
}
