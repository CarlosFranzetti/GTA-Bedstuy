// MCBIBBIMS: him in the running game at medium, standing by the record shop door at dusk (his model is placed in the scene by this script; the
// street-life part is not needed for it):  scripts/swarm-render.sh node scripts/dev/mcbibbims-ingame.mjs <outDir> [--q medium] [--port 4547]
// --empty leaves him out (the same view without him); --shot whole|close|head|three takes one view; --frames N draws N frames (with a step
// each) before the picture and prints the triangles as they come in, so a half streamed scene shows itself.
// Canvas hidden, stepped by hand, software drawing: never read frames per second from this.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4547)), q = arg('q', 'medium'), hour = Number(arg('hour', 18.4)), empty = a.includes('--empty'), frames = Number(arg('frames', 14));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
const save = (n, url) => writeFileSync(`${out}/${n}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real&rocket=1&warm=0`, { waitUntil: 'commit', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  const info = await page.evaluate(async ({ hour: h, empty }) => {
    const d = window.__gtaDebug;
    const [{ INTERIORS }, named, cameo, mesh, anim, gait, rng, people] = await Promise.all(['/src/world/interiors/defs.ts', '/src/entities/models/rocketNamed.ts', '/src/textures/painters/pedCameo.ts', '/src/entities/models/pedMesh.ts', '/src/entities/anim/controller.ts', '/src/entities/anim/gait.ts', '/src/core/Rng.ts', '/src/entities/models/rocketPeople.ts'].map((m) => import(m)));
    d.stopLoop(); d.setHour(h);
    const door = INTERIORS.deli.door, o = { x: door.outX, z: door.outZ }, side = { x: -o.z, z: o.x };
    d.teleport(door.x + o.x * 7 + side.x * 5, door.z + o.z * 7 + side.z * 5, 0);
    for (let i = 0; i < 8; i++) { d.step(30); await new Promise((r) => setTimeout(r, 200)); }
    // everything round him is built now: a teleport leaves the landmarks as their flat far silhouettes for a while, and those walls are
    // missing from the depth the haze reads (a band across the frame)
    const rw = window.__gtaRealWorld?.();
    for (const layer of [rw?.streamer, rw?.landmarks]) layer?.settle(door.x + o.x * 3, door.z + o.z * 3, 3);
    d.step(30);
    people.rocketOptions.want?.('McBibbims_Male');
    const has = () => { for (let i = 0; i < people.rocketCount(); i++) if (people.rocketTemplate(i).entry.name === 'McBibbims_Male') return true; return false; };
    for (let i = 0; i < 300 && !has(); i++) await new Promise((r) => setTimeout(r, 200));
    const m = named.buildNamed(cameo.MCBIBBIMS_SPEC, cameo.MCBIBBIMS_SEED, cameo.mcbibbimsVariant());
    if (!m) return { none: true, has: has() };
    const c = new anim.AnimController(m, gait.PLAYER_GAIT); for (let k = 0; k < 90; k++) c.update(1 / 60, { speed: 0 });
    const at = { x: door.x + o.x * 2.2 + side.x * 1.3, z: door.z + o.z * 2.2 + side.z * 1.3 };
    // a ground height the way the player's own feet have it
    const g = await import('/src/world/Ground.ts');
    const y = g.groundAt(at.x, at.z);
    m.group.position.set(at.x, y, at.z); m.group.rotation.y = Math.atan2(-o.x, -o.z) - 0.25;
    if (!empty) d.scene.add(m.group); m.group.updateMatrixWorld(true);
    window.__mcbibbims = { at, y, o, side, m };
    for (const p of d.traffic.peds) if (Math.hypot(p.body.pos.x - at.x, p.body.pos.z - at.z) < 5) p.object3D.visible = false;
    d.player.object3D.visible = false;
    return { at, door: { x: door.x, z: door.z }, tris: m.triangles, peds: d.traffic.peds.length };
  }, { hour, empty });
  console.log('mcbibbims', JSON.stringify(info));
  // [name, metres along his front, metres to his side, lens height, looked-at height]
  for (const [name, fwd, sd, eye, look] of [['street-whole', 2.15, 0.6, 1.3, 0.93], ['street-close', 1.25, 0.42, 1.68, 1.52], ['street-head', 0.8, 0.28, 1.7, 1.62], ['street-three', 2.3, -1.3, 1.55, 1.15]].filter((x) => !arg('shot') || arg('shot').split(',').includes(x[0].slice(7)))) {
    const c = await page.evaluate(async ([fwd, sd, eye, look, frames]) => {
      const d = window.__gtaDebug, t = window.__mcbibbims, yaw = t.m.group.rotation.y, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      d.setFreeCam(t.at.x + fx * fwd - fz * sd, t.y + eye, t.at.z + fz * fwd + fx * sd, t.at.x, t.y + look, t.at.z);
      const seen = [];
      for (let i = 0; i < frames; i++) { d.step(1); const q = d.renderOnce(); if (i % 10 === 0) seen.push(`${q.total}/${q.triangles}`); await new Promise((done) => setTimeout(done, 300)); }      // nearby walls stream in over some frames
      const r = d.renderOnce();
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: r.total, tris: r.triangles, seen };
    }, [fwd, sd, eye, look, frames]);
    save(name + (empty ? '-empty' : '') + (q === 'medium' ? '' : '-' + q), c.url); console.log(name, 'draws', c.total, 'tris', c.tris, 'coming in', c.seen.join(' '));
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
