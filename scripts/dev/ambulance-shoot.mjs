// AMBULANCE: the vehicle and its station in the running game (canvas hidden, stepped by hand, software drawing).
//   scripts/swarm-render.sh node scripts/dev/ambulance-shoot.mjs <outDir> --dist <hosted build> [--q low] [--port 4693] [--part day|night|drive]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4693)), q = arg('q', 'low'), part = arg('part', 'day');
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const dist = arg('dist', null);
const srv = spawn('node', [viteBin, ...(dist ? ['preview', '--outDir', dist, '--bypass-lock'] : []), '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => window.__gtaDebug.stopLoop());

  const go = (hour, at = [240, 205]) => page.evaluate(async ([hour, at]) => {
    const d = window.__gtaDebug;
    d.setHour(hour); d.teleport(at[0], at[1], Math.PI);
    const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(246, 228, 2); await rw?.landmarks?.settle(246, 228, 2);
    const am = () => d.traffic.npc?.ambulance;
    for (let i = 0; i < 80 && !am(); i++) { d.step(15); await new Promise((r) => setTimeout(r, 250)); }
    if (!am()) return { none: true, npc: !!d.traffic.npc, taco: !!d.traffic.npc?.taco, built: String(d.traffic.npcLoad), lanes: d.traffic.grid?.lanes?.signalLookAheadM };
    am().o.host.seen = () => false; am().seen = () => false;
    for (let i = 0; i < 60 && !am().car; i++) { d.step(10); await new Promise((r) => setTimeout(r, 100)); }
    for (let i = 0; i < 25; i++) { d.step(12); await new Promise((r) => setTimeout(r, 120)); }
    await rw?.landmarks?.settle(246, 228, 2);
    const c = am().car;
    const moving = d.traffic.vehicles.filter((v) => v.driver && Math.abs(v.body.pos.x - 241.8) < 6 && Math.abs(v.body.pos.z - 225) < 90).map((v) => [v.type, +v.body.pos.x.toFixed(1), +v.body.pos.z.toFixed(1), +v.body.heading.toFixed(1)]);
    return { car: c ? [+c.body.pos.x.toFixed(2), +c.body.pos.z.toFixed(2), +c.body.heading.toFixed(2), c.damage] : null, tris: c?.object3D.children.length, moving };
  }, [hour, at]);

  const shot = async (name, cam, to, o = {}) => {
    const r = await page.evaluate(async ([cam, to, o]) => {
      const d = window.__gtaDebug; d.player.object3D.visible = !!o.player;
      d.setFreeCam(cam[0], cam[1], cam[2], to[0], to[1], to[2]);
      for (let i = 0; i < 4; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 200)); }
      const s = d.renderOnce(), url = d.renderer.domElement.toDataURL('image/jpeg', 0.9);
      let without = null;
      if (o.cost) {
        const c = d.traffic.npc.ambulance.car.object3D; c.visible = false; const w = d.renderOnce(); c.visible = true; without = { total: w.total, triangles: w.triangles };
      }
      d.player.object3D.visible = true;
      return { url, total: s.total, tris: s.triangles, without };
    }, [cam, to, o]);
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(name, 'draws', r.total, 'tris', r.tris, r.without ? `without the ambulance: draws ${r.without.total} tris ${r.without.triangles}` : '');
  };
  const C = [246.45, 227.6];

  if (part === 'day') {
  console.log('day', JSON.stringify(await go(14)));
  await shot('side', [236.6, 2.0, C[1]], [C[0], 1.5, C[1]], { cost: true });
  await shot('rear34', [241.2, 2.5, 219.4], [C[0], 1.4, C[1]]);
  await shot('rear', [C[0] - 0.1, 2.0, 218.6], [C[0], 1.55, 226]);
  await shot('front34', [241.4, 2.3, 235.4], [C[0], 1.3, 228]);
  await shot('front', [C[0], 1.7, 236.2], [C[0], 1.4, 228]);
  await shot('station', [235.8, 5.2, 219.0], [256, 1.8, 228], { cost: true });
  await shot('station-front', [236.0, 2.6, 227], [258, 2.2, 227]);
  }
  if (part === 'night') {
  console.log('night', JSON.stringify(await go(22)));
  await page.evaluate(() => { const d = window.__gtaDebug; d.traffic.npc.ambulance.car.siren = true; d.step(3); });
  await shot('night-kerb', [252.3, 2.4, 224.6], [C[0], 1.5, 228]);
  await shot('night-a', [240.6, 2.5, 219.6], [C[0], 1.5, C[1]]);
  await page.evaluate(() => window.__gtaDebug.step(8));
  await shot('night-b', [240.6, 2.5, 219.6], [C[0], 1.5, C[1]]);
  await page.evaluate(() => { const d = window.__gtaDebug; d.traffic.npc.ambulance.car.siren = false; d.step(3); });
  }
  if (part === 'drive') {
  console.log('day', JSON.stringify(await go(14)));
  // the player takes it: at the driver's door, the car key, then drive and work the siren
  const info = () => page.evaluate(() => { const d = window.__gtaDebug, a = d.traffic.npc.ambulance, c = a.car; return { driver: c.driver, driven: a.driven, siren: a.sirenOn, x: +c.body.pos.x.toFixed(2), z: +c.body.pos.z.toFixed(2), damage: +c.damage.toFixed(2) }; });
  await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(22); d.clearFreeCam(); d.teleport(248.5, 229.6, -Math.PI / 2); d.step(20); });
  const key = async (k, hold, after = 20) => { await page.keyboard.down(k); await page.evaluate((n) => window.__gtaDebug.step(n), hold); await page.keyboard.up(k); await page.evaluate((n) => window.__gtaDebug.step(n), after); };
  await key('KeyF', 3, 90);
  console.log('in', JSON.stringify(await info()));
  await key('KeyG', 4);
  console.log('horn', JSON.stringify(await info()));
  await page.keyboard.down('KeyW'); await page.evaluate(() => window.__gtaDebug.step(90)); await page.keyboard.up('KeyW');
  console.log('drove', JSON.stringify(await info()));
  const p = await info();
  await shot('driving', [p.x - 4.5, 3.6, p.z - 9], [p.x, 1.6, p.z]);
  await page.evaluate(() => window.__gtaDebug.step(8));
  const q2 = await info();
  await shot('driving-b', [q2.x - 4.5, 3.6, q2.z - 9], [q2.x, 1.6, q2.z]);
  await page.keyboard.down('KeyG'); await page.evaluate(() => window.__gtaDebug.step(3)); await page.keyboard.up('KeyG'); await page.evaluate(() => window.__gtaDebug.step(3));
  console.log('off', JSON.stringify(await info()));
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
