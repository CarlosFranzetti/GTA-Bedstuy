// TREES3: the Kosciuszko block's trees from fixed cameras on the real map, with triangles, draws and trees counted per street.
//   scripts/swarm-render.sh node scripts/dev/trees-shoot.mjs <outDir> --dist <hosted dist> [--tier low|medium|high] [--port 4671] [--views hero,yard,street,throop,plane]
// Software rendering, canvas hidden, loop stopped: looks and counts only.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'trees-out'); mkdirSync(out, { recursive: true });
const tier = arg('tier', 'medium'), port = Number(arg('port', 4671)), dist = resolve(arg('dist', 'dist'));
const VIEWS = {
  hero: { cam: [52, 2.4, 5.5], look: [80, 4.6, -8] },
  yard: { cam: [62, 2.1, -4.5], look: [92, 4.2, 11] },
  street: { cam: [14, 3.6, 0.6], look: [90, 3.4, -0.4] },
  throop: { cam: [-3.5, 2.6, 24], look: [9, 4.6, 62] },
  plane: { cam: [-146, 2.2, 3.5], look: [-159.5, 4.6, -5] },
};
const names = arg('views', Object.keys(VIEWS).join(',')).split(',');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const report = { tier, views: {}, errors: [] };
try {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => report.errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' || /THREE\.WebGLProgram/.test(m.text())) report.errors.push(m.text().slice(0, 400)); });
  await page.goto(`http://localhost:${port}/?perf=0&q=${tier}&map=real`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2500); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); try { d.tutorial?.skip?.(); } catch { /* none */ } d.setHour(14); d.setWeather('dry', true); d.teleport(60, 3); d.step(90); d.settle(30); });
  for (let i = 0; i < 8; i++) { await page.evaluate(() => window.__gtaDebug.step(2)); await page.waitForTimeout(400); }
  await page.evaluate(() => { const d = window.__gtaDebug, s = d.scene.getObjectByName('buildings-stream')?.userData.streamer; s?.settle(60, 0); d.step(2); });
  for (const vn of names) {
    const v = VIEWS[vn];
    const res = await page.evaluate((v) => {
      const d = window.__gtaDebug; d.setHour(14); d.setWeather('dry', true); d.setFreeCam(...v.cam, ...v.look); d.renderOnce(1, 8); d.renderOnce(1, 8);
      const info = d.renderer.info; const auto = info.autoReset; info.autoReset = false; info.reset(); d.renderOnce(1, 0.0001);
      const r = { url: d.renderer.domElement.toDataURL('image/jpeg', 0.92), triangles: info.render.triangles, draws: info.render.calls };
      // the trees' own share: the same frame with their materials hidden
      const mats = new Set(); d.scene.traverse((o) => { if (/^furniture:tree/.test(o.name) && o.material) mats.add(o.material); });
      for (const m of mats) m.visible = false;
      info.reset(); d.renderOnce(1, 0.0001); r.treeTriangles = r.triangles - info.render.triangles; r.treeDraws = r.draws - info.render.calls;
      for (const m of mats) m.visible = true;
      info.autoReset = auto; return r;
    }, v);
    writeFileSync(`${out}/${vn}.jpg`, Buffer.from(res.url.split(',')[1], 'base64'));
    report.views[vn] = { triangles: res.triangles, draws: res.draws, treeTriangles: res.treeTriangles, treeDraws: res.treeDraws };
    console.error('saved', vn, res.triangles, res.draws);
  }
  report.trees = await page.evaluate(() => {
    const S = { 'Kosciuszko Tompkins-Throop': [-236, -6, -12, 12], 'Kosciuszko Throop-Garvey': [6, 236, -12, 12], 'Kosciuszko Garvey-Lewis': [248, 485, -12, 12], 'Throop DeKalb-Kosciuszko': [-13, 13, -82, -6], 'Throop Kosciuszko-Lafayette': [-13, 13, 6, 82] };
    const pts = [];
    window.__gtaDebug.scene.traverse((o) => { if (o.name === 'furniture:treeTrunk' && o.isInstancedMesh) { const e = o.instanceMatrix.array; const n = o.instanceMatrix.count; for (let i = 0; i < n; i++) if (e[i * 16 + 15] === 1) pts.push(`${e[i * 16 + 12].toFixed(1)},${e[i * 16 + 14].toFixed(1)}`); } });
    const all = [...new Set(pts)].map((s) => s.split(',').map(Number));
    return { total: all.length, streets: Object.fromEntries(Object.entries(S).map(([k, [x0, x1, z0, z1]]) => [k, all.filter(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1).length])) };
  });
} catch (e) { report.errors.push('script: ' + String(e).slice(0, 300)); }
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report));
await browser.close(); srv.kill(); process.exit(report.errors.length ? 1 : 0);
