// CLOTHES (from body7-ingame.mjs): the player and the nearest eight grown people, front and back, whole body, in the running game.
//   scripts/swarm-render.sh node scripts/dev/clothes-game.mjs <outDir> --dist <dist> [--q medium] [--port 4497]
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
const port = Number(arg('port', 4497)), dist = resolve(arg('dist', 'dist')), q = arg('q', 'medium');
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
  const from = async (name, get, back, up, aim) => {
    await page.evaluate(([g, b, u, m]) => { const d = window.__gtaDebug, o = g < 0 ? d.player.object3D : d.traffic.peds[g].object3D, y = o.rotation.y, P = o.position, fx = Math.sin(y) * b, fz = Math.cos(y) * b; d.setFreeCam(P.x + fx, P.y + u, P.z + fz, P.x, P.y + m, P.z); }, [get, back, up, aim]);
    c = await cap(); save(name, c.url); console.log(name, c.total, c.tris);
  };
  await from('player-back', -1, 2.4, 1.7, 1.05); await from('player-nape', -1, 1.0, 1.75, 1.45);
  // CLOTHES: the nearest grown people, whole body from 2.7 m, front then back; --ids keeps the same people for a second build
  const want = arg('ids', '');
  const list = await page.evaluate((w) => { const d = window.__gtaDebug, pp = d.player.body.pos, P = d.traffic.peds; const by = (p) => Math.hypot(p.body.pos.x - pp.x, p.body.pos.z - pp.z);
    let l = P.map((p, i) => ({ i, id: p.model?.spec?.id, d: by(p), minor: p.isMinor })).filter((p) => p.id && !p.minor).sort((a, b) => a.d - b.d).filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i);
    return w ? w.split(',').map((id) => l.find((p) => p.id === id)).filter(Boolean) : l.slice(0, 8); }, want);
  console.log('ids', list.map((p) => p.id).join(','));
  for (const p of list) for (const s of [-1, 1]) {
    c = await page.evaluate(([i, s]) => { const d = window.__gtaDebug, o = d.traffic.peds[i].object3D, P = o.position, y = o.rotation.y, a = y + (s < 0 ? 0.45 : 0.3), fx = Math.sin(a) * 2.7 * s, fz = Math.cos(a) * 2.7 * s;
      d.setFreeCam(P.x + fx, P.y + 1.25, P.z + fz, P.x, P.y + 0.92, P.z); d.renderOnce(); const r = d.renderOnce(), e = d.renderer.domElement, k = document.createElement('canvas'); k.width = 420; k.height = 660; const H = e.height, W = H * 420 / 660;
      k.getContext('2d').drawImage(e, (e.width - W) / 2, 0, W, H, 0, 0, 420, 660); return { url: k.toDataURL('image/jpeg', 0.92), total: r.total, tris: r.triangles }; }, [p.i, s]);
    save(`${p.id}${s < 0 ? '-front' : '-back'}`, c.url);
  }
  console.log('last', c.total, c.tris);
} catch (e) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
