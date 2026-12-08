import fs from 'node:fs';
import path from 'node:path';
import { fetchWithTimeout } from './http.mjs';

/**
 * Google Blogger ('꽃길만걷자', Blog ID: 2632581319193362287) 자동 발행 모듈
 * - 안전 게이트:
 *     ✅ PASS -> 자동 공개 발행 (isDraft: false)
 *     ⚠️ WARN -> 임시저장 (isDraft: true)
 *     ❌ FAIL -> 발행 즉시 중단
 * - 마크다운(.md) -> 블로거 반응형 인라인 CSS HTML 자동 변환 + 미리보기 파일(blogger_post_preview.html) 저장
 * - 이미지 호스팅 지원:
 *     1) IMGBB_API_KEY (무료 영구 HTTPS URL 업로드)
 *     2) GITHUB_REPOSITORY / GITHUB_REPO (GitHub Actions / jsDelivr 무료 CDN URL 자동 생성)
 */

const DEFAULT_BLOG_ID = '2632581319193362287';

/**
 * 외부 라이브러리 없이 프로젝트 루트의 .env 파일 로드
 */
export function loadEnvFile(rootDir) {
  const envPath = path.join(rootDir, '.env');
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

export function loadBloggerConfig(rootDir) {
  const fileEnv = loadEnvFile(rootDir);
  let jsonCfg = {};
  const jsonPath = path.join(rootDir, 'config', 'blogger_auth.json');
  if (fs.existsSync(jsonPath)) {
    try {
      jsonCfg = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
    } catch {
      jsonCfg = {};
    }
  }

  const pick = (envKey, jsonKey, fallback = '') =>
    process.env[envKey] || fileEnv[envKey] || jsonCfg[jsonKey] || fallback;

  return {
    blogId: pick('BLOGGER_BLOG_ID', 'blogId', DEFAULT_BLOG_ID),
    clientId: pick('BLOGGER_CLIENT_ID', 'clientId', ''),
    clientSecret: pick('BLOGGER_CLIENT_SECRET', 'clientSecret', ''),
    refreshToken: pick('BLOGGER_REFRESH_TOKEN', 'refreshToken', ''),
    imgbbApiKey: pick('IMGBB_API_KEY', 'imgbbApiKey', ''),
    githubRepo:
      process.env.GITHUB_REPOSITORY ||
      pick('GITHUB_REPO', 'githubRepo', ''),
    githubBranch: pick('GITHUB_BRANCH', 'githubBranch', 'main'),
  };
}

/**
 * YAML 프론트매터(title, category, tags)와 본문 분리
 */
export function parseMarkdownFrontmatter(mdText) {
  const match = mdText.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    return { title: '꽃길만 걷자 경제 브리핑', category: '꽃길만 걷자', tags: [], body: mdText };
  }
  const metaRaw = match[1];
  const body = match[2].trim();

  const getStr = (key) => {
    const m = metaRaw.match(new RegExp(`^${key}:\\s*["']?(.+?)["']?\\s*$`, 'm'));
    return m ? m[1].trim() : '';
  };

  let tags = [];
  const tagsMatch = metaRaw.match(/^tags:\s*\[([^\]]*)\]/m);
  if (tagsMatch) {
    tags = tagsMatch[1]
      .split(',')
      .map((s) => s.trim().replace(/^["']|["']$/g, ''))
      .filter(Boolean);
  }

  return {
    title: getStr('title') || '꽃길만 걷자 경제 브리핑',
    category: getStr('category') || '꽃길만 걷자',
    tags,
    body,
  };
}

function escapeHtmlAttr(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderInlineMarkdown(line) {
  let s = String(line);
  // 이미지: ![alt](src) -> 원본 클릭 확대 링크(<a href="..." target="_blank">) + 안내 문구 포함
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
    const safeAlt = escapeHtmlAttr(alt);
    const safeSrc = escapeHtmlAttr(src);
    return `<figure style="margin:24px 0;text-align:center;"><a href="${safeSrc}" target="_blank" rel="noopener noreferrer" style="display:inline-block;max-width:100%;"><img src="${safeSrc}" alt="${safeAlt}" style="max-width:100%;height:auto;border-radius:16px;box-shadow:0 5px 16px rgba(47,36,31,0.09);border:1.5px solid #e7dfd3;cursor:zoom-in;" /></a><figcaption style="font-size:13px;color:#5a4d46;margin-top:8px;line-height:1.45;">${safeAlt}</figcaption><div style="font-size:12.5px;color:#7b6e66;margin-top:4px;">* 이미지를 클릭하면 원본 크기로 크게 볼 수 있습니다.</div></figure>`;
  });
  // 링크: [text](url)
  s = s.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:#20639b;font-weight:700;text-decoration:underline;">$1</a>'
  );
  // 굵게 / 기울임 / 인라인 코드
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong style="color:#2f241f;">$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  s = s.replace(
    /`([^`]+)`/g,
    '<code style="background:#f7e0b2;color:#2f241f;padding:2px 7px;border-radius:6px;font-size:0.92em;font-weight:700;">$1</code>'
  );
  return s;
}

/**
 * 마크다운 본문을 구글 블로거용 반응형 인라인 스타일 HTML로 변환
 */
export function convertMarkdownToBloggerHtml(mdBody, imageUrlMap = new Map()) {
  let replacedBody = mdBody;
  for (const [localFile, hostedUrl] of imageUrlMap.entries()) {
    replacedBody = replacedBody.split(`./${localFile}`).join(hostedUrl);
  }

  const lines = replacedBody.split(/\r?\n/);
  const htmlParts = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i++;
      continue;
    }

    // 구분선
    if (/^---+$/.test(line)) {
      htmlParts.push('<hr style="border:none;border-top:1.5px solid #e5dfd3;margin:28px 0;" />');
      i++;
      continue;
    }

    // 제목 (UI/UX 디자인 아틀라스 v1.2 브랜드 팔레트 통일)
    if (line.startsWith('# ')) {
      htmlParts.push(
        `<div style="background:linear-gradient(180deg,#fbe6e6 0%,#f5c2c2 100%);border:2px solid #dfa9a9;color:#2f241f;padding:18px 22px;border-radius:16px;margin:16px 0 22px;font-size:21px;font-weight:900;line-height:1.4;box-shadow:0 4px 12px rgba(196,120,120,0.14);">${renderInlineMarkdown(line.slice(2))}</div>`
      );
      i++;
      continue;
    }
    if (line.startsWith('## ')) {
      htmlParts.push(
        `<h2 style="color:#2f241f;font-size:21px;font-weight:900;margin:34px 0 14px;padding:10px 16px;background:#faf8f4;border:1.5px solid #e7dfd3;border-left:5px solid #f5c2c2;border-radius:0 12px 12px 0;line-height:1.35;">${renderInlineMarkdown(line.slice(3))}</h2>`
      );
      i++;
      continue;
    }
    if (line.startsWith('### ')) {
      htmlParts.push(
        `<h3 style="color:#20639b;font-size:18px;font-weight:800;margin:24px 0 10px;line-height:1.4;">${renderInlineMarkdown(line.slice(4))}</h3>`
      );
      i++;
      continue;
    }

    // 인용구
    if (line.startsWith('> ')) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        qLines.push(renderInlineMarkdown(lines[i].trim().slice(2)));
        i++;
      }
      htmlParts.push(
        `<blockquote style="background:#faf8f4;border:1.5px solid #e7dfd3;border-left:4px solid #bbdcef;margin:16px 0;padding:14px 18px;border-radius:0 12px 12px 0;color:#2f241f;line-height:1.7;">${qLines.join('<br/>')}</blockquote>`
      );
      continue;
    }

    // 마크다운 표
    if (line.startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
      const headerCells = line
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());
      i += 2; // 헤더 + 구분선 건너뜀
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const cells = lines[i]
          .trim()
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim());
        bodyRows.push(cells);
        i++;
      }
      const thHtml = headerCells
        .map(
          (c) =>
            `<th style="background:#f7e0b2;color:#2f241f;padding:10px 12px;text-align:left;font-weight:800;font-size:14px;border:1px solid #e2c58a;">${renderInlineMarkdown(c)}</th>`
        )
        .join('');
      const trHtml = bodyRows
        .map((row, rIdx) => {
          const bg = rIdx % 2 === 1 ? '#faf8f4' : '#ffffff';
          const tds = row
            .map(
              (c) =>
                `<td style="padding:9px 12px;border:1px solid #e7dfd3;font-size:14px;color:#2f241f;background:${bg};">${renderInlineMarkdown(c)}</td>`
            )
            .join('');
          return `<tr>${tds}</tr>`;
        })
        .join('');

      htmlParts.push(
        `<div style="overflow-x:auto;margin:16px 0;"><table style="width:100%;border-collapse:collapse;border-radius:8px;overflow:hidden;"><thead><tr>${thHtml}</tr></thead><tbody>${trHtml}</tbody></table></div>`
      );
      continue;
    }

    // 순서 있는 목록 (1. ...)
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(
          `<li style="margin-bottom:8px;line-height:1.75;">${renderInlineMarkdown(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`
        );
        i++;
      }
      htmlParts.push(`<ol style="padding-left:22px;margin:12px 0 18px;color:#2f241f;">${items.join('')}</ol>`);
      continue;
    }

    // 글머리 기호 목록 (- ...)
    if (line.startsWith('- ')) {
      const items = [];
      while (i < lines.length && lines[i].trim().startsWith('- ')) {
        items.push(
          `<li style="margin-bottom:6px;line-height:1.7;">${renderInlineMarkdown(lines[i].trim().slice(2))}</li>`
        );
        i++;
      }
      htmlParts.push(`<ul style="padding-left:20px;margin:10px 0 16px;color:#2f241f;">${items.join('')}</ul>`);
      continue;
    }

    // 단독 이미지 줄
    if (/^!\[[^\]]*\]\([^)]+\)$/.test(line)) {
      htmlParts.push(renderInlineMarkdown(line));
      i++;
      continue;
    }

    // 일반 문단
    htmlParts.push(
      `<p style="margin:12px 0;line-height:1.8;font-size:16px;color:#2f241f;word-break:keep-all;">${renderInlineMarkdown(line)}</p>`
    );
    i++;
  }

  return `<div style="max-width:860px;margin:0 auto;font-family:'Noto Sans KR','Malgun Gothic',sans-serif;color:#2f241f;">${htmlParts.join('\n')}</div>`;
}

/**
 * PNG 이미지를 공개 HTTPS URL로 업로드/매핑
 * 1순위: ImgBB 무료 API (IMGBB_API_KEY 설정 시)
 * 2순위: GitHub jsDelivr CDN URL (GITHUB_REPOSITORY / GITHUB_REPO 설정 시)
 */
async function resolveHostedImageUrls({ rootDir, outputDir, imageFiles, config }) {
  const urlMap = new Map();

  if (config.imgbbApiKey) {
    for (const fileName of imageFiles) {
      const fullPath = path.join(outputDir, fileName);
      if (!fs.existsSync(fullPath)) continue;
      const b64 = fs.readFileSync(fullPath).toString('base64');
      const form = new URLSearchParams();
      form.set('image', b64);
      form.set('name', path.parse(fileName).name);
      const res = await fetchWithTimeout(
        `https://api.imgbb.com/1/upload?key=${encodeURIComponent(config.imgbbApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString(),
        },
        25000
      );
      const json = await res.json();
      const hostedUrl = json?.data?.url || json?.data?.display_url;
      if (!hostedUrl) {
        throw new Error(`ImgBB 업로드 실패 (${fileName})`);
      }
      urlMap.set(fileName, hostedUrl);
    }
    return { mode: 'imgbb', urlMap };
  }

  if (config.githubRepo) {
    for (const fileName of imageFiles) {
      const fullPath = path.join(outputDir, fileName);
      if (!fs.existsSync(fullPath)) continue;
      const relPosix = path.relative(rootDir, fullPath).split(path.sep).join('/');
      const cdnUrl = `https://cdn.jsdelivr.net/gh/${config.githubRepo}@${config.githubBranch}/${relPosix}`;
      urlMap.set(fileName, cdnUrl);
    }
    return { mode: 'github-jsdelivr', urlMap };
  }

  return { mode: 'local-only', urlMap };
}

