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
 * 월간 대형 교통망·인프라·재정·정책 핵심 발표 수집기
 * - 연합뉴스 경제, 매일경제 경제/부동산, 뉴시스 경제 RSS에서
 *   철도망·GTX·도로·신도시·예산·재정·규제개편 등 대형 정책·인프라 이슈 4선 자동 선정
 */

const FEEDS = [
  { name: '연합뉴스', url: 'https://www.yna.co.kr/rss/economy.xml' },
  { name: '매일경제', url: 'https://www.mk.co.kr/rss/30100041/' },
  { name: '매일경제', url: 'https://www.mk.co.kr/rss/50300009/' },
  { name: '뉴시스', url: 'https://www.newsis.com/RSS/economy.xml' },
];

const POLICY_THEMES = [
  {
    id: 'infra_transit',
    label: '교통·인프라',
    color: '#15467A',
    keywords: ['철도', 'GTX', '노선', '연장', '국토부', '국토교통부', '고속도로', '공항', '신도시', '교통망', '인프라', '지하철', '트램', 'SOC', '건설'],
  },
  {
    id: 'fiscal_budget',
    label: '재정·예산',
    color: '#9E351B',
    keywords: ['예산', '추경', '재정', '세제', '종부세', '세금', '국회', '기획재정부', '기금', '투자', '조원', '국채'],
  },
  {
    id: 'industry_reg',
    label: '산업·금융정책',
    color: '#0F766E',
    keywords: ['금융위', '금감원', '규제', '면책', '법안', '개정안', '자본시장', '관세', '무역법', '지원', '특례', '공급망', '에너지'],
  },
  {
    id: 'labor_welfare',
    label: '고용·주거정책',
    color: '#4338CA',
    keywords: ['정년', '임금', '고용', '채용', '청년', '대출', '디딤돌', '보금자리', '재건축', '재개발', '정비사업', '임대', '주거'],
  },
];

const parser = new Parser({ timeout: 10000 });

function matchPolicyTheme(title, summary) {
  const text = `${title} ${summary}`;
  let best = POLICY_THEMES[1];
  let bestScore = 0;
  for (const th of POLICY_THEMES) {
    let score = 0;
    for (const kw of th.keywords) {
      if (title.includes(kw)) score += 4;
      else if (text.includes(kw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = th;
    }
  }
  return { theme: best, score: bestScore };
}

export async function collectMonthlyPolicyInfra() {
  const settled = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      const xml = await fetchText(feed.url, {}, 10000);
      const parsed = await parser.parseString(xml);
      return (parsed.items || []).slice(0, 30).map((item) => {
        const { title, source } = cleanHeadline(item.title || '', feed.name);
        const rawSummary = stripHtml(item.contentSnippet || item.content || '');
        const { theme, score } = matchPolicyTheme(title, rawSummary);
        const numBoost = /\d+(\.\d+)?(조|억|만|%|호|차|단계)/.test(title) ? 2.5 : 0;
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
          theme,
          score: score + numBoost,
          tokens: tokenize(title),
        };
      });
    })
  );

  const candidates = settled
    .filter((r) => r.status === 'fulfilled')
    .flatMap((r) => r.value)
    .filter((a) => a.score >= 4 && a.title.length >= 12)
    .sort((a, b) => b.score - a.score);

  const selected = [];
  const themeCounts = new Map();
  for (const c of candidates) {
    if (selected.length >= 4) break;
    if (selected.some((s) => jaccard(s.tokens, c.tokens) >= 0.35)) continue;
    const used = themeCounts.get(c.theme.id) || 0;
    if (used >= 2 && candidates.length > 15) continue;
    selected.push(c);
    themeCounts.set(c.theme.id, used + 1);
  }

  const paraLists = await Promise.all(selected.map((s) => fetchArticleParagraphs(s.link)));

  const items = selected.map((s, idx) => {
    const sentences = [];
    for (const para of paraLists[idx]) {
      const parts = para.split(/(?<=다\.)\s+|(?<=요\.)\s+/);
      for (const p of parts) {
        const trimmed = p.trim();
        if (!/(다\.|요\.)$/.test(trimmed)) continue;
        if (trimmed.length > 140) continue;
        const clean = trimNaturally(trimmed, 140);
        if (clean.length >= 20 && !sentences.includes(clean)) {
          sentences.push(clean);
        }
        if (sentences.length >= 2) break;
      }
      if (sentences.length >= 2) break;
    }
    if (sentences.length === 0) {
      sentences.push(trimNaturally(s.rawSummary || s.title, 135));
    }

    return {
      title: s.title,
      source: s.source,
      link: s.link,
      pubDate: s.pubDate,
      theme: s.theme,
      summary: sentences[0],
      detail: sentences[1] || '',
    };
  });

  return {
    collectedAt: new Date().toISOString(),
    totalCandidates: candidates.length,
    items,
    sources: [...new Set(items.map((i) => i.source))],
  };
}
