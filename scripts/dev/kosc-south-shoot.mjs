// SCHOOLSIDE: frames from the RUNNING game (?map=real, hosted build) at fixed world cameras, per tier and hour, plus a scripted walk through the
// school yard gate with the real key input. Canvas hidden, loop stopped, renderOnce, toDataURL (MEMORY.md "Builds and checks").
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir
//   scripts/swarm-render.sh node scripts/dev/kosc-south-shoot.mjs <outDir> --dist <dist> [--q low] [--hours 16,21.5] [--ids yard,tower] [--walk] [--cost]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'kosc-south'); mkdirSync(out, { recursive: true });
const dist = resolve(arg('--dist', 'dist')), port = Number(arg('--port', 4483)), q = arg('--q', 'low');
const hours = arg('--hours', '16').split(',').map(Number), ids = arg('--ids', '').split(',').filter(Boolean);
// [x, y, z, look x, look y, look z] in world metres; the landmark whose cost is measured
const CAMS = {
  yard: [93, 2.2, -2.5, 108, 3.5, 30, 'sparrowhawk-school'],
  yardin: [122.6, 2.0, 14, 92, 2.5, 44, 'sparrowhawk-school'],
  yardair: [102, 34, -8, 104, 0, 36, 'sparrowhawk-school'],
  school: [142, 1.9, -5.5, 168, 7, 14, 'sparrowhawk-school'],
  avenue: [100, 2.2, 90, 112, 4, 50, 'sparrowhawk-school'],
  podium: [84.5, 2.2, -4.5, 66, 8, 18, 'tallowmere-tower'],
  tower: [92, 2.4, -7, 62, 20, 36, 'tallowmere-tower'],
  towerback: [74, 2.2, 95, 62, 16, 58, 'tallowmere-tower'],
  corner: [30, 2.0, -5.5, 20, 5.5, 12, 'garnetwick-corner'],
  flats: [46, 2.0, -5.5, 36, 6, 10, 'garnetwick-corner'],
  church: [-4.5, 2.4, 47, 28, 5.5, 55, 'mossbell-church'],
  churchcorner: [-3, 2.4, 80, 26, 6, 54, 'mossbell-church'],
  churchair: [36, 42, -12, 26, 0, 48, 'mossbell-church'],
  modern: [9, 2.2, 2, -16, 7, -18, 'ferrous-court'],
};
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], report = [];
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  await page.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true }); });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${port}/?map=real&q=${q}&perf=0`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 600_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  for (const hour of hours) {
    await page.evaluate((h) => { const d = window.__gtaDebug; d.setHour(h); d.step(5); }, hour);
    for (const [id, cam] of Object.entries(CAMS)) {
      if (ids.length && !ids.includes(id)) continue;
      const r = await page.evaluate(({ cam, cost }) => {
        const d = window.__gtaDebug, rw = window.__gtaRealWorld(), [x, y, z, lx, ly, lz, site] = cam;
        d.teleport(x, z); d.step(3); d.setFreeCam(x, y, z, lx, ly, lz);
        rw.streamer.settle(x, z, y); rw.landmarks.settle(x, z, y); d.settle(30);
        let info; for (let i = 0; i < 2; i++) info = d.renderOnce(1, 1 / 60);
        const url = d.renderer.domElement.toDataURL('image/jpeg', 0.92);
        let c = null;
        if (cost) {
          const g = rw.landmarks.nearOf(site); let t = 0, n = 0;
          g.traverse((o) => { if (o.isMesh) { n++; t += o.geometry.attributes.position.count / 3; } });
          g.position.y -= 5000; g.updateMatrixWorld(true); const i2 = d.renderOnce(1, 1 / 60); g.position.y += 5000; g.updateMatrixWorld(true);
          c = { site, siteTris: t, siteMeshes: n, dTris: info.triangles - i2.triangles, dDraws: info.total - i2.total };
        }
        return { url, tris: info.triangles, draws: info.total, cost: c };
      }, { cam, cost: a.includes('--cost') });
      const f = `${out}/${q}-${hour}-${id}.jpg`;
      writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64')); delete r.url;
      report.push({ id, hour, q, ...r }); console.log(f, r.tris, r.draws, JSON.stringify(r.cost));
    }
  }
  if (a.includes('--walk')) {
    // street -> open gate -> round the island -> avenue gate, by real key input, steering the camera at each waypoint
    const pts = [[122, 14], [116, 34], [104, 36], [96, 62], [96.1, 76], [96, 62], [104, 36], [116, 34], [122, 14], [122, 6]], w = [];
    await page.evaluate(() => { const d = window.__gtaDebug, rw = window.__gtaRealWorld(); d.setFreeCam(122, 30, 30, 110, 0, 36); d.teleport(122.1, 6, Math.PI); rw.landmarks.settle(122, 6, 0); d.step(30); });
    await page.keyboard.down('KeyW');
    for (const [x, z] of pts) {
      let r; // short bursts, so the page can breathe between them
      for (let b = 0; b < 30; b++) {
        r = await page.evaluate(({ x, z }) => { const d = window.__gtaDebug, p = d.player.body.pos; let n = 0; while (n < 50 && Math.hypot(p.x - x, p.z - z) > 1) { d.cam.yaw = Math.atan2(-(x - p.x), -(z - p.z)); d.step(1); n++; } return { left: Math.hypot(p.x - x, p.z - z), at: [+p.x.toFixed(1), +p.z.toFixed(1)], ped: d.traffic.peds?.length }; }, { x, z });
        if (r.left <= 1) { r.steps = b * 50; break; }
      }
      w.push({ to: [x, z], ...r, left: +r.left.toFixed(2) });
    }
    await page.keyboard.up('KeyW');
    report.push({ walk: w }); console.log('walk', JSON.stringify(w));
  }
} finally { writeFileSync(`${out}/report-${q}.json`, JSON.stringify({ report, errors }, null, 1)); await browser.close(); preview.kill(); }
console.log('errors', errors.length, errors.slice(0, 5));
