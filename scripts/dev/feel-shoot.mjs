// FEEL: aiming a pistol on foot in the Classic camera, Aim view Off and On, with the reticle drawn over the frame.
//   scripts/swarm-render.sh node scripts/dev/feel-shoot.mjs <outDir> --dist <dist> [--q medium] [--port 4498]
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
const port = Number(arg('port', 4498)), dist = resolve(arg('dist', 'dist')), q = arg('q', 'medium');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); try { d.tutorial?.skip?.(); } catch { /* none */ } d.step(240);
    { const b = d.player.body, y = d.cam.yaw; d.teleport(b.pos.x + Math.sin(y) * 14, b.pos.z - Math.cos(y) * 14); } d.step(30); d.combat.hands.add('pistol'); d.combat.hands.current = 'pistol'; d.settle(30);
  });
  for (const on of [false, true]) {
    const info = await page.evaluate((on) => {
      const d = window.__gtaDebug, p = d.player.body;
      d.cam.aimView = on;
      // a willing stand-in: the nearest adult, 8 m straight ahead of the player's view
      const yaw = d.cam.yaw, ped = d.traffic.peds.filter((x) => !x.isMinor).sort((m, n) => Math.hypot(m.body.pos.x - p.pos.x, m.body.pos.z - p.pos.z) - Math.hypot(n.body.pos.x - p.pos.x, n.body.pos.z - p.pos.z))[0];
      const put = () => { const L = on ? 0.45 : 0; ped.body.pos.x = p.pos.x + Math.sin(yaw) * 8 + Math.cos(yaw) * L; ped.body.pos.z = p.pos.z - Math.cos(yaw) * 8 + Math.sin(yaw) * L; ped.body.vel.x = 0; ped.body.vel.z = 0; };
      d.combat.hands.guns.pistol.mag = 0; d.combat.hands.guns.pistol.reserve = 0; // aim without firing
      d.input.setVirtual('ActionButton', true);
      for (let i = 0; i < 60; i++) { put(); d.step(1); d.settle(1); }
      put(); d.combat.hands.guns.pistol.mag = 12;
      d.renderOnce(); const r = d.renderOnce();
      const url = d.renderer.domElement.toDataURL('image/jpeg', 0.9);
      const aim = d.cam.aimYaw(p.pos, d.physics), hit = d.physics.raycast(p.pos, { x: Math.sin(aim), z: -Math.cos(aim) }, 60, 'player'), shot = { point: hit?.point ?? { x: p.pos.x + Math.sin(aim) * 60, z: p.pos.z - Math.cos(aim) * 60 }, target: hit?.body.kind ?? 'none', dist: hit?.dist ?? 60 };
      const c = d.cam.camera; c.updateMatrixWorld(true); const v = c.position.clone().set(shot.point.x, 1.3, shot.point.z).project(c);
      const res = { on, url, draws: r.total, tris: r.triangles, aimAmount: d.cam.aimAmount, fov: c.fov, target: shot.target, dist: shot.dist, shotOnScreen: [v.x * 480, v.y * 270], yawTurnDeg: (aim - d.cam.yaw) * 57.2958 };
      d.input.setVirtual('ActionButton', false); d.step(90); d.settle(60); return res;
    }, on);
    const { url, ...rest } = info; console.log(JSON.stringify(rest));
    await page.evaluate((u) => { document.getElementById('shot')?.remove(); const im = new Image(); im.id = 'shot'; im.src = u; im.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:0'; document.body.prepend(im); }, url);
    await page.evaluate(() => { const el = document.querySelector('.hud-reticle'); if (el) { el.hidden = false; el.dataset.item = 'pistol'; el.className = 'hud-reticle'; } });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/aim-${on ? 'on' : 'off'}.jpg`, type: 'jpeg', quality: 90, timeout: 120000 });
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
