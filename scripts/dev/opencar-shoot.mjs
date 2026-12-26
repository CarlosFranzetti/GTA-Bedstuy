// OPENCAR: two street pictures of the open sedan in the running hosted build (`?opencars=1`, medium, real map).
// scripts/swarm-render.sh node scripts/dev/opencar-shoot.mjs <outDir> --dist <dist> [--port 4493] [--q medium] [--map real]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'opencar-shoot'); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4493)), dist = resolve(arg('dist', 'dist')), q = arg('q', 'medium'), map = arg('map', 'real');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const hard = setTimeout(() => { console.log('timed out'); srv.kill(); process.exit(2); }, 14 * 60_000);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
try {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('console', (m) => { const t = m.text().slice(0, 300); if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(t)) errors.push(t); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=${map}&opencars=1`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 12 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500);
  await page.keyboard.press('Space');
  await page.waitForTimeout(1500);
  const found = await page.evaluate(async () => {
    const d = window.__gtaDebug; d.stopLoop(); d.setHour(15);
    const list = () => { const o = []; d.scene.traverse((n) => { if (n.userData && n.userData.openCar) o.push(n); }); return o; };
    let cars = [];
    for (let i = 0; i < 12 && cars.length === 0; i++) { d.step(120); await new Promise((r) => setTimeout(r, 300)); cars = list(); }
    let sedans = 0; d.scene.traverse((n) => { if (n.name === 'car:sedan') sedans++; });
    const pp = d.player.body.pos;
    const at = cars.map((c) => { c.updateWorldMatrix(true, false); const e = c.matrixWorld.elements; return { x: e[12], y: e[13], z: e[14], fx: -e[8], fz: -e[10], d: Math.hypot(e[12] - pp.x, e[14] - pp.z) }; }).sort((p, q0) => p.d - q0.d);
    return { open: cars.length, sedans, at: at.slice(0, 2), quality: String(d.perf?.quality ?? '') };
  });
  console.log(JSON.stringify(found));
  let i = 0;
  for (const c of found.at) {
    for (const [side, back] of i === 0 ? [[3.2, -5.2]] : [[-3.4, 4.6]]) {
      const data = await page.evaluate(({ c, side, back }) => {
        const d = window.__gtaDebug; const rx = -c.fz, rz = c.fx; // right of the car
        d.setFreeCam(c.x + rx * side + c.fx * -back, c.y + 1.5, c.z + rz * side + c.fz * -back, c.x, c.y + 0.6, c.z);
        d.renderOnce(); const r = d.renderOnce();
        return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), tris: r.triangles, draws: r.total };
      }, { c, side, back });
      writeFileSync(resolve(out, `street-${++i}.jpg`), Buffer.from(data.url.split(',')[1], 'base64'));
      console.log(`street-${i}.jpg`, 'triangles', data.tris, 'draws', data.draws, 'car at', Math.round(c.d), 'm from the player');
    }
  }
} finally { clearTimeout(hard); await browser.close(); srv.kill(); }
if (errors.length) console.error('errors', errors.slice(0, 8));
