// LOADART2 (from the SCREENS seat's tool): renders poster figures as passes. SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/loadart2/figures.mjs <outDir> [--only a,b] [--port 4797] [--scale 1]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = resolve(HERE, '../../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]), port = Number(arg('port', 4797)), only = arg('only', ''), scale = Number(arg('scale', 1)); mkdirSync(out, { recursive: true });
let list = JSON.parse(readFileSync(resolve(arg('list', `${HERE}/figures.json`)), 'utf8')); if (only) list = list.filter((c) => only.split(',').includes(c.name));
const dev = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 480 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); }); page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.addInitScript(() => { window.WebSocket = class { addEventListener() {} close() {} send() {} }; }); // no hot reload while other lanes edit
  for (let t = 0; t < 3; t++) { try { await page.goto(`http://localhost:${port}/scripts/dev/loadart2/figure.html`, { waitUntil: 'load', timeout: 180000 }); await page.waitForFunction(() => window.__ready, null, { timeout: 180000 }); break; } catch (e) { if (t === 2) throw e; } }
  for (const c of list) {
    const cfg = { ...c, w: Math.round((c.w ?? 2000) * scale), h: Math.round((c.h ?? 2600) * scale) };
    const r = await page.evaluate((x) => window.renderFigure(x), cfg);
    for (const k of ['beauty', 'color', 'lit', 'normal', 'id']) writeFileSync(`${out}/${c.name}.${k}.png`, Buffer.from(r[k].split(',')[1], 'base64'));
    console.log(c.name, 'head', r.head.map(Math.round).join(','));
  }
} finally { await browser.close(); dev.kill(); }
if (errors.length) console.error('errors', errors.slice(0, 6));
