// 找到本机的 Chrome 和 puppeteer，打开 MV 页面。render.mjs 和 check_lyrics.mjs 共用
import { createRequire } from 'module'; import { execSync } from 'child_process';
import fs from 'fs'; import path from 'path'; import { pathToFileURL, fileURLToPath } from 'url';
const require = createRequire(import.meta.url); export const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const argv = process.argv.slice(2);
export const opt = k => { const i = argv.indexOf('--' + k); return i < 0 ? undefined : (argv[i + 1] != null && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
export const findPuppeteer = () => { const tries = ['puppeteer-core', 'puppeteer', path.join(process.cwd(), 'node_modules/puppeteer-core'), path.join(process.cwd(), 'node_modules/puppeteer')]; try { const g = execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); tries.push(path.join(g, 'puppeteer-core'), path.join(g, 'puppeteer')); } catch { } for (const t of tries) { try { return require(t); } catch { } } return null; };
export const findChrome = () => { const E = process.env, c = [E.MV_CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...[E.PROGRAMFILES, E['PROGRAMFILES(X86)'], E.LOCALAPPDATA].filter(Boolean).flatMap(p => [path.join(p, 'Google/Chrome/Application/chrome.exe'), path.join(p, 'Microsoft/Edge/Application/msedge.exe')])]; return c.find(p => p && fs.existsSync(p)) || null; };
export async function openPage(file, scale = 1, warm = false) {
  const pp = findPuppeteer(), chrome = findChrome();
  if (!pp) { console.error('✗ 没找到 puppeteer。在 skill 的 scripts 目录里跑一次：npm install'); process.exit(1); }
  if (!chrome) { console.error('✗ 没找到 Chrome。装一个 Google Chrome，或者用环境变量 MV_CHROME 告诉我它在哪'); process.exit(1); }
  const args = ['--hide-scrollbars', '--allow-file-access-from-files', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--font-render-hinting=none', '--force-color-profile=srgb', '--mute-audio']; if (process.platform === 'darwin') args.push('--use-angle=metal');
  const browser = await (pp.default || pp).launch({ executablePath: chrome, headless: true, defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: scale }, args });
  const page = await browser.newPage(), errs = []; page.on('pageerror', e => { errs.push(e.message); console.error('[页面报错]', e.message); }); page.on('console', m => { if (m.type() === 'error') { errs.push(m.text()); console.error('[控制台]', m.text()); } });
  await page.goto(pathToFileURL(path.resolve(file)).href + '?render', { waitUntil: 'load' });
  try { await page.waitForFunction('window.MV_READY === true', { timeout: errs.length ? 3000 : 90000 }); } catch { console.error('✗ 页面没有准备好。' + (errs.length ? '先改上面的报错。' : '等了 90 秒还没加载完。')); await browser.close(); process.exit(1); }
  const failed = await page.evaluate(() => MV.failed || []); if (failed.length) console.error('！这些资源没加载出来：', failed);
  if (warm) await page.evaluate(() => MV.warmup());
  return { browser, page, errs };
}
