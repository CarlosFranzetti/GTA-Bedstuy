// WALLS2: finds the street walls that carry most brownstone, limestone and painted brick (facade sheet layers 2, 3, 1) near the start of the
// real map, and photographs them from the RUNNING game (hosted build, canvas hidden, loop stopped). First run writes shots.json; later runs reuse it.
// Usage: scripts/swarm-render.sh node scripts/dev/walls-shoot.mjs <outDir> --dist <hostedDist> [--shots <shots.json>] [--q medium] [--port 4491]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('--port', 4491)); const shotsFile = arg('--shots', `${out}/shots.json`);
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', resolve(arg('--dist', 'dist')), '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 576 } });
  await page.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true }); });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto(`${base}/?map=real&q=${arg('--q', 'medium')}&perf=0`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 420_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(13); d.step(5); });
  let shots;
  if (existsSync(shotsFile)) shots = JSON.parse(readFileSync(shotsFile, 'utf8'));
  else {
    shots = await page.evaluate(([spots, layers]) => {
      const d = window.__gtaDebug, rw = window.__gtaRealWorld(), cells = new Map();
      for (const [px, pz] of spots) {
        rw.streamer.settle(px, pz, 2); d.scene.updateMatrixWorld(true);
        d.scene.traverse((o) => {
          const g = o.geometry; if (!o.isMesh || !g?.attributes?.aLayer || !/brickSheet/.test(o.name + (o.material?.name ?? ''))) return;
          const P = g.attributes.position, L = g.attributes.aLayer, I = g.index, n = I ? I.count : P.count, E = o.matrixWorld.elements;
          const v = (k) => { const i = I ? I.getX(k) : k, x = P.getX(i), y = P.getY(i), z = P.getZ(i); return [E[0] * x + E[4] * y + E[8] * z + E[12], E[1] * x + E[5] * y + E[9] * z + E[13], E[2] * x + E[6] * y + E[10] * z + E[14]]; };
          for (let k = 0; k < n; k += 3) {
            const lay = Math.round(L.getX(I ? I.getX(k) : k)); if (lay < 1 || lay > 3) continue;
            // painted brick: only plain brick walls (wall kind 0); siding, panels and render draw their own face
            const st = g.attributes.aStyle; if (lay === 1 && st && st.getX(I ? I.getX(k) : k) * (st.normalized ? 255 : 1) >= 22) continue;
            const A = v(k), B = v(k + 1), C = v(k + 2), c = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3];
            if (Math.hypot(c[0] - px, c[2] - pz) > 110 || c[1] > 9) continue;
            const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
            const N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = Math.hypot(...N) || 1;
            if (Math.abs(N[1] / m) > 0.2) continue;
            const dir = Math.round(Math.atan2(N[2], N[0]) / (Math.PI / 8)), key = `${lay}|${Math.round(c[0] / 7)}|${Math.round(c[2] / 7)}|${dir}`;
            const q = cells.get(key) ?? { lay, area: 0, x: 0, z: 0, nx: 0, nz: 0, tri: 0 };
            q.area += m / 2; q.x += c[0] * m / 2; q.z += c[2] * m / 2; q.nx += N[0] / 2; q.nz += N[2] / 2; q.tri++; cells.set(key, q);
          }
        });
      }
      const res = [];
      for (const lay of layers) {
        // street fronts are cut by windows into many triangles: that tells them from blank party walls
        const best = [...cells.values()].filter((q) => q.lay === lay && q.tri > 25).sort((p, q) => q.area - p.area).slice(0, 2);
        best.forEach((q, i) => { const x = q.x / q.area, z = q.z / q.area, m = Math.hypot(q.nx, q.nz); const nx = q.nx / m, nz = q.nz / m;
          res.push([`L${lay}-${i}`, x + nx * 10 - nz * 5, 2.6, z + nz * 10 + nx * 5, x, 4, z, q.area, q.tri]);
          if (i === 0) res.push([`L${lay}-close`, x + nx * 3.6 - nz * 1.5, 1.8, z + nz * 3.6 + nx * 1.5, x, 2.4, z, q.area, q.tri]); });
      }
      return res;
    }, [JSON.parse(arg('--spots', '[[20,0],[110,-90],[-110,-240],[-52,-79],[200,60]]')), JSON.parse(arg('--layers', '[2,3,1]'))]);
    writeFileSync(shotsFile, JSON.stringify(shots));
  }
  for (const [name, px, py, pz, lx, ly, lz, area, tri] of shots) {
    const r = await page.evaluate(({ px, py, pz, lx, ly, lz }) => {
      const d = window.__gtaDebug, rw = window.__gtaRealWorld();
      d.teleport(px, pz); d.step(2); d.setFreeCam(px, py, pz, lx, ly, lz);
      rw.streamer.settle(px, pz, py); rw.landmarks.settle(px, pz, py); d.settle(20);
      for (const e of [...d.traffic.vehicles, ...d.traffic.peds]) if (e.object3D) e.object3D.visible = false;
      // the shot tool stands the player where the camera is: his own head then hangs in the lens as a flat black oval (BUGS26)
      const me = d.player.object3D, inLens = me.visible && Math.hypot(me.position.x - px, me.position.z - pz) < 2; if (inLens) me.visible = false;
      let info; for (let i = 0; i < 2; i++) info = d.renderOnce(1, 1 / 60); if (inLens) me.visible = true;
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.92), info };
    }, { px, py, pz, lx, ly, lz });
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(name, r.info.triangles, r.info.total, area ?? '', tri ?? '');
  }
} finally { await browser.close(); preview.kill(); }
if (errors.length) console.error('errors', errors.slice(0, 8));
