// HUNTCARS: downloaded open-licence candidates beside our cars. node scripts/dev/huntcars-sheet.mjs <out.jpg> --dl <folder of <key>/<key>.glb> [--flip key,key]
// Run through the queue: SWARM_SMALL=1 scripts/swarm-render.sh ...
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2); let port = 4481, flip = '', dl = ''; const rest = [];
for (let i = 0; i < a.length; i++) { if (a[i] === '--port') port = Number(a[++i]); else if (a[i] === '--flip') flip = a[++i]; else if (a[i] === '--dl') dl = a[++i]; else rest.push(a[i]); }
const out = resolve(rest[0] ?? 'hunt-cars.jpg'); mkdirSync(dirname(out), { recursive: true });
const dev = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 420, height: 250 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.route('**/__hunt/*', (r) => { const k = r.request().url().split('/').pop().replace('.glb', ''); return r.fulfill({ path: resolve(dl, k, k + '.glb'), contentType: 'model/gltf-binary' }); });
  await page.goto(`http://localhost:${port}/scripts/dev/huntcars-sheet.html?flip=${flip}`, { waitUntil: 'load', timeout: 300000 });
  await page.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const r = await page.evaluate(() => window.__ready);
  writeFileSync(out, Buffer.from(r.data.split(',')[1], 'base64'));
  for (const f of r.info) console.log(JSON.stringify(f));
  console.log('wrote', out);
} finally { await browser.close(); dev.kill(); }
if (errors.length) console.error('errors', errors.slice(0, 6));
