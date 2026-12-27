// FACADE2: the start view plus named camera shots (scripts/dev/facade2-shots.json), with triangles and draws. From HERO's kosc-shoot: from the RUNNING game on ?map=real (hosted build). Canvas hidden, loop stopped, free camera (MEMORY.md).
// Usage: scripts/swarm-render.sh node scripts/dev/facade2-shoot.mjs <outDir> --dist <hostedDist> --shots <shots.json> [--q low] [--port 4471] [--w 1280 --h 720]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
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
  if (!process.argv.includes('--nostart')) { // the view the game starts with (--nostart: skip it, saves memory on a loaded box)
    const st = await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(16); d.step(30); d.settle?.(30); let i; for (let k = 0; k < 3; k++) i = d.renderOnce(1, 1 / 60); const p = d.player.body.pos; return { p: [p.x, p.z], c: d.camera?.position?.toArray?.() ?? null, url: d.renderer.domElement.toDataURL('image/jpeg', 0.92), i }; });
    writeFileSync(`${out}/start.jpg`, Buffer.from(st.url.split(',')[1], 'base64')); console.log('start', JSON.stringify(st.p), JSON.stringify(st.c), st.i.triangles, st.i.total);
    report.push({ name: 'start', tris: st.i.triangles, calls: st.i.total });
  }
  await page.evaluate((HOUR) => { const d = window.__gtaDebug; d.setHour(Number(HOUR)); d.step(5); }, arg('--hour', '17.5'));
  // shots: [name, px, py, pz, lx, ly, lz, hour, fov?]; world metres, y above the pavement
  const list = JSON.parse(readFileSync(arg('--shots'), 'utf8'));
  if (Number(arg('--wait', 0))) { // DEKALB2: build the first shot's surroundings and give pictures that load late (photo tiles) time to decode
    await page.evaluate(([px, pz]) => { const d = window.__gtaDebug, rw = window.__gtaRealWorld(); d.teleport(px, pz); d.step(4); rw.streamer.settle(px, pz, 2); rw.landmarks.settle(px, pz, 2); d.settle(30); }, [list[0][1], list[0][3]]);
    await page.waitForTimeout(Number(arg('--wait', 0)));
  }
  for (const [name, px, py, pz, lx, ly, lz, hour, fov] of list) {
    await dismiss();
    const r = await page.evaluate(({ px, py, pz, lx, ly, lz, hour, fov, stat, byName }) => {
      const d = window.__gtaDebug, rw = window.__gtaRealWorld();
      if (hour !== undefined && hour !== null) d.setHour(hour);
      if (!window.__at || Math.hypot(window.__at[0] - px, window.__at[1] - pz) > 40) { d.teleport(px, pz); d.step(4); window.__at = [px, pz]; }
      d.setFreeCam(px, py, pz, lx, ly, lz);
      if (fov && d.camera?.isPerspectiveCamera) { d.camera.fov = fov; d.camera.updateProjectionMatrix(); }
      rw.streamer.settle(px, pz, py); rw.landmarks.settle(px, pz, py); d.settle(30);
      if (stat) for (const a of [...d.traffic.vehicles, ...d.traffic.peds]) if (a.object3D) a.object3D.visible = false;
      // the shot tool stands the player where the camera is: his own head then hangs in the lens as a flat black oval (BUGS26)
      const me = d.player.object3D, inLens = me.visible && Math.hypot(me.position.x - px, me.position.z - pz) < 2; if (inLens) me.visible = false;
      let info; for (let i = 0; i < 2; i++) info = d.renderOnce(1, 1 / 60);
      let draws; if (byName) { // DEKALB4: what the draws of this view are made of, by object name (all passes)
        const R = d.renderer, orig = R.renderBufferDirect; draws = {};
        R.renderBufferDirect = function (cam, scene, geo, mat, obj, group) {
          let o = obj, n = o.name; while (!n && o.parent && o.parent !== d.scene) { o = o.parent; n = o.name; }
          const pass = cam.isOrthographicCamera ? (mat.isMeshDepthMaterial || mat.isMeshDistanceMaterial ? 'shadow' : 'post') : 'view';
          const k = `${pass}|${n || '?'}${n.startsWith('lm:batch') ? '@' + (obj.parent?.name ?? '') + '{' + Object.keys(geo.attributes).join('+') + '}' : ''}|${mat.name || mat.type}`; draws[k] = (draws[k] || 0) + 1;
          return orig.apply(this, arguments);
        };
        d.renderOnce(1, 1 / 60); R.renderBufferDirect = orig;
      }
      if (inLens) me.visible = true;
      const sites = {}; for (const row of rw.landmarks.rows) if (row.kind === 'kosc') { const g = rw.landmarks.nearOf(row.id); if (g) { let t = 0, n = 0; g.traverse((o) => { if (o.isMesh) { n++; t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); sites[row.id] = [t, n]; } }
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.92), info, sites, draws };
    }, { px, py, pz, lx, ly, lz, hour, fov, stat: process.argv.includes('--static'), byName: process.argv.includes('--draws') });
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    report.push({ name, tris: r.info.triangles, calls: r.info.total, sites: r.sites, draws: r.draws }); console.log(name, r.info.triangles, r.info.total, JSON.stringify(r.sites));
  }
  writeFileSync(`${out}/report.json`, JSON.stringify({ report, errors }, null, 1));
} finally { await browser.close(); preview.kill(); }
if (errors.length) console.error('errors', errors.slice(0, 8));
