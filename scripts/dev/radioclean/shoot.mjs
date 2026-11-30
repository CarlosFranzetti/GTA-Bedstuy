// node scripts/dev/radioclean/shoot.mjs <url> <out.png> [--w 390 --h 844] [--full]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2); const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const w = +arg('w', 1280), h = +arg('h', 800), sel = arg('sel', '');
const browser = await chromium.launch({ proxy: undefined, args: ['--no-proxy-server'] });
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: w < 700, hasTouch: w < 700 });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());
await page.goto(a[0], { waitUntil: 'load' }); await page.waitForTimeout(1500);
if (sel) await page.click(sel).catch(() => {});
await page.waitForTimeout(500);
await page.screenshot({ path: a[1], fullPage: a.includes('--full') });
const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, panel: (document.querySelector('.rl-panel') || document.body).scrollHeight, small: [...document.querySelectorAll('button,a,input,select,[role=button]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 44 || r.height < 44); }).length, btns: document.querySelectorAll('button,input,select,[role=button]').length }));
console.log(JSON.stringify({ ...m, errs }));
await browser.close();
