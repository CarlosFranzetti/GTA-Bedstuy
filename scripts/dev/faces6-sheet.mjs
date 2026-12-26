// FACES6: node scripts/dev/faces6-sheet.mjs <outDir> name=query [name=query ...]   (a dev server, one page per sheet)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [outDir, ...views] = process.argv.slice(2);
const out = resolve(outDir); mkdirSync(out, { recursive: true });
const port = 4516;
const dev = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  for (const v of views) {
    const k = v.indexOf('='), name = v.slice(0, k), query = v.slice(k + 1);
    let r = null;
    for (let attempt = 0; attempt < 3 && !r; attempt++) {
      try {
        await page.goto(`http://localhost:${port}/scripts/dev/faces6-sheet.html?${query}`, { waitUntil: 'load', timeout: 120000 });
        await page.waitForFunction(() => window.__ready, null, { timeout: 120000 });
        r = await page.evaluate(() => ({ info: window.__ready, data: document.querySelector('canvas').toDataURL('image/png') }));
      } catch (e) { if (attempt === 2) throw e; }
    }
    writeFileSync(`${out}/${name}.png`, Buffer.from(r.data.split(',')[1], 'base64'));
    console.log(name, r.info.W + 'x' + r.info.H, 'bake', r.info.bake, 'no eye patch', r.info.eyeMissed, 'median build ms', [...r.info.paint].sort((a, b) => a - b)[r.info.paint.length >> 1].toFixed(0), views.indexOf(v) === 0 ? r.info.desc.join(' ') : '');
  }
} finally { await browser.close(); dev.kill(); }
if (errors.length) console.error('errors', errors.slice(0, 60));
