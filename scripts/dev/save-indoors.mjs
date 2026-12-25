// Does a save made inside a room come back on the street, at that room's door, with what was earned in there? Plays the RUNNING hosted build:
// F at the school's door, money added, the page reloaded while still inside. Canvas hidden, loop stopped, no pictures (MEMORY.md).
// Usage: scripts/swarm-render.sh node scripts/dev/save-indoors.mjs --dist <hostedDist> [--port 4493]     (exit 1 when the save is not right)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const dist = resolve(arg('--dist', 'dist')), port = Number(arg('--port', 4493)), base = `http://localhost:${port}`;
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let ok = false;
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await page.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true }); });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  const boot = async () => {
    await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 420_000 });
    await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  };
  const state = () => page.evaluate(() => { const d = window.__gtaDebug, p = d.player.body.pos; return { room: d.interiors.current, x: +p.x.toFixed(1), z: +p.z.toFixed(1), cash: d.inventory.cash }; });
  await page.goto(`${base}/?map=real&q=low&perf=0`, { waitUntil: 'load', timeout: 180_000 }); await boot();
  await page.keyboard.press('Space'); await page.waitForTimeout(500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.step(5); d.tutorial?.cancel?.(); const b = d.player.body; b.pos.x = 164.4; b.pos.z = 10.9; d.step(2); d.interiors.interact(b.pos); for (let i = 0; i < 40; i++) d.interiors.update(1 / 30); d.inventory.add(777); });
  const inside = await state(); console.log('inside', JSON.stringify(inside));
  await page.reload({ waitUntil: 'load', timeout: 180_000 }); await boot();
  const back = await state(); console.log('after reload', JSON.stringify(back), 'errors', JSON.stringify(errors));
  ok = inside.room === 'school:lobby' && back.room === null && back.cash === inside.cash && Math.hypot(back.x - 164.4, back.z - 11.8) < 3 && !errors.length;
} finally { await browser.close(); preview.kill(); }
console.log(ok ? 'OK' : 'NOT RIGHT'); process.exit(ok ? 0 : 1);