/**
 * Google OAuth2 Refresh Token -> Access Token 갱신
 */
async function getGoogleAccessToken(config) {
  const body = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    refresh_token: config.refreshToken,
    grant_type: 'refresh_token',
  });

  const res = await fetchWithTimeout(
    'https://oauth2.googleapis.com/token',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    },
    15000
  );
  const json = await res.json();
  if (!json.access_token) {
    throw new Error(`Google OAuth 토큰 갱신 실패: ${JSON.stringify(json)}`);
  }
  return json.access_token;
}

/**
 * 제목에서 동일 트랙·날짜/주차/월 식별 키를 추출
 * 예) "[꽃길 모닝 브리핑] 2026년 12월 8일 (화) ..." -> "[꽃길 모닝 브리핑] 2026년 12월 8일"
 *     "[꽃길 주간 리포트] 2026-W50 ..." -> "[꽃길 주간 리포트] 2026-W50"
 *     "[꽃길 월간 인사이트] 2026년 12월 ..." -> "[꽃길 월간 인사이트] 2026년 12월"
 */
function extractTitleMatchKey(title = '') {
  const dailyMatch = title.match(/^(\[[^\]]+\]\s*\d{4}년\s*\d{1,2}월\s*\d{1,2}일)/);
  if (dailyMatch) return dailyMatch[1].replace(/\s+/g, ' ').trim();

  const weeklyMatch = title.match(/^(\[[^\]]+\]\s*\d{4}-W\d{2})/);
  if (weeklyMatch) return weeklyMatch[1].replace(/\s+/g, ' ').trim();

  const monthlyMatch = title.match(/^(\[[^\]]+\]\s*\d{4}년\s*\d{1,2}월)/);
  if (monthlyMatch) return monthlyMatch[1].replace(/\s+/g, ' ').trim();

  return title.trim();
}

