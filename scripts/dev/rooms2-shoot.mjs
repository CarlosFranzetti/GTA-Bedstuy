// ROOMS2: THE WAX MUSEUM and the home room in the RUNNING hosted build: F at the built door, photographs with the game's own camera,
// triangles and draws, every spot with the game's own F, F out again. Canvas hidden, loop stopped (MEMORY.md).
// Usage: scripts/swarm-render.sh node scripts/dev/rooms2-shoot.mjs <outDir> --dist <hostedDist> [--q medium|phone] [--map real|grid] [--views 0] [--only home]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'rooms2-shots'); mkdirSync(out, { recursive: true });
const dist = resolve(arg('--dist', 'dist')), port = Number(arg('--port', 4491)), q = arg('--q', 'medium'), map = arg('--map', 'real'), only = arg('--only', '');
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], report = {};
const N = Math.PI, H = Math.PI / 2;
// views [name, x, z, heading]; spots [name, x, z, heading] (room coordinates)
const ROOMS = {
  deli: { origin: [3000, 3000], d: 8,
    views: [['a-in', 0, 2.5, 0], ['b-shelves', 0, -1.2, 0], ['c-west', -1.6, -1.4, -H + 0.3], ['d-counter', 0.6, 1.0, 0.75], ['e-case', -0.8, 2.3, -H], ['f-listen', 1.4, 1.8, H], ['g-front', 0, 0.9, N], ['h-east', -1.4, -1.8, H + 0.2]],
    close: [['x-cat', [-2.6, 1.7, 3.4], [-4.6, 1.1, 2.4]], ['x-post', [2.4, 1.8, 3.2], [4.4, 1.0, 1.7]], ['x-crate', [0.5, 1.75, -1.3], [0.5, 0.75, -3.2]], ['x-odette', [2.0, 1.6, 0.9], [2.8, 1.25, -1.3]]],
    spots: [['bins', -1.8, -1.4, -H], ['counter', 1.2, 0.4, 0.6], ['owner', 3.4, 0.5, 0], ['listen', 3.2, 1.8, H]] },
  home: { origin: [3000, 3240], d: 7,
    views: [['a-in', 0, 2.0, 0], ['b-decks', 1.6, -0.6, 0.35], ['c-window', -0.8, -0.5, -H], ['d-bed', -0.4, 0.6, -2.3], ['e-couch', -0.6, -0.4, 2.2], ['f-kitchen', 0.4, -0.3, H], ['g-door', 0, 0.4, N], ['h-shelf', -0.6, -0.8, -0.3]],
    close: [['x-decks', [1.6, 1.9, -1.6], [2.7, 0.85, -3.0]], ['x-laundry', [-1.8, 1.6, -1.6], [-3.45, 0.5, -2.9]]],
    spots: [['decks', 2.6, -1.85, 0], ['couch', 1.9, 0.6, N], ['window', -2.8, -0.5, -H]] },
};
try {
  const phone = q === 'phone';
  const page = await browser.newPage(phone ? { ...devices['iPhone 13 landscape'] } : { viewport: { width: 1024, height: 576 } });
  await page.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true }); });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto(`${base}/?map=${map}&q=${q}&perf=0`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 420_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(14); d.step(5); d.tutorial?.cancel?.(); d.inventory.add(300); });
  const shot = async (name) => {
    const r = await page.evaluate(() => { const d = window.__gtaDebug; d.settle(40); let i; for (let k = 0; k < 3; k++) i = d.renderOnce(1, 1 / 30);
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), tris: i.triangles, calls: i.total, room: d.interiors.current }; });
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    delete r.url; report[name] = r; console.log(name, JSON.stringify(r));
  };
  const frames = (n) => page.evaluate((n) => { const d = window.__gtaDebug; for (let i = 0; i < n; i++) { d.step(2); d.interiors.update(1 / 30); } d.renderOnce(1, 1 / 30); }, n);
  const tp = (x, z, h) => page.evaluate(([x, z, h]) => { const d = window.__gtaDebug; d.teleport(x, z, h); d.cam.yaw = h; d.step(12); d.cam.yaw = h; d.step(3); }, [x, z, h]);
  const panels = () => page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => /shop|dj|deck/i.test(e.className?.toString?.() ?? '') && e.offsetParent !== null && e.getBoundingClientRect().width > 250).map((e) => e.className.toString().split(' ')[0]).slice(0, 3));
  const state = () => page.evaluate(() => { const d = window.__gtaDebug; return { cash: d.inventory.cash, owned: d.inventory.owned?.length, room: d.interiors.current, state: d.interiors.state,
    toast: [...document.querySelectorAll('[class*=toast],[id*=toast]')].map((e) => e.textContent).join('|').slice(0, 160) }; });
  const pressF = async (label) => {
    await page.keyboard.down('KeyF'); await page.evaluate(() => window.__gtaDebug.step(2)); await page.keyboard.up('KeyF');
    const worst = await page.evaluate(() => { const d = window.__gtaDebug; let worst = 0, clear = 0; for (let i = 0; i < 30; i++) { const dark = d.interiors.fade > 0.5, s = performance.now(); d.step(2); d.interiors.update(1 / 30); const t = performance.now() - s; worst = Math.max(worst, t); if (!dark && d.interiors.fade < 0.5) clear = Math.max(clear, t); } return [Math.round(worst), Math.round(clear)]; });
    await frames(4);
    const r = { ms: worst, ...(await state()), panels: await panels() };
    console.log('F', label, JSON.stringify(r)); report[`F ${label}`] = r; return r;
  };
  for (const id of only ? [only] : ['deli', 'home']) {
    const R = ROOMS[id];
    // the built door's own prompt: walk a ring round the door model until the game offers it
    const door = await page.evaluate((id) => { const d = window.__gtaDebug; let o = null; d.scene.traverse((n) => { if (n.name === `door-${id}`) o = n; });
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      o.traverse((m) => { const g = m.geometry; if (!g) return; g.computeBoundingBox(); m.updateWorldMatrix(true, false); const b = g.boundingBox.clone().applyMatrix4(m.matrixWorld); x0 = Math.min(x0, b.min.x); x1 = Math.max(x1, b.max.x); z0 = Math.min(z0, b.min.z); z1 = Math.max(z1, b.max.z); });
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (const r of [1.7, 1.3, 2.3]) for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = { x: cx + ox * r, z: cz + oz * r }; if (!d.physics.overlapsSolid(p, 0.3) && d.interiors.prompt(p).includes('Enter')) return { x: p.x, z: p.z, h: Math.atan2(-ox, oz) }; }
      return null; }, id);
    console.log('door', id, JSON.stringify(door));
    await tp(door.x, door.z, door.h);
    await page.evaluate(([x, z]) => { const rw = window.__gtaRealWorld?.(); rw?.streamer?.settle(x, z, 2); rw?.landmarks?.settle(x, z, 2); window.__gtaDebug.step(20); }, [door.x, door.z]);
    await tp(door.x, door.z, door.h);
    await pressF(`${id} enter`);
    await frames(10);
    await shot(`${id}-0-spawn`);
    const [ox, oz] = R.origin;
    for (const [name, p0, p1] of R.close ?? []) { // close looks with a free camera, not the game's
      await page.evaluate(([a, b]) => window.__gtaDebug.setFreeCam(...a, ...b), [[ox + p0[0], p0[1], oz + p0[2]], [ox + p1[0], p1[1], oz + p1[2]]]);
      await frames(3); await shot(`${id}-${name}`);
    }
    await page.evaluate(() => window.__gtaDebug.clearFreeCam());
    if (arg('--views', '1') === '1') for (const [name, x, z, h] of R.views) { await tp(ox + x, oz + z, h); await frames(3); await shot(`${id}-${name}`); }
    if (id === 'home' && arg('--views', '1') === '1') for (const hour of [19, 23]) { await page.evaluate((h) => window.__gtaDebug.setHour(h), hour); await tp(ox - 0.8, oz - 0.5, -H); await frames(3); await shot(`home-window-${hour}`); }
    await page.evaluate(() => window.__gtaDebug.setHour(14));
    for (const [name, x, z, h] of R.spots) {
      await tp(ox + x, oz + z, h);
      console.log('prompt', name, await page.evaluate(() => window.__gtaDebug.interiors.prompt(window.__gtaDebug.player.body.pos)));
      const r = await pressF(`${id} ${name}`);
      if (r.panels.length) {
        await shot(`${id}-panel-${name}`);
        await page.screenshot({ path: `${out}/${id}-panel-${name}.png` });
        if (name === 'bins') { // buy the first thing offered
          const before = (await state()).cash;
          const clicked = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((e) => e.offsetParent !== null && /buy/i.test(e.textContent)); b[0]?.click(); return b[0]?.textContent ?? null; });
          await page.evaluate(() => window.__gtaDebug.step(3));
          report.bought = { clicked, before, after: (await state()).cash }; console.log('bought', JSON.stringify(report.bought));
        }
        for (let i = 0; i < 3 && (await panels()).length; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); await page.evaluate(() => window.__gtaDebug.step(3)); }
        console.log('closed', JSON.stringify(await panels()));
      }
    }
    await tp(ox, oz + R.d / 2 - 0.7, N);
    await pressF(`${id} leave`);
    await frames(10);
    await page.evaluate(() => { const rw = window.__gtaRealWorld?.(); const p = window.__gtaDebug.player.body.pos; rw?.streamer?.settle(p.x, p.z, 2); rw?.landmarks?.settle(p.x, p.z, 2); });
    await shot(`${id}-z-out`);
  }
} finally {
  writeFileSync(`${out}/report.json`, JSON.stringify({ report, errors }, null, 1));
  await browser.close(); preview.kill();
}
if (errors.length) console.log('errors', errors.slice(0, 8));
