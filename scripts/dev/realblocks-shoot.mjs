// REALBLOCKS3 copy of landmarks-game.mjs: hides every canvas from creation (MutationObserver) so a loaded box does not kill the page; also writes per-site hide/show triangle counts with --cost.
// LANDMARKS: frames from the RUNNING game on ?map=real (hosted build). Canvas hidden, Space pressed, loop stopped, free camera,
// renderOnce, toDataURL (MEMORY.md "Builds and checks").
// Usage (through the render lock): scripts/swarm-render.sh node scripts/landmarks-game.mjs <outDir> --dist <hostedDist> [--ids a,b] [--views street,aerial] [--q low] [--port 4471] [--map]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'landmarks-game'); mkdirSync(out, { recursive: true });
const dist = resolve(arg('--dist', 'dist')); const port = Number(arg('--port', 4471)); const q = arg('--q', 'low');
const ids = arg('--ids', '').split(',').filter(Boolean); const views = arg('--views', 'street,aerial').split(',');
const cams = JSON.parse(arg('--cams', '{}'));
const W = Number(arg('--w', 1024)), H = Number(arg('--h', 576));
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; const report = [];
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true }); });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto(`${base}/?map=real&q=${q}&perf=0`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 420_000 });
  // hide the canvas and stop the loop BEFORE anything else: a visible software-rendered game page uses many gigabytes and is killed
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(500);
  const dismiss = async () => { const b = page.getByRole('button', { name: 'Resume' }); if (await b.isVisible().catch(() => false)) { await b.click(); await page.waitForTimeout(300); } };
  await dismiss();
  await page.evaluate((HOUR) => { const d = window.__gtaDebug; d.setHour(Number(HOUR)); d.step(5); }, arg('--hour', '17.5'));
  const rows = await page.evaluate(() => window.__gtaRealWorld().landmarks.rows.map((r) => ({ id: r.id, kind: r.kind, name: r.name, site: r.site })));
  for (const row of rows) {
    if (ids.length && !ids.includes(row.id)) continue;
    for (const v of views) {
      await dismiss();
      let r;
      try { r = await page.evaluate(({ row, v, cams2, costOn }) => {
        const d = window.__gtaDebug, rw = window.__gtaRealWorld(), s = row.site;
        const front = { x: s.ax + s.fx * s.w / 2, z: s.az + s.fz * s.w / 2 };
        const o = { x: -s.nx, z: -s.nz };
        const c = { x: s.ax + s.fx * s.w / 2 + s.nx * s.d / 2, z: s.az + s.fz * s.w / 2 + s.nz * s.d / 2 };
        const size = Math.hypot(s.w, s.d);
        const big = ['park', 'housing', 'hospital', 'armory', 'playground'].includes(row.kind);
        let p, l;
        const cv = (cams2[row.id] || {});
        if (v === 'street') {
          const dd = cv.dd ?? (big ? 2.5 : row.kind === 'subway' ? 7 : Math.max(13, Math.min(26, s.w * 0.4)));
          const lat = cv.lat ?? (big ? 0.1 : 0.12), tl = cv.tl ?? 0.5;
          p = [front.x + o.x * dd + s.fx * s.w * lat, cv.h ?? 1.7, front.z + o.z * dd + s.fz * s.w * lat];
          l = [s.ax + s.fx * s.w * tl + s.nx * (cv.td ?? s.d * 0.1), cv.ly ?? (big ? 5 : Math.min(12, size * 0.12)), s.az + s.fz * s.w * tl + s.nz * (cv.td ?? s.d * 0.1)];
        } else { const h = Math.min(70, Math.max(34, size * 0.3)); p = [front.x + o.x * (size * 0.22 + 12), h, front.z + o.z * (size * 0.22 + 12)]; l = [c.x, 0, c.z]; } // modest height: the streamers' far range grows with it and a software page is killed beyond a few gigabytes
        // the player stands at the camera's ground point, so the streamers (buildings, landmarks) work around it
        d.teleport(p[0], p[2]); d.step(3);
        d.setFreeCam(p[0], p[1], p[2], l[0], l[1], l[2]);
        rw.streamer.settle(p[0], p[2], p[1]);
        rw.landmarks.settle(p[0], p[2], p[1]);
        d.settle(30);
        let info; for (let i = 0; i < 2; i++) info = d.renderOnce(1, 1 / 60);
        const url = d.renderer.domElement.toDataURL('image/png');
        // per-site cost: render again with this site's own group hidden and subtract
        let cost = null;
        if (costOn) {
          let g = null; d.scene.traverse((o) => { if (o.name === `landmark:${row.id}`) g = o; });
          const wasFar = []; d.scene.traverse((o) => { if (o.name === `landmark-far:${row.id}`) wasFar.push(o); });
          if (g) { let gt = 0; g.traverse((o) => { if (o.isMesh && o.geometry) gt += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); const mv = (o, y) => { o.position.y += y; o.updateMatrixWorld(true); }; mv(g, -5000); for (const f of wasFar) mv(f, -5000); const i2 = d.renderOnce(1, 1 / 60); mv(g, 5000); for (const f of wasFar) mv(f, 5000); cost = { siteTris: Math.round(gt), tris: info.triangles - i2.triangles, calls: info.total - i2.total, trisHidden: i2.triangles, callsHidden: i2.total }; }
        }
        return { url, info, cost, lm: rw.landmarks.stats() };
      }, { row, v, cams2: cams, costOn: a.includes('--cost') }); } catch (e) { console.error('frame failed', row.id, v, String(e).slice(0, 120)); report.push({ id: row.id, view: v, failed: String(e).slice(0, 120) }); writeFileSync(`${out}/report.json`, JSON.stringify({ report, errors }, null, 1)); throw e; }
      writeFileSync(`${out}/${row.id}-${v}.png`, Buffer.from(r.url.split(',')[1], 'base64'));
      report.push({ id: row.id, view: v, tris: r.info.triangles, calls: r.info.total, cost: r.cost, lm: r.lm });
      console.log(`${out}/${row.id}-${v}.png`, r.info.triangles, r.info.total);
    }
  }
  if (a.includes('--map')) {
    await page.evaluate(() => { const d = window.__gtaDebug; d.clearFreeCam(); d.teleport(-300, 150); d.map.open(); });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/map.png` });
    await page.evaluate(() => { const d = window.__gtaDebug; d.map.close(); });
  }
  writeFileSync(`${out}/report.json`, JSON.stringify({ report, errors }, null, 1));
} finally { await browser.close(); preview.kill(); }
if (errors.length) console.error('errors', errors.slice(0, 8));
