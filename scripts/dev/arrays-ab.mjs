// ARRAYS: do 16-bit normals on the shadow and AO cell proxies move a pixel? ONE page, opened with ?keepcpu=proxynormals (Float32
// normals), game paused, camera fixed: a first pass of the three views that is thrown away, then pictures A1 and A2 (nothing changed between them: the frame-to-frame noise), then every cell
// proxy's normals are packed in place exactly as AoProxy.concatChunks packs them, and pictures B1 and B2. Three views (street by
// day, a house front, the street at night). Prints, per view, the pixels that differ and the largest difference, A1:A2 against A2:B1.
//   scripts/swarm-render.sh node scripts/dev/arrays-ab.mjs <outDir> --dist <dist> [--q medium] [--map real] [--port 4556]
// Software drawing: looks only.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4556)), dist = resolve(arg('dist', 'dist')), q = arg('q', 'medium'), map = arg('map', 'real');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hard = setTimeout(() => { console.log('{"fatal":"timed out"}'); srv.kill(); process.exit(2); }, 20 * 60_000);
let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=${map}&keepcpu=proxynormals`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500); await page.keyboard.press('Space'); await page.waitForTimeout(1000);
  const r = await page.evaluate(async () => {
    const d = window.__gtaDebug; d.stopLoop(); try { d.tutorial?.skip?.(); } catch { /* none */ } d.setHour(15);
    for (let i = 0; i < 30; i++) { d.step(2); d.renderOnce(1, 1 / 60); if (d.peopleForge?.enabled) d.peopleForge.step(8); if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0)); }
    d.setPaused?.(true);
    const p = d.player.body.pos, h = d.player.body.heading, fx = Math.sin(h), fz = -Math.cos(h);
    const views = { street: () => { d.setHour(15); d.setFreeCam(p.x - fx * 6, 2.2, p.z - fz * 6, p.x + fx * 40, 1.2, p.z + fz * 40); }, wall: () => { d.setHour(15); d.setFreeCam(p.x, 3.2, p.z, p.x - fz * 9, 4.5, p.z + fx * 9); }, night: () => { d.setHour(22); d.setFreeCam(p.x - fx * 6, 2.2, p.z - fz * 6, p.x + fx * 40, 1.2, p.z + fz * 40); } };
    const shot = () => { d.renderOnce(1, 1 / 60); return d.renderer.domElement.toDataURL('image/png'); };
    const out = {}, meta = { cells: 0, packed: 0, floatBytes: 0, intBytes: 0 };
    const take = (tag) => { for (const k in views) { views[k](); d.renderOnce(1, 1 / 60); d.renderOnce(1, 1 / 60); out[`${k}-${tag}1`] = shot(); out[`${k}-${tag}2`] = shot(); } };
    take('P'); // a first pass that is not compared: the passes after it all start from the night view, as each other
    take('A');
    const seen = new Set();
    d.proxies.shadowGroup.traverse((o) => {
      const g = o.geometry; if (!g || seen.has(g) || !/^shadow:/.test(o.name)) return; seen.add(g); meta.cells++;
      const n = g.getAttribute('normal'); if (!n || !(n.array instanceof Float32Array)) return;
      const src = n.array, dst = new Int16Array(src.length);
      for (let i = 0; i < src.length; i++) dst[i] = Math.round(Math.max(-1, Math.min(1, src[i])) * 32767);
      meta.floatBytes += src.byteLength; meta.intBytes += dst.byteLength; meta.packed++;
      const A = n.constructor; g.deleteAttribute('normal'); g.setAttribute('normal', new A(dst, 3, true));
    });
    take('B');
    return { out, meta, ao: d.proxies.aoActive, aoCells: d.proxies.aoCellsDrawn, shadowCells: d.proxies.shadowCellsDrawn };
  });
  const sharp = (await import('sharp')).default;
  const cmp = async (x, y) => { const A = await sharp(Buffer.from(r.out[x].split(',')[1], 'base64')).raw().toBuffer(), B = await sharp(Buffer.from(r.out[y].split(',')[1], 'base64')).raw().toBuffer(); let n = 0, worst = 0, over2 = 0; for (let i = 0; i < A.length; i++) { const dd = Math.abs(A[i] - B[i]); if (dd) n++; if (dd > 2) over2++; if (dd > worst) worst = dd; } return { channelsDiffering: n, over2, worst, of: A.length }; };
  const rep = { q, map, meta: r.meta, aoActive: r.ao, aoCellsDrawn: r.aoCells, shadowCellsDrawn: r.shadowCells, errors: errors.slice(0, 6), views: {} };
  for (const k of ['street', 'wall', 'night']) { rep.views[k] = { noise_A1_A2: await cmp(`${k}-A1`, `${k}-A2`), change_A2_B1: await cmp(`${k}-A2`, `${k}-B1`), noise_B1_B2: await cmp(`${k}-B1`, `${k}-B2`) }; for (const t of ['A2', 'B1']) writeFileSync(resolve(out, `${k}-${t}.png`), Buffer.from(r.out[`${k}-${t}`].split(',')[1], 'base64')); }
  writeFileSync(resolve(out, 'info.json'), JSON.stringify(rep));
  console.log(JSON.stringify(rep, null, 1));
} catch (e) { console.log(JSON.stringify({ fatal: String(e).slice(0, 600) })); code = 1; }
clearTimeout(hard);
await browser.close(); srv.kill(); process.exit(code);
