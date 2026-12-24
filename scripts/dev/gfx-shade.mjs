// GFXFIX: how much do the fill-light levers lift faces turned from the sun? One boot; per view and hour the same frame is drawn with
// the hemisphere light and the environment scaled live (dayNight.hemi.intensity, scene.environmentIntensity), pixel stats printed.
//   scripts/swarm-render.sh node scripts/dev/gfx-shade.mjs <outDir> --dist <dist> --report <report.json> [--report2 <report.json>] [--tier medium]
//        [--views street,park,alley,junction] [--hours 19,23] [--variants base,hemi1.5,hemi2,env2] [--port 4660]
// Variant syntax: base | hemi<k> | env<k> | sky<k> (hemisphere colour x k) | sun<k>. They combine with '+', e.g. hemi1.5+sun0.8.
// Same canvas-hidden, loop-stopped, software-rendered rules as gfx-sweep.mjs: looks and pixel statistics only.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'gfx-shade-out'); mkdirSync(out, { recursive: true });
const tier = arg('tier', 'medium'), port = Number(arg('port', 4660)), dist = resolve(arg('dist', 'dist'));
const views = { ...JSON.parse(readFileSync(resolve(arg('report2', arg('report'))), 'utf8')).views, ...JSON.parse(readFileSync(resolve(arg('report')), 'utf8')).views };
const VIEWS = arg('views', 'street,park,alley,junction').split(',');
const HOURS = arg('hours', '19,23').split(',').map(Number);
const VARS = arg('variants', 'base').split(',');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], rows = [];
try {
  const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${tier}&map=real`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2500); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  for (const vn of VIEWS) {
    const v = views[vn]; if (!v || !v.cam) continue;
    await page.evaluate((v) => { const d = window.__gtaDebug; d.stopLoop(); try { d.tutorial?.skip?.(); } catch { /* none */ } d.setHour(17); d.setWeather('dry', true); d.teleport(v.x, v.z); d.step(90); d.settle(30); }, v);
    // Detailed blocks are built a few ms per frame and lot tiles load asynchronously; until both are in, plain stand-in buildings are drawn and look like a
    // lighting fault (GFXFIX, fault 2). Give the tiles real time, then let the streamer build everything wanted here.
    for (let i = 0; i < 6; i++) { await page.evaluate(() => window.__gtaDebug.step(2)); await page.waitForTimeout(400); }
    console.error(`${vn}:`, await page.evaluate((v) => {
      const d = window.__gtaDebug, s = d.scene.getObjectByName('buildings-stream')?.userData.streamer; if (!s) return 'no streamer (grid map)';
      const n = s.settle(v.x, v.z); d.step(2);
      const pending = [...s.chunks.values()].filter((c) => c.dist <= s.ranges.near && !c.near).length;
      return `${n} build calls, ${pending} near blocks pending`;
    }, v));
    for (const h of HOURS) {
      for (const vr of VARS) {
        const url = await page.evaluate(({ v, h, vr }) => {
          const d = window.__gtaDebug; d.setHour(h); d.setWeather('dry', true); d.setFreeCam(...v.cam, ...v.look); d.renderOnce(1, 8); d.renderOnce(1, 8);
          d.dayNight.update(0); d.scene.environmentIntensity = d.scene.environmentIntensity; // re-derive the hour's own values
          const hemi = d.dayNight.hemi, sun = d.dayNight.sun; const e0 = d.scene.environmentIntensity, h0 = hemi.intensity, s0 = sun.intensity, c0 = hemi.color.clone(), g0 = hemi.groundColor.clone();
          for (const part of vr.split('+')) {
            const m = /^(hemi|env|sky|sun)([\d.]+)$/.exec(part); if (!m) continue; const k = Number(m[2]);
            if (m[1] === 'hemi') hemi.intensity *= k; if (m[1] === 'env') d.scene.environmentIntensity *= k; if (m[1] === 'sun') sun.intensity *= k;
            if (m[1] === 'sky') { hemi.color.multiplyScalar(k); hemi.groundColor.multiplyScalar(k); }
          }
          d.renderOnce(1, 0.0001); d.renderOnce(1, 0.0001); const u = d.renderer.domElement.toDataURL('image/jpeg', 0.92);
          hemi.intensity = h0; sun.intensity = s0; hemi.color.copy(c0); hemi.groundColor.copy(g0); d.scene.environmentIntensity = e0; return u;
        }, { v, h, vr });
        const f = `${vn}-h${h}-${vr}.jpg`; writeFileSync(`${out}/${f}`, Buffer.from(url.split(',')[1], 'base64')); rows.push(f); console.error('saved', f);
      }
    }
  }
} catch (e) { errors.push('script: ' + String(e).slice(0, 300)); }
writeFileSync(`${out}/files.json`, JSON.stringify(rows));
console.log(JSON.stringify({ errors }));
await browser.close(); srv.kill(); process.exit(errors.length ? 1 : 0);
