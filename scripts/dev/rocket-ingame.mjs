// ROCKET: street pictures from the running game with the Rocketbox path on. Dev server (so the page can import the switch's modules without src/main.ts):
//   scripts/swarm-render.sh node scripts/dev/rocket-ingame.mjs <outDir> [--q low] [--port 4541]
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
const port = Number(arg('port', 4541)), q = arg('q', 'low'), map = arg('map', 'real');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
const save = (n, url) => writeFileSync(`${out}/${n}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=${map}&rocket=1`, { waitUntil: 'commit', timeout: 180_000 });
  let n = 0;
  for (let attempt = 0; attempt < 8 && !n && !a.includes('--off'); attempt++) {     // the dev server may re-optimise its dependencies and reload the page once
    try { n = await page.evaluate(async () => { const m = await import('/src/entities/models/rocketPeople.ts'), P = await import('/src/entities/Pedestrian.ts'); return m.enableRocket(P.Pedestrian, '/rocket/'); }); }
    catch (e) { await page.waitForTimeout(2500); }
  }
  console.log('rocket people loaded', n);
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); try { d.peopleForge?.enable?.(true); } catch { /* none */ } d.step(300); try { d.tutorial?.skip?.(); } catch { /* none */ } });
  // colours, builds and hats go on a few per frame; src/main.ts does not call that yet, so it is called here until nobody waits
  console.log('dressed', await page.evaluate(async () => { try { const m = await import('/src/entities/rocketSwitch.ts'), r = await import('/src/entities/models/rocketDress.ts'); let n = 0; while (r.stepRocketLooks(50) && n++ < 2000); return 'ok'; } catch (e) { return String(e); } }));
  const cap = () => page.evaluate(() => { const d = window.__gtaDebug; const r = d.renderOnce(); return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: r.total, tris: r.triangles }; });
  const people = await page.evaluate(() => { const d = window.__gtaDebug, P = d.player.object3D.position; return d.traffic.peds.map((p, i) => ({ i, rocket: p.object3D.userData.rocket ?? null, state: p.state, dist: Math.hypot(p.object3D.position.x - P.x, p.object3D.position.z - P.z), y: p.object3D.position.y })); });
  // RP-MOVE: where the opening crowd stands, seen from the player: how many within 10, 25, 60 and 240 m, and the tightest cluster (3 m)
  console.log('crowd', JSON.stringify(await page.evaluate(() => { const d = window.__gtaDebug, P = d.player.object3D.position, q = d.traffic.peds.map((p) => p.object3D.position);
    const within = [10, 25, 60, 240].map((r) => q.filter((v) => Math.hypot(v.x - P.x, v.z - P.z) <= r).length);
    let knot = { n: 0 }; for (const v of q) { const n = q.filter((w) => Math.hypot(w.x - v.x, w.z - v.z) <= 3).length; if (n > knot.n) knot = { n, dist: +Math.hypot(v.x - P.x, v.z - P.z).toFixed(1) }; }
    return { player: [+P.x.toFixed(1), +P.z.toFixed(1)], total: q.length, within, knot, near: q.map((v) => +Math.hypot(v.x - P.x, v.z - P.z).toFixed(1)).sort((a, b) => a - b).slice(0, 12) }; })));
  const rk = people.filter((p) => p.rocket).sort((a, b) => a.dist - b.dist);
  console.log('pedestrians', people.length, 'rocket', rk.length, 'states', JSON.stringify(rk.slice(0, 8).map((p) => [p.rocket, p.state, +p.dist.toFixed(0)])));
  if (a.includes('--group')) {
    // RP-MOVE: eight of the game's own people moved in front of the camera (PLACED for the picture; their bodies, clothes and movement are the game's), then a second of play
    for (const [name, hour, turn] of [['street-group', 13, 0], ['street-group-2', 13, Math.PI]].slice(0, Number(arg('shots', 2)))) {
      const info = await page.evaluate(([h, t]) => { const d = window.__gtaDebug, P = d.player.object3D.position, y = d.player.object3D.rotation.y + t, fx = Math.sin(y), fz = Math.cos(y);
        d.setHour(h);
        const rk = d.traffic.peds.filter((p) => p.object3D.userData.rocket && p.isFree).sort((a, b) => Math.hypot(a.body.pos.x - P.x, a.body.pos.z - P.z) - Math.hypot(b.body.pos.x - P.x, b.body.pos.z - P.z));
        const seen = new Set(), pick = []; for (const p of rk) if (!seen.has(p.object3D.userData.rocket)) { seen.add(p.object3D.userData.rocket); pick.push(p); if (pick.length === 6) break; }
        const at = [[2.2, -0.9], [2.6, 0.8], [3.8, 0], [4.6, -1.2], [5.2, 1.1], [6.8, -0.2]];
        pick.forEach((p, i) => { p.body.pos.x = P.x + fx * at[i][0] - fz * at[i][1]; p.body.pos.z = P.z + fz * at[i][0] + fx * at[i][1]; });
        d.player.object3D.visible = false; d.step(70);
        d.setFreeCam(P.x - fx * 0.6, P.y + 1.5, P.z - fz * 0.6, P.x + fx * 4, P.y + 0.85, P.z + fz * 4);
        return pick.map((p) => `${p.object3D.userData.rocket} ${p.state} ${Math.hypot(p.body.pos.x - P.x, p.body.pos.z - P.z).toFixed(1)}`); }, [hour, turn]);
      console.log(name, JSON.stringify(info));
      await page.evaluate(async () => { const r = await import('/src/entities/models/rocketDress.ts'); let n = 0; while (r.stepRocketLooks(50) && n++ < 2000); });
      const c = await cap(); save(name, c.url); console.log(name, 'draws', c.total, 'tris', c.tris);
    }
    throw new Error('done');
  }
  if (a.includes('--close')) {
    // RP-MOVE: the people by the door from close by, both ways along the sidewalk and from the road; one reading back each (a medium page dies after a few)
    for (const [name, turn, back, up] of [['close-front', Math.PI, 4.2, 1.35], ['close-side', Math.PI / 2, 4.2, 1.35], ['close-back', 0, 4.2, 1.5]].slice(0, Number(arg('shots', 3)))) {
      await page.evaluate(([t, b, u]) => { const d = window.__gtaDebug, P = d.player.object3D.position;
        const near = d.traffic.peds.map((p) => p.object3D.position).filter((v) => Math.hypot(v.x - P.x, v.z - P.z) < 6), all = [P, ...near];
        const x = all.reduce((s, v) => s + v.x, 0) / all.length, z = all.reduce((s, v) => s + v.z, 0) / all.length, y = d.player.object3D.rotation.y + t;
        d.setFreeCam(x - Math.sin(y) * b, P.y + u, z - Math.cos(y) * b, x, P.y + 0.85, z); }, [turn, back, up]);
      const c = await cap(); save(name, c.url); console.log(name, 'draws', c.total, 'tris', c.tris);
    }
    throw new Error('done');
  }
  let c = await cap(); c = await cap(); save('start', c.url); console.log('start draws', c.total, 'tris', c.tris);
  const from = async (name, get, back, side, up, aim) => {
    await page.evaluate(([g, b, s, u, m]) => { const d = window.__gtaDebug, o = d.traffic.peds[g].object3D, y = o.rotation.y, P = o.position; d.setFreeCam(P.x - Math.sin(y) * b + Math.cos(y) * s, P.y + u, P.z - Math.cos(y) * b - Math.sin(y) * s, P.x, P.y + m, P.z); }, [get, back, side, up, aim]);
    c = await cap(); c = await cap(); save(name, c.url); console.log(name, 'draws', c.total, 'tris', c.tris);
  };
  let k = 0;
  for (const p of rk.filter((p) => p.state === 'walking').slice(0, 3)) { await from(`street-${++k}`, p.i, 3.4, 1.6, 1.5, 0.95); }
  if (rk[0]) await from('street-wide', rk[0].i, 7, 2.5, 2.2, 0.9);
} catch (e) { if (!String(e).endsWith('Error: done') && !String(e).includes(' done')) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; } }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
