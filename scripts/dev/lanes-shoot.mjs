// LANES frames: DeKalb's paint in the running game (hosted build, real map): views by day, night and rain, with triangles and draws.
//   scripts/swarm-render.sh node scripts/dev/lanes-shoot.mjs <outDir> --dist <dist> [--q low] [--vw 1280] [--port 4571] [--only a,b] [--passes day,night,rain] [--count]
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
const port = Number(arg('port', 4571)), q = arg('q', 'low'), dist = resolve(arg('dist', 'dist')), only = arg('only', ''), passes = arg('passes', 'day,night,rain').split(',');
// name: camera x y z, look x y z   (DeKalb runs along x at z about -83, one way west = toward -x)
const VIEWS = {
  west: [10, 3.2, -82.5, -60, 0.5, -82.8],     // from the Throop crossing looking west
  east: [-10, 3.2, -83, 60, 0.5, -82.6],       // from the Throop crossing looking east
  letters: [-211, 4.2, -83.6, -224, 0, -87], // BUS ONLY before Tompkins
  stop: [-22, 2.6, -82, -29, 1.6, -89.5],      // the bus stop past Throop
  cross: [14, 9, -74, -6, 0, -84],             // the junction from above
  long: [230, 6, -81, 40, 0, -83],             // the long view down the avenue
};
const srv = spawn('node', [resolve(dirname(createRequire(import.meta.url).resolve('vite/package.json')), 'bin/vite.js'), 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], stats = {};
try {
  const vw = Number(arg('vw', 1280));
  const page = await (await browser.newContext({ viewport: { width: vw, height: (vw * 9) / 16 } })).newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' ? r.continue() : r.abort(); });
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space');
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(14); d.teleport(2, -66); d.step(60); d.settle(10); });
  const names = Object.keys(VIEWS).filter((n) => !only || only.split(',').includes(n));
  let warm = 0;
  for (const pass of passes) {
    await page.evaluate((pass) => {
      const d = window.__gtaDebug;
      d.setHour(pass === 'day' ? 14 : 22);
      if (pass === 'rain') d.setWeather('rain', true);
      d.step(30);
    }, pass);
    for (const n of names) {
      const res = await page.evaluate(({ v, frames }) => {
        const d = window.__gtaDebug;
        d.setFreeCam(...v);
        d.step(2);
        let r;
        for (let i = 0; i < frames; i++) r = d.renderOnce();
        return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), draws: r.total, triangles: r.triangles };
      }, { v: VIEWS[n], frames: warm++ === 0 ? 24 : 4 });
      const tag = `${n}-${pass}`;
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
