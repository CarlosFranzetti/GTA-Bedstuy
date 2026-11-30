// node look.mjs <outprefix> [--fail id,id]  : renders the in-game radio screen at 390x844 and 1280x800, closed/advanced/more/both. Network blocked.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), pre = a[0]; const fi = a.indexOf('--fail'); const fail = fi >= 0 ? a[fi + 1] : '';
const browser = await chromium.launch({ args: ['--no-proxy-server'] });
for (const [tag, w, h] of [['phone', 390, 844], ['desktop', 1280, 800]]) {
  for (const state of ['closed', 'more', 'adv', 'music']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700 });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());
    await page.goto('http://127.0.0.1:5199/scripts/dev/radioclean/now.html?view=library' + (fail ? '&fail=' + fail : ''), { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.evaluate((st) => {
      if (st === 'more') document.querySelector('.rl-more')?.setAttribute('open', '');
      if (st === 'adv') document.querySelector('.rl-adv')?.setAttribute('open', '');
      if (st === 'music') document.querySelector('.rl-music-btn')?.click();
    }, state);
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => { const p = document.querySelector('.rl-panel'); const smalls = [...document.querySelectorAll('.rl-panel button,.rl-panel input,.rl-panel select,.rl-panel summary,.rl-panel a')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 44 || r.height < 44); }).map((e) => e.className + ':' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)); return { panelH: p.scrollHeight, sw: document.documentElement.scrollWidth, smalls }; });
    // full panel image: expand viewport to panel height
    await page.setViewportSize({ width: w, height: Math.max(h, Math.min(m.panelH + 40, 3200)) });
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${pre}-${tag}-${state}.png` });
    console.log(tag, state, JSON.stringify({ ...m, errs }));
    await ctx.close();
  }
}
await browser.close();
