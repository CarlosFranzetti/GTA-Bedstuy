// The credits screen on its own, in a real browser: a desktop and a phone picture, and checks that the roll moves by one
// animation and hands over to a plain list without a jump (press, wheel, key). No game, no WebGL.
//   SWARM_LIGHT=1 NODE_PATH=/opt/node-tools/node_modules:$PWD/node_modules scripts/swarm-render.sh node scripts/dev/credits-shoot.mjs <workDir>
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const work = path.resolve(process.argv[2] ?? 'credits-shots');
mkdirSync(work, { recursive: true });
const page0 = 'credits-shoot.tmp.html';
writeFileSync(page0, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<body style="margin:0;background:#000"><div id="o" style="position:fixed;inset:0"></div>
<script type="module">import { Credits } from '/src/ui/Credits.ts'; const c = new Credits(document.getElementById('o')); window.c = c; c.open(); window.ready = true;</script>`);
const server = await createServer({ configFile: path.resolve('vite.config.ts'), server: { port: 5391, strictPort: true, hmr: false }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const out = 'docs/swarm/teams/sheets';
try {
  for (const [mode, ctxOpts] of [['desktop', { viewport: { width: 1280, height: 800 } }], ['phone', { ...devices['iPhone 13'], defaultBrowserType: undefined }]]) {
    const ctx = await browser.newContext(ctxOpts);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await ctx.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
    const load = async () => { await page.goto(`http://localhost:5391/${page0}`); await page.waitForFunction(() => window.ready, null, { timeout: 120000 }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(600); };
    await load();
    const state = () => page.evaluate(() => {
      const sc = document.querySelector('.cr-scroll'), col = document.querySelector('.cr-col');
      return { y: col.getBoundingClientRect().top, scrollTop: sc.scrollTop, anims: col.getAnimations().length, auto: c.root.classList.contains('cr-auto') };
    });
    const a = await state(); const t0 = Date.now(); await page.waitForTimeout(2000); const b = await state(); const dt = (Date.now() - t0) / 1000;
    console.log(mode, 'rolling', { anims: b.anims, scrollTop: b.scrollTop, pxPerSecond: +((a.y - b.y) / dt).toFixed(1) });
    // the roll carries on while the main thread is blocked: it is where the clock says afterwards
    const blocked = await page.evaluate(async () => {
      const col = document.querySelector('.cr-col'); const before = col.getBoundingClientRect().top; const s = performance.now();
      while (performance.now() - s < 1500) { /* busy */ }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return { movedPx: +(before - col.getBoundingClientRect().top).toFixed(1), seconds: +((performance.now() - s) / 1000).toFixed(2) };
    });
    console.log(mode, 'after a 1.5 s block', blocked);
    // hand-over: a press on the list
    const jump = await page.evaluate(() => {
      const col = document.querySelector('.cr-col'), sc = document.querySelector('.cr-scroll'); const before = col.getBoundingClientRect().top;
      sc.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      return { jumpPx: +(col.getBoundingClientRect().top - before).toFixed(1), scrollTop: sc.scrollTop, anims: col.getAnimations().length };
    });
    console.log(mode, 'press hand-over', jump);
    if (mode === 'desktop') {
      for (const [what, act] of [['wheel', () => page.mouse.wheel(0, 200)], ['arrow key', () => page.keyboard.press('ArrowDown')]]) {
        await load(); await page.mouse.move(200, 400); await page.waitForTimeout(1000);
        const p = await state(); await act(); await page.waitForTimeout(700); const q = await state();
        console.log(mode, what, { movedUpPx: +(p.y - q.y).toFixed(1), auto: q.auto, scrollTop: q.scrollTop });
      }
    } else {
      await load(); await page.waitForTimeout(1000);
      const p = await state(); await page.touchscreen.tap(30, 400); const q = await state();
      console.log(mode, 'tap', { movedPx: +(p.y - q.y).toFixed(1), auto: q.auto });
    }
    // the link opens a new tab while the roll is moving (the outside request itself is blocked)
    await load(); await page.waitForTimeout(9000);
    const link = page.locator('.cr-link').first();
    const box = await link.boundingBox();
    const [tab] = await Promise.all([ctx.waitForEvent('page', { timeout: 8000 }).catch(() => null), mode === 'phone' ? page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2) : page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)]);
    console.log(mode, mode === 'phone' ? 'tap on the link' : 'click on the link', { newTab: !!tab, stillOpen: await page.evaluate(() => c.isOpen) });
    await tab?.close();
    if (mode === 'desktop') {
      await load(); await page.keyboard.press('Tab');
      const [tab2] = await Promise.all([ctx.waitForEvent('page', { timeout: 8000 }).catch(() => null), page.keyboard.press('Enter')]);
      console.log(mode, 'Tab then Enter', { newTab: !!tab2, focused: await page.evaluate(() => document.activeElement?.textContent?.slice(0, 20)) });
      await tab2?.close();
    }
    // pictures: the owner's block, then a team further down
    await load();
    await page.evaluate(() => document.querySelector('.cr-scroll').dispatchEvent(new PointerEvent('pointerdown')));
    for (const [name, sel] of [['owner', '.cr-owner'], ['team', '.cr-block:nth-of-type(4)']]) {
      await page.evaluate((s) => { const sc = document.querySelector('.cr-scroll'); const el = document.querySelector(s); sc.scrollTop += el.getBoundingClientRect().top - 110; }, sel);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${out}/credits2-${mode}-${name}.png`, scale: 'css' });
    }
    console.log(mode, 'errors', errors);
    await ctx.close();
  }
} finally { await browser.close(); await server.close(); rmSync(page0, { force: true }); }
