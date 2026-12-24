// GRIP: the player holding things in the running game, from behind and from the side, plus a punch.
//   scripts/swarm-render.sh node scripts/dev/grip-shoot.mjs <outDir> --dist <dist> [--q medium] [--port 4531]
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
const port = Number(arg('port', 4531)), dist = resolve(arg('dist', 'dist')), q = arg('q', 'medium');
try { await fetch(`http://localhost:${port}/`); console.error(`port ${port} is taken: pass --port`); process.exit(2); } catch { /* free */ }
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
    const b = d.player.body, y = d.cam.yaw; d.teleport(b.pos.x + Math.sin(y) * 14, b.pos.z - Math.cos(y) * 14); d.step(30);
  });
  for (const [item, held] of [['pistol', true], ['shotgun', true], ['bat', false], ['fists', false], ['pistol', null]]) {
    const r = await page.evaluate(([item, held]) => {
      const d = window.__gtaDebug, h = d.combat.hands, p = d.player.body;
      if (item !== 'fists') h.add(item); h.current = item;
      if (h.guns?.[item]) { h.guns[item].mag = 0; h.guns[item].reserve = 0; }
      d.clearFreeCam(); d.step(20); d.settle(5);
      const one = () => { d.step(1); d.settle(1); };
      if (held) { d.input.setVirtual('ActionButton', true); for (let i = 0; i < 45; i++) one(); }
      else if (held === false) { d.input.setVirtual('ActionButton', true); one(); d.input.setVirtual('ActionButton', false); for (let i = 0; i < (item === 'bat' ? 12 : 8); i++) one(); }
      const shots = {}, y = p.heading, f = [Math.sin(y), -Math.cos(y)], s = [Math.cos(y), Math.sin(y)], g = d.player.model?.group.position.y ?? 0.15;
      d.renderOnce(); const i0 = d.renderOnce(); shots.play = d.renderer.domElement.toDataURL('image/jpeg', 0.92);
      const at = (n, back, side, up, lf, ls, lu) => { d.setFreeCam(p.pos.x - f[0] * back + s[0] * side, g + up, p.pos.z - f[1] * back + s[1] * side, p.pos.x + f[0] * lf + s[0] * ls, g + lu, p.pos.z + f[1] * lf + s[1] * ls); d.renderOnce(); d.renderOnce(); shots[n] = d.renderer.domElement.toDataURL('image/jpeg', 0.92); };
      at('behind', 1.5, 0.45, 1.75, 1, 0.1, 1.3); at('side', -0.45, 1.7, 1.45, 0.45, 0, 1.3); at('other', -1.3, -1.0, 1.5, 0.35, 0.05, 1.3);
      const res = { item, held, hands: d.player.model?.group.userData.hands?.pose, tris: i0?.triangles, draws: i0?.total, shots };
      d.input.setVirtual('ActionButton', false); return res;
    }, [item, held]);
    const { shots, ...rest } = r; console.log(JSON.stringify(rest));
    for (const [n, u] of Object.entries(shots)) writeFileSync(`${out}/${item}${held === null ? '-idle' : ''}-${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
