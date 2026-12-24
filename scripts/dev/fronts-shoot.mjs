// FRONTS: photographs the first view of the real map, the home door and the Troop Deli front in the running game, and lists the weapon pickups near them.
//   scripts/swarm-render.sh node scripts/dev/fronts-shoot.mjs <outDir> --dist <hostedDist> [--q medium] [--hour 17.5] [--views start,door,deli] [--map real] [--port 4581]
// Canvas hidden, loop stopped, detailed blocks waited for (as gfx-shade.mjs). Software rendering: looks, triangles and draw calls only.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4581)), q = arg('q', 'medium'), map = arg('map', 'real'), hour = Number(arg('hour', 17.5));
const srv = spawn('node', [`${ROOT}/node_modules/vite/bin/vite.js`, 'preview', '--bypass-lock', '--outDir', resolve(arg('dist', 'dist')), '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// lens as [out from the wall, up, south] from the door of home (d) or the deli spot (t); look the same
const VIEWS = {
  start: null,
  door: ['d', [4.6, 1.7, 1.6], [0, 1.6, 0]], doorflat: ['d', [6, 1.6, 0], [0, 1.7, 0]], street: ['d', [15, 2.2, 9], [0, 2, 0]], up: ['d', [2.2, 1.7, 16], [1, 1.8, 0]],
  deli: ['t', [16, 2.4, 6], [-2, 2.2, 0]], delinear: ['t', [5, 1.7, -5], [-2, 1.8, 1]], deliflat: ['t', [13, 2, 0], [-2, 2.4, 0]],
};
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?map=${map}&q=${q}&perf=0`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 900_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(1200);
  const info = await page.evaluate((hour) => {
    const d = window.__gtaDebug; d.stopLoop(); try { d.tutorial?.skip?.(); } catch { /* none */ } d.setHour(hour); d.setWeather('dry', true); d.step(30);
    const deli = d.missions.missions.find((m) => m.id === 'bodega-run').giver, tay = d.missions.missions.find((m) => m.id === 'laundromat-getaway').giver, p = d.player.body.pos;
    window.__f = { home: { x: p.x, z: p.z }, deli: { x: deli.x, z: deli.z } };
    const set = d.combat.pickups?.set ?? d.combat.pickups, defs = set?.defs ?? [];
    const g = d.scene.getObjectByName('door-home'); g?.updateWorldMatrix(true, true);
    let tris = 0, meshes = 0; const mats = new Set(); g?.traverse((o) => { if (o.isMesh) { meshes++; mats.add(o.material.uuid); tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } });
    return { ...window.__f, tay: { x: tay.x, z: tay.z }, homeDoor: { meshes, tris, mats: mats.size }, keys: defs.length ? null : Object.keys(d.combat),
      near: defs.map((k) => ({ id: k.id, kind: k.kind, x: k.x, z: k.z, h: +Math.hypot(k.x - p.x, k.z - p.z).toFixed(1), d: +Math.hypot(k.x - deli.x, k.z - deli.z).toFixed(1), t: +Math.hypot(k.x - tay.x, k.z - tay.z).toFixed(1) })).filter((k) => Math.min(k.h, k.d, k.t) < 70) };
  }, hour);
  console.log(JSON.stringify(info));
  for (const vn of arg('views', 'start,door,street,up,deli,delinear').split(',')) {
    const v = VIEWS[vn]; if (v === undefined) continue;
    const at = v && v[0] === 't' ? info.deli : info.home;
    if (v && v[0] === 't') await page.evaluate((s) => window.__gtaDebug.teleport(s.x - 3, s.z + 9), info.deli);
    for (let i = 0; i < 6; i++) { await page.evaluate(() => window.__gtaDebug.step(2)); await page.waitForTimeout(400); }
    const r = await page.evaluate(({ v, at }) => {
      const d = window.__gtaDebug, s = d.scene.getObjectByName('buildings-stream')?.userData.streamer; s?.settle(at.x, at.z);
      window.__gtaRealWorld?.()?.landmarks?.settle(at.x, at.z, 3); d.step(2);
      if (v) {
        const out = v[0] === 't' ? -1 : 1, bx = v[0] === 't' ? at.x + 2.3 : at.x - 2.2;
        const w = (p) => [bx + out * p[0], p[1] + 0.15, at.z + p[2]]; d.setFreeCam(...w(v[1]), ...w(v[2]));
      } else { try { d.clearFreeCam(); } catch { /* none */ } }
      let i = null; for (let k = 0; k < 3; k++) i = d.renderOnce(1, 1 / 60);
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.92), tris: i?.triangles, draws: i?.total };
    }, { v, at });
    writeFileSync(`${out}/${vn}-${q}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(vn, r.tris, r.draws);
  }
} catch (e) { errors.push(String(e).slice(0, 400)); }
console.log('errors', JSON.stringify(errors)); await browser.close().catch(() => {}); srv.kill(); process.exit(errors.length ? 1 : 0);
