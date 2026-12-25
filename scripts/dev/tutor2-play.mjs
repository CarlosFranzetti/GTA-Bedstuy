// Plays the short walk-through and the first hints in a BUILT hosted game, from a new game, and photographs the cards (TUTOR2).
//   scripts/swarm-render.sh node scripts/dev/tutor2-play.mjs <outDir> --dist <dist> [--mode desktop|phone]
// The loop is stopped: the script steps the sim and calls tutorial.update itself. The player is placed beside a parked car (walking
// there is not what is under test), and the camera yaw is turned by hand. No frames per second.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'tutor2-out'), dist = resolve(arg('dist', 'dist')), mode = arg('mode', 'desktop'), port = Number(arg('port', 4481));
mkdirSync(out, { recursive: true });
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
try {
  const ctx = await browser.newContext(mode === 'phone' ? { ...devices['iPhone 13'] } : { viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0${mode === 'phone' ? '' : '&q=low'}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; window.__gtaDebug.stopLoop(); window.__sec = 0; });
  if (mode === 'phone') await page.touchscreen.tap(195, 420); else await page.keyboard.press('Space');
  await page.waitForTimeout(800);
  // The emulated tap leaves the game in keyboard mode (a later mouse event from the canvas), so the touch cards are asked for by hand.
  if (mode === 'phone') { await page.touchscreen.tap(120, 500); await page.waitForTimeout(400); console.log('input mode after taps:', await page.evaluate(() => window.__gtaDebug.input.mode)); }
  /** `seconds` of game: six sim steps and one tutorial frame per tenth. */
  const run = (seconds) => page.evaluate((n) => { const d = window.__gtaDebug; for (let i = 0; i < n; i++) { d.step(6); if (window.__touch) d.input.setMode('touch'); d.tutorial.update(0.1); window.__sec += 0.1; } }, Math.round(seconds * 10));
  const state = () => page.evaluate(() => { const d = window.__gtaDebug, t = d.tutorial; return { t: Math.round(window.__sec * 10) / 10, step: t.engine.current?.id ?? '', running: t.active, card: document.querySelector('.tut-card.on .tut-line')?.textContent ?? '', log: t.log.join(' '), inVehicle: d.player.inVehicle, speed: Math.round((d.player.vehicle?.speed ?? 0) * 10) / 10, blocked: t.ctx.blocked, mission: t.ctx.mission, job: d.missions.hud.status === 'active' ? `${d.missions.hud.title ?? ''} ${d.missions.hud.prompt ?? ''}` : '', panel: t.ctx.panel, near: t.ctx.nearCar === null ? -1 : Math.round(Math.min(999, t.ctx.nearCar)), unread: t.ctx.unread, cars: d.traffic.vehicles.length, cut: !!d.cutscene?.active, pos: [Math.round(d.player.body.pos.x), Math.round(d.player.body.pos.z)], health: d.vitals?.fraction, stars: t.ctx.stars }; });
  const say = async (label) => console.log(label, JSON.stringify(await state()));
  let shots = 0;
  const shot = async (name) => {
    await page.evaluate(() => { const d = window.__gtaDebug; d.settle(20); d.renderOnce(); const c = d.renderer.domElement; const i = new Image(); i.id = 'tutor2-bg'; i.src = c.toDataURL('image/jpeg', 0.85); i.style.cssText = `position:fixed;left:0;top:0;width:${innerWidth}px;height:${innerHeight}px;z-index:0;pointer-events:none`; c.parentNode.insertBefore(i, c); });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/${mode}-${String(++shots).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 82 });
    await page.evaluate(() => document.getElementById('tutor2-bg')?.remove());
    await say(`shot ${name}`);
  };
  await run(0.5); await shot('walk');
  console.log('still cars by distance', JSON.stringify(await page.evaluate(() => { const d = window.__gtaDebug, p = d.player.body.pos; return d.traffic.vehicles.map((v) => [Math.round(Math.hypot(v.body.pos.x - p.x, v.body.pos.z - p.z)), Math.round((v.speed ?? 0) * 10) / 10]).sort((a, b) => a[0] - b[0]).slice(0, 6); })));
  if (mode === 'phone') {
    // 2 m to and fro counts as walking (a thumb drag is not what is under test)
    for (let i = 0; i < 8; i++) { await page.evaluate((dx) => { window.__gtaDebug.player.body.pos.x += dx; }, i % 2 ? -2 : 2); await run(0.1); }
    await run(9); await shot('car');
    await run(62); await say('after ignoring the car');
    await run(25); await shot('hint');
  } else {
    await page.keyboard.down('w'); await run(3); await page.keyboard.up('w'); await run(1.2); await say('walked');
    await shot('look');
    await page.evaluate(() => { window.__gtaDebug.cam.yaw += 1.4; }); await run(0.1); await page.evaluate(() => { window.__gtaDebug.cam.yaw -= 1.4; }); await run(1.2);
    await shot('car');
    // beside the nearest car, on the driver's side
    const beside = () => page.evaluate(() => {
      const d = window.__gtaDebug, p = d.player.body.pos;
      const clear = (v) => d.missions.markers.every((m) => Math.hypot(v.body.pos.x - m.x, v.body.pos.z - m.z) > 25);
      const cars = d.traffic.vehicles.filter((v) => Math.abs(v.speed ?? 0) < 0.2 && clear(v)).sort((u, v) => Math.hypot(u.body.pos.x - p.x, u.body.pos.z - p.z) - Math.hypot(v.body.pos.x - p.x, v.body.pos.z - p.z));
      const v = cars[0]; if (!v) return null;
      const h = v.body.heading, off = (v.spec?.width ?? 2) / 2 + 0.6;
      p.x = v.body.pos.x + Math.cos(h) * off; p.z = v.body.pos.z - Math.sin(h) * off;
      return Math.round(Math.hypot(v.body.pos.x - p.x, v.body.pos.z - p.z) * 10) / 10;
    });
    console.log('beside', await beside());
    for (let i = 0; i < 4 && !(await state()).inVehicle; i++) { await page.keyboard.press('f'); await run(1.5); if (!(await state()).inVehicle) console.log('again, beside', await beside()); }
    await run(0.3); await say('boarded');
    console.log('job given up', await page.evaluate(() => window.__gtaDebug.missions.abandon())); await run(0.3); await say('after');
    await run(1.2); await shot('drive');
    await page.keyboard.down('w'); await run(3); await page.keyboard.up('w'); await run(0.2); await shot('job');
    // drive the same clear stretch over and over (the car is put back at its start every 4 s), so the driving hints come due
    const pose = await page.evaluate(() => { const b = window.__gtaDebug.player.vehicle.body; return { x: b.pos.x, z: b.pos.z, h: b.heading }; });
    let seen = '', n = 0;
    for (let k = 0; k < 140 && n < 4; k++) {
      if (k % 4 === 0) await page.evaluate((q) => { const d = window.__gtaDebug, v = d.player.vehicle; if (!v) return; v.body.pos.x = q.x; v.body.pos.z = q.z; v.body.heading = q.h; v.body.vel.x = 0; v.body.vel.z = 0; }, pose);
      await page.keyboard.down('w');
      await run(1);
      const m = [...(await state()).log.matchAll(/hint:(\w+)/g)].pop()?.[1];
      if (m && m !== seen) { seen = m; n++; await shot(`hint-${m}`); }
    }
    await page.keyboard.up('w'); await page.keyboard.up('s'); await page.keyboard.up('a');
  }
  await say('end');
} finally {
  console.log('page errors', JSON.stringify(errors));
  await browser.close(); srv.kill();
}
