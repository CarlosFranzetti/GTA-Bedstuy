// INSIDE1: the DeKalb shops from the RUNNING hosted build (?map=real): the door outside, three positions in each room with the game's own
// camera, the way out; triangles and draws, and whether the exit spot is clear. Canvas hidden, loop stopped (MEMORY.md).
// Usage: scripts/swarm-render.sh node scripts/dev/inside-shoot.mjs <outDir> --dist <hostedDist> [--q medium|phone] [--port 4483]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'inside-shots'); mkdirSync(out, { recursive: true });
const dist = resolve(arg('--dist', 'dist')), port = Number(arg('--port', 4483)), q = arg('--q', 'medium');
const only = arg('--only', '');
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; const report = {};
const SHOPS = {
  'shop:bravado': [['a-door', 0, 6.7, 0], ['b-checkout', -1.6, 3.2, -0.9], ['c-produce', 4.4, 3.6, 0.35], ['d-aisle', 1.2, 0.2, 0.05], ['e-coolers', -1.9, -6.8, -0.9]],
  'shop:kush': [['a-door', 0, 2.7, 0], ['b-counter', 0.2, -0.9, -0.2], ['c-cases', 0.8, 0.8, -1.0], ['d-desk', 0.6, 1.2, -2.4]],
};
try {
  const phone = q === 'phone';
  const page = await browser.newPage(phone ? { ...devices['iPhone 13 landscape'] } : { viewport: { width: 1024, height: 576 } });
  await page.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true }); });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto(`${base}/?map=real&q=${q}&perf=0`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 420_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(15); d.step(5); d.tutorial?.cancel?.(); });
  const shot = async (name) => {
    const r = await page.evaluate(() => { const d = window.__gtaDebug; d.settle(40); let i; for (let k = 0; k < 3; k++) i = d.renderOnce(1, 1 / 30);
      const extra = { scene: i.scene, sceneTris: i.sceneTris };
      const p = d.player.body.pos, c = d.cam.camera.position;
      return { url: d.renderer.domElement.toDataURL("image/jpeg", 0.9), tris: i.triangles, calls: i.total, ...extra, p: [+p.x.toFixed(2), +p.z.toFixed(2)], c: [+c.x.toFixed(2), +c.y.toFixed(2), +c.z.toFixed(2)], prompt: d.interiors.prompt(p) }; });
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    delete r.url; report[name] = r; console.log(name, JSON.stringify(r));
  };
  const fade = () => page.evaluate(() => { const d = window.__gtaDebug; const t0 = performance.now(); let worst = 0; for (let i = 0; i < 20; i++) { const s = performance.now(); d.interiors.update(0.05); worst = Math.max(worst, performance.now() - s); } return { state: d.interiors.state, ms: Math.round(performance.now() - t0), worst: Math.round(worst) }; });
  for (const [id, views] of Object.entries(SHOPS)) {
    const k = id.slice(5); if (only && only !== k) continue;
    // the door from the pavement, in the game camera: standing 2.2 m out, facing it
    const door = await page.evaluate((id) => { const d = window.__gtaDebug; const x = { 'shop:bravado': [55.8, -71.8], 'shop:kush': [-12.925, -71.8] }[id];
      d.teleport(x[0], x[1] - 2.0, Math.PI); d.cam.yaw = Math.PI; d.step(6);
      const rw = window.__gtaRealWorld?.(); rw?.streamer?.settle(x[0], x[1], 3); rw?.landmarks?.settle(x[0], x[1], 3); d.step(30);
      d.cam.yaw = Math.PI; return x; }, id);
    await shot(`${k}-0-street`);
    await page.evaluate(([x, z]) => { const d = window.__gtaDebug; d.setFreeCam(x + 6, 3.2, z - 9, x - 1, 1.6, z); }, door);
    await shot(`${k}-0-front`);
    await page.evaluate(() => window.__gtaDebug.clearFreeCam());
    const ok = await page.evaluate(() => { const d = window.__gtaDebug; return d.interiors.interact(d.player.body.pos); });
    report[`${k}-enter`] = { ok, ...(await fade()) }; console.log(k, 'enter', JSON.stringify(report[`${k}-enter`]));
    for (const [name, x, z, yaw] of views) {
      await page.evaluate(({ id, x, z, yaw }) => { const d = window.__gtaDebug; const o = { 'shop:bravado': [3600, 3000], 'shop:kush': [3600, 3140] }[id];
        d.teleport(o[0] + x, o[1] + z, yaw); d.step(12); d.cam.yaw = yaw; }, { id, x, z, yaw });
      await shot(`${k}-${name}`);
    }
    // walk with the keys: forward for two seconds, then hard into the wall behind
    const moved = await page.evaluate(() => { const d = window.__gtaDebug; const p = d.player.body.pos; return [p.x, p.z]; });
    await page.keyboard.down('KeyW'); await page.evaluate(() => window.__gtaDebug.step(120)); await page.keyboard.up('KeyW');
    report[`${k}-walk`] = await page.evaluate((m) => { const d = window.__gtaDebug; const p = d.player.body.pos; return { moved: +Math.hypot(p.x - m[0], p.z - m[1]).toFixed(2), at: [+p.x.toFixed(2), +p.z.toFixed(2)], solid: d.physics.overlapsSolid(p, 0.2) }; }, moved);
    console.log(k, 'walk', JSON.stringify(report[`${k}-walk`]));
    await page.evaluate(() => { const d = window.__gtaDebug; d.interiors.exit(); });
    report[`${k}-exit`] = await fade();
    report[`${k}-exit`].clear = await page.evaluate(() => { const d = window.__gtaDebug; const p = d.player.body.pos; const hit = []; for (const b of d.physics.bodies()) { const dd = Math.hypot(b.pos.x - p.x, b.pos.z - p.z); if (b.kind !== 'static' && b.id !== d.player.body.id && dd < 1.5) hit.push(b.id); } return { solid: d.physics.overlapsSolid(p, 0.4), near: hit }; });
    console.log(k, 'exit', JSON.stringify(report[`${k}-exit`]));
    await page.evaluate(() => { window.__gtaDebug.step(10); });
    await shot(`${k}-z-after`);
    // the street's walls are still there the moment you are out
    report[`${k}-exit`].wallBehind = await page.evaluate(() => { const d = window.__gtaDebug; const p = d.player.body.pos; return d.physics.overlapsSolid({ x: p.x, z: p.z + 2.4 }, 0.3); });
    console.log(k, 'wall behind after exit', report[`${k}-exit`].wallBehind);
  }
} finally {
  writeFileSync(`${out}/report-${q}.json`, JSON.stringify({ report, errors }, null, 1));
  await browser.close(); preview.kill();
}
if (errors.length) console.log('errors', errors.slice(0, 8));
