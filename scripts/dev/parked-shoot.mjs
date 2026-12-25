// PARKED: pictures of a street of parked cars (near, middle, far) with the parked-car builder on or off, same place and hour.
//   scripts/swarm-render.sh node scripts/dev/parked-shoot.mjs <outDir> --dist <dist> [--off] [--q low] [--port 4541]
// Three pictures: `a-start` (15:00, as booted), `b-back` (after the player went 600 m away for 20 s and came back: models were
// let go and built again), `c-night` (22:00, the lamps of far parked cars). Writes <outDir>/<on|off>-*.jpg and <on|off>.json.
// Compare two runs with scripts/dev/parked-diff.mjs. Drawing here is software: no timings are taken.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const outDir = resolve(a[0]), dist = resolve(arg('dist', 'dist')), port = Number(arg('port', 4541)), q = arg('q', 'low'), off = a.includes('--off'), tag = off ? 'off' : 'on';
mkdirSync(outDir, { recursive: true });
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hard = setTimeout(() => { console.log('{"fatal":"timed out"}'); srv.kill(); process.exit(2); }, 25 * 60_000);
let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  const t0 = Date.now();
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real${off ? '&parkedbuild=0' : ''}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 14 * 60_000 });
  const bootMs = Date.now() - t0;
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500); await page.keyboard.press('Space'); await page.waitForTimeout(1000);
  const shot = async (name, hour) => {
    const r = await page.evaluate(async ({ hour }) => {
      const d = window.__gtaDebug, rw = window.__gtaRealWorld?.();
      d.stopLoop(); d.setHour(hour); try { d.tutorial?.skip?.(); } catch { /* none */ }
      const S = (window.__parkedShot ??= {});
      if (!S.cam) {
        // the direction from the start with the most parked cars in a narrow cone: a street seen along its kerbs
        const p = d.player.body.pos, cars = d.traffic.vehicles.filter((v) => v.driver === null);
        let best = 0, bn = -1;
        for (let k = 0; k < 72; k++) { const h = (k / 72) * Math.PI * 2, ux = Math.cos(h), uz = Math.sin(h); let n = 0; for (const v of cars) { const dx = v.body.pos.x - p.x, dz = v.body.pos.z - p.z, al = dx * ux + dz * uz, lat = Math.abs(dz * ux - dx * uz); if (al > 4 && al < 170 && lat < 9) n++; } if (n > bn) { bn = n; best = h; } }
        S.home = { x: p.x, z: p.z }; S.cam = [p.x, 3.2, p.z, p.x + Math.cos(best) * 60, 0.6, p.z + Math.sin(best) * 60]; S.inCone = bn;
      }
      d.teleport(S.home.x, S.home.z, 0);
      try { rw?.ringProps?.settle?.(S.home.x, S.home.z); } catch { /* grid */ }
      for (let i = 0; i < 12; i++) { d.step(20); await new Promise((r) => setTimeout(r, 0)); }
      d.setFreeCam(...S.cam);
      d.renderOnce(); d.renderOnce();
      const url = d.renderer.domElement.toDataURL('image/jpeg', 0.92);
      const info = d.renderer.info, b = d.traffic.parkedBuilder;
      let models = 0, shells = 0, shellsNear = 0, parked = 0;
      for (const v of d.traffic.vehicles) { if (v.driver === null) parked++; if (v.modelBuilt === false) { shells++; if (Math.hypot(v.body.pos.x - S.cam[0], v.body.pos.z - S.cam[2]) < 60) shellsNear++; } else models++; }
      d.clearFreeCam?.();
      return { url, tris: info.render.triangles, calls: info.render.calls, programs: info.programs?.length ?? -1, cars: d.traffic.vehicles.length, parked, models, shells, shellsWithin60m: shellsNear, carsInCone: S.inCone, farInstances: d.carLod?.farCount ?? -1, stats: b ? { ...b.stats } : null };
    }, { hour });
    writeFileSync(resolve(outDir, `${tag}-${name}.jpg`), Buffer.from(r.url.split(',')[1], 'base64'));
    delete r.url;
    return r;
  };
  const out = { tag, q, bootMs, shots: {} };
  out.shots.start = await shot('a-start', 15);
  // away for 20 s of game time (past the opening grace of 10 s: the models at home are let go), then back
  await page.evaluate(async () => { const d = window.__gtaDebug, S = window.__parkedShot; d.teleport(S.home.x + 600, S.home.z + 100, 0); for (let i = 0; i < 60; i++) { d.step(20); await new Promise((r) => setTimeout(r, 0)); } });
  out.away = await page.evaluate(() => { const d = window.__gtaDebug, S = window.__parkedShot; let builtAtHome = 0; for (const v of d.traffic.vehicles) if (v.modelBuilt !== false && Math.hypot(v.body.pos.x - S.home.x, v.body.pos.z - S.home.z) < 100) builtAtHome++; return { builtAtHome, stats: d.traffic.parkedBuilder ? { ...d.traffic.parkedBuilder.stats } : null }; });
  out.shots.back = await shot('b-back', 15);
  out.shots.night = await shot('c-night', 22);
  out.errors = errors;
  writeFileSync(resolve(outDir, `${tag}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
  if (errors.length) code = 1;
} catch (e) { console.log(JSON.stringify({ fatal: String(e).slice(0, 600) })); code = 1; }
clearTimeout(hard);
await browser.close(); srv.kill(); process.exit(code);
