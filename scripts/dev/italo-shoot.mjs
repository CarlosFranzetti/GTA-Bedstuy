// ITALOCAR: the car in the running game (canvas hidden, stepped by hand, software drawing): each place it waits, four sides, night, driven.
//   scripts/swarm-render.sh node scripts/dev/italo-shoot.mjs <outDir> --dist <build> [--q medium] [--port 4683] [--only spots,sides,night,drive]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4683)), q = arg('q', 'medium'), only = arg('only', 'spots,sides,night,drive').split(',');
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const dist = resolve(arg('dist', ''));   // a hosted build: `VITE_HOSTED=1 npx vite build --outDir <dir>` (a dev server reloads the page when anyone edits)
const srv = spawn('node', [viteBin, 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => window.__gtaDebug.stopLoop());

  /** the player stands at `at` at an hour; wait until the car is where the hour wants it (nobody "looking" while it moves) */
  const go = async (label, hour, at) => {
    const r = await page.evaluate(async ({ hour, at }) => {
      const d = window.__gtaDebug;
      d.setHour(hour); d.teleport(at[0], at[1], 0);
      const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(at[0], at[1], 2); await rw?.landmarks?.settle(at[0], at[1], 2);
      const fr = () => d.traffic.npc?.friends;
      for (let i = 0; i < 60 && !fr(); i++) { d.step(15); await new Promise((r) => setTimeout(r, 250)); }
      if (!fr()) return { none: true };
      const k = fr(); k.italo.o.seen = () => false;
      for (let i = 0; i < 40; i++) { d.step(15); await new Promise((r) => setTimeout(r, 120)); }
      const c = k.italo.car;
      const near = c ? d.traffic.vehicles.filter((v) => v !== c && Math.hypot(v.body.pos.x - c.body.pos.x, v.body.pos.z - c.body.pos.z) < 16).map((v) => [v.spec.type, +v.body.pos.x.toFixed(2), +v.body.pos.z.toFixed(2), +v.body.heading.toFixed(2), v.driver]) : [];
      return { place: k.italo.place, car: c && { x: +c.body.pos.x.toFixed(2), z: +c.body.pos.z.toFixed(2), h: +c.body.heading.toFixed(2), damage: c.damage }, count: d.traffic.vehicles.filter((v) => v.spec.name === 'ITALO').length, near };
    }, { hour, at });
    console.log(label, JSON.stringify(r));
    return r.car;
  };
  /** camera given in the car's own frame: metres to its right, up, and ahead of its middle */
  const shot = async (name, car, cam, to = [0, 0.7, 0]) => {
    const r = await page.evaluate(async ([car, cam, to]) => {
      const d = window.__gtaDebug; d.player.object3D.visible = d.player.inVehicle ? d.player.object3D.visible : false;
      const p = (l) => { const s = Math.sin(car.h), c = Math.cos(car.h); return [car.x + c * l[0] + s * l[2], car.z + s * l[0] - c * l[2]]; };
      const [cx, cz] = p(cam), [tx, tz] = p(to), y = 0; // the road
      d.setFreeCam(cx, y + cam[1], cz, tx, y + to[1], tz);
      for (let i = 0; i < 6; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 200)); }
      const s = d.renderOnce();
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.92), total: s.total, tris: s.triangles };
    }, [car, cam, to]);
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(name, 'draws', r.total, 'tris', r.tris);
  };

  let car = await go('coyotto', 10, [9, 162]);
  if (only.includes('sides') && car) {
    await shot('italo-rear', car, [-2.3, 1.5, -4.2]);
    await shot('italo-back', car, [0, 1.15, -4.0], [0, 0.7, -1.8]);
    await shot('italo-front', car, [-2.4, 1.4, 4.2]);
    await shot('italo-side', car, [-5.4, 1.2, 0]);
    await shot('italo-inside', car, [-1.5, 1.45, -0.1], [0, 0.85, 0.55]);
  }
  if (only.includes('spots')) {
    if (car) await shot('italo-street', car, [3.6, 2.2, -8.5], [0, 0.8, 0]);
    let c = await go('wax', 14, [10, 45]); if (c) await shot('italo-wax', c, [4.5, 2.4, -8], [0.5, 1, 0]);
    c = await go('club', 23, [56, -5]); if (c) await shot('italo-club', c, [4, 2.4, -8], [0, 1, 0]);
  }
  if (only.includes('night')) {
    await page.evaluate(() => window.__gtaDebug.clearFreeCam());
    car = await go('night', 46.5 % 24, [12, 170]);
    if (only.includes('night') && car) { await shot('italo-night', car, [-2.3, 1.5, -4.2]); await shot('italo-night-front', car, [-2.4, 1.4, 4.2]); }
  }
  if (only.includes('drive')) {
    await page.evaluate(() => window.__gtaDebug.clearFreeCam());
    car = await go('for-drive', 10, [9, 162]);
    const enter = await page.evaluate(async () => {
      const d = window.__gtaDebug, c = d.traffic.npc.friends.italo.car;
      const at = c.doorPos(); d.teleport(at.x - 0.3, at.z, 0); d.step(5);
      const got = d.player.tryEnter(d.traffic.vehicles);
      d.step(20);
      return { got: got?.spec.name ?? null, door: c.doorOpen(-1) };
    });
    console.log('enter', JSON.stringify(enter));
    await shot('italo-door', car, [-3.6, 1.9, -1.8], [-0.6, 0.7, 0.1]);
    const r = await page.evaluate(async () => {
      const d = window.__gtaDebug, k = d.traffic.npc.friends, c = k.italo.car;
      d.clearFreeCam();
      for (let i = 0; i < 240 && !d.player.inVehicle; i++) d.step(1);
      const before = { x: c.body.pos.x, z: c.body.pos.z };
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
      for (let i = 0; i < 100; i++) d.step(1);
      const hud = document.body.textContent.match(/Los Fiesta's ride[^.]*\.[^.]*\./)?.[0] ?? null;
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
      const moved = Math.hypot(c.body.pos.x - before.x, c.body.pos.z - before.z);
      return { inVehicle: d.player.inVehicle, moved, told: k.italo.told, hud, taken: k.italo.taken, car: { x: c.body.pos.x, z: c.body.pos.z, h: c.body.heading } };
    });
    console.log('drive', JSON.stringify(r));
    await shot('italo-drive', r.car, [-2.6, 2.1, -5.5], [0, 0.9, 0]);
  }
} catch (e) { console.error(String(e?.stack ?? e)); code = 1; }
console.log('page errors', errors.length, errors.slice(0, 5));
await browser.close(); srv.kill();
process.exit(code || (errors.length ? 1 : 0));
