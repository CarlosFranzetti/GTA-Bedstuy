// STREETREAL: the same views of a built hosted dist, before and after. Canvas hidden, stepped by hand, software drawing: never read frames per second from this.
//   scripts/swarm-render.sh node scripts/dev/streetreal-shoot.mjs <outDir> --dist <dist> [--q low] [--port 4551] [--views home,homeClose,dekalb,night]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4551)), q = arg('q', 'low'), dist = resolve(arg('dist', 'dist'));
const views = arg('views', 'home,homeClose,dekalb,night,homeNight').split(',');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], stats = {}; let code = 0;
try {
  const ctx = await browser.newContext(q === 'phone' ? { ...devices['iPhone 13 landscape'], deviceScaleFactor: 1 } : { viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' && /shader|WebGL|THREE/i.test(m.text())) errors.push(m.text().slice(0, 600)); });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real&rocket=1`, { waitUntil: 'commit', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); try { d.peopleForge?.enable?.(true); } catch { /* none */ } d.step(300); try { d.tutorial?.skip?.(); } catch { /* none */ } if ('pedContact' in d.blobs) d.blobs.pedContact = true; });
  // the home door: its middle and the way out of it (towards where the player stands at the start)
  const home = await page.evaluate(() => { const d = window.__gtaDebug; const o = d.scene.getObjectByName('home-front'); o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, P = d.player.object3D.position;
    const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2, alongX = (b.max.x - b.min.x) > (b.max.z - b.min.z);
    return { x, z, ox: alongX ? 0 : Math.sign(P.x - x) || 1, oz: alongX ? Math.sign(P.z - z) || 1 : 0 }; });
  const at = (back, side, up, aim) => [home.x + home.ox * back + home.oz * side, up, home.z + home.oz * back - home.ox * side, home.x + home.oz * side * 0.3, aim, home.z - home.ox * side * 0.3];
  const V = {
    home: { hour: 15, cam: at(8.5, 2.5, 2.3, 1.3) },
    homeClose: { hour: 15, cam: at(4.6, -3.2, 1.7, 1.3) },
    dekalb: { hour: 15, cam: [-27, 2.6, -75.5, -38, 3, -93.1] },
    night: { hour: 22, cam: [-27, 2.6, -75.5, -38, 3, -93.1] },
    column: { hour: 15, cam: at(15, 9, 3, 1.5) },
    homeNight: { hour: 22, cam: at(8.5, 2.5, 2.3, 1.3) },
  };
  for (const name of views) {
    const v = V[name];
    // let the streamed blocks around this camera arrive before counting: draw until the triangle count has held for six frames
    let last = 0, same = 0;
    for (let i = 0; i < 80 && same < 6; i++) {
      const t = await page.evaluate(([hour, c]) => { const d = window.__gtaDebug; d.setHour(hour); d.setFreeCam(...c); d.step(1); d.setFreeCam(...c); return d.renderOnce().triangles; }, [v.hour, v.cam]);
      same = Math.abs(t - last) < 1500 ? same + 1 : 0; last = t; await page.waitForTimeout(200);
    }
    const r = await page.evaluate(([hour, c]) => { const d = window.__gtaDebug; d.setHour(hour); d.setFreeCam(...c); d.renderOnce(); const r = d.renderOnce(); return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), draws: r.total, tris: r.triangles }; }, [v.hour, v.cam]);
    // the street alone (people and cars hidden): counts that do not move with the crowd
    const s = await page.evaluate(() => { const d = window.__gtaDebug; const was = []; for (const p of d.traffic.peds) { was.push([p.object3D, p.object3D.visible]); p.object3D.visible = false; }
      const r = d.renderOnce(); for (const [o, x] of was) o.visible = x; return { draws: r.total, tris: r.triangles }; });
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    stats[name] = { draws: r.draws, tris: r.tris, noPedDraws: s.draws, noPedTris: s.tris };
    console.log(q, name, JSON.stringify(stats[name]));
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; }
writeFileSync(`${out}/stats.json`, JSON.stringify({ q, stats, errors }, null, 1));
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
