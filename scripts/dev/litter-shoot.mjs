// TRASH frames: the street litter in the running game (hosted build, real map), with triangles and draw calls with it and without.
//   scripts/swarm-render.sh node scripts/dev/litter-shoot.mjs <outDir> --dist <dist> [--q medium] [--port 4536] [--only a,b] [--width 1280] [--faces]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4536)), q = arg('q', 'medium'), dist = resolve(arg('dist', 'dist')), W = Number(arg('width', 1280));
const only = arg('only', '');
// name: camera x y z, look x y z, player x z, hour (day 0, a Monday)
const VIEWS = existsSync(arg('views', '')) ? JSON.parse(readFileSync(arg('views', ''), 'utf8')) : {};
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], stats = {};
try {
  const page = await (await browser.newContext({ viewport: { width: W, height: Math.round(W * 9 / 16) } })).newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' ? r.continue() : r.abort(); });
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  console.log('booted', new Date().toISOString());
  await page.keyboard.press('Space');
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(14); d.step(30); d.settle(10); });
  if (a.includes('--faces')) {
    console.log(await page.evaluate(() => {
      const rw = window.__gtaRealWorld();
      const rows = [];
      for (const l of rw.lots) if (l.poi) rows.push(`poi ${l.poi.archetype} ${l.poi.sign} @ ${((l.frontA.x + l.frontB.x) / 2).toFixed(0)},${((l.frontA.z + l.frontB.z) / 2).toFixed(0)} out ${l.outward.x.toFixed(2)},${l.outward.z.toFixed(2)} face ${l.block}:${l.face}`);
      for (const l of rw.lots) if (l.type === 'vacant' && Math.hypot(l.frontA.x, l.frontA.z) < 250) rows.push(`vacant @ ${l.frontA.x.toFixed(0)},${l.frontA.z.toFixed(0)} w ${l.width.toFixed(0)}`);
      return `spawn ${rw.spawn.x.toFixed(1)},${rw.spawn.z.toFixed(1)}\n` + rows.join('\n');
    }));
  }
  for (const [n, v] of Object.entries(VIEWS)) {
    if (only && !only.split(',').includes(n)) continue;
    const res = await page.evaluate((v) => {
      const d = window.__gtaDebug;
      d.setHour(v.hour ?? 14);
      d.teleport(v.player[0], v.player[1]);
      d.step(90); d.settle(12);
      d.setFreeCam(...v.cam);
      for (let i = 0; i < 45; i++) d.renderOnce();
      let r = d.renderOnce();
      const url = d.renderer.domElement.toDataURL('image/jpeg', 0.9);
      const m = d.scene.getObjectByName('props:litter');
      let off = null, before = null, litter = null;
      if (m) {
        litter = m.geometry.drawRange.count / 3;
        m.visible = false;
        off = d.renderOnce();
        before = d.renderer.domElement.toDataURL('image/jpeg', 0.9);
        m.visible = true;
        r = d.renderOnce();
      }
      const pick = (x) => x && ({ total: x.total, scene: x.scene, shadow: x.shadow, gbuffer: x.gbuffer, triangles: x.triangles, sceneTris: x.sceneTris, shadowTris: x.shadowTris, gbufferTris: x.gbufferTris });
      return { url, before, litter, on: pick(r), off: pick(off) };
    }, v);
    writeFileSync(`${out}/${n}.jpg`, Buffer.from(res.url.split(',')[1], 'base64'));
    if (res.before) writeFileSync(`${out}/${n}-before.jpg`, Buffer.from(res.before.split(',')[1], 'base64'));
    stats[n] = { litterTris: res.litter, on: res.on, off: res.off };
    console.log(n, JSON.stringify(stats[n]));
  }
} finally {
  console.log(JSON.stringify({ errors }));
  writeFileSync(`${out}/stats.json`, JSON.stringify({ q, stats, errors }, null, 1));
  await browser.close(); srv.kill();
}
