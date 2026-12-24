// MENUS: pictures and counts of every menu page on the standalone page (no 3D game).
//   SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/menus-shoot.mjs <outDir> [--port 4496]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const out = resolve(a[0] ?? 'menus-out'); mkdirSync(out, { recursive: true });
const pi = a.indexOf('--port'); const port = pi >= 0 ? Number(a[pi + 1]) : 4496;
// a server with no file watching: other seats edit src while this runs, and a reload would wipe the page
process.env.VITE_HOSTED = '1';
const { createServer } = await import('vite');
const dev = await createServer({ root: ROOT, server: { port, strictPort: true, hmr: false, watch: null }, logLevel: 'error' });
await dev.listen();
const browser = await chromium.launch();
const errors = [], counts = {};
const URL0 = `http://localhost:${port}/scripts/dev/menus-sheet.html`;
const open = async (ctxOpts, query) => {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await page.goto(`${URL0}?${query}`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => window.__ready, null, { timeout: 180000 });
  return { ctx, page };
};
/** What is on the screen now: visible rows, words and buttons. */
const count = (page) => page.evaluate(() => {
  const root = document.querySelector('.menu-root:not([hidden])') ?? document.querySelector('.hud-splash');
  const shown = (e) => { for (let n = e; n && n !== root; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.05) return false; if (n.tagName === 'DETAILS' && !n.open && e !== n && !e.closest('summary')) return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight; };
  const rows = [...root.querySelectorAll('.gp-row, .ctl-row, .ctl-slider, .sv-slot, .ctl-padrow')].filter(shown).length;
  const buttons = [...root.querySelectorAll('button, summary, select')].filter(shown).length;
  let words = 0;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const e = n.parentElement; if (!e || e.closest('svg') || !shown(e)) continue; words += (n.textContent.match(/[A-Za-z0-9$][^\s]*/g) ?? []).length; }
  return { rows, words, buttons };
});
const shoot = async (page, name) => { await page.waitForTimeout(400); counts[name] = await count(page); await page.screenshot({ path: `${out}/${name}.png` }); };
try {
  const views = [['d', { viewport: { width: 1440, height: 900 } }, ''], ['p', devices['iPhone 13'], 'touch=1'], ['l', devices['iPhone 13 landscape'], 'touch=1']];
  for (const [v, opts, query] of views) {
    const t = await open(opts, `title=1&${query}`);
    await t.page.waitForTimeout(2500); await shoot(t.page, `${v}-title`); await t.ctx.close();
    const m = await open(opts, query);
    await m.page.evaluate(() => window.__h.menu.open());
    for (const tab of ['map', 'missions', 'stats', 'settings', 'controls', 'save', 'radio']) {
      if (tab === 'settings') {
        for (const g of ['game', 'controls', 'audio', 'graphics', 'map']) { await m.page.evaluate((g) => { window.__h.menu.showTab('settings'); window.__h.menu.showGroup(g); }, g); await shoot(m.page, `${v}-set-${g}`); }
        await m.page.evaluate(() => { window.__h.menu.showTab('settings'); window.__h.menu.showGroup('graphics'); document.querySelector('[data-id="more:graphics"]')?.click(); }); await shoot(m.page, `${v}-set-graphics-more`);
        await m.page.evaluate(() => { window.__h.menu.showGroup('controls'); document.querySelector('[data-id="more:controls"]')?.click(); }); await shoot(m.page, `${v}-set-controls-more`);
      } else { await m.page.evaluate((tab) => window.__h.menu.showTab(tab), tab); await shoot(m.page, `${v}-${tab}`); }
    }
    await m.ctx.close();
  }
  if (a.includes('--wide')) for (const [n, w, h] of [['1680x1050', 1680, 1050], ['1920x1080', 1920, 1080], ['2560x1080', 2560, 1080], ['3440x1440', 3440, 1440]]) {
    const t = await open({ viewport: { width: w, height: h } }, 'title=1'); await t.page.waitForTimeout(2500); await shoot(t.page, `w-${n}`); await t.ctx.close();
  }
} finally { await browser.close(); await dev.close(); }
writeFileSync(`${out}/counts.json`, JSON.stringify(counts, null, 1));
console.log(Object.entries(counts).map(([k, c]) => `${k}: rows ${c.rows}, words ${c.words}, buttons ${c.buttons}`).join('\n'));
if (errors.length) { console.error('errors', errors.slice(0, 8)); process.exit(1); }
