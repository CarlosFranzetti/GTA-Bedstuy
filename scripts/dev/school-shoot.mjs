// SCHOOL: plays Sparrowhawk Elementary's lobby and gym in the RUNNING hosted build (?map=real): F at each built door, every
// interaction with the game's own F, photographs with the game's own camera, triangles and draws, F out again. Canvas hidden,
// loop stopped (MEMORY.md).
// Usage: scripts/swarm-render.sh node scripts/dev/school-shoot.mjs <outDir> --dist <hostedDist> [--q medium|phone] [--port 4492]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'school-shots'); mkdirSync(out, { recursive: true });
const dist = resolve(arg('--dist', 'dist')), port = Number(arg('--port', 4492)), q = arg('--q', 'medium');
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], report = {};
const H = Math.PI / 2;
const DOOR = [164.4, 11.8];
const ROOMS = {
  lobby: { origin: [3600, 3800],
    close: [['board', -1.0, 1.7, 1.3, -3.5, 1.55, 1.3], ['trophy', -1.3, 1.6, 4.6, -3.3, 1.3, 4.6], ['fountain', 1.7, 1.6, 3.0, 3.4, 1.0, 2.1], ['south', 0, 2.2, 4.0, 0, 2.6, 8]],
    views: [['b-trophies', 0.3, 6.0, -1.2], ['c-board', 0.6, 2.8, -0.75], ['d-fountain', -0.8, 3.6, 0.9], ['e-corridor', 0.1, 1.2, 0], ['f-lockers', -0.5, -2.2, 0.55], ['g-cubbies', 0.6, -2.0, -0.6], ['h-desk', -0.6, 2.8, 2.5], ['i-door', 0, -3.5, Math.PI]],
    spots: [['desk', 1.85, 5.85, Math.PI], ['trophies', -2.22, 4.6, -H], ['board', -2.6, 1.3, -H], ['fountain', 2.6, 2.2, H], ['custodian', -0.8, -0.4, -0.4], ['locker', 2.4, -3.75, H]] },
  gym: { origin: [3600, 3880],
    close: [['bake', -3.9, 1.7, 7.6, -3.9, 0.7, 5.2], ['score', -3.5, 3.0, -0.4, -7.4, 3.7, -0.4], ['setpiece', 0, 2.5, -2.6, 0, 2.0, -8.4], ['booths', 3.6, 1.8, 2.4, 7.0, 1.2, 1.7], ['poll', 4.1, 1.7, 7.4, 4.1, 0.7, 5.0]],
    views: [['b-bake', -2.4, 8.0, -0.45], ['c-stage', 0, -0.2, 0], ['d-hoop', 0.5, 1.4, H + 0.35], ['e-score', -0.5, 1.6, -H - 0.3], ['f-poll', 2.4, 8.0, 0.5], ['g-tables', 0, 3.6, -0.8], ['h-door', 0, 3, Math.PI]],
    spots: [['brownie', -4.9, 6.2, 0], ['cake', -3.95, 6.2, 0], ['coffee', -2.95, 6.2, 0], ['parent', -1.9, 4.9, -H], ['poll', 3.9, 6.0, 0], ['ballot', 6.0, 1.7, H], ['score', -6.5, -0.4, -H], ['stage', 0, -5.05, 0]] },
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
  await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(15); d.step(5); d.tutorial?.cancel?.(); d.inventory.add(300); });
  const shot = async (name) => {
    const r = await page.evaluate(() => { const d = window.__gtaDebug; d.settle(40); let i; for (let k = 0; k < 3; k++) i = d.renderOnce(1, 1 / 30);
      const p = d.player.body.pos;
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), tris: i.triangles, calls: i.total, p: [+p.x.toFixed(2), +p.z.toFixed(2)], prompt: d.interiors.prompt(p), room: d.interiors.current }; });
    writeFileSync(`${out}/${q}-${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    delete r.url; report[name] = r; console.log(name, JSON.stringify(r));
  };
  const frames = (n) => page.evaluate((n) => { const d = window.__gtaDebug; for (let i = 0; i < n; i++) { d.step(2); d.interiors.update(1 / 30); } d.renderOnce(1, 1 / 30); }, n);
  const toast = () => page.evaluate(() => [...document.querySelectorAll('[class*=toast],[id*=toast]')].map((e) => e.textContent).join('|').slice(0, 240));
  const state = () => page.evaluate(() => { const d = window.__gtaDebug; return { cash: d.inventory.cash, hp: d.vitals.health, hour: +d.dayNight?.timeOfDay?.toFixed(2), stars: d.getWanted?.(), room: d.interiors.current, state: d.interiors.state }; });
  const pressF = async (label) => {
    await page.keyboard.down('KeyF'); await page.evaluate(() => window.__gtaDebug.step(2)); await page.keyboard.up('KeyF');
    const t = await page.evaluate(() => { const d = window.__gtaDebug; let worst = 0; for (let i = 0; i < 25; i++) { const s = performance.now(); d.interiors.update(1 / 30); worst = Math.max(worst, performance.now() - s); d.step(2); } return Math.round(worst); });
    await frames(4);
    const r = { swapMs: t, ...(await state()), toast: await toast() };
    console.log('F', label, JSON.stringify(r)); report[`F ${label}`] = r;
  };
  const tp = (x, z, h) => page.evaluate(([x, z, h]) => { const d = window.__gtaDebug; d.teleport(x, z, h); d.cam.yaw = h; d.step(12); d.cam.yaw = h; d.step(3); }, [x, z, h]);
  await tp(DOOR[0], DOOR[1] - 1.9, Math.PI);
  await page.evaluate(([x, z]) => { const rw = window.__gtaRealWorld?.(); rw?.streamer?.settle(x, z, 3); rw?.landmarks?.settle(x, z, 3); window.__gtaDebug.step(30); }, [DOOR[0], DOOR[1] - 1.9]);
  await tp(DOOR[0], DOOR[1] - 1.9, Math.PI);
  await shot('street');
  // on foot from the sidewalk across the street front to the door (flood over the game's own colliders)
  report.walk = await page.evaluate(([gx, gz]) => { const d = window.__gtaDebug, seen = new Set(), q = [[gx, gz - 6]]; while (q.length && seen.size < 20000) { const [x, z] = q.shift(); const k = `${Math.round(x * 4)},${Math.round(z * 4)}`; if (seen.has(k) || Math.abs(x - gx) > 8 || z < gz - 9 || z > gz || d.physics.overlapsSolid({ x, z }, 0.35)) continue; seen.add(k); if (Math.abs(x - gx) < 0.4 && gz - z < 2) return true; q.push([x + 0.25, z], [x - 0.25, z], [x, z + 0.25], [x, z - 0.25]); } return false; }, DOOR);
  console.log('walk from the street to the door', report.walk);
  const prompt = async () => { const p = await page.evaluate(() => window.__gtaDebug.interiors.prompt(window.__gtaDebug.player.body.pos)); console.log('prompt', p); return p; };
  report.prompt = await prompt();
  await pressF('enter');
  for (const id of ['lobby', 'gym']) {
    const R = ROOMS[id];
    await frames(10); await shot(`${id}-a-enter`);
    for (const [name, x, y, z, lx, ly, lz] of R.close) { await page.evaluate((c) => window.__gtaDebug.setFreeCam(...c), [R.origin[0] + x, y, R.origin[1] + z, R.origin[0] + lx, ly, R.origin[1] + lz]); await shot(`${id}-y-${name}`); await page.evaluate(() => window.__gtaDebug.clearFreeCam()); }
    for (const [name, x, z, h] of R.views) { await tp(R.origin[0] + x, R.origin[1] + z, h); await frames(3); await shot(`${id}-${name}`); }
    for (const [name, x, z, h] of R.spots.filter(([n]) => !(q === 'phone' && n === 'poll'))) {
      await tp(R.origin[0] + x, R.origin[1] + z, h); await prompt(); await pressF(`${id} ${name}`);
    }
    if (id === 'lobby') { await tp(R.origin[0], R.origin[1] - 7.2, 0); await prompt(); await pressF('to the gym'); }
  }
  await tp(3600, 3880 + 8.3, Math.PI); await prompt(); await pressF('to the lobby'); await shot('lobby-z-back');
  await tp(3600, 3800 + 7.3, Math.PI); await prompt(); await pressF('leave');
  await frames(20);
  await page.evaluate(() => { const rw = window.__gtaRealWorld?.(); const p = window.__gtaDebug.player.body.pos; rw?.streamer?.settle(p.x, p.z, 2); rw?.landmarks?.settle(p.x, p.z, 2); });
  await shot('out');
  report.out = await page.evaluate(() => { const d = window.__gtaDebug; const p = d.player.body.pos; return { p: [+p.x.toFixed(2), +p.z.toFixed(2)], solid: d.physics.overlapsSolid(p, 0.3) }; });
  console.log('out', JSON.stringify(report.out));
} finally {
  writeFileSync(`${out}/report-${q}.json`, JSON.stringify({ report, errors }, null, 1));
  await browser.close(); preview.kill();
}
if (errors.length) console.log('errors', errors.slice(0, 8));
