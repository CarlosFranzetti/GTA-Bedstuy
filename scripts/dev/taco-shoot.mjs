// TACOTRUCK: the truck in the running game (canvas hidden, stepped by hand, software drawing): night, side, day, a car passing, one sale, cost.
//   scripts/swarm-render.sh node scripts/dev/taco-shoot.mjs <outDir> [--q low] [--port 4641] [--only night,day,buy,car]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4641)), q = arg('q', 'low'), only = arg('only', 'night,car,buy,day').split(',');
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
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

  /** stand the player up the street at an hour, load it, and wait for the truck (nobody is "looking") */
  const go = (hour) => page.evaluate(async (hour) => {
    const d = window.__gtaDebug, at = [8, 165];
    d.setHour(hour); d.teleport(at[0], at[1], 0);
    const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(8, 184, 2); await rw?.landmarks?.settle(8, 184, 2);
    const tk = () => d.traffic.npc?.taco;
    for (let i = 0; i < 80 && !tk(); i++) { d.step(15); await new Promise((r) => setTimeout(r, 250)); }
    if (!tk()) return { none: true };
    const t = tk(); t.o.host.seen = () => false;
    const want = hour >= 18 || hour < 4;
    for (let i = 0; i < 400 && (want ? !t.cook : !!t.model); i++) { d.step(20); await new Promise((r) => setTimeout(r, 120)); }
    for (let i = 0; i < 25; i++) { d.step(12); await new Promise((r) => setTimeout(r, 120)); }
    t.o.host.seen = undefined;
    const near = d.traffic.vehicles.filter((v) => Math.hypot(v.body.pos.x - 4.8, v.body.pos.z - 183.5) < 9).map((v) => [v.type, +v.body.pos.x.toFixed(1), +v.body.pos.z.toFixed(1), !!v.driver]);
    return { model: !!t.model, tris: t.model?.triangles, cook: t.cook ? { x: +t.cook.body.pos.x.toFixed(2), z: +t.cook.body.pos.z.toFixed(2) } : null, queue: t.queue.map((p) => [+p.body.pos.x.toFixed(2), +p.body.pos.z.toFixed(2), p.state]), near };
  }, hour);

  /** a picture from `cam` to `to` (heights above the road); with `cost`, the same frame again without the truck and its people */
  const shot = async (name, cam, to, cost) => {
    const r = await page.evaluate(async ([cam, to, cost]) => {
      const d = window.__gtaDebug; d.player.object3D.visible = false;
      d.setFreeCam(cam[0], cam[1], cam[2], to[0], to[1], to[2]);
      for (let i = 0; i < 5; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 200)); }
      const s = d.renderOnce(), url = d.renderer.domElement.toDataURL('image/jpeg', 0.9);
      let without = null;
      if (cost) {
        const t = d.traffic.npc.taco, list = [t.model?.group, t.cook?.object3D, ...t.queue.map((p) => p.object3D)].filter(Boolean);
        const was = list.map((o) => o.visible); for (const o of list) o.visible = false; const w = d.renderOnce(); without = { total: w.total, triangles: w.triangles }; list.forEach((o, i) => { o.visible = was[i]; });
      }
      d.player.object3D.visible = true;
      return { url, total: s.total, tris: s.triangles, without };
    }, [cam, to, cost]);
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(name, 'draws', r.total, 'tris', r.tris, r.without ? `without: draws ${r.without.total} tris ${r.without.triangles}` : '');
  };

  console.log('night', JSON.stringify(await go(22)));
  if (only.includes('night')) {
    await shot('taco-night', [10.3, 2.0, 177.0], [5.2, 1.6, 184.0], true);
    await shot('taco-side', [10.6, 1.75, 184.0], [5.0, 1.6, 184.0], true);
    await shot('taco-road', [0.2, 2.2, 173.5], [5.0, 1.5, 183.5], true);
  }
  if (only.includes('buy')) {
    const before = await page.evaluate(() => { const d = window.__gtaDebug; d.clearFreeCam(); d.teleport(6.55, 184.4, -Math.PI / 2); d.step(30); return { cash: d.traffic.npc.taco.wallet?.wallet ?? d.traffic.npc.taco.wallet?.cash, sold: d.traffic.npc.taco.sold, pos: { ...d.player.body.pos } }; });
    await page.keyboard.down('KeyF'); await page.evaluate(() => window.__gtaDebug.step(2)); await page.keyboard.up('KeyF');
    const after = await page.evaluate(() => { const d = window.__gtaDebug; d.step(20); const t = d.traffic.npc.taco; return { cash: t.wallet?.cash, sold: t.sold, text: [...document.querySelectorAll('div')].map((e) => e.textContent).filter((x) => x && x.includes('Cook:')).pop()?.slice(0, 200) }; });
    console.log('buy', JSON.stringify({ before, after }));
    await page.screenshot({ path: `${out}/taco-buy-hud.jpg`, type: 'jpeg', quality: 80 });
  }
  if (only.includes('car')) {
    const r = await page.evaluate(async () => {
      const d = window.__gtaDebug; d.clearFreeCam(); d.teleport(9, 170, 0);
      let hit = null, closest = 99;
      for (let i = 0; i < 3000 && !hit; i++) {
        d.step(6); if (i % 100 === 0) await new Promise((r) => setTimeout(r, 30));
        for (const v of d.traffic.vehicles) { const p = v.body.pos; if (!v.driver || Math.abs(p.x) > 4 || Math.abs(p.z - 183.5) > 3.5) continue; const sp = Math.hypot(v.body.vel.x, v.body.vel.z); if (sp > 1) { hit = { type: v.type, x: +p.x.toFixed(2), z: +p.z.toFixed(2), speed: +sp.toFixed(1), after: i * 0.1 }; } }
      }
      return { hit };
    });
    console.log('car', JSON.stringify(r));
    if (r.hit) await shot('taco-car', [-5.5, 2.6, 176.5], [4.5, 1.2, 184.0], false);
  }
  if (only.includes('day')) {
    console.log('day', JSON.stringify(await go(13)));
    await shot('taco-day-empty', [10.3, 2.0, 177.0], [5.2, 1.6, 184.0], false);
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
