// CLUB2: the Golden Hour print taken out of the bag, in the running game: picture drawn at the wall, pause menu, STATS row, the card,
// and each way of putting it back (key, click, pad, no stored copy).
//   scripts/swarm-render.sh node scripts/dev/print-shoot.mjs <outDir> [--q low] [--port 4664]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url), { chromium } = req('playwright');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4664)), q = arg('q', 'low');
const srv = spawn('node', [req.resolve('vite/package.json').replace('package.json', 'bin/vite.js'), '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (/photo/.test(m.text())) console.log(m.text().slice(0, 200)); });
  await page.addInitScript(() => {
    window.__pad = { down: false };
    navigator.getGamepads = () => (window.__padOn ? [{ index: 0, connected: true, mapping: 'standard', id: 'test pad', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: window.__pad.down === i, value: window.__pad.down === i ? 1 : 0, touched: false })), timestamp: performance.now() }] : []);
  });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  console.log('print', await page.evaluate(async () => {
    const d = window.__gtaDebug; d.setHour(16); d.tutorial?.cancel?.();
    for (let i = 0; i < 80 && !d.traffic.npc?.friends?.shoot; i++) { d.step(10); await new Promise((r) => setTimeout(r, 250)); }
    const job = d.traffic.npc.friends.shoot;
    d.teleport(10, 139.5, 0); for (let i = 0; i < 20; i++) { d.step(10); await new Promise((r) => setTimeout(r, 250)); }
    job.player = { x: 10, z: 139.5 };
    d.settle?.(90); for (let i = 0; i < 3; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 200)); }
    const c = job.picture({ lens: { x: 8.05, z: 139.5 } });
    if (!c) console.log('photo null: renderer ' + !!job.f.renderer + ' scene ' + !!job.f.scene + ' lost ' + job.f.renderer?.getContext().isContextLost());
    d.inventory.giveItem('golden-print');
    // the loop stays on for the pad; drawing the street in software under it kills the page, so nothing is drawn from here
    d.renderer.render = () => {}; if (d.pipeline) d.pipeline.render = () => {};
    return { drawn: !!c, stored: (localStorage.getItem('gta-bedstuy.golden-print') ?? '').length };
  }));
  const state = () => page.evaluate(() => ({ card: !!document.querySelector('.golden-card'), row: !!document.body.textContent?.includes('Golden Hour print') }));
  const rowBtn = page.getByText('Golden Hour print').first();
  const openMenu = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(800); await page.getByText('Stats', { exact: true }).first().click({ force: true }); await page.waitForTimeout(600); };
  const take = async () => { await rowBtn.click({ force: true }); await page.waitForTimeout(700); };
  await openMenu(); console.log('menu', JSON.stringify(await state()));
  await page.screenshot({ path: `${out}/menu.png` });
  await take(); console.log('click opens', JSON.stringify(await state()));
  await page.screenshot({ path: `${out}/card.png` });
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  console.log('Esc puts it back, menu still up', JSON.stringify(await state()), await rowBtn.isVisible());
  await page.keyboard.press('Enter'); await page.waitForTimeout(700); console.log('Enter opens', JSON.stringify(await state()));
  await page.keyboard.press('KeyQ'); await page.waitForTimeout(500); console.log('any key closes', JSON.stringify(await state()), await rowBtn.isVisible());
  await take(); await page.mouse.click(40, 40); await page.waitForTimeout(500); console.log('tap closes', JSON.stringify(await state()), await rowBtn.isVisible());
  // the pad: the loop must run for the game to read it
  await page.evaluate(() => { window.__padOn = true; window.__gtaDebug.startLoop?.(); });
  for (const b of [0, 1, 9, 3]) {
    await take();
    await page.evaluate((b) => { window.__pad.down = b; }, b); await page.waitForTimeout(5000);
    const held = await state();
    await page.evaluate(() => { window.__pad.down = false; }); await page.waitForTimeout(5000);
    console.log('pad button', b, 'held', held.card, 'released', JSON.stringify(await state()), 'menu', await rowBtn.isVisible());
  }
  await page.evaluate(() => localStorage.removeItem('gta-bedstuy.golden-print'));
  await take(); await page.screenshot({ path: `${out}/lost.png` });
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
