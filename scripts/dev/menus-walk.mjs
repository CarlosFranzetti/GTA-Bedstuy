// MENUS: walks every row of the pause menu by keyboard, mouse and touch on the standalone page; fails on a page error or a row that cannot be reached.
//   SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/menus-walk.mjs [--port 4498]
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), pi = a.indexOf('--port'), port = pi >= 0 ? Number(a[pi + 1]) : 4498;
// a server with no file watching: other seats edit src while this runs, and a reload would wipe the page
process.env.VITE_HOSTED = '1';
const { createServer } = await import('vite');
const dev = await createServer({ root: ROOT, server: { port, strictPort: true, hmr: false, watch: null }, logLevel: 'error' });
await dev.listen();
const browser = await chromium.launch();
const errors = [], fails = [], done = {};
const GROUPS = ['game', 'controls', 'audio', 'graphics', 'map'], LISTS = ['missions', 'stats', 'radio'];
const check = (ok, what) => { if (!ok) fails.push(what); };
const ROWS = '.gp-pane:not([hidden]) .gp-list .gp-row:not([hidden])';
const ids = (p) => p.$$eval(ROWS, (els) => els.map((e) => e.dataset.id));
const hi = (p) => p.$eval('.gp-pane:not([hidden]) .gp-row.hi', (e) => e.dataset.id);
const state = (p) => p.evaluate(() => ({ open: window.__h.menu.isOpen, tab: window.__h.menu.tabName }));
/** The page of one group or list tab, with "More options" opened when asked. */
const go = async (p, where, more) => {
  await p.evaluate(({ where, group }) => { const m = window.__h.menu; if (!m.isOpen) m.open(); m.showTab(group ? 'settings' : where); if (group) { m.showGroup(where === 'game' ? 'map' : 'game'); m.showGroup(where); } }, { where, group: GROUPS.includes(where) });
  if (more && await p.$(`${ROWS}[data-id="more:${where}"]`)) await p.click(`[data-id="more:${where}"]`);
};
const open = async (opts, q) => {
  const p = await (await browser.newContext(opts)).newPage();
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(`http://localhost:${port}/scripts/dev/menus-sheet.html?${q}`, { timeout: 180000 });
  await p.waitForFunction(() => window.__ready, null, { timeout: 180000 });
  return p;
};
try {
  // keyboard: every row is reached with the arrows; "More options" opens with Enter; Esc goes back
  let p = await open({ viewport: { width: 1440, height: 900 } }, '');
  await p.keyboard.press('Escape');
  check((await state(p)).open, 'kb: Esc opens');
  done.keyboard = 0;
  for (const g of [...GROUPS, ...LISTS]) {
    await go(p, g, false);
    if ((await ids(p)).includes(`more:${g}`)) {
      for (let i = 0; i < 40 && await hi(p) !== `more:${g}`; i++) await p.keyboard.press('ArrowDown');
      await p.keyboard.press('Enter');
    }
    const want = await ids(p), seen = new Set();
    for (let i = 0; i < want.length + 2; i++) { seen.add(await hi(p)); await p.keyboard.press('ArrowDown'); }
    for (const id of want) check(seen.has(id), `kb ${g}: ${id} not reached`);
    done.keyboard += want.length;
  }
  await go(p, 'controls', false); await p.evaluate(() => window.__h.menu.showTab('controls'));
  const slots = new Set();
  for (let i = 0; i < 60; i++) { await p.keyboard.press('ArrowDown'); slots.add(await p.evaluate(() => document.activeElement?.dataset?.action ?? document.activeElement?.textContent)); }
  check(slots.has('Controller settings'), 'kb controls: Controller settings not reached');
  await p.keyboard.press('Escape'); check(!(await state(p)).open, 'kb: Esc resumes');
  await p.keyboard.press('Escape');
  await p.evaluate(() => window.__h.menu.showTab('save'));
  const sv = new Set();
  for (let i = 0; i < 14; i++) { await p.keyboard.press('ArrowDown'); sv.add(await p.evaluate(() => document.activeElement?.textContent)); }
  check(sv.has('Save') && sv.has('New game'), `kb save: ${[...sv]}`);
  // mouse and touch: every row is clicked or tapped; armed questions are cancelled with Back
  for (const [name, opts, q, act] of [['mouse', { viewport: { width: 1440, height: 900 } }, '', 'click'], ['touch', devices['iPhone 13'], 'touch=1', 'tap'], ['touchSideways', devices['iPhone 13 landscape'], 'touch=1', 'tap']]) {
    if (name !== 'mouse') p = await open(opts, q);
    done[name] = 0;
    for (const g of [...GROUPS, ...LISTS]) {
      await go(p, g, true);
      for (const id of await ids(p)) {
        if (id.startsWith('more:')) continue;
        await go(p, g, true);
        const sel = `.gp-pane:not([hidden]) .gp-row[data-id="${id}"]`;
        if (act === 'click') { await p.hover(`${sel} .gp-lab`); check(await hi(p) === id, `mouse ${g}: hover did not focus ${id}`); }
        await p[act](`${sel} .gp-lab`, { timeout: 5000 }).catch((e) => fails.push(`${name} ${g}/${id}: ${String(e).slice(0, 900)}`));
        done[name]++;
        if (await p.evaluate(() => window.__h.menu.asking)) { await p[act]('.gp-foot-back').catch(() => p[act]('.gp-resume')); }
      }
    }
    await go(p, 'graphics', false); await p.evaluate(() => window.__h.menu.showTab('controls'));
    await p[act]('.ctl-more'); check(await p.isVisible('.ctl-padbox'), `${name}: controller settings`);
    await p.evaluate(() => window.__h.menu.showTab('save'));
    await p[act]('.sv-sum'); check(await p.isVisible('.sv-text'), `${name}: paste box`);
    for (const t of ['map', 'missions', 'stats', 'settings', 'controls', 'save', 'radio']) { await p[act](`.menu-tab[data-tab="${t}"]`); check((await state(p)).tab === t, `${name}: tab ${t}`); }
    await p[act]('.gp-resume'); check(!(await state(p)).open, `${name}: Resume`);
  }
  // title: Controls opens its list without starting the game
  p = await open({ viewport: { width: 1440, height: 900 } }, 'title=1');
  await p.click('.hud-fold summary'); check(await p.isVisible('.hud-controls'), 'title: controls list');
} finally { await browser.close(); await dev.close(); }
console.log(JSON.stringify({ rows: done, fails, errors }, null, 1));
if (fails.length || errors.length) process.exit(1);
