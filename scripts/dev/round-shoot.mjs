// The lead's look before a deploy, in the running game: start view, people in skirts, dresses and coats while they walk, the pause menu over the game.
//   scripts/swarm-render.sh node scripts/dev/round-shoot.mjs <outDir> --dist <dist> [--q high] [--port 4497]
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
const port = Number(arg('port', 4497)), dist = resolve(arg('dist', 'dist')), q = arg('q', 'high');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
const save = (n, url) => writeFileSync(`${out}/${n}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); d.step(240); try { d.tutorial?.skip?.(); } catch { /* none */ } });
  const cap = () => page.evaluate(() => { const d = window.__gtaDebug; const r = d.renderOnce(); return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: r.total, tris: r.triangles }; });
  let c = await cap(); c = await cap(); save('start', c.url); console.log('start', c.total, c.tris);
  // women and elders carry most skirts, dresses and long coats; the picture shows who wears what
  const people = await page.evaluate(() => window.__gtaDebug.traffic.peds.map((p, i) => ({ i, id: p.person?.id, sex: p.person?.sex, age: p.person?.age, state: p.state })));
  console.log('people', people.length, 'women', people.filter((p) => p.sex === 'f').length);
  const pick = people.filter((p) => p.sex === 'f' && p.age !== 'kid').slice(0, Number(arg('n', 9)));
  for (const p of pick) for (const side of [1]) {
    await page.evaluate(([i, s]) => { const d = window.__gtaDebug; d.step(17); const o = d.traffic.peds[i].object3D, y = o.rotation.y, P = o.position, fx = -Math.sin(y) * 2.6 * s, fz = -Math.cos(y) * 2.6 * s; d.setFreeCam(P.x + fx + fz * 0.35, P.y + 1.35, P.z + fz - fx * 0.35, P.x, P.y + 0.85, P.z); }, [p.i, side]);
    c = await cap(); save(`ped-${p.i}`, c.url);
  }
  await page.evaluate(() => window.__gtaDebug.clearFreeCam());
  c = await cap();
  await page.evaluate((u) => { const im = new Image(); im.src = u; im.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:0'; document.body.prepend(im); }, c.url);
  await page.keyboard.press('Escape'); await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/menu.jpg`, type: 'jpeg', quality: 90, timeout: 120000 });
} catch (e) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
