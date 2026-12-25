// INSIDE1, lead: plays both DeKalb shops in the running hosted build: F at the door, buying, the ID desk, a knock-out indoors, saving, leaving.
// camera, the way out; triangles and draws, and whether the exit spot is clear. Canvas hidden, loop stopped (MEMORY.md).
// Usage: scripts/swarm-render.sh node scripts/dev/inside-shoot.mjs <outDir> --dist <hostedDist> [--q medium|phone] [--port 4483]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'inside-shots'); mkdirSync(out, { recursive: true });
const dist = resolve(arg('--dist', 'dist')), port = Number(arg('--port', 4483)), q = arg('--q', 'medium');
const only = arg('--only', '');
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; const report = {};
const SHOPS = {
  'shop:bravado': [['a-door', 0, 6.7, 0], ['b-checkout', -1.6, 3.2, -0.9], ['c-produce', 4.4, 3.6, 0.35], ['d-aisle', 1.2, 0.2, 0.05], ['e-coolers', -1.9, -6.8, -0.9]],
  'shop:kush': [['a-door', 0, 2.7, 0], ['b-counter', 0.2, -0.9, -0.2], ['c-cases', 0.8, 0.8, -1.0], ['d-desk', 0.6, 1.2, -2.4]],
};
try {
  const phone = q === 'phone';
  const page = await browser.newPage(phone ? { ...devices['iPhone 13 landscape'] } : { viewport: { width: 1024, height: 576 } });
  await page.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true }); });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto(`${base}/?map=real&q=${q}&perf=0`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 420_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(15); d.step(5); d.tutorial?.cancel?.(); });
  const shot = async (name) => {
    const r = await page.evaluate(() => { const d = window.__gtaDebug; d.settle(40); let i; for (let k = 0; k < 3; k++) i = d.renderOnce(1, 1 / 30);
      const extra = { scene: i.scene, sceneTris: i.sceneTris };
      const p = d.player.body.pos, c = d.cam.camera.position;
      return { url: d.renderer.domElement.toDataURL("image/jpeg", 0.9), tris: i.triangles, calls: i.total, ...extra, p: [+p.x.toFixed(2), +p.z.toFixed(2)], c: [+c.x.toFixed(2), +c.y.toFixed(2), +c.z.toFixed(2)], prompt: d.interiors.prompt(p) }; });
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    delete r.url; report[name] = r; console.log(name, JSON.stringify(r));
  };
  const fade = () => page.evaluate(() => { const d = window.__gtaDebug; const t0 = performance.now(); let worst = 0; for (let i = 0; i < 20; i++) { const s = performance.now(); d.interiors.update(0.05); worst = Math.max(worst, performance.now() - s); } return { state: d.interiors.state, ms: Math.round(performance.now() - t0), worst: Math.round(worst) }; });

  const st = (t) => page.evaluate((t) => { const d = window.__gtaDebug; const p = d.player.body.pos; const toast = [...document.querySelectorAll('[class*=toast],[id*=toast]')].map((e) => e.textContent).join('|').slice(0, 160);
    const o = { t, state: d.interiors.state, cur: d.interiors.current, pos: [+p.x.toFixed(1), +p.z.toFixed(1)], prompt: d.interiors.prompt(p), cash: d.inventory.cash, hp: d.vitals.health, toast }; return JSON.stringify(o); }, t).then((x) => console.log(x));
  const frames = (n) => page.evaluate((n) => { const d = window.__gtaDebug; for (let i = 0; i < n; i++) { d.step(2); d.interiors.update(1 / 30); } d.renderOnce(1, 1 / 30); }, n);
  const pressF = async () => { await page.keyboard.down('KeyF'); await page.evaluate(() => window.__gtaDebug.step(2)); await page.keyboard.up('KeyF'); await frames(25); };
  const to = (x, z, h) => page.evaluate(([x, z, h]) => { const d = window.__gtaDebug; d.teleport(x, z, h); d.step(4); }, [x, z, h]);
  await page.evaluate(() => { const d = window.__gtaDebug; d.inventory.add(100); d.vitals.health = 40; });
  await to(55.8, -73.8, Math.PI); await st('at bravado door'); await pressF(); await st('pressed F');
  await to(3600 - 3.9, 3005, 0); await page.evaluate(() => { window.__gtaDebug.vitals.health = 40; }); await pressF(); await st('snack');
  await to(3600 - 1.9, 3000 - 7.4, 0); await pressF(); await st('drink');
  await to(3604.4, 3001.6, 0); await pressF(); await st('produce');
  await page.evaluate(() => { window.__gtaDebug.inventory.cash = 0; }); await to(3600 - 3.9, 3005, 0); await pressF(); await st('snack broke');
  await page.evaluate(() => { const d = window.__gtaDebug; d.inventory.add(200); });
  console.log('streets loaded inside', await page.evaluate(() => JSON.stringify(window.__gtaRealWorld().streamer.stats ?? null)));
  await to(3600, 3000 + 9 - 1.2, 0); await st('at exit'); await pressF(); await st('left'); await shot('p-left');
  // knocked out in the room
  await to(55.8, -73.8, Math.PI); await pressF(); await st('in again');
  console.log('ko', await page.evaluate(() => { const d = window.__gtaDebug; const v = d.vitals; v.health = 1; const names = Object.getOwnPropertyNames(Object.getPrototypeOf(v)); try { v.hit?.(50); v.damage?.(50); v.hurt?.(50); } catch (e) { return String(e); } return names.join(',') + ' out=' + v.out; }));
  for (let k = 0; k < 14; k++) await frames(30); await st('after knock-out'); await shot('p-ko');
  // busted in the room
  await to(-12.925, -73.8, Math.PI); await pressF(); await st('kush'); await to(3600, 3140 - 1.4, 0); await st('kush counter'); await pressF(); await st('buy without ID');
  await to(3600 - 1.55, 3143.2, 0); await pressF(); await st('ID'); await to(3600, 3140 - 1.4, 0); await st('counter'); await pressF(); await st('buy');
  console.log('save inside', await page.evaluate(() => { const d = window.__gtaDebug; return JSON.stringify([d.saves.autosave(Date.now(), d.interiors.state === 'outside', true)]); }));
  await page.evaluate(() => { const d = window.__gtaDebug; d.interiors.abandon(); d.teleport(-12.9, -75, 0); d.step(4); }); await frames(20); await st('abandoned, moved out'); await shot('p-abandon');
} finally {
  writeFileSync(`${out}/report-${q}.json`, JSON.stringify({ report, errors }, null, 1));
  await browser.close(); preview.kill();
}
if (errors.length) console.log('errors', errors.slice(0, 8));
