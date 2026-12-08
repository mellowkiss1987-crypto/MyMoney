import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { fileURLToPath } from 'node:url';
import { loadBloggerConfig } from './bloggerPublisher.mjs';
import { fetchWithTimeout } from './http.mjs';

/**
 * 구글 블로거(Blogger) 최초 1회 OAuth2 인증 도우미 (`npm.cmd run blogger:auth`)
 * - 사용자가 발급받은 Client ID / Client Secret으로 승인 URL을 생성하고,
 *   리다이렉트된 인증 코드를 입력받아 영구 Refresh Token을 config/blogger_auth.json에 저장합니다.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const REDIRECT_URI = 'http://localhost';
const SCOPE = 'https://www.googleapis.com/auth/blogger';

async function main() {
  const rl = readline.createInterface({ input, output });
  try {
    const existing = loadBloggerConfig(ROOT_DIR);

    console.log('\n============================================================');
    console.log('  꽃길만 걷자 - Google Blogger 1회 OAuth2 인증 설정');
    console.log('============================================================\n');

    const blogId =
      (await rl.question(`1) Blogger Blog ID [기본값: ${existing.blogId}]: `)).trim() ||
      existing.blogId;
    const clientId =
      (await rl.question(`2) Google OAuth Client ID${existing.clientId ? ' (엔터 시 기존값 유지)' : ''}: `)).trim() ||
      existing.clientId;
    const clientSecret =
      (await rl.question(`3) Google OAuth Client Secret${existing.clientSecret ? ' (엔터 시 기존값 유지)' : ''}: `)).trim() ||
      existing.clientSecret;
    const imgbbApiKey =
      (await rl.question(`4) ImgBB 무료 API Key (선택, GitHub Actions 사용 시 생략 가능): `)).trim() ||
      existing.imgbbApiKey;

    if (!clientId || !clientSecret) {
      throw new Error('Client ID와 Client Secret은 필수입니다.');
    }

    const authUrl =
      'https://accounts.google.com/o/oauth2/v2/auth?' +
      new URLSearchParams({
        client_id: clientId,
        redirect_uri: REDIRECT_URI,
        response_type: 'code',
        scope: SCOPE,
        access_type: 'offline',
        prompt: 'consent',
      }).toString();

    console.log('\n[단계 A] 아래 주소를 브라우저(Chrome)에 복사해 열어 Google 계정 권한을 승인하세요:\n');
    console.log(authUrl);
    console.log(
      '\n[단계 B] 승인 후 "연결할 수 없음(http://localhost/?code=...)" 페이지로 이동하면,\n' +
        '         브라우저 주소창의 전체 URL(또는 code= 뒤의 값)을 아래에 붙여넣어 주세요.\n'
    );

    const rawInput = (await rl.question('리다이렉트 URL 또는 인증 코드(code) 입력: ')).trim();
    let code = rawInput;
    if (rawInput.includes('code=')) {
      const parsedUrl = new URL(rawInput.startsWith('http') ? rawInput : `http://localhost/?${rawInput}`);
      code = parsedUrl.searchParams.get('code') || rawInput;
    }

    const tokenRes = await fetchWithTimeout(
      'https://oauth2.googleapis.com/token',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: REDIRECT_URI,
          grant_type: 'authorization_code',
        }).toString(),
      },
      15000
    );

    const tokenJson = await tokenRes.json();
    if (!tokenJson.refresh_token) {
      throw new Error(`Refresh Token 발급 실패: ${JSON.stringify(tokenJson)}`);
    }

    const configDir = path.join(ROOT_DIR, 'config');
    fs.mkdirSync(configDir, { recursive: true });
    const savePath = path.join(configDir, 'blogger_auth.json');
    fs.writeFileSync(
      savePath,
      JSON.stringify(
        {
          blogId,
          clientId,
          clientSecret,
          refreshToken: tokenJson.refresh_token,
          imgbbApiKey,
          savedAt: new Date().toISOString(),
        },
        null,
        2
      ),
      'utf-8'
    );

    console.log('\n✅ 인증 설정이 완료되었습니다!');
    console.log(`   저장 위치: ${savePath}`);
    console.log('   이제 "node src/daily/run_daily.mjs --publish" 또는 .bat로 자동 발행할 수 있습니다.\n');
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error('\n[오류]', err.message);
  process.exit(1);
});
