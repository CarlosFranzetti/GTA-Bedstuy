// SPEED: draws and triangles of fixed views on ?map=real, split by system (scene and shadow passes), plus one picture per view.
//   scripts/swarm-render.sh node scripts/dev/speed-views.mjs <outDir> --dist <hosted dist> [--q low] [--port 4561] [--only a,b]
// Counts only, never timings. The canvas is hidden and the loop stopped. Traffic and people differ a little from run to run.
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
const port = Number(arg('port', 4561)), q = arg('q', 'low'), dist = resolve(arg('dist', 'dist')), only = arg('only', '');
// camera x y z, look x y z; null = the game's own start view
const VIEWS = {
  start: null,
  koscHero: [52, 2.4, 5.5, 80, 4.6, -8],
  koscYard: [62, 2.1, -4.5, 92, 4.2, 11],
  koscMG: [150, 3.4, 4, 40, 3, 0],
  dekalbAve: [-78, 5.5, -81, -10, 2.5, -83],
  dekalbShops: [36, 3.6, -88, 56, 2.6, -71.8],
  farAve: [-260, 6, -83, 0, 3, -83],
  throop: [-3.5, 2.6, 24, 9, 4.6, 62],
};
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const launch = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let browser = await launch();
const errors = [], stats = {};
// a page killed for memory (other seats render too) is booted again for the views still missing
const wanted = Object.keys(VIEWS).filter((n) => !only || only.split(',').includes(n));
async function pass() {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(600);
  await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(17.5); d.step(60); d.settle(10); });
  for (const name of wanted.filter((n) => !stats[n])) {
    const v = VIEWS[name];
    const res = await page.evaluate(({ v }) => {
      const d = window.__gtaDebug, rw = window.__gtaRealWorld();
      if (v) {
        d.teleport(v[0], v[2]); d.step(40); d.setFreeCam(...v);
        rw.streamer.settle(v[0], v[2], v[1]); rw.landmarks.settle(v[0], v[2], v[1]); d.settle(30);
      }
      let r; for (let i = 0; i < 24; i++) r = d.renderOnce(1, 1 / 60);
      let info; const b = window.__gtaTriBreakdown(d.scene, () => { info = d.renderOnce(1, 1 / 60); });
      const groups = {};
      for (const e of b.all) {
        const s = e.name.split('/').filter(Boolean);
        const k = `${e.pass} ${s.slice(0, -1).join('/')}/${s.at(-1)?.replace(/[-:]?\d+([,_]\d+)*$/, '')}`;
        const g = (groups[k] ??= [0, 0]); g[0] += e.draws; g[1] += e.tris;
      }
      const url = d.renderer.domElement.toDataURL('image/jpeg', 0.9);
      if (v) d.clearFreeCam();
      return { url, draws: info.total, triangles: info.triangles, scene: b.scene, shadow: b.shadow, sceneDraws: b.sceneDraws, shadowDraws: b.shadowDraws,
        groups: Object.entries(groups).sort((x, y) => y[1][0] - x[1][0]) };
    }, { v });
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(res.url.split(',')[1], 'base64'));
    delete res.url; stats[name] = res;
    console.log(name, 'draws', res.draws, 'tris', res.triangles, '| scene', res.sceneDraws, 'shadow', res.shadowDraws);
    writeFileSync(`${out}/stats.json`, JSON.stringify({ stats, errors }, null, 1));
  }
  await page.context().close();
}
try {
  for (let t = 0; t < 5 && wanted.some((n) => !stats[n]); t++) await pass().catch(async (e) => { console.error(String(e).slice(0, 120)); await browser.close().catch(() => {}); browser = await launch(); });
} finally { await browser.close(); srv.kill(); }
if (errors.length) console.error(errors.slice(0, 8));
