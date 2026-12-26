// SIGNS2: pictures and draw/triangle counts of shop signs in the running hosted build (real map).
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir
//   scripts/swarm-render.sh node scripts/dev/signs-shoot.mjs <out> --dist <dist> --job close|street|measure [--q low] [--kinds kinds.json]
// close: each kind on a real shop, day and night. street: named shops and streets. measure: triangles and draws at fixed views.
// Software rendering: never read frames per second from this.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'signs-out');
mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4611)), dist = resolve(arg('dist', 'dist')), job = arg('job', 'street'), q = arg('q', 'low'), tag = arg('tag', 'new');

// [name, camera x y z, look x y z, hour]
const STREET = [
  ['corner-kosciuszko-throop', [-6, 3.4, -9.5], [-17, 3.0, 9], 15],
  ['corner-front', [-25, 2.6, -5.5], [-24, 3.0, 9], 15],
  ['wax-museum', [3.5, 2.4, 22], [11, 2.3, 28], 15],
  ['dekalb-run-day', [80, 3.6, -87], [128, 2.4, -72], 15],
  ['dekalb-run-night', [80, 3.6, -87], [128, 2.4, -72], 22],
  ['dekalb-three-close', [130, 3.0, -86], [130, 2.6, -72], 15],
  ['dekalb-rows-day', [-4, 4.0, -83], [55, 2.5, -88], 15],
  ['dekalb-rows-night', [-4, 4.0, -83], [55, 2.5, -88], 22],
  ['king-ii-west', [-240, 2.8, -284], [-251, 2.8, -284], 15],
  ['king-ii-east', [-243, 2.8, -279], [-232, 2.8, -279], 15],
  ['kings-both', [-241.5, 4.5, -262], [-241.5, 2.5, -284], 15],
  ['dekalb-three', [152, 3.4, -88], [112, 2.4, -72], 15],
  ['throop', [3, 3.4, -100], [-11, 3.0, -150], 15],
  ['corner-sw', [-4.5, 3.4, -7], [-19, 2.6, 11], 15],
  ['corner-sw-throop', [1, 3.0, 20], [-12, 2.6, 17], 15],
  ['corner-sw-night', [-4.5, 3.4, -7], [-19, 2.6, 11], 22],
  ['corner-market', [0, 3.6, -96], [17, 2.6, -70], 15],
  ['corner-market-night', [0, 3.6, -96], [17, 2.6, -70], 22],
];
// views for counts: home, Throop, DeKalb, avenue (Marcus Garvey), Kosciuszko corner
const MEASURE = [
  ['home', [2, 3.0, -100], [-12, 2.5, -80]],
  ['throop', [3, 3.4, -100], [-11, 3.0, -150]],
  ['dekalb', [-4, 4.0, -83], [60, 2.5, -83]],
  ['dekalb-run', [80, 3.6, -87], [128, 2.4, -72]],
  ['kosciuszko', [4, 3.0, -4], [-40, 2.5, 8]],
  ['avenue', [240, 4.0, 80], [242, 2.4, 130]],
];

const srv = spawn('node', [resolve(dirname(createRequire(import.meta.url).resolve('vite/package.json')), 'bin/vite.js'), 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
try {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000);
  await page.keyboard.press('Space');
  await page.waitForTimeout(1200);
  await page.evaluate(() => { window.__gtaDebug.stopLoop(); });
  /** stand the (hidden) player at the look point so the blocks stream in, then draw from the camera */
  const view = async (cam, look, hour, shot) => {
    await page.evaluate(({ look, hour }) => {
      const d = window.__gtaDebug;
      d.teleport(look[0], look[2]); d.setHour(hour);
      for (let i = 0; i < 12; i++) { d.step(10); d.settle(20); }
      d.teleport(look[0], look[2]); d.setHour(hour); d.step(2); d.settle(60);
    }, { look, hour });
    await page.waitForTimeout(700);
    return page.evaluate(({ cam, look, hour, shot }) => {
      const d = window.__gtaDebug;
      if (d.player.model?.group) d.player.model.group.visible = false;
      d.setHour(hour);
      const rw = window.__gtaRealWorld?.();
      if (rw) { rw.streamer?.settle(look[0], look[2], cam[1]); rw.landmarks?.settle(look[0], look[2], cam[1]); }
      d.settle(60);
      // counts: only the world itself (cars and walkers differ from run to run and drown the difference)
      if (!shot && rw?.group) for (const c of d.scene.children) if (c !== rw.group && !c.isLight) c.visible = false;
      d.setFreeCam(cam[0], cam[1], cam[2], look[0], look[1], look[2]);
      d.renderOnce();
      const r = d.renderOnce();
      const url = shot ? d.renderer.domElement.toDataURL('image/jpeg', 0.9) : null;
      const sheets = new Set();
      d.scene.traverse((o) => { const m = o.material; if (o.isMesh && m && /^sf:(sign|board|awning):/.test(m.name)) sheets.add(m.name); });
      return { triangles: r.triangles, draws: r.total, scene: r.scene, shadow: r.shadow, gbuffer: r.gbuffer, textures: d.renderer.info.memory.textures, sheets: sheets.size, url };
    }, { cam, look, hour, shot });
  };
  const save = (name, url) => writeFileSync(`${out}/${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  if (job === 'lots') {
    console.log(JSON.stringify(await page.evaluate(() => (window.__gtaRealWorld?.().lots ?? []).filter((l) => Math.abs((l.frontA.x + l.frontB.x) / 2 + 16) < 26 && Math.abs((l.frontA.z + l.frontB.z) / 2 - 16) < 30)
      .map((l) => [l.id, l.type, l.corner, l.cornerEnd, +l.frontA.x.toFixed(1), +l.frontA.z.toFixed(1), +l.frontB.x.toFixed(1), +l.frontB.z.toFixed(1), +l.outward.x.toFixed(1), +l.outward.z.toFixed(1)]))));
  } else if (job === 'measure') {
    const rows = [];
    for (const [name, cam, look] of MEASURE) { const r = await view(cam, look, 15, false); delete r.url; rows.push({ view: name, ...r }); }
    writeFileSync(`${out}/measure-${tag}-${q}.json`, JSON.stringify(rows));
    console.log(tag, q, JSON.stringify(rows));
  } else if (job === 'close') {
    for (const s of JSON.parse(readFileSync(arg('kinds', ''), 'utf8'))) {
      const dist0 = Math.max(5.2, s.w * 0.85);
      const cam = [s.x + s.nx * dist0, 2.7, s.z + s.nz * dist0];
      for (const [t, hour] of [['day', 15], ['night', 22]]) save(`kind-${s.kind}-${t}`, (await view(cam, [s.x, 2.75, s.z], hour, true)).url);
    }
  } else {
    const only = arg('only', '');
    for (const [name, cam, look, hour] of STREET) if (!only || only.split(',').includes(name)) save(name, (await view(cam, look, hour, true)).url);
  }
} finally {
  console.log('page errors:', JSON.stringify(errors.slice(0, 5)));
  await browser.close();
  srv.kill();
}
