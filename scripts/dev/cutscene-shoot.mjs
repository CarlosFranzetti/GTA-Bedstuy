// CUTSCENE: plays a scene in the RUNNING game (hosted build, canvas hidden, loop stopped) and photographs the middle of every shot, bars and caption drawn on.
// Also checks: input shut out, no NaN lens, lens clear of walls, player and camera restored after watching and after skipping at every shot.
// Usage: scripts/swarm-render.sh node scripts/dev/cutscene-shoot.mjs <outDir> --dist <hostedDist> [--scene opening] [--map real|grid] [--q medium] [--hour 17.5] [--shots 1,3] [--no-checks --n 6] [--port 4493]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4493)), id = arg('scene', 'opening'), map = arg('map', 'real'), q = arg('q', 'medium'), only = arg('shots', '').split(',').filter(Boolean);
const srv = spawn('node', [`${ROOT}/node_modules/vite/bin/vite.js`, 'preview', '--bypass-lock', '--outDir', resolve(arg('dist', 'dist')), '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const launch = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
let browser;
// one browser for each picture (a second frame read back in one page can kill it for memory), and a last one with no picture for the checks
async function run(pick) {
  browser = await launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?map=${map}&q=${q}&perf=0&cutscene=1`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 900_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.renderer.domElement.style.visibility = 'hidden'; d.stopLoop(); d.step(60); d.settle(60); window.__v0 = null; });
  // the opening starts from the title by the real key; any other scene from the game
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  const st = await page.evaluate(({ id, hour }) => {
    const d = window.__gtaDebug, c = d.cutscene, started = c.id;
    if (id !== 'opening') { c.abort(); const m = d.missions.missions.find((x) => x.id === id); d.teleport(m.giver.x, m.giver.z); d.step(30); d.settle(90); }
    if (hour) d.setHour(Number(hour));
    if (c.id !== id) c.play(id);
    return { started, now: c.id, gate: d.input.blocked, hud: getComputedStyle(document.querySelector('.hud-root')).opacity };
  }, { id, hour: arg('hour', '') });
  if (pick < 0) console.log(JSON.stringify(st));
  const report = []; let guard = 0;
  for (;;) {
    const s = await page.evaluate(({ pick, n }) => {
      const d = window.__gtaDebug, c = d.cutscene; if (!c.active) return null;
      const sh = c.shot, name = sh.id;
      const cams = []; const cc = d.cam.camera, f = { x: 0, z: 0 };
      const half = Math.max(1, Math.round((sh.seconds / 2) * 60));
      let hits = 0, bad = 0, hit = null;
      const look = () => { c.camera(f, 1); const p = cc.position; if (![p.x, p.y, p.z, cc.fov, ...cc.quaternion.toArray()].every(Number.isFinite)) bad++; if (p.y < 6 && d.physics.overlapsSolid({ x: p.x, z: p.z }, 0.2)) { hits++; const n = [...d.physics.bodies()].filter((b) => b.mass === Infinity || !Number.isFinite(b.mass)).map((b) => [b.id, b.pos.x, b.pos.z, Math.hypot(b.pos.x - p.x, b.pos.z - p.z)]).sort((x, y) => x[3] - y[3])[0]; hit = n && [n[0], ...n.slice(1).map((v) => +v.toFixed(2)), +p.x.toFixed(2), +p.z.toFixed(2)]; } };
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
      for (let i = 0; i < half; i++) { d.step(1); if (i % 10 === 0) look(); }
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));
      let url = null, info = null;
      if (pick === n) { const rw = window.__gtaRealWorld?.(); look(); if (rw) { const p = d.player.body.pos; rw.streamer.settle(p.x, p.z, cc.position.y); rw.landmarks.settle(p.x, p.z, cc.position.y); } for (let i = 0; i < 3; i++) info = d.renderOnce(1, 1 / 60); url = d.renderer.domElement.toDataURL('image/jpeg', 0.92); }
      const line = document.querySelector('.cs-line').textContent, who = document.querySelector('.cs-who').textContent;
      let g = 0; while (c.active && c.shot === sh && g++ < 900) { d.step(1); if (g % 10 === 0) look(); }
      return { name, line, who, hits, hit, bad, tris: info?.triangles, draws: info?.total, url };
    }, { pick, n: report.length });
    if (!s || guard++ > 20) break;
    if (s.url) writeFileSync(`${out}/${id}-${map}-${String(guard).padStart(2, '0')}-${s.name}.jpg`, Buffer.from(s.url.split(',')[1], 'base64'));
    const got = !!s.url; delete s.url; report.push(s); if (got || pick < 0) console.log(JSON.stringify(s));
    if (got) { await browser.close(); return null; }
  }
  // the same end state watched and skipped, from every shot
  const ends = await page.evaluate(async ({ id, n }) => {
    const d = window.__gtaDebug, c = d.cutscene, p = d.player.body, cc = d.cam.camera, f = { x: 0, z: 0 }, res = [];
    const snap = () => [p.pos.x, p.pos.z, p.heading, ...cc.position.toArray(), ...cc.quaternion.toArray(), cc.fov];
    for (let i = 0; i <= n; i++) {
      const a0 = snap();
      if (!c.play(id)) { res.push('no start'); continue; }
      let g = 0; const target = i; let shots = 0, last = c.shot;
      while (c.active && g++ < 4000) { d.step(1); c.camera(f, 1); if (c.shot !== last) { shots++; last = c.shot; } if (i < n && shots === target && c.time > 0.5) { window.dispatchEvent(new KeyboardEvent('keydown', { code: ['Space', 'Enter', 'Escape'][i % 3], bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: ['Space', 'Enter', 'Escape'][i % 3], bubbles: true })); } }
      const a1 = snap(); await new Promise((r) => setTimeout(r, 5));
      res.push({ i, off: +Math.max(...a0.map((v, k) => Math.abs(v - a1[k]))).toFixed(6), lost: (() => { const have = new Set([...d.physics.bodies()].map((b) => b.id)); return [d.player, ...d.traffic.peds, ...d.traffic.vehicles].filter((x) => !have.has(x.body.id)).length; })(), gate: d.input.blocked, scripted: d.traffic.peds.filter((x) => x.script).length, paused: d.menu.isOpen });
    }
    return res;
  }, { id, n: report.length });
  console.log(JSON.stringify(ends)); console.log('errors', JSON.stringify(errors));
  await browser.close();
  writeFileSync(`${out}/${id}-${map}.json`, JSON.stringify({ st, report, ends, errors }, null, 1));
  return report;
}
try {
  const all = a.includes('--no-checks') ? null : await run(-1);
  const n = all ? all.length : Number(arg('n', 6));
  for (let i = 0; i < n; i++) if (!only.length || only.includes(String(i + 1))) { try { await run(i); } catch (e) { console.log('shot', i + 1, String(e).split('\n')[0]); await browser.close().catch(() => {}); } }
} catch (e) { console.error(String(e)); process.exitCode = 1; } finally { await browser?.close().catch(() => {}); srv.kill(); }
