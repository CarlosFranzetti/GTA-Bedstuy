// WAIST: runs scripts/dev/waist-sheet.html headless: node scripts/dev/waist-sheet.mjs <outDir> <name> ["query"]   (writes <name>.json and, with crops=, <name>.png)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [outDir = 'waist', name = 'run', query = '', port = '4583'] = process.argv.slice(2);
const out = resolve(outDir); mkdirSync(out, { recursive: true });
const dev = spawn('node', ['node_modules/vite/bin/vite.js', '--port', port, '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
try {
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  let r = null;
  for (let attempt = 0; attempt < 3 && !r; attempt++) {
    try {
      await page.goto(`http://localhost:${port}/scripts/dev/waist-sheet.html?${query}`, { waitUntil: 'load', timeout: 120000 });
      await page.waitForFunction(() => window.__ready, null, { timeout: 480000 });
      r = await page.evaluate(() => window.__ready);
    } catch (e) { if (attempt === 2) throw e; await new Promise((q) => setTimeout(q, 3000)); }
  }
  writeFileSync(`${out}/${name}.json`, JSON.stringify(r.people));
  for (const p of r.people.filter((x) => x.nans?.length)) console.log('NaN', p.i, p.sex, p.top, p.hat, JSON.stringify(p.hair), p.nans.join('; '));
  if (r.sheet) writeFileSync(`${out}/${name}.png`, Buffer.from(r.sheet.split(',')[1], 'base64'));
  const bad = r.people.filter((p) => p.holes > 0), sum = (k) => r.people.reduce((a, p) => a + (p.by[k] ?? 0), 0);
  console.log(`people ${r.people.length}, with holes ${bad.length}, people with a frame >=10 px ${r.people.filter((p) => p.worst >= 10).length}, hole px walk ${sum('walk')}, run ${sum('run')}, frames ${r.people.reduce((a, p) => a + p.frames, 0)}`);
  console.log([...r.people].sort((a, b) => b.holes - a.holes).slice(0, 14).map((p) => `${p.i} ${p.sex} ${p.top}${p.long ? '(long)' : ''}/${p.bottom} ${p.holes} worst ${p.worst}`).join('\n'));
} finally { await browser.close(); dev.kill(); }
if (errors.length) console.error('errors', errors.slice(0, 6));
