// INSIDE4: plays DeKale Market and Petiski Brasiski in the RUNNING hosted build (?map=real): F at each built door, every
// interaction with the game's own F, photographs with the game's own camera, triangles and draws, F out again. Canvas hidden,
// loop stopped (MEMORY.md).
// Usage: scripts/swarm-render.sh node scripts/dev/inside4-shoot.mjs <outDir> --dist <hostedDist> [--q medium|phone] [--only dekale] [--port 4488] [--profile]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'inside4-shots'); mkdirSync(out, { recursive: true });
const dist = resolve(arg('--dist', 'dist')), port = Number(arg('--port', 4488)), q = arg('--q', 'medium'), only = arg('--only', '');
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], report = {};
const H = Math.PI / 2;
const SPOTS = { dekale: [-37.45, -91.2, 0], petiski: [-22.28, -91.2, 0] };
// room origin, views [name, x, z, heading] and the F spots to press [spot, x, z, heading]
const ROOMS = {
  dekale: { origin: [3600, 3640], d: 13, views: [['b-kombucha', 0.6, 3.0, -0.65], ['c-bulk', -0.2, 3.0, 0.65], ['d-counter', 0.2, -1.6, 0], ['e-isles', -0.2, 3.9, 0], ['f-front', -0.5, -3.3, Math.PI - 0.35], ['g-till', -1.2, 3.0, -2.2]],
    spots: [['cashier', -3.5, 5.1, 0], ['juice', 2.5, -4.0, 0], ['cheese', -0.2, -4.0, 0], ['monger', -2.0, -4.0, 0], ['booch', -4.2, 1.2, -H], ['shopper', -3.2, -0.4, -H]] },
  petiski: { origin: [3600, 3720], d: 8.6, views: [['b-bar', 1.2, 2.5, -0.5], ['c-tv', 0.7, 0.2, 0.15], ['d-stools', 1.3, -0.3, -H], ['e-back', 0.8, -2.0, Math.PI + 0.5], ['f-case', 0.6, 1.5, -0.8], ['g-east', 0, 0.5, 0.9]],
    spots: [['cida', 0.2, 2.1, -H], ['pao', 0.55, 1.15, -H], ['coxinha', 0.55, 0.15, -H], ['guarana', 0.55, -2.0, -H], ['nando', 0.55, -1.45, -H], ['bia', 0.55, -0.6, -H]] },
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
  // ---- the player on his own couch and on the roof chair: the room is begun directly, the rest is F and the keys
  const room = async (id) => { await page.evaluate((id) => { const d = window.__gtaDebug; d.interiors.begin(id); for (let i = 0; i < 30; i++) { d.interiors.update(1 / 30); d.step(2); } }, id); };
  const sit = async (name, origin, spot, views) => {
    await tp(origin[0] + spot[0], origin[1] + spot[1], spot[2]); await frames(3);
    await pressF(`${name} sit`); await frames(20); await shot(`${name}-a-sat`);
    for (const [v, x, y, z, lx, ly, lz] of views) { await page.evaluate((c) => window.__gtaDebug.setFreeCam(...c), [origin[0] + x, y, origin[1] + z, origin[0] + lx, ly, origin[1] + lz]); await shot(`${name}-${v}`); await page.evaluate(() => window.__gtaDebug.clearFreeCam()); }
    await page.keyboard.down('KeyS'); await page.evaluate(() => window.__gtaDebug.step(12)); await page.keyboard.up('KeyS'); await frames(20);
    await shot(`${name}-z-up`);
    report[`${name} up`] = await page.evaluate(() => { const d = window.__gtaDebug; return { prompt: d.interiors.prompt(d.player.body.pos), speed: Math.hypot(d.player.body.vel.x, d.player.body.vel.z), offset: d.player.model?.group.position.length() }; });
    console.log('up', JSON.stringify(report[`${name} up`]));
  };
  if (arg('--seats', '1') === '1') {
    await room('home');
    await sit('seat-home', [3000, 3240], [1.9, 0.6, Math.PI], [['b-side', -0.6, 1.5, 0.9, 1.8, 0.7, 1.8], ['c-front', 1.0, 1.6, -0.5, 1.75, 0.7, 1.9]]);
    await page.evaluate(() => window.__gtaDebug.interiors.abandon());
    const roof = await page.evaluate(() => { const d = window.__gtaDebug; d.interiors.begin('arms:lobby'); for (let i = 0; i < 30; i++) d.interiors.update(1 / 30); return true; });
    await room('arms:roof');
    const o = await page.evaluate(() => { const r = window.__gtaDebug.interiors.rooms.get('arms:roof').group.position; return [r.x, r.z]; });
    await sit('seat-roof', o, [3.12, 3.55, Math.PI], [['b-side', 0.6, 15.6, 3.4, 2.4, 14.8, 4.2], ['c-front', 3.6, 15.7, 5.6, 2.4, 14.8, 4.1]]);
    await page.evaluate(() => window.__gtaDebug.interiors.abandon());
  }
  const first = only === 'seats' ? [] : only ? [only] : ['dekale', 'petiski'];
  for (const id of first) {
    const R = ROOMS[id];
    // where the player stands: 1.9 m out from each door (computed from the same data as the game's: tests/unit/world/inside4)
    const spot = [...SPOTS[id]];
    await tp(spot[0], spot[1], spot[2]);
    await page.evaluate(([x, z]) => { const rw = window.__gtaRealWorld?.(); rw?.streamer?.settle(x, z, 3); rw?.landmarks?.settle(x, z, 3); window.__gtaDebug.step(30); }, [spot[0], spot[1]]);
    await tp(spot[0], spot[1], spot[2]);
    await shot(`${id}-a-street`);
    report[`${id} walk`] = await page.evaluate(([gx, gz]) => { const d = window.__gtaDebug, seen = new Set(), q = [[gx + 5, gz + 5]]; while (q.length && seen.size < 9000) { const [x, z] = q.shift(); const k = `${Math.round(x * 4)},${Math.round(z * 4)}`; if (seen.has(k) || Math.abs(x - gx) > 8 || z < gz - 0.4 || z > gz + 7 || d.physics.overlapsSolid({ x, z }, 0.35)) continue; seen.add(k); if (Math.abs(x - gx) < 0.4 && z - gz < 2) return true; q.push([x + 0.25, z], [x - 0.25, z], [x, z + 0.25], [x, z - 0.25]); } return false; }, [spot[0], spot[1] - 1.9]);
    console.log('walk from the sidewalk to the door', report[`${id} walk`]);
    console.log('prompt', await page.evaluate(() => window.__gtaDebug.interiors.prompt(window.__gtaDebug.player.body.pos)));
    await pressF(`${id} enter`);
    await frames(10);
    await shot(`${id}-a-enter`);
    if (id === 'petiski') { await page.evaluate(() => window.__gtaDebug.setFreeCam(3601.6, 1.6, 3719.2, 3599.6, 0.9, 3718.9)); await shot('petiski-h-stools-close'); await page.evaluate(() => window.__gtaDebug.clearFreeCam()); }
    for (const [name, x, z, h] of R.views) { await tp(R.origin[0] + x, R.origin[1] + z, h); await frames(3); await shot(`${id}-${name}`); }
    for (const [name, x, z, h] of R.spots.filter(([n]) => !(q === 'phone' && (n === 'bia' || n === 'shopper')))) {
      await tp(R.origin[0] + x, R.origin[1] + z, h);
      console.log('prompt', await page.evaluate(() => window.__gtaDebug.interiors.prompt(window.__gtaDebug.player.body.pos)));
      await pressF(`${id} ${name}`);
    }
    // out again, by the exit
    const dims = R.d;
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
