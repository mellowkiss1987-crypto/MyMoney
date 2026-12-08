import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const CANDIDATE_BROWSERS = [
  process.env.PLAYWRIGHT_CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

export function findBrowserExecutable() {
  for (const exePath of CANDIDATE_BROWSERS) {
    if (fs.existsSync(exePath)) {
      return exePath;
    }
  }
  return undefined;
}

/**
 * HTML 문자열을 Playwright 헤드리스 브라우저로 렌더링하여 고해상도 PNG로 저장
 */
export async function renderHtmlListToPng(jobs) {
  const executablePath = findBrowserExecutable();
  const launchOptions = {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--font-render-hinting=none',
    ],
  };
  if (executablePath) {
    launchOptions.executablePath = executablePath;
  }

  const browser = await chromium.launch(launchOptions);
  const results = [];

  try {
    for (const job of jobs) {
      const {
        html,
        outputPath,
        width = 1080,
        height = 1080,
        deviceScaleFactor = 2,
        fullPage = true,
        selector,
      } = job;

      fs.mkdirSync(path.dirname(outputPath), { recursive: true });

      const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor,
        locale: 'ko-KR',
      });
      const page = await context.newPage();

      // 외부 네트워크 의존 없이도 즉시 렌더링되도록 domcontentloaded 사용
      await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await page.evaluate(async () => {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
      });
      // 레이아웃·차트 페인팅 안정화 대기
      await page.waitForTimeout(250);

      if (selector) {
        const locator = page.locator(selector).first();
        await locator.screenshot({ path: outputPath, type: 'png' });
      } else {
        await page.screenshot({ path: outputPath, type: 'png', fullPage });
      }

      const stats = fs.statSync(outputPath);
      results.push({
        outputPath,
        bytes: stats.size,
      });

      await context.close();
    }
  } finally {
    await browser.close();
  }

  return results;
}
