// SIDEJOBS: one paramedic run and one taxi fare in the running game (canvas hidden, stepped by hand, software drawing), photographed with the HUD.
//   scripts/swarm-render.sh node scripts/dev/sidejobs-shoot.mjs <outDir> --dist <hosted build> [--port 4697] [--map real|grid] [--q low] [--part medic|taxi] [--noframes]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const part = arg('part', 'all');
const noframes = a.includes('--noframes');
const port = Number(arg('port', 4697)), map = arg('map', 'real'), dist = arg('dist', null);
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, ...(dist ? ['preview', '--outDir', dist, '--bypass-lock'] : []), '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 630 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${arg('q', 'low')}&map=${map}`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.keyboard.press('Backspace');   // skip the tutorial card
  // the game's frames are held and run by hand (pump), so its HUD is live in the pictures without the loop eating the box's memory
  await page.evaluate(() => { const q = []; window.requestAnimationFrame = (f) => q.push(f); window.__pump = () => { for (const f of q.splice(0)) f(performance.now()); }; });
  await page.waitForTimeout(1500);

  const step = (n) => page.evaluate((n) => window.__gtaDebug.step(n), n);
  const key = async (k, hold = 3, after = 20) => { await page.keyboard.down(k); await step(hold); await page.keyboard.up(k); await step(after); };
  const jobs = () => page.evaluate(() => {
    const d = window.__gtaDebug, j = d.traffic.npc?.sideJobs, v = d.traffic.vehicles.find((c) => c.driver === 'player');
    if (!j) return { none: true };
    return { car: v ? [v.spec.type, +v.body.pos.x.toFixed(1), +v.body.pos.z.toFixed(1)] : null, medic: j.medic.state, level: j.medic.level, aboard: j.medic.aboard, health: Math.round(j.medic.health), time: Math.round(j.medic.timeLeft),
      taxi: j.taxi.state, target: j.target ? [j.target.name, +j.target.x.toFixed(1), +j.target.z.toFixed(1)] : null, ped: j.ped ? [+j.ped.body.pos.x.toFixed(1), +j.ped.body.pos.z.toFixed(1), j.ped.state] : null, lightsCells: j.red.cells.size, stats: j.statRows() };
  });
  const log = async (what) => { const s = await jobs(); console.log(what, JSON.stringify({ ...s, stats: undefined }), await page.evaluate(() => { window.__pump(); const e = document.querySelector('.msn-sub'); return e && !e.hidden ? e.textContent : ''; })); return s; };
  // the car to the road beside the target, stopped
  const toTarget = async () => {
    await page.evaluate(async () => {
      const d = window.__gtaDebug, j = d.traffic.npc.sideJobs, t = j.target, g = d.traffic.grid, n = g.nearestLaneNode(t);
      // on the lane, short of nothing: the nearest point of the road, pulled a little toward the kerb
      const dx = t.x - n.pos.x, dz = t.z - n.pos.z, l = Math.hypot(dx, dz) || 1, k = Math.max(0, l - 5);
      const x = n.pos.x + dx / l * Math.min(k, 3), z = n.pos.z + dz / l * Math.min(k, 3);
      d.teleport(x, z, n.heading ?? 0);
      const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(x, z, 2); await rw?.landmarks?.settle(x, z, 2);
    });
    await step(30);
  };
  const shot = async (name) => {
    if (noframes) return;
    const url = await page.evaluate(async () => {
      const d = window.__gtaDebug;
      d.settle?.(30);
      for (let i = 0; i < 5; i++) { await new Promise((r) => setTimeout(r, 250)); window.__pump(); }
      d.renderOnce();
      const url = d.renderer.domElement.toDataURL('image/jpeg', 0.9), cv = d.renderer.domElement;
      let img = document.getElementById('sj-still');
      if (!img) { img = document.createElement('img'); img.id = 'sj-still'; cv.parentElement.insertBefore(img, cv); img.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:cover'; }
      img.src = url; await img.decode();
      return url;
    });
    if (url) writeFileSync(`${out}/${name}.jpg`, await page.screenshot({ type: 'jpeg', quality: 86 }));
    console.log('shot', name);
  };
  const takeCar = async (kind) => {
    const found = await page.evaluate(async ([kind]) => {
      const d = window.__gtaDebug, host = d.traffic.npcHost().cameo;
      let v = d.traffic.vehicles.find((c) => kind.includes(c.spec.type) && c.driver !== 'player');
      for (let i = 0; i < 120 && !v; i++) { d.step(30); v = d.traffic.vehicles.find((c) => kind.includes(c.spec.type)); await new Promise((r) => setTimeout(r, 20)); }
      if (!v) return null;
      // a fresh one of that kind, at rest where the player stands: the traffic's own is not stolen from its driver
      const spec = v.spec, p = d.traffic.grid.nearestLaneNode(d.player.body.pos);
      const car = host.addCar('sj-car', spec, { x: p.pos.x, z: p.pos.z }, p.heading ?? 0);
      const dp = car.doorPos(); d.teleport(dp.x, dp.z, car.body.heading);
      d.step(5);
      return [spec.type];
    }, [kind]);
    await key('KeyF', 3, 100);
    return found;
  };
  await page.evaluate(() => window.__gtaDebug.setHour(14));
  for (let i = 0; i < 80 && (await jobs()).none; i++) { await step(15); await page.waitForTimeout(250); }
  if ((await jobs()).none) throw new Error('side jobs not loaded');

  if (part !== 'taxi') {
  console.log('take', JSON.stringify(await takeCar(['ambulance'])));
  await log('in');
  await shot('medic-0-offer');
  await key('KeyJ');
  await log('call');
  await toTarget(); await step(20);
  await log('beside');
  await shot('medic-1-patient');
  await page.evaluate(() => { const d = window.__gtaDebug, p = d.traffic.npc.sideJobs.ped?.body.pos; if (p) d.setFreeCam(p.x - 5.5, 3.2, p.z - 4.5, p.x, 0.6, p.z); });
  await shot('medic-1b-close');
  await page.evaluate(() => window.__gtaDebug.clearFreeCam());
  await step(240);
  await log('loaded');
  await toTarget(); await step(20);
  const after = await log('delivered');
  await shot('medic-2-delivered');
  console.log('stats', JSON.stringify(after.stats));
  await key('KeyJ');
  await log('ended');

  }
  if (part !== 'medic') {
  console.log('take', JSON.stringify(await takeCar(['cab', 'taxivan'])));
  await log('in cab');
  await key('KeyJ'); await step(90);
  await log('hail');
  await toTarget();
  await log('beside');
  await shot('taxi-1-hail');
  await step(150);
  await log('boarded');
  await page.keyboard.down('KeyW'); await step(90); await page.keyboard.up('KeyW');
  await shot('taxi-2-riding');
  await toTarget(); await step(20);
  const end = await log('paid');
  await shot('taxi-3-paid');
  console.log('stats', JSON.stringify(end.stats));
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