/**
 * 최근 게시물(LIVE + DRAFT) 중 동일 날짜/트랙으로 이미 발행된 글 검색
 */
async function findExistingBloggerPost(blogId, accessToken, targetTitle) {
  const listUrl =
    `https://www.googleapis.com/blogger/v3/blogs/${encodeURIComponent(blogId)}/posts` +
    `?status=LIVE&status=DRAFT&maxResults=25&fetchBodies=false`;

  try {
    const res = await fetchWithTimeout(
      listUrl,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      15000
    );
    const json = await res.json();
    const items = Array.isArray(json.items) ? json.items : [];
    const targetKey = extractTitleMatchKey(targetTitle);

    return (
      items.find((p) => {
        const pTitle = String(p.title || '').trim();
        return pTitle === targetTitle.trim() || extractTitleMatchKey(pTitle) === targetKey;
      }) || null
    );
  } catch (err) {
    console.warn(`[BLOGGER] 최근 글 목록 조회 실패 (신규 작성으로 진행): ${err.message}`);
    return null;
  }
}

/**
 * 검증 결과(PASS/WARN/FAIL) 안전 게이트를 거쳐 블로거 HTML 미리보기 생성 및 자동 발행/수정 수행
 */
export async function handleBloggerPublishing({
  rootDir,
  outputDir,
  markdownFile,
  imageFiles = [],
  verdict,
  shouldPublish = false,
}) {
  const mdPath = path.join(outputDir, markdownFile);
  if (!fs.existsSync(mdPath)) {
    throw new Error(`마크다운 파일이 없습니다: ${mdPath}`);
  }
  const mdRaw = fs.readFileSync(mdPath, 'utf-8');
  const parsed = parseMarkdownFrontmatter(mdRaw);

  // 1) 로컬 미리보기용 블로거 HTML 항상 저장
  const previewHtml = convertMarkdownToBloggerHtml(parsed.body);
  const previewPath = path.join(outputDir, 'blogger_post_preview.html');
  fs.writeFileSync(
    previewPath,
    `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${escapeHtmlAttr(parsed.title)}</title></head><body style="background:#ffffff;padding:24px;">${previewHtml}</body></html>`,
    'utf-8'
  );

  if (!shouldPublish) {
    console.log(`[BLOGGER] 미리보기 HTML 저장 완료: ${path.basename(previewPath)} (자동 발행: --publish 옵션 사용 시 실행)`);
    return { action: 'preview-only', previewPath };
  }

  // 2) 안전 게이트: FAIL 시 즉시 발행 중단
  if (verdict?.status === 'FAIL') {
    console.error('[BLOGGER] ❌ 검증 판정이 FAIL이므로 블로거 발행을 안전 중단했습니다.');
    return { action: 'aborted-fail', previewPath };
  }

  const isDraft = verdict?.status === 'WARN';
  const config = loadBloggerConfig(rootDir);

  if (!config.clientId || !config.clientSecret || !config.refreshToken) {
    console.warn(
      '[BLOGGER] 인증 정보(BLOGGER_CLIENT_ID / SECRET / REFRESH_TOKEN)가 미설정 상태입니다. docs/BLOGGER_SETUP.md를 참고해 1회 인증을 완료해 주세요.'
    );
    return { action: 'skipped-no-auth', previewPath };
  }

  // 3) 이미지 호스팅 URL 확보
  const { mode: hostingMode, urlMap } = await resolveHostedImageUrls({
    rootDir,
    outputDir,
    imageFiles,
    config,
  });
  if (hostingMode === 'local-only') {
    console.warn(
      '[BLOGGER] 경고: IMGBB_API_KEY 또는 GITHUB_REPO가 설정되지 않아 이미지가 외부 URL로 변환되지 않았습니다. 발행 전 이미지 호스팅 설정을 권장합니다.'
    );
  } else {
    console.log(`[BLOGGER] 이미지 호스팅 완료 (${hostingMode}, ${urlMap.size}개 PNG)`);
  }

  const finalHtml = convertMarkdownToBloggerHtml(parsed.body, urlMap);
  const labels = [...new Set([parsed.category, ...parsed.tags])].slice(0, 10);

  // 4) Google Blogger API v3: 동일 날짜/트랙 기존 글이 있으면 PATCH 수정, 없으면 POST 신규 생성
  const accessToken = await getGoogleAccessToken(config);
  const existing = await findExistingBloggerPost(config.blogId, accessToken, parsed.title);

  if (existing && existing.id) {
    const patchUrl = `https://www.googleapis.com/blogger/v3/blogs/${encodeURIComponent(config.blogId)}/posts/${encodeURIComponent(existing.id)}`;
    const patchRes = await fetchWithTimeout(
      patchUrl,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: parsed.title,
          content: finalHtml,
          labels,
        }),
      },
      20000
    );
    let updated = await patchRes.json();

    // 기존 글이 임시저장(DRAFT)이었고 이번에 PASS가 되었다면 즉시 공개 발행으로 승격
    if (existing.status === 'DRAFT' && !isDraft) {
      const pubRes = await fetchWithTimeout(
        `${patchUrl}/publish`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}` },
        },
        15000
      );
      updated = await pubRes.json();
    }

    console.log(`[BLOGGER] ♻️ 기존 게시물 자동 수정(PATCH) 완료 (${isDraft ? 'WARN 유지' : 'PASS 공개'})`);
    console.log(`          Post ID: ${updated.id}`);
    console.log(`          제목   : ${updated.title}`);
    console.log(`          URL    : ${updated.url || existing.url || `(Draft ID: ${updated.id})`}`);

    return {
      action: 'updated',
      postId: updated.id,
      url: updated.url || existing.url,
      labels,
      hostingMode,
      previewPath,
    };
  }

  const apiUrl = `https://www.googleapis.com/blogger/v3/blogs/${encodeURIComponent(config.blogId)}/posts?isDraft=${isDraft ? 'true' : 'false'}`;

  const postRes = await fetchWithTimeout(
    apiUrl,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        kind: 'blogger#post',
        blog: { id: config.blogId },
        title: parsed.title,
        content: finalHtml,
        labels,
      }),
    },
    20000
  );

  const created = await postRes.json();
  const statusLabel = isDraft ? '임시저장(Draft - WARN)' : '신규 공개 발행 완료(PASS)';
  console.log(`[BLOGGER] ✅ ${statusLabel}`);
  console.log(`          Post ID: ${created.id}`);
  console.log(`          제목   : ${created.title}`);
  console.log(`          URL    : ${created.url || `(Draft ID: ${created.id})`}`);

  return {
    action: isDraft ? 'draft' : 'published',
    postId: created.id,
    url: created.url,
    labels,
    hostingMode,
    previewPath,
  };
}
