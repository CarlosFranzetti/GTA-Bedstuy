// SCREENS seat (from kosc-shoot.mjs): named camera shots with a normal and a depth pass beside the frame, for the ink filter. Original note: named camera shots from the RUNNING game on ?map=real (hosted build). Canvas hidden, loop stopped, free camera (MEMORY.md).
// Usage: scripts/swarm-render.sh node scripts/dev/kosc-shoot.mjs <outDir> --dist <hostedDist> --shots <shots.json> [--q low] [--port 4471] [--w 1280 --h 720]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'landmarks-game'); mkdirSync(out, { recursive: true });
const dist = resolve(arg('--dist', 'dist')); const port = Number(arg('--port', 4471)); const q = arg('--q', 'low');
const ids = arg('--ids', '').split(',').filter(Boolean); const views = arg('--views', 'street,aerial').split(',');
const cams = JSON.parse(arg('--cams', '{}'));
const W = Number(arg('--w', 1024)), H = Number(arg('--h', 576));
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; const report = [];
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true }); });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto(`${base}/?map=real&q=${q}&perf=0`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 420_000 });
  // hide the canvas and stop the loop BEFORE anything else: a visible software-rendered game page uses many gigabytes and is killed
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(500);
  const dismiss = async () => { const b = page.getByRole('button', { name: 'Resume' }); if (await b.isVisible().catch(() => false)) { await b.click(); await page.waitForTimeout(300); } };
  await dismiss();
  await page.evaluate((HOUR) => { const d = window.__gtaDebug; d.setHour(Number(HOUR)); d.step(5); }, arg('--hour', '17.5'));
  // shots: [name, px, py, pz, lx, ly, lz, hour, fov?]; world metres, y above the pavement
  for (const [name, px, py, pz, lx, ly, lz, hour, fov] of JSON.parse(readFileSync(arg('--shots'), 'utf8'))) {
    await dismiss();
    const r = await page.evaluate(({ px, py, pz, lx, ly, lz, hour, fov }) => {
      const d = window.__gtaDebug, rw = window.__gtaRealWorld();
      if (hour !== undefined && hour !== null) d.setHour(hour);
      if (!window.__at || Math.hypot(window.__at[0] - px, window.__at[1] - pz) > 40) { d.teleport(px, pz); d.step(4); window.__at = [px, pz]; }
      d.setFreeCam(px, py, pz, lx, ly, lz);
      if (fov && d.camera?.isPerspectiveCamera) { d.camera.fov = fov; d.camera.updateProjectionMatrix(); }
      rw.streamer.settle(px, pz, py); rw.landmarks.settle(px, pz, py); d.settle(30);
      let info; for (let i = 0; i < 2; i++) info = d.renderOnce(1, 1 / 60);
      const url = d.renderer.domElement.toDataURL('image/png'), R = d.renderer, sc = d.scene, cam = d.cam.camera, hid = [];
      if (!window.__pm) { let C = null; sc.traverse((o) => { for (const m of [].concat(o.material ?? [])) if (!C && m.isShaderMaterial && !m.isRawShaderMaterial) C = m.constructor; });
        const vs = '#include <common>\nvarying vec3 vp; void main(){\n#include <beginnormal_vertex>\n#include <begin_vertex>\n#include <project_vertex>\n vp = mvPosition.xyz; }';
        window.__pm = { normal: new C({ side: 2, vertexShader: vs, fragmentShader: 'varying vec3 vp; void main(){ vec3 n = normalize(cross(dFdx(vp), dFdy(vp))); gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); }' }),
          depth: new C({ side: 2, vertexShader: vs, fragmentShader: 'varying vec3 vp; void main(){ float q = clamp(log(1.0 - vp.z) / 7.0, 0.0, 0.9999) * 255.0; gl_FragColor = vec4(floor(q) / 255.0, fract(q), 0.0, 1.0); }' }) }; }
      sc.traverse((o) => { if (o.visible && (o.isSprite || o.isPoints || /sky|cloud|glow|halo|blob|rain|beam|pool/i.test(o.name) || [].concat(o.material ?? []).some((m) => m.transparent && !m.alphaTest))) { o.visible = false; hid.push(o); } });
      const bg = sc.background, old = sc.overrideMaterial, passes = {}; sc.background = null; R.setRenderTarget(null); R.setClearColor(0x000000, 1); R.shadowMap.autoUpdate = false;
      for (const k of ['normal', 'depth']) { sc.overrideMaterial = window.__pm[k]; R.clear(); R.render(sc, cam); passes[k] = R.domElement.toDataURL('image/png'); }
      sc.overrideMaterial = old; sc.background = bg; R.shadowMap.autoUpdate = true; for (const o of hid) o.visible = true;
      return { url, passes, info };
    }, { px, py, pz, lx, ly, lz, hour, fov });
    for (const [k, u] of [['frame', r.url], ['normal', r.passes.normal], ['depth', r.passes.depth]]) writeFileSync(`${out}/${name}.${k}.png`, Buffer.from(u.split(',')[1], 'base64'));
    report.push({ name, tris: r.info.triangles, calls: r.info.total }); console.log(name, r.info.triangles, r.info.total);
  }
  writeFileSync(`${out}/report.json`, JSON.stringify({ report, errors }, null, 1));
} finally { await browser.close(); preview.kill(); }
if (errors.length) console.error('errors', errors.slice(0, 8));
