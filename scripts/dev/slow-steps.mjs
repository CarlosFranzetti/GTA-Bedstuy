// INSIDE2: plays Pistachio Arms in the RUNNING hosted build (?map=real): F at the street door, the lobby, up the stair walked with the keys,
// Names what a slow simulation step was spent in (every step over 60 ms, by system), with the people forge running as it does in play.
// out onto the roof, an hour in a chair, the yard, and back to the street. Photographs with the game's own camera; triangles and draws;
// times the first room of the session. Canvas hidden, loop stopped (MEMORY.md). The onWait line main.ts needs is set from the page.
// Usage: scripts/swarm-render.sh node scripts/dev/arms-shoot.mjs <outDir> --dist <hostedDist> [--q medium|phone] [--hour 15] [--port 4485]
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


  await page.evaluate(() => { for (let k = 0; k < 8; k++) window.__gtaDebug.renderOnce(1, 1 / 30); });
  const r = await page.evaluate(() => { const d = window.__gtaDebug; const rec = {}; const names = [];
    const wrap = (o, key, label) => { try { const f = o[key]; if (typeof f !== 'function') return; o[key] = function (...a) { const t = performance.now(); const v = f.apply(this, a); rec[label] = (rec[label] ?? 0) + performance.now() - t; return v; }; names.push(label); } catch {} };
    for (const k of Object.getOwnPropertyNames(d)) { let v; try { v = d[k]; } catch { continue; } if (!v || typeof v !== 'object') continue; const seen = new Set(); let p = v; while (p && p !== Object.prototype) { for (const m of Object.getOwnPropertyNames(p)) if (typeof Object.getOwnPropertyDescriptor(p, m).value === 'function' && m !== 'constructor' && !seen.has(m) && k !== 'renderer' && k !== 'scene') { seen.add(m); wrap(v, m, k + '.' + m); } p = Object.getPrototypeOf(p); } }
    const T = [];
    for (let k = 0; k < 1500; k++) { for (const x in rec) rec[x] = 0; d.peopleForge.enable(true); const fg = d.peopleForge.step(1.5); if (fg > 60) T.push([k, 'forge', +fg.toFixed(0)]); const t0 = performance.now(); d.step(1); const m = performance.now(); d.step(1); const t1 = performance.now(); const snap = t1 - t0 > 60 ? Object.entries(rec).filter((e) => e[1] > 15).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, v]) => n + ' ' + v.toFixed(0)) : null; if (snap) T.push([k, +(m - t0).toFixed(0), +(t1 - m).toFixed(0), snap.join(', ')]); if (k % 10 === 0) d.renderOnce(1, 1 / 3); }
    return { n: names.length, T: [...T, ['forge built', d.peopleForge.built, 'deferred', d.peopleForge.deferred, 'direct', d.peopleForge.direct, 'worst slice', d.peopleForge.worstSliceMs]] }; });
  console.log(r.n); for (const x of r.T) console.log(JSON.stringify(x));
  console.log('errors', JSON.stringify(errors));
} finally { await browser.close(); preview.kill(); }
