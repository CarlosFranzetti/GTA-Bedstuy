// WEAR2: node scripts/dev/wear2-cars.mjs <out.jpg>; run with SWARM_SMALL=1 scripts/swarm-render.sh. Shoots scripts/dev/wear2-cars.html.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'cars.jpg', page_ = 'wear2-cars.html', port = '4479'] = process.argv.slice(2);
const dev = spawn('node', ['node_modules/vite/bin/vite.js', '--port', port, '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 520, height: 250 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/scripts/dev/${page_}`, { waitUntil: 'load', timeout: 300000 });
  await page.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  writeFileSync(resolve(out), Buffer.from((await page.evaluate(() => window.__ready)).split(',')[1], 'base64'));
} finally { await browser.close(); dev.kill(); }
if (errors.length) console.error('errors', errors.slice(0, 6));
