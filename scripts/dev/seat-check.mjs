// Sits the player on the couch at home in the RUNNING hosted build and gets him up every way there is: F, a knock-down, a teleport, the door.
// Usage: scripts/swarm-render.sh node scripts/dev/seat-check.mjs <outDir> --dist <hostedDist, built with --minify false>
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire('/home/user/GTA-Bedstuy/')('playwright');
const ROOT = '/home/user/GTA-Bedstuy';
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
  await page.evaluate((hour) => { const d = window.__gtaDebug; d.setHour(hour); d.step(5); d.tutorial?.cancel?.(); }, hour);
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


  const st = (l) => page.evaluate((l) => { const d = window.__gtaDebug, p = d.player, I = d.interiors, g = p.object3D, m = p.model; const s = I.rooms.get(I.current)?.spots; return l + ' ' + JSON.stringify({ room: I.current, prompt: I.prompt(p.body.pos), hip: +(m?.legs?.[0].rotation.x ?? 0).toFixed(2), off: m ? [+m.group.position.x.toFixed(2), +m.group.position.z.toFixed(2)] : null, rigY: +(m?.rig.position.y ?? 0).toFixed(2), down: p.downT, pos: [+p.body.pos.x.toFixed(1), +p.body.pos.z.toFixed(1)] }); }, l).then((x) => console.log(x));
  const enter = async () => { await page.evaluate(() => window.__gtaDebug.interiors.begin('home')); await frames(40); };
  const toCouch = async () => { await page.evaluate(() => { const d = window.__gtaDebug, r = d.interiors.rooms.get('home'), s = r.spots.find((x) => x.id === 'couch'), o = r.group.position; d.teleport(o.x + s.x, o.z + s.z, 0); d.step(4); }); };
  await enter(); await st('home');
  await toCouch(); await st('at couch'); await pressF('sit'); await st('seated'); await pressF('stand'); await frames(20); await st('after F');
  await pressF('sit'); await st('seated'); await page.keyboard.down('KeyG'); await page.evaluate(() => window.__gtaDebug.step(4)); await page.keyboard.up('KeyG'); await frames(3); await st('swing'); await frames(30); await st('after swing');
  await toCouch(); await pressF('sit'); await page.evaluate(() => { window.__gtaDebug.player.downT = 1; }); await frames(2); await st('knocked'); await frames(80); await st('after knock');
  await toCouch(); await pressF('sit'); await st('seated'); await page.evaluate(() => { const d = window.__gtaDebug; d.interiors.abandon(); d.teleport(80, -5, 0); }); await frames(10); await st('street'); await walk('KeyW', 60); await st('walked'); await frames(20); await shot('street');
  await enter(); await toCouch(); await pressF('sit'); await st('seated'); await page.evaluate(() => { const I = window.__gtaDebug.interiors; I.begin(null); }); await frames(40); await st('left by the door');
  console.log('errors', JSON.stringify(errors));
} finally { await browser.close(); preview.kill(); }
