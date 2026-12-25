// INSIDE2: plays Pistachio Arms in the RUNNING hosted build (?map=real): F at the street door, the lobby, up the stair walked with the keys,
// out onto the roof, an hour in a chair, the yard, and back to the street. Photographs with the game's own camera; triangles and draws;
// times the first room of the session. Canvas hidden, loop stopped (MEMORY.md). The onWait line main.ts needs is set from the page.
// Usage: scripts/swarm-render.sh node scripts/dev/arms-shoot.mjs <outDir> --dist <hostedDist> [--q medium|phone] [--hour 15] [--port 4485]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'arms-shots'); mkdirSync(out, { recursive: true });
const dist = resolve(arg('--dist', 'dist')), port = Number(arg('--port', 4485)), q = arg('--q', 'medium'), hour = Number(arg('--hour', 15));
const tag = `${q}-${hour}`;
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], report = {};
try {
  const page = await browser.newPage(q === 'phone' ? { ...devices['iPhone 13 landscape'] } : { viewport: { width: 1024, height: 576 } });
  await page.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true }); });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto(`${base}/?map=real&q=${q}&perf=0`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 420_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(500);
  await page.evaluate((hour) => { const d = window.__gtaDebug; d.setHour(hour); d.step(5); d.tutorial?.cancel?.(); d.interiors.d.onWait = (h) => d.setHour((hour + h) % 24); }, hour);
  const shot = async (name) => {
    const r = await page.evaluate(() => { const d = window.__gtaDebug; d.settle(40); let i; for (let k = 0; k < 3; k++) i = d.renderOnce(1, 1 / 30);
      const p = d.player.body.pos, c = d.cam.camera.position;
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), tris: i.triangles, calls: i.total, p: [+p.x.toFixed(2), +d.player.object3D.position.y.toFixed(2), +p.z.toFixed(2)], c: [+c.x.toFixed(2), +c.y.toFixed(2), +c.z.toFixed(2)], prompt: d.interiors.prompt(p), room: d.interiors.current }; });
    writeFileSync(`${out}/${tag}-${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    delete r.url; report[name] = r; console.log(name, JSON.stringify(r));
  };
  const frames = (n) => page.evaluate((n) => { const d = window.__gtaDebug; for (let i = 0; i < n; i++) { d.step(2); d.interiors.update(1 / 30); } d.renderOnce(1, 1 / 30); }, n);
  // F through the game's own input, then the fade run through; the longest single step is the cost behind the black screen
  const pressF = async (label) => {
    await page.keyboard.down('KeyF'); await page.evaluate(() => window.__gtaDebug.step(2)); await page.keyboard.up('KeyF');
    const t = await page.evaluate(() => { const d = window.__gtaDebug; let worst = 0, draw = 0; for (let i = 0; i < 25; i++) { const s = performance.now(); d.interiors.update(1 / 30); worst = Math.max(worst, performance.now() - s); d.step(2); } const s = performance.now(); d.renderOnce(1, 1 / 30); draw = performance.now() - s; return { swapMs: Math.round(worst), firstDrawMs: Math.round(draw), room: d.interiors.current }; });
    console.log('F', label, JSON.stringify(t)); report[`F ${label}`] = t; await frames(8);
  };
  const tp = (x, z, h) => page.evaluate(([x, z, h]) => { const d = window.__gtaDebug; d.teleport(x, z, h); d.cam.yaw = h; d.step(8); }, [x, z, h]);
  const at = (room, x, z, h) => page.evaluate(([room, x, z, h]) => { const d = window.__gtaDebug; const o = { 'arms:lobby': [3600, 3280], 'arms:stair': [3600, 3340], 'arms:roof': [80.92, -22.65], 'arms:yard': [80.92, -33.75] }[room]; d.teleport(o[0] + x, o[1] + z, h); d.cam.yaw = h; d.step(14); d.cam.yaw = h; d.step(2); }, [room, x, z, h]);
  const walk = async (key, steps) => { await page.keyboard.down(key); await page.evaluate((n) => window.__gtaDebug.step(n), steps); await page.keyboard.up(key); await frames(4); };
  // the street door: stand before the built middle house with everything loaded
  await page.evaluate(() => { const d = window.__gtaDebug; d.teleport(83.59, -12.2, 0); d.cam.yaw = 0; d.step(6); const rw = window.__gtaRealWorld?.(); rw?.streamer?.settle(83.59, -12.2, 3); rw?.landmarks?.settle(83.59, -12.2, 3); d.step(30); d.cam.yaw = 0; });
  await shot('a-street');
  await page.evaluate(() => window.__gtaDebug.setFreeCam(79, 4, 6, 82, 7, -16)); await shot('a-front'); await page.evaluate(() => window.__gtaDebug.clearFreeCam());
  await tp(83.59, -12.6, 0);
  await pressF('enter'); await shot('b-lobby');
  await at('arms:lobby', 0.4, 0.5, -0.9); await shot('c-mailboxes');
  await at('arms:lobby', -0.2, -0.4, 1.9); await shot('d-door-side');
  await at('arms:lobby', 0.3, 0.4, 0.3); await shot('d2-north');
  await at('arms:lobby', 1.45, 1.8, 1.4); await pressF('buzz'); await shot('e-buzz');
  await at('arms:lobby', -1.1, -0.75, 0); await shot('f-stairfoot'); await pressF('up'); await shot('g-stair-bottom');
  // up the flight with the keys
  await at('arms:stair', -0.65, 1.5, 0); await walk('KeyW', 30); await shot('h-stair-mid'); await walk('KeyW', 50); await shot('i-stair-top');
  await at('arms:stair', -0.4, -2.3, Math.PI); await shot('i2-stair-back');
  await at('arms:stair', -0.45, -2.45, 0); await pressF('roof'); await shot('j-roof-door');
  await at('arms:roof', -4.0, 3.5, Math.PI / 2); await shot('k-roof-east');
  await at('arms:roof', -3.0, 4.6, Math.PI); await shot('l-roof-street');
  await at('arms:roof', 0.0, 4.5, -Math.PI / 2); await shot('m-roof-west');
  await at('arms:roof', 4.0, -3.0, 0); await shot('n-roof-back');
  await at('arms:roof', 7.5, 4.0, -1.45); await shot('o-roof-chairs');
  await at('arms:roof', -9.5, -2, Math.PI / 2 + 0.4); await shot('o2-roof-westend');
  await page.evaluate(() => window.__gtaDebug.setFreeCam(96, 24, -4, 80, 14, -23)); await shot('p-roof-outside'); await page.evaluate(() => window.__gtaDebug.clearFreeCam());
  // hard at the front rail with the keys
  await at('arms:roof', 0, 4, Math.PI); await walk('KeyW', 120); await shot('q-roof-rail');
  await at('arms:roof', 3.12, 3.55, Math.PI); await pressF('sit'); await shot('r-after-hour');
  console.log('hour now', await page.evaluate(() => window.__gtaDebug.dayNight?.timeOfDay));
  await at('arms:roof', -3.3, 1.6, Math.PI / 2); await pressF('inside'); await shot('s-back-inside');
  await at('arms:stair', -0.5, 2.6, Math.PI); await pressF('down'); await shot('t-lobby-again');
  await at('arms:lobby', 1.0, -1.9, 0); await pressF('yard'); await shot('u-yard');
  await at('arms:yard', -4, 1, -1.2); await shot('v-yard-wide');
  await at('arms:yard', -1.2, 4.85, Math.PI); await pressF('yard back');
  await at('arms:lobby', 0, 1.9, Math.PI); await pressF('leave'); await shot('w-street');
  report.after = await page.evaluate(() => { const d = window.__gtaDebug; const p = d.player.body.pos; return { p: [+p.x.toFixed(2), +p.z.toFixed(2)], y: +d.player.object3D.position.y.toFixed(2), state: d.interiors.state, solid: d.physics.overlapsSolid(p, 0.3), lm: [...d.physics.bodies()].filter((b) => b.id.startsWith('lm:pistachio')).length, outline: [...d.physics.bodies()].filter((b) => b.id.startsWith('arms-outline')).length }; });
  console.log('after', JSON.stringify(report.after));
  // the same eight ways from the sidewalk at the door and from the roof above it: what the roof costs against a street view
  const survey = async (label, x, z, roof) => { const r = []; for (let k = 0; k < 8; k++) { const h = (k * Math.PI) / 4; if (roof) await at('arms:roof', x, z, h); else await tp(x, z, h); r.push(await page.evaluate(() => { const d = window.__gtaDebug; d.settle(40); let i; for (let n = 0; n < 3; n++) i = d.renderOnce(1, 1 / 30); return [i.total, Math.round(i.triangles / 1000)]; })); } report[label] = r; console.log(label, 'draws/ktris', r.map((v) => v.join('/')).join(' '), 'max', Math.max(...r.map((v) => v[0]))); };
  await survey('survey-street', 83.59, -11.8, false);
  await survey('survey-avenue', 62.0, -5.0, false);
  await tp(83.59, -12.6, 0); await pressF('in3'); await at('arms:lobby', -1.1, -0.75, 0); await pressF('up3'); await at('arms:stair', -0.45, -2.45, 0); await pressF('roof3');
  await survey('survey-roof', 0, 2.5, true);
  // knocked about: dropped on the roof, the player is where the host puts him, on the ground
  await tp(83.59, -12.6, 0); await pressF('in'); await at('arms:lobby', -1.1, -0.75, 0); await pressF('up2'); await at('arms:stair', -0.45, -2.45, 0); await pressF('roof2');
  report.abandon = await page.evaluate(() => { const d = window.__gtaDebug; d.interiors.abandon(); d.teleport(83.59, -10, 0); d.step(30); return { y: +d.player.object3D.position.y.toFixed(2), outline: [...d.physics.bodies()].filter((b) => b.id.startsWith('arms-outline')).length, lm: [...d.physics.bodies()].filter((b) => b.id.startsWith('lm:pistachio')).length }; });
  console.log('abandon', JSON.stringify(report.abandon)); await shot('x-abandoned');
} finally {
  writeFileSync(`${out}/report-${tag}.json`, JSON.stringify({ report, errors }, null, 1));
  await browser.close(); preview.kill();
}
if (errors.length) console.log('errors', errors.slice(0, 8));
