// GFXCHECK: draws ONE viewpoint (taken from a gfx-sweep report.json) with post passes switched off one at a time, to find which
// pass makes a fault. Same safety rules as gfx-sweep.mjs (hidden canvas, stopLoop, software rendering).
//   scripts/swarm-render.sh node scripts/dev/gfx-toggle.mjs <outDir> --dist <dist> --report <report.json> --view park --tier medium [--map real]
//        [--variants all,noDof,noAo,noBloom,noGrade] [--hour 19]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'gfx-toggle-out'); mkdirSync(out, { recursive: true });
const tier = arg('tier', 'medium'), map = arg('map', 'real'), port = Number(arg('port', 4650)), dist = resolve(arg('dist', 'dist'));
const view = JSON.parse(readFileSync(resolve(arg('report')), 'utf8')).views[arg('view', 'park')];
const hour = Number(arg('hour', 19));
const VAR = { all: {}, noDof: { dof: false }, noAo: { ao: false }, noBloom: { bloom: false }, noGrade: { vignette: false, grain: false }, noAA: { aa: false }, noPost: { ao: false, bloom: false, dof: false, vignette: false, grain: false } };
// GFXFIX: pass-internal switches (FxPass whole, its haze define, its contact taps), reset before each variant.
const FXV = { noFx: (fx) => { fx.enabled = false; }, noHaze: (fx) => { delete fx.comp.defines.HAZE; fx.comp.needsUpdate = true; }, noContact: (fx) => { fx.comp.defines.CONTACT_TAPS = '0'; fx.comp.needsUpdate = true; } };
const names = arg('variants', 'all,noDof,noAo,noBloom,noGrade').split(',');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
try {
  const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${tier}&map=${map}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2500); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(({ view, hour }) => { const d = window.__gtaDebug; d.stopLoop(); try { d.tutorial?.skip?.(); } catch { /* none */ } d.setHour(hour); d.setWeather('dry', true); d.teleport(view.x, view.z); d.step(90); d.settle(30); d.setFreeCam(...view.cam, ...view.look); d.renderOnce(1, 8); d.renderOnce(1, 8); }, { view, hour });
  for (const n of names) {
    const url = await page.evaluate(({ o, n, fxv }) => { const d = window.__gtaDebug; const fx = d.pipeline.fx; if (fx) { fx.enabled = true; fx.comp.defines.CONTACT_TAPS = fx.comp.defines.CONTACT_TAPS === '0' ? String(fx.__taps ?? 6) : fx.comp.defines.CONTACT_TAPS; if (fx.__haze === undefined) { fx.__haze = 'HAZE' in fx.comp.defines; fx.__taps = fx.comp.defines.CONTACT_TAPS; } if (fx.__haze) fx.comp.defines.HAZE = ''; fx.comp.defines.CONTACT_TAPS = fx.__taps; fx.comp.needsUpdate = true; if (n in fxv) { new Function('fx', 'return (' + fxv[n] + ')(fx)')(fx); } } d.pipeline.setPostOptions({ ao: true, bloom: true, dof: true, aa: false, vignette: true, grain: true, ...o }); d.renderOnce(1, 8); d.renderOnce(); return d.renderer.domElement.toDataURL('image/jpeg', 0.92); }, { o: VAR[n] ?? {}, n, fxv: Object.fromEntries(Object.entries(FXV).map(([k, f]) => [k, f.toString()])) });
    writeFileSync(`${out}/${arg('view', 'park')}-${tier}-${n}.jpg`, Buffer.from(url.split(',')[1], 'base64')); console.error('saved', n);
  }
} catch (e) { errors.push('script: ' + String(e).slice(0, 300)); }
console.log(JSON.stringify({ errors }));
await browser.close(); srv.kill(); process.exit(errors.length ? 1 : 0);
