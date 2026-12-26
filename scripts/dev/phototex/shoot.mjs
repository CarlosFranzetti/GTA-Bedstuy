// PHOTOTEX: every tile on an 8 x 6 m wall in the running game, day and night, beside what the game draws today.
//   scripts/swarm-render.sh node scripts/dev/phototex/shoot.mjs <outDir> [--q low|medium] [--keys a,b] [--port 4488]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const a = process.argv.slice(2);
const opt = (n, d) => { const i = a.indexOf(n); return i >= 0 ? a.splice(i, 2)[1] : d; };
const q = opt('--q', 'low'), port = Number(opt('--port', '4488')), only = opt('--keys', '');
const out = resolve(a[0] ?? 'phototex-shots'); mkdirSync(out, { recursive: true });
const meta = JSON.parse(readFileSync(resolve(ROOT, 'src/assets/textures/photo/meta.json'), 'utf8'));
const keys = only ? only.split(',') : Object.keys(meta);
const dev = spawn('node', [resolve(dirname(createRequire(resolve(ROOT, 'package.json')).resolve('vite/package.json')), 'bin/vite.js'), '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 400 } });
  page.on('console', (m) => { if (m.type() === 'error' || /photoTiles|shader/i.test(m.text())) errors.push(m.text().slice(0, 600)); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=grid`, { waitUntil: 'load', timeout: 600000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 900000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space');
  await page.waitForTimeout(1500);
  await page.evaluate(async (keys) => {
    const d = window.__gtaDebug; d.stopLoop(); d.setHour(14); d.step(5);
    await d.packsReady;
    const m = await import('/scripts/dev/phototex/scene.ts');
    window.__pt = m; m.warm(keys);
  }, keys);
  await page.waitForTimeout(9000);
  for (const [name, hour] of [['day', 14], ['night', 23]]) {
    for (const key of keys) {
      const r = await page.evaluate(async ({ key, hour }) => {
        const d = window.__gtaDebug;
        d.setHour(hour);
        const p = d.player.body.pos;
        let sun = null; d.scene.traverse((o) => { if (o.isDirectionalLight && (!sun || o.intensity > sun.intensity)) sun = o; });
        const sx = sun.position.x - sun.target.position.x, sz = sun.position.z - sun.target.position.z;
        const yaw = (window.__yaw ??= Math.atan2(sx, sz) + 0.3); // face the afternoon sun, a little off so the relief shows
        const s = window.__pt.show(d.scene, d.materials, key, [p.x, 70, p.z], yaw, hour > 20);
        d.setFreeCam(...s.cam, ...s.look);
        await new Promise((r) => setTimeout(r, 250));
        d.renderOnce(); d.renderOnce();
        return { data: d.renderer.domElement.toDataURL('image/jpeg', 0.9), calls: d.renderer.info.render.calls };
      }, { key, hour });
      writeFileSync(`${out}/${name}-${key}.jpg`, Buffer.from(r.data.split(',')[1], 'base64'));
      console.log(name, key, r.calls);
    }
  }
} finally { await browser.close(); dev.kill(); }
if (errors.length) console.error('errors', [...new Set(errors)].slice(0, 8));
