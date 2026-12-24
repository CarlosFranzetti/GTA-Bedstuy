// NAPE (from body7-ingame.mjs): --look me-2 needs a scratch build whose pedRoster.initLook reads ?look=; adds the nape walking, turned and aiming.
// BODY7 (from round-shoot.mjs): the player from behind, near and at the shoulders, and a few people from behind, in the running game.
//   scripts/swarm-render.sh node scripts/dev/body7-ingame.mjs <outDir> --dist <dist> [--q medium] [--port 4573]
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
const port = Number(arg('port', 4573)), dist = resolve(arg('dist', 'dist')), q = arg('q', 'medium');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
const save = (n, url) => writeFileSync(`${out}/${n}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real${arg('look', '') ? '&look=' + arg('look', '') : ''}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); d.step(240); try { d.tutorial?.skip?.(); } catch { /* none */ } });
  const cap = () => page.evaluate(() => { const d = window.__gtaDebug; const r = d.renderOnce(); return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: r.total, tris: r.triangles }; });
  let c = await cap(); c = await cap(); save('start', c.url); console.log('start', c.total, c.tris);
  const from = async (name, get, back, up, aim) => {
    await page.evaluate(([g, b, u, m]) => { const d = window.__gtaDebug, o = g < 0 ? d.player.object3D : d.traffic.peds[g].object3D, y = o.rotation.y, P = o.position, fx = Math.sin(y) * b, fz = Math.cos(y) * b; d.setFreeCam(P.x + fx, P.y + u, P.z + fz, P.x, P.y + m, P.z); }, [get, back, up, aim]);
    c = await cap(); save(name, c.url); console.log(name, c.total, c.tris);
  };
  await from('player-back', -1, 2.4, 1.7, 1.05); await from('player-nape', -1, 1.0, 1.75, 1.45);
  const nape = (n) => from(n, -1, 1.0, 1.8, 1.45);
  await page.evaluate(() => { const d = window.__gtaDebug; for (let i = 0; i < 40; i++) d.step(1); });
  await nape('player-nape2');
  console.log('spec', await page.evaluate(() => window.__gtaDebug.player.model?.spec?.id));
  if (arg('people', '1') === '1') {
    const people = await page.evaluate(() => { const d = window.__gtaDebug, P = d.player.object3D.position; return d.traffic.peds.map((p, i) => ({ i, r: Math.hypot(p.object3D.position.x - P.x, p.object3D.position.z - P.z) })).sort((x, y) => x.r - y.r).slice(0, 4).map((p) => p.i); });
    for (const i of people) await from(`ped-${i}`, i, 1.6, 1.75, 1.3);
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
