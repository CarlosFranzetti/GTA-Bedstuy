// ARRAYS: street pictures with the CPU copies let go (default) or kept (`--keep`, the page opens with ?keepcpu=1), same build, same
// place, same steps. Compare the two folders with scripts/dev/parked-diff.mjs.
//   scripts/swarm-render.sh node scripts/dev/arrays-shoot.mjs <outDir> --dist <dist> [--keep] [--q medium] [--port 4547]
// Pictures: a-street (15:00, along the street from the start), b-car (the nearest parked car from 5 m), c-wall (a house front from 9 m),
// d-back (the first view again after 420 m away and back: the boot blocks were streamed out and built again), e-night, f-night-car (22:00).
// Canvas hidden, stepped by hand, software drawing: looks only, no timings.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4547)), dist = resolve(arg('dist', 'dist')), q = arg('q', 'medium'), keep = a.includes('--keep');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hard = setTimeout(() => { console.log('{"fatal":"timed out"}'); srv.kill(); process.exit(2); }, 25 * 60_000);
let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real&warm=0${keep ? '&keepcpu=1' : ''}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500); await page.keyboard.press('Space'); await page.waitForTimeout(1000);
  const shots = await page.evaluate(async () => {
    const d = window.__gtaDebug, rw = window.__gtaRealWorld?.();
    d.stopLoop(); try { d.tutorial?.skip?.(); } catch { /* none */ }
    const tick = () => new Promise((r) => setTimeout(r, 0));
    // frames between pictures are not drawn (many real frames at this size pile up in the browser process on this box): the page
    // opens with warm=0, so streaming does not wait for a draw; `real` frames before each picture send what is new to the GPU
    const realRender = d.pipeline.render; let stub = true;
    d.pipeline.render = function (...x) { if (stub) { d.scene.updateMatrixWorld(); return undefined; } return realRender.apply(this, x); };
    const run = async (n, real = 0) => { for (let i = 0; i < n; i++) { stub = i < n - real; d.step(2); d.renderOnce(1, 1 / 60); if (d.peopleForge?.enabled) d.peopleForge.step(4); if (i % 4 === 3) await tick(); } stub = true; };
    const shot = () => { stub = false; d.renderOnce(1, 1 / 60); const u = d.renderer.domElement.toDataURL('image/jpeg', 0.92); stub = true; return u; };
    const p = d.player.body.pos, x0 = p.x, z0 = p.z, h0 = d.player.body.heading;
    const fx = Math.sin(h0), fz = -Math.cos(h0);
    const res = {}, info = {};
    d.setHour(15); await run(60);
    const street = () => d.setFreeCam(x0 - fx * 6, 2.2, z0 - fz * 6, x0 + fx * 40, 1.2, z0 + fz * 40);
    street(); await run(6, 3); res['a-street'] = shot();
    // the nearest parked car
    let car = null, cd = Infinity; for (const v of d.traffic.vehicles) { if (v.driver || v === d.player.vehicle) continue; const dd = Math.hypot(v.body.pos.x - x0, v.body.pos.z - z0); if (dd < cd) { cd = dd; car = v; } }
    const carCam = () => { if (!car) return; const c = car.body.pos, hh = car.body.heading; d.setFreeCam(c.x + Math.cos(hh) * 4.2 + Math.sin(hh) * 2.6, 1.5, c.z + Math.sin(hh) * 4.2 - Math.cos(hh) * 2.6, c.x, 0.7, c.z); };
    carCam(); await run(6, 3); res['b-car'] = shot(); info.carDist = +cd.toFixed(1);
    d.setFreeCam(x0, 3.2, z0, x0 - fz * 9, 4.5, z0 + fx * 9); await run(6, 3); res['c-wall'] = shot();
    // away and back: the boot blocks are streamed out and built again
    d.clearFreeCam();
    for (let k = 1; k <= 14; k++) { d.teleport(x0 + fx * 30 * k, z0 + fz * 30 * k, h0); await run(10); }
    await run(60);
    info.coveredAway = d.proxies.covered.length;
    for (let k = 13; k >= 0; k--) { d.teleport(x0 + fx * 30 * k, z0 + fz * 30 * k, h0); await run(10); }
    try { rw?.ringProps?.settle?.(x0, z0); } catch { /* none */ }
    await run(90);
    street(); await run(6, 3); res['d-back'] = shot();
    d.setHour(22); await run(30);
    street(); await run(6, 3); res['e-night'] = shot();
    carCam(); await run(6, 3); res['f-night-car'] = shot();
    d.clearFreeCam();
    let dropped = 0, texs = 0; const seen = new Set();
    d.scene.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k of ['map', 'normalMap']) { const t = m[k]; if (t && !seen.has(t)) { seen.add(t); texs++; if (t.image && t.image.data === null) dropped++; } } });
    info.covered = d.proxies.covered.length; info.texturesSeen = texs; info.texturesWithoutPixels = dropped;
    info.tris = d.renderer.info.render.triangles; info.calls = d.renderer.info.render.calls; info.cars = d.traffic.vehicles.length; info.peds = d.traffic.peds.length;
    return { res, info };
  });
  for (const [k, v] of Object.entries(shots.res)) writeFileSync(resolve(out, `${k}.jpg`), Buffer.from(v.split(',')[1], 'base64'));
  const rep = { q, keep, errors, ...shots.info };
  writeFileSync(resolve(out, 'info.json'), JSON.stringify(rep));
  console.log(JSON.stringify(rep));
} catch (e) { console.log(JSON.stringify({ fatal: String(e).slice(0, 600) })); code = 1; }
clearTimeout(hard);
await browser.close(); srv.kill(); process.exit(code);
