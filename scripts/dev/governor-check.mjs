// SLOWDOWN: does the governor act and does the ?debug=perf text appear in the running game? Needs the main.ts lines applied.
//   scripts/swarm-render.sh node scripts/dev/governor-check.mjs --dist <dist> [--q low] [--seconds 45]
// The loop runs for real with the canvas hidden. On this box (software drawing) frames are long, so the governor must step down;
// that proves the wiring, nothing about a real graphics card.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const port = Number(arg('port', 4493)), dist = resolve(arg('dist', 'dist')), q = arg('q', 'low'), seconds = Number(arg('seconds', 45));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  const errors = [], gov = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.text().startsWith('[governor]')) gov.push(m.text()); });
  await page.goto(`http://localhost:${port}/?q=${q}&map=real&governor=1&debug=perf`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 8 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500);
  await page.keyboard.press('Space');
  const ratio0 = await page.evaluate(() => window.__gtaDebug.renderer.getPixelRatio());
  await page.waitForTimeout(seconds * 1000);
  const out = await page.evaluate(() => {
    const d = window.__gtaDebug;
    d.stopLoop();
    const box = [...document.querySelectorAll('div')].find((e) => e.textContent?.includes('GTA Bed-Stuy performance record') && e.style.position === 'fixed');
    return { ratio: d.renderer.getPixelRatio(), shadowAuto: d.renderer.shadowMap.autoUpdate, text: box ? box.textContent : null };
  });
  console.log(JSON.stringify({ ratioAtStart: ratio0, ratioNow: out.ratio, shadowMapEveryFrame: out.shadowAuto, governorLines: gov, errors }, null, 1));
  console.log(out.text ?? '(no ?debug=perf box found)');
  if (errors.length || !out.text || !gov.length) code = 1;
} catch (e) { console.log(JSON.stringify({ fatal: String(e).slice(0, 500) })); code = 1; }
await browser.close(); srv.kill(); process.exit(code);
