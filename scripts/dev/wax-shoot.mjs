// WAXSHOP: pictures of The Wax Museum in the RUNNING hosted build (?map=real): the front (day and night, from across the street
// and close) with a free camera, and the room with the game's own room camera. Canvas hidden, loop stopped. Software rendering:
// never read frames per second from this.
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir
//   scripts/swarm-render.sh node scripts/dev/wax-shoot.mjs <out> --dist <dist> [--q medium|low|phone] [--job front,inside] [--tag after]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'wax-shots'); mkdirSync(out, { recursive: true });
const dist = resolve(arg('dist', 'dist')), port = Number(arg('port', 4527)), q = arg('q', 'medium'), jobs = arg('job', 'front,inside').split(','), tag = arg('tag', 'after'), only = arg('only', '');

// front: [name, camera (out, along, height), look (out, along, height), hour]; "out" is metres from the wall, "along" toward +tangent
const FRONT = [
  ['front-day', [13, -5, 2.6], [0, 1.2, 2.4], 15],
  ['front-night', [13, -5, 2.6], [0, 1.2, 2.4], 22],
  ['front-close', [5.2, -2.6, 2.1], [0, 0.4, 2.3], 15],
  ['front-close-night', [5.2, -2.6, 2.1], [0, 0.4, 2.3], 22],
  ['front-along', [2.6, 8.5, 2.4], [0.6, 0, 2.6], 17.5],
];
// inside: [name, x, z, heading] in the room's own frame (heading 0 = toward the back wall)
const INSIDE = [
  ['door', 0, 2.6, 0],
  ['bins', -2.5, 1.9, -0.45],
  ['aisle', -0.2, -2.7, -1.5708],
  ['counter', 0.3, 1.5, 0.75],
  ['wall', -1.6, -0.55, 0],
  ['decks', 0.55, -2.55, 1.45],
  ['till', 2.1, 1.05, 0.2],
  ['listen', 1.0, 1.8, 1.5708],
  ['window', -1.5, -0.55, 3.4],
];
const pick = (list) => (only ? list.filter((v) => only.split(',').includes(v[0])) : list);

