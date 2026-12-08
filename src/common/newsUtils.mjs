import { fetchText } from './http.mjs';

/**
 * 주간·월간 뉴스 수집기에서 공유하는 HTML 정제, 본문 문단 추출, 어절 단위 자연 정리 유틸리티
 */

export function stripHtml(text = '') {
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

export function cleanHeadline(rawTitle, defaultSource, isGoogleNews = false) {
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
    .replace(/^\[(속보|단독|종합|특징주|마켓인사이트|기고|사설|포토|영상|기획|르포)\]\s*/g, '')
    .replace(/\((종합\d*보?|상보|\d보)\)\s*$/g, '')
    .trim();

  return { title, source };
}

export function tokenize(text) {
  return new Set(
    String(text)
      .replace(/[^가-힣a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2)
  );
}

export function jaccard(setA, setB) {
  if (!setA.size || !setB.size) return 0;
  let inter = 0;
  for (const t of setA) if (setB.has(t)) inter++;
  return inter / (setA.size + setB.size - inter);
}

export function trimNaturally(sentence, maxLen = 96) {
  let text = String(sentence)
    .replace(/^\([가-힣\s]+=(?:연합뉴스|뉴스1)\)\s*(?:[^=]{0,45}기자\s*=\s*)?/g, '')
    .replace(/^\[[가-힣\s]+=(?:뉴시스|뉴스1|연합뉴스)\]\s*(?:[^=]{0,45}기자\s*=\s*)?/g, '')
    .replace(/^[가-힣\s,·]{2,25}기자\s*=\s*/g, '')
    .replace(/무단\s*전재.*$/g, '')
    .replace(/재배포\s*금지.*$/g, '')
    .replace(/\.{2,}|…$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length <= maxLen) return text;
  const noParen = text.replace(/\s*\([^)]{8,}\)/g, '').replace(/\s+/g, ' ').trim();
  if (noParen.length <= maxLen) return noParen;
  text = noParen;

  const slice = text.slice(0, maxLen);
  const commaIdx = slice.lastIndexOf(', ');
  if (commaIdx >= Math.floor(maxLen * 0.58)) {
    return slice.slice(0, commaIdx).trim();
  }
  const sp = slice.lastIndexOf(' ');
  const cut = sp >= Math.floor(maxLen * 0.5) ? slice.slice(0, sp).trim() : slice.trim();
  return cut.replace(/[,·\-–—:;]+$/, '').trim();
}

function parseParagraphs(rawHtml) {
  const cleaned = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<header[\s\S]*?<\/header>/gi, '')
    .replace(/<footer[\s\S]*?<\/footer>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<aside[\s\S]*?<\/aside>/gi, '')
    .replace(/<figure[\s\S]*?<\/figure>/gi, '')
    .replace(/<figcaption[\s\S]*?<\/figcaption>/gi, '');

  const out = [];
  const regex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let m;
  while ((m = regex.exec(cleaned)) !== null) {
    const text = stripHtml(m[1])
      .replace(/^\([가-힣\s]+=(?:연합뉴스|뉴스1)\)\s*(?:[^=]{0,45}기자\s*=\s*)?/g, '')
      .replace(/^\[[가-힣\s]+=(?:뉴시스|뉴스1|연합뉴스)\]\s*(?:[^=]{0,45}기자\s*=\s*)?/g, '')
      .replace(/^[가-힣\s,·]{2,25}기자\s*=\s*/g, '')
      .trim();

    if (text.length < 26 || text.length > 500) continue;
    if (
      !/(다\.|요\.|했다|밝혔다|전했다|나타났다|분석된다|전망된다|설명했다|보인다|것이다|수준이다|기록했다|마감했다|하락했다|상승했다|예정이다|전망이다|평가했다|지적했다|강조했다|풀이된다|관측된다|말했다|진단했다)["”’']?\s*$/.test(
        text
      )
    ) {
      continue;
    }
    if (
      /무단\s*전재|재배포\s*금지|재판매\s*및\s*DB|자료사진|Google\s*검색에서|더\s*자주\s*볼\s*수|저작권|구독|제보|기사\s*문의|@yna\.co\.kr|@mk\.co\.kr|@newsis\.com|Copyright|로그인|회원가입/i.test(
        text
      )
    ) {
      continue;
    }
    if (!/[가-힣]{4,}/.test(text)) continue;
    out.push(text);
    if (out.length >= 12) break;
  }
  return out;
}

export async function fetchArticleParagraphs(url) {
  if (!url || url.includes('news.google.com')) return [];
  try {
    const html = await fetchText(url, {}, 5500);
    const list = [];
    const bodyMatch = html.match(
      /<div[^>]+class=["'][^"']*(?:story-news|news_cnt_detail_wrap|article_body|article-body|art_txt)[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*(?:<div|<section|<footer)/i
    );
    if (bodyMatch && bodyMatch[1].length > 250) {
      list.push(...parseParagraphs(bodyMatch[1]));
    }
    if (list.length < 4) {
      const art = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
      if (art && art[1].length > 250) {
        for (const p of parseParagraphs(art[1])) {
          if (!list.includes(p)) list.push(p);
        }
      }
    }
    if (list.length < 3) {
      for (const p of parseParagraphs(html)) {
        if (!list.includes(p)) list.push(p);
        if (list.length >= 10) break;
      }
    }
    return list;
  } catch {
    return [];
  }
}
