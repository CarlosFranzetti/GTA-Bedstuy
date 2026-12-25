// ARRAYS: what a lost graphics context does. Boots, takes a picture, loses the context (WEBGL_lose_context), restores it, draws
// again and takes the same picture. Prints whether the reload notice came up, page errors, and how many textures were made again.
//   scripts/swarm-render.sh node scripts/dev/arrays-lost.mjs <outDir> --dist <dist> [--keep] [--q medium] [--map grid|real] [--port 4555]
// Compare before.jpg and after.jpg with scripts/dev/parked-diff.mjs. Software drawing: looks only.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4555)), dist = resolve(arg('dist', 'dist')), q = arg('q', 'medium'), map = arg('map', 'grid'), keep = a.includes('--keep');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hard = setTimeout(() => { console.log('{"fatal":"timed out"}'); srv.kill(); process.exit(2); }, 20 * 60_000);
let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=${map}${keep ? '&keepcpu=1' : ''}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500); await page.keyboard.press('Space'); await page.waitForTimeout(1000);
  const nulls = () => page.evaluate(() => { const d = window.__gtaDebug; let n = 0, all = 0; const seen = new Set(); d.scene.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k of ['map', 'normalMap']) { const t = m[k]; if (t && !seen.has(t)) { seen.add(t); all++; if (t.image && t.image.data === null) n++; } } }); return { withoutPixels: n, textures: all }; });
  const before = await page.evaluate(async () => {
    const d = window.__gtaDebug; d.stopLoop(); try { d.tutorial?.skip?.(); } catch { /* none */ } d.setHour(15);
    for (let i = 0; i < 40; i++) { d.step(2); d.renderOnce(1, 1 / 60); if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0)); }
    const p = d.player.body.pos, h = d.player.body.heading; d.setFreeCam(p.x - Math.sin(h) * 6, 2.2, p.z + Math.cos(h) * 6, p.x + Math.sin(h) * 40, 1.2, p.z - Math.cos(h) * 40);
    d.setPaused?.(true);
    d.renderOnce(1, 1 / 60); d.renderOnce(1, 1 / 60);
    return d.renderer.domElement.toDataURL('image/jpeg', 0.92);
  });
  const n0 = await nulls();
  const lost = await page.evaluate(async () => {
    const d = window.__gtaDebug, gl = d.renderer.getContext(), ext = gl.getExtension('WEBGL_lose_context');
    if (!ext) return { ext: false };
    ext.loseContext();
    await new Promise((r) => setTimeout(r, 600));
    const wasLost = gl.isContextLost();
    ext.restoreContext();
    await new Promise((r) => setTimeout(r, 1500));
    return { ext: true, wasLost, lostNow: gl.isContextLost(), notice: !!document.getElementById('gta-context-lost') };
  });
  const n1 = await nulls();
  const after = await page.evaluate(async () => {
    const d = window.__gtaDebug;
    try { for (let i = 0; i < 6; i++) { d.renderOnce(1, 1 / 60); await new Promise((r) => setTimeout(r, 0)); } return d.renderer.domElement.toDataURL('image/jpeg', 0.92); } catch (e) { return 'error: ' + String(e).slice(0, 300); }
  });
  const n2 = await nulls();
  writeFileSync(resolve(out, 'before.jpg'), Buffer.from(before.split(',')[1], 'base64'));
  if (after.startsWith('data:')) writeFileSync(resolve(out, 'after.jpg'), Buffer.from(after.split(',')[1], 'base64'));
  const rep = { q, map, keep, lost, texturesBeforeLoss: n0, afterRestore: n1, afterRedraw: n2, drawAfter: after.startsWith('data:') ? 'ok' : after, errors: errors.slice(0, 8) };
  writeFileSync(resolve(out, 'info.json'), JSON.stringify(rep));
  console.log(JSON.stringify(rep));
} catch (e) { console.log(JSON.stringify({ fatal: String(e).slice(0, 600) })); code = 1; }
clearTimeout(hard);
await browser.close(); srv.kill(); process.exit(code);