const preview = spawn('node', [resolve(createRequire(import.meta.url).resolve('vite/package.json'), '../bin/vite.js'), 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], report = {};
try {
  const phone = q === 'phone';
  const page = await browser.newPage(phone ? { ...devices['iPhone 13 landscape'] } : { viewport: { width: 1280, height: 720 } });
  await page.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true }); });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto(`${base}/?map=real&q=${q}&perf=0`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 420_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(15); d.step(5); d.tutorial?.cancel?.(); });
  const save = (name, r) => {
    writeFileSync(`${out}/${tag}-${q}-${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    delete r.url; report[name] = r; writeFileSync(`${out}/report-${tag}-${q}.json`, JSON.stringify({ report, errors }, null, 1)); console.log(name, JSON.stringify(r));
  };
  const grab = () => { const d = window.__gtaDebug; let i; for (let k = 0; k < 3; k++) i = d.renderOnce(1, 1 / 30); return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), tris: i.triangles, calls: i.total }; };

  if (jobs.includes('front')) {
    // the door's place and the way out, from the running game (the real map moves the door)
    const out2 = await page.evaluate(() => {
      const d = window.__gtaDebug; d.interiors.cur = 'deli'; const w = d.interiors.doorway; d.interiors.cur = null;
      return { x: w.x - Math.sin(w.heading) * 1.9, z: w.z + Math.cos(w.heading) * 1.9, outX: Math.round(Math.sin(w.heading)), outZ: Math.round(-Math.cos(w.heading)) };
    });
    console.log('door', JSON.stringify(out2));
    const tx = -out2.outZ, tz = out2.outX;
    const at = ([o, al, y]) => [out2.x + out2.outX * o + tx * al, y, out2.z + out2.outZ * o + tz * al];
    for (const [name, cam, look, hour] of pick(FRONT)) {
      const c = at(cam), l = at(look);
      await page.evaluate(({ l, hour, o }) => {
        const d = window.__gtaDebug, x = o.x + o.outX * 2.5, z = o.z + o.outZ * 2.5;
        for (let i = 0; i < 10; i++) { d.teleport(x, z); d.setHour(hour); d.step(10); d.settle(20); d.interiors.update(1 / 10); }
        d.settle(60); void l;
      }, { l, hour, o: out2 });
      await page.waitForTimeout(600);
      await page.evaluate(({ c, l, hour }) => {
        const d = window.__gtaDebug;
        if (d.player.model?.group) d.player.model.group.visible = false;
        d.setHour(hour);
        const rw = window.__gtaRealWorld?.();
        if (rw) { rw.streamer?.settle(l[0], l[2], c[1]); rw.landmarks?.settle(l[0], l[2], c[1]); }
        d.settle(60); d.setFreeCam(c[0], c[1], c[2], l[0], l[1], l[2]); d.step(1); d.setHour(hour);
      }, { c, l, hour });
      save(name, await page.evaluate(grab));
      await page.evaluate(() => { const d = window.__gtaDebug; d.clearFreeCam(); if (d.player.model?.group) d.player.model.group.visible = true; });
    }
  }
  if (jobs.includes('inside')) {
    await page.evaluate(() => {
      const d = window.__gtaDebug; d.setHour(15);
      const w = (d.interiors.cur = 'deli', d.interiors.doorway); d.interiors.cur = null;
      d.teleport(w.x, w.z, w.heading + Math.PI); d.step(10); d.interiors.tryEnter({ x: w.x, z: w.z });
      for (let i = 0; i < 40; i++) { d.interiors.update(1 / 20); d.step(1); }
    });
    for (const [name, x, z, h] of pick(INSIDE)) {
      await page.evaluate(([x, z, h]) => {
        const d = window.__gtaDebug; d.teleport(3000 + x, 3000 + z, h); d.cam.yaw = h;
        for (let i = 0; i < 20; i++) { d.cam.yaw = h; d.step(2); d.interiors.update(1 / 30); }
      }, [x, z, h]);
      const r = await page.evaluate(grab);
      r.inside = await page.evaluate(() => window.__gtaDebug.interiors.current);
      save(`in-${name}`, r);
    }
  }
  if (jobs.includes('use')) {
    // the game's own F at every spot: the shop panel at the bins, the counter and the post, the owner's line, the way out
    await page.evaluate(() => {
      const d = window.__gtaDebug; d.setHour(15);
      const w = (d.interiors.cur = 'deli', d.interiors.doorway); d.interiors.cur = null;
      d.teleport(w.x, w.z, w.heading + Math.PI); d.step(10); d.interiors.tryEnter({ x: w.x, z: w.z });
      for (let i = 0; i < 40; i++) { d.interiors.update(1 / 20); d.step(1); }
    });
    for (const [name, x, z] of [['bins', -2.5, 1.9], ['counter', 1.2, 0.5], ['owner', 3.4, 0.5], ['listen', 3.2, 1.8], ['exit', 0, 3.3]]) {
      await page.evaluate(([x, z]) => { const d = window.__gtaDebug; d.teleport(3000 + x, 3000 + z, 0); d.step(4); }, [x, z]);
      await page.keyboard.down('KeyF'); await page.evaluate(() => window.__gtaDebug.step(2)); await page.keyboard.up('KeyF');
      const r = await page.evaluate(() => { const d = window.__gtaDebug; for (let i = 0; i < 40; i++) { d.interiors.update(1 / 20); d.step(1); }
        return { shopOpen: !!d.shopUi?.isOpen, room: d.interiors.current, records: document.querySelectorAll('.shop-card').length }; });
      report[`use-${name}`] = r; console.log('use', name, JSON.stringify(r));
      if (name === 'bins') await page.screenshot({ path: `${out}/${tag}-${q}-use-bins.jpg`, type: 'jpeg', quality: 85 });
      await page.evaluate(() => { const d = window.__gtaDebug; d.shopUi?.close(); d.step(3); });
    }
  }
} finally {
  writeFileSync(`${out}/report-${tag}-${q}.json`, JSON.stringify({ report, errors }, null, 1));
  await browser.close(); preview.kill();
}
if (errors.length) console.log('errors', errors.slice(0, 8));
