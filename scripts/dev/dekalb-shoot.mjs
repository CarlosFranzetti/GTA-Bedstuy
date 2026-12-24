// DEKALB frames: the avenue's shops in the running game (hosted build, real map), day and night, with triangles and draws.
//   scripts/swarm-render.sh node scripts/dev/dekalb-shoot.mjs <outDir> --dist <dist> [--q low] [--port 4531] [--only a,b]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4531)), q = arg('q', 'low'), dist = resolve(arg('dist', 'dist'));
const only = arg('only', '');
// name: camera x y z, look x y z
const VIEWS = {
  bravado: [36, 3.6, -88, 56, 2.6, -71.8],
  bravadoClose: [47, 1.9, -80, 55, 2.2, -71.8],
  dekale: [-30, 3.2, -75, -39, 2.6, -93.1],
  petiski: [-11.5, 2.4, -81, -20, 2.6, -93.1],
  kush: [-6, 2.8, -87, -18, 2.4, -71.8],
  avenue: [-78, 5.5, -81, -10, 2.5, -83],
  avenueEast: [95, 5.5, -84, 190, 2.5, -80],
  pavement: [6, 2.1, -74.2, 45, 2.6, -73],
  east: [190, 4, -76, 205, 2.5, -93],
};
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], stats = {};
try {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' ? r.continue() : r.abort(); });
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space');
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(14); d.teleport(2, -64); d.step(60); d.settle(10); });
  if (a.includes('--probe')) {
    // what stands in front of the corner lot: every mesh whose box reaches into it
    console.log(await page.evaluate(() => {
      const d = window.__gtaDebug;
      d.setFreeCam(-6, 2.8, -87, -18, 2.4, -71.8);
      for (let i = 0; i < 45; i++) d.renderOnce();
      const seen = [];
      d.scene.traverse((o) => {
        if (!o.isMesh || !o.visible || !o.geometry.attributes.position) return;
        const p = o.geometry.attributes.position, e = o.matrixWorld.elements;
        let n = 0;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
          if (X > -30 && X < -15 && Y > 6 && Y < 16 && Z > -73 && Z < -69) n++;
        }
        if (n) seen.push(`${o.name || o.parent?.name}|${o.material?.name}|${n}`);
      });
      return seen.join('\n');
    }));
  }
  const names = a.includes('--probe') ? [] : Object.keys(VIEWS).filter((n) => !only || only.split(',').includes(n));
  let warm = 0;
  for (const hour of [14, 22]) {
    await page.evaluate((hour) => { const d = window.__gtaDebug; d.setHour(hour); d.step(30); }, hour);
    for (const n of names) {
      const v = VIEWS[n];
      // the streamer and landmark layer build a little on every drawn frame: draw until the view is complete
      const frames = warm++ === 0 ? 45 : 4;
      const res = await page.evaluate(({ v, frames }) => {
        const d = window.__gtaDebug;
        d.setFreeCam(...v);
        let r;
        for (let i = 0; i < frames; i++) r = d.renderOnce();
        return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), draws: r.total, triangles: r.triangles };
      }, { v, frames });
      const tag = `${n}-${hour === 14 ? 'day' : 'night'}`;
      writeFileSync(`${out}/${tag}.jpg`, Buffer.from(res.url.split(',')[1], 'base64'));
      stats[tag] = { draws: res.draws, triangles: res.triangles };
      console.log(tag, JSON.stringify(stats[tag]));
    }
  }
} finally {
  console.log(JSON.stringify({ errors }));
  writeFileSync(`${out}/stats.json`, JSON.stringify({ q, stats, errors }, null, 1));
  await browser.close(); srv.kill();
}
