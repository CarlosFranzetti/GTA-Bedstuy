// INSIDE3: plays the laundromat, the takeout and the church in the RUNNING hosted build (?map=real): F at each built door, every
// interaction with the game's own F, photographs with the game's own camera, triangles and draws, F out again. Canvas hidden,
// loop stopped (MEMORY.md).
// Usage: scripts/swarm-render.sh node scripts/dev/inside3-shoot.mjs <outDir> --dist <hostedDist> [--q medium|phone] [--only laundry] [--port 4486] [--profile]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'inside3-shots'); mkdirSync(out, { recursive: true });
const dist = resolve(arg('--dist', 'dist')), port = Number(arg('--port', 4486)), q = arg('--q', 'medium'), only = arg('--only', '');
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], report = {};
const SPOTS = { laundry: [141.03, -91.2, 0], takeout: [-22.12, -73.7, Math.PI], church: [16.7, 65.8, Math.PI / 2] };
// room origin, views [name, x, z, heading] and the F spots to press [spot, x, z, heading]
const ROOMS = {
  laundry: { origin: [3600, 3400], door: 'shop:laundry', views: [['b-washers', 1.0, 3.2, -0.45], ['c-dryers', -1.2, 1.5, 0.5], ['d-board', -0.6, -5.6, -0.25], ['e-front', -0.4, 1.0, 2.9], ['f-back', 1.8, -7.0, Math.PI - 0.5]],
    spots: [['wash', -2.3, -0.4, -1.57], ['soap', 2.75, 4.2, 1.57], ['attendant', 2.45, 5.0, Math.PI], ['socks', -2.0, -7.3, 0], ['clock', 0.35, -7.3, 0], ['sleeper', -1.35, 5.7, -1.57]] },
  takeout: { origin: [3600, 3480], door: 'shop:takeout', views: [['b-counter', 0.4, 2.0, -0.12], ['c-fridge', -1.0, 2.6, 0.75], ['d-chairs', 1.0, 2.6, -0.85], ['e-kitchen', 1.0, 0.45, -0.45], ['f-door', 0.3, 0.6, Math.PI]],
    spots: [['order', 0, 0.35, 0], ['talk', -1.55, 0.35, 0], ['drink', 1.55, 0.55, 1.57], ['sit', -1.55, 1.2, -1.57]] },
  church: { origin: [3600, 3560], door: 'shop:church', views: [['b-aisle', 0, 4.5, 0], ['c-pulpit', 0.8, -2.2, -0.15], ['d-organ', -2.2, -3.6, -0.6], ['e-drums', 2.2, -3.6, 0.6], ['f-back', 0, 2.0, Math.PI], ['g-drive', -2.6, 3.8, Math.PI + 0.55], ['h-side', 0.6, 3.0, -1.2]],
    spots: [['rest', -0.85, 2.0, -1.57], ['drive', -4.0, 6.4, Math.PI], ['drive', -4.0, 6.4, Math.PI], ['choir', 0, -4.9, 0], ['pastor', 2.2, -4.9, -1.57]] },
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
  await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(15); d.step(5); d.tutorial?.cancel?.(); d.inventory.add(300); });
  const shot = async (name) => {
    const r = await page.evaluate(() => { const d = window.__gtaDebug; d.settle(40); let i; for (let k = 0; k < 3; k++) i = d.renderOnce(1, 1 / 30);
      const p = d.player.body.pos;
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), tris: i.triangles, calls: i.total, p: [+p.x.toFixed(2), +p.z.toFixed(2)], prompt: d.interiors.prompt(p), room: d.interiors.current }; });
    writeFileSync(`${out}/${q}-${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    delete r.url; report[name] = r; console.log(name, JSON.stringify(r));
  };
  const frames = (n) => page.evaluate((n) => { const d = window.__gtaDebug; for (let i = 0; i < n; i++) { d.step(2); d.interiors.update(1 / 30); } d.renderOnce(1, 1 / 30); }, n);
  const toast = () => page.evaluate(() => [...document.querySelectorAll('[class*=toast],[id*=toast]')].map((e) => e.textContent).join('|').slice(0, 240));
  const state = () => page.evaluate(() => { const d = window.__gtaDebug; return { cash: d.inventory.cash, hp: d.vitals.health, hour: +d.dayNight?.timeOfDay?.toFixed(2), stars: d.getWanted?.(), room: d.interiors.current, state: d.interiors.state }; });
  const pressF = async (label) => {
    await page.keyboard.down('KeyF'); await page.evaluate(() => window.__gtaDebug.step(2)); await page.keyboard.up('KeyF');
    const t = await page.evaluate(() => { const d = window.__gtaDebug; let worst = 0; for (let i = 0; i < 25; i++) { const s = performance.now(); d.interiors.update(1 / 30); worst = Math.max(worst, performance.now() - s); d.step(2); } return Math.round(worst); });
    await frames(4);
    const r = { swapMs: t, ...(await state()), toast: await toast() };
    console.log('F', label, JSON.stringify(r)); report[`F ${label}`] = r;
  };
  const tp = (x, z, h) => page.evaluate(([x, z, h]) => { const d = window.__gtaDebug; d.teleport(x, z, h); d.cam.yaw = h; d.step(12); d.cam.yaw = h; d.step(3); }, [x, z, h]);
  const first = only ? [only] : ['laundry', 'takeout', 'church'];
  for (const id of first) {
    const R = ROOMS[id];
    // where the player stands: 1.9 m out from each door (computed from the same data as the game's: tests/unit/world/inside3)
    const spot = [...SPOTS[id]];
    await tp(spot[0], spot[1], spot[2]);
    await page.evaluate(([x, z]) => { const rw = window.__gtaRealWorld?.(); rw?.streamer?.settle(x, z, 3); rw?.landmarks?.settle(x, z, 3); window.__gtaDebug.step(30); }, [spot[0], spot[1]]);
    await tp(spot[0], spot[1], spot[2]);
    await shot(`${id}-a-street`);
    if (id === 'church') { // can he walk there from Throop's sidewalk? a flood over the street's own colliders
      report.walk = await page.evaluate(() => { const d = window.__gtaDebug, seen = new Set(), q = [[9, 68]]; const goal = [16.7, 65.8]; let ok = false; while (q.length && seen.size < 6000) { const [x, z] = q.shift(); const k = `${Math.round(x * 4)},${Math.round(z * 4)}`; if (seen.has(k) || x < 7 || x > 20 || z < 58 || z > 76 || d.physics.overlapsSolid({ x, z }, 0.3)) continue; seen.add(k); if (Math.hypot(x - goal[0], z - goal[1]) < 0.3) { ok = true; break; } q.push([x + 0.25, z], [x - 0.25, z], [x, z + 0.25], [x, z - 0.25]); } return ok; });
      console.log('walk from the sidewalk to the church door', report.walk);
    }
    console.log('prompt', await page.evaluate(() => window.__gtaDebug.interiors.prompt(window.__gtaDebug.player.body.pos)));
    await pressF(`${id} enter`);
    await frames(10);
    await shot(`${id}-a-enter`);
    for (const [name, x, z, h] of R.views) { await tp(R.origin[0] + x, R.origin[1] + z, h); await frames(3); await shot(`${id}-${name}`); }
    for (const [name, x, z, h] of R.spots) {
      await tp(R.origin[0] + x, R.origin[1] + z, h);
      console.log('prompt', await page.evaluate(() => window.__gtaDebug.interiors.prompt(window.__gtaDebug.player.body.pos)));
      if (name === 'wash') await page.evaluate(() => window.__gtaDebug.setWanted?.(1));
      await pressF(`${id} ${name}`);
    }
    // out again, by the exit
    const dims = { laundry: 17, takeout: 8.4, church: 20 }[id];
    await tp(R.origin[0], R.origin[1] + dims / 2 - 0.7, Math.PI);
    await pressF(`${id} leave`);
    await frames(20);
    await page.evaluate(() => { const rw = window.__gtaRealWorld?.(); const p = window.__gtaDebug.player.body.pos; rw?.streamer?.settle(p.x, p.z, 2); rw?.landmarks?.settle(p.x, p.z, 2); });
    await shot(`${id}-z-out`);
    report[`${id} out`] = await page.evaluate(() => { const d = window.__gtaDebug; const p = d.player.body.pos; return { p: [+p.x.toFixed(2), +p.z.toFixed(2)], solid: d.physics.overlapsSolid(p, 0.3) }; });
    console.log('out', JSON.stringify(report[`${id} out`]));
  }
} finally {
  writeFileSync(`${out}/report-${q}${only ? `-${only}` : ''}.json`, JSON.stringify({ report, errors }, null, 1));
  await browser.close(); preview.kill();
}
if (errors.length) console.log('errors', errors.slice(0, 8));
