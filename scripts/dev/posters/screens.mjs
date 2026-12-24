/** SCREENS: photographs screen.html. node screens.mjs <outDir> [--at 0,1] [--title] [--port 4794] */
import { spawn } from 'node:child_process'; import { mkdirSync } from 'node:fs'; import { resolve, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); const { chromium } = require('/opt/node-tools/node_modules/playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..'), arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const out = process.argv[2], port = arg('--port', 4794), title = process.argv.includes('--title'); mkdirSync(out, { recursive: true });
const srv = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' }), base = `http://localhost:${port}`;
for (let i = 0; i < 120; i++) { try { if ((await fetch(`${base}/scripts/dev/posters/screen.html`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const b = await chromium.launch();
try {
  for (const [k, w, h, m] of [['desk', 1600, 900, false], ['phone', 390, 844, true], ['side', 844, 390, true]]) for (const at of arg('--at', '0').split(',')) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: m ? 2 : 1, isMobile: m, hasTouch: m }); await p.addInitScript(() => { window.WebSocket = class { addEventListener() {} close() {} send() {} }; });
    p.on('pageerror', (e) => console.log('error', String(e).slice(0, 200)));
    await p.goto(`${base}/scripts/dev/posters/screen.html?at=${at}${title ? '&title=1' : ''}`); await p.waitForSelector('.po.on', { timeout: 60000 }).catch(() => console.log('no poster', k, at)); await p.waitForTimeout(1200);
    await p.screenshot({ path: `${out}/${title ? 't' : 'l'}-${k}-${at}.jpg`, type: 'jpeg', quality: 88 }); await p.close();
  }
} finally { await b.close(); srv.kill(); }
