// PHOTOTEX2: the peeling church from the street, people hidden. One page.
//   VITE_HOSTED=1 npx vite build --outDir <dist>
//   scripts/swarm-render.sh node scripts/dev/phototex/church.mjs <dist> <outDir> [--port 4691]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const req = createRequire(import.meta.url), { chromium } = req('playwright');
const [dist, out] = process.argv.slice(2).map((p) => resolve(p)), port = Number(process.argv.includes('--port') ? process.argv[process.argv.indexOf('--port') + 1] : 4691);
mkdirSync(out, { recursive: true });
const ROOT = resolve(new URL('../../..', import.meta.url).pathname);
const VIEWS = { front: [-514.75, 5.5, 483, -514.75, 8.2, 507], angle: [-537, 4, 491, -512, 7, 508], close: [-528, 3.4, 495, -524, 4.6, 507] };
const srv = spawn('node', [resolve(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
for (let i = 0; i < 160; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=low&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); if (d.cutscene?.active) d.cutscene.abort(); d.setHour(13); d.teleport(-514, 486); d.step(60); d.settle(10); });
  let first = true;
  for (const [n, v] of Object.entries(VIEWS)) {
    const r = await page.evaluate(async ({ v, frames }) => {
      const d = window.__gtaDebug; d.setFreeCam(...v);
      const breathe = () => new Promise((q) => setTimeout(q, 60));
      let info;
      for (let i = 0; i < frames; i++) { d.scene.traverse((o) => { if (o.isSkinnedMesh) o.visible = false; }); info = d.renderOnce(); await breathe(); }
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), draws: info.total, tris: info.triangles };
    }, { v, frames: first ? 30 : 6 });
    first = false;
    writeFileSync(`${out}/${n}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(n, 'triangles', r.tris, 'draws', r.draws);
  }
  console.log('page errors', errors.length, errors.join(' | '));
} finally { await browser.close(); srv.kill(); }
