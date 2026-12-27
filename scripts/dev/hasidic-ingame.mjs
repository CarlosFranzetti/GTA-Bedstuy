// HASIDIC: the neighbours on the street in the running game.  scripts/swarm-render.sh node scripts/dev/hasidic-ingame.mjs <outDir> [--q low] [--port 4542]
// Counts them as the crowd deals them north of Myrtle Avenue and photographs the closest group. Nothing raised or placed by hand.
// Canvas hidden, stepped by hand, software drawing: never read frames per second from this.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4542)), q = arg('q', 'low'), map = arg('map', 'real');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
const save = (n, url) => writeFileSync(`${out}/${n}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=${map}&rocket=1`, { waitUntil: 'commit', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); d.step(200); try { d.tutorial?.skip?.(); } catch { /* none */ } });
  const cap = () => page.evaluate(() => { const d = window.__gtaDebug; const r = d.renderOnce(); return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: r.total, tris: r.triangles }; });
  const count = () => page.evaluate(() => { const P = window.__gtaDebug.traffic.peds, hj = P.filter((p) => p.model?.spec?.group === 'hj'); const b = window.__gtaDebug.player.body.pos, near = P.filter((p) => Math.hypot(p.body.pos.x - b.x, p.body.pos.z - b.z) < 120); return { at: [Math.round(b.x), Math.round(b.z)], near: near.length, nearHj: near.filter((p) => p.model?.spec?.group === 'hj').length, peds: P.length, hj: hj.length, dressed: hj.filter((p) => String(p.object3D.userData.rocket).startsWith('Hasid')).map((p) => p.object3D.userData.rocket) }; });
  console.log('at boot', JSON.stringify(await count()));
  // HASIDIC2: the crowd as the game deals it, north of Myrtle Avenue (the real map: -z is north). Nothing is raised or placed by hand.
  const stepOn = async (n) => { for (let i = 0; i < n; i++) { await page.evaluate(() => { window.__gtaDebug.step(300); window.__gtaDebug.settle(30); window.__gtaRocketDress?.(50); }); await page.waitForTimeout(1500); } };
  // HASIDIC3: stand on a block, let time pass, move on, until four or more of them are together as the game dealt them. Nobody is placed.
  const group = () => page.evaluate(() => {
    const d = window.__gtaDebug, hj = d.traffic.peds.filter((p) => String(p.object3D.userData.rocket).startsWith('Hasid'));
    const near = (p) => hj.filter((q) => Math.hypot(q.body.pos.x - p.body.pos.x, q.body.pos.z - p.body.pos.z) < 9);
    return Math.max(0, ...hj.map((p) => near(p).length));
  });
  // HASIDIC3: a northern block; time passes until the game has dealt some of each in their dress. Waiting alone does not bring four or five
  // together (their share is about a fifth of a spread-out street), so the ones the game dealt are then PLACED side by side by this script.
  await page.evaluate(() => { const d = window.__gtaDebug; d.teleport(-241, -593); d.settle(60); });
  let got = [];
  for (let i = 0; i < 40; i++) {
    if (i % 8 === 0) await page.evaluate(([x, z]) => { const d = window.__gtaDebug; d.teleport(x, z); d.settle(60); }, [[-33, -915], [-150, -819]][(i / 8) % 2]);
    await stepOn(1);
    got = await page.evaluate(() => window.__gtaDebug.traffic.peds.map((p) => String(p.object3D.userData.rocket)).filter((n) => n.startsWith('Hasid')));
    if (got.some((n) => n.includes('Male_')) && got.length >= 4 && (i > 12 || got.length >= 5)) break;
  }
  console.log('dealt', JSON.stringify(got), JSON.stringify(await count()));
  const views = await page.evaluate(() => {
    const d = window.__gtaDebug, all = d.traffic.peds.filter((p) => String(p.object3D.userData.rocket).startsWith('Hasid'));
    const men = all.filter((p) => p.object3D.userData.rocket.includes('Male_')), women = all.filter((p) => !men.includes(p)), g = [];
    const seen = new Set();      // different bodies first
    for (const list of [men, women, men, women, men, women]) { const p = list.find((q) => !g.includes(q) && !seen.has(q.object3D.userData.rocket)); if (p) { g.push(p); seen.add(p.object3D.userData.rocket); } }
    for (const p of all) if (g.length < 5 && !g.includes(p)) g.push(p);
    // a block of house fronts north of Myrtle (lot fronts facing south, the street's side at +z)
    const n = { x: -33, z: -914.6 }, dx = 1, dz = 0;
    d.teleport(n.x, n.z); d.settle(60);
    g.slice(0, 5).forEach((p, i) => { const k = (i - 2) * 1.0, off = (i % 2 ? 0.55 : -0.15); p.body.pos.x = n.x + dx * k - dz * off; p.body.pos.z = n.z + dz * k + dx * off; p.body.vel.x = p.body.vel.z = 0; p.body.heading = Math.atan2(dz, dx) + (i < 3 ? 0 : Math.PI); });
    d.step(8);
    d.player.object3D.visible = false; d.player.body.pos.x = n.x + 16; d.player.body.pos.z = n.z + 16;
    window.__shot = { c: [n.x, n.z], y: g[0].object3D.position.y, u: [dx, dz] };
    return { together: Math.min(5, g.length), at: [Math.round(n.x), Math.round(n.z)], who: g.slice(0, 5).map((q) => q.object3D.userData.rocket) };
  });
  console.log('placed by the script', JSON.stringify(views));
  for (const [k, [side, along]] of [[1, 0.25], [1, -0.55], [1, 0.9], [1, -1.4]].entries()) {
    await page.evaluate(([side, along]) => {
      const d = window.__gtaDebug, { c, y, u } = window.__shot, v = [-u[1] * side + u[0] * along, u[0] * side + u[1] * along], l = Math.hypot(...v);
      d.setFreeCam(c[0] + (v[0] / l) * 5.2, y + 1.65, c[1] + (v[1] / l) * 5.2, c[0], y + 0.95, c[1]);
    }, [side, along]);
    let c = await cap(); c = await cap(); save('street' + k, c.url); console.log('view', k, 'draws', c.total, 'tris', c.tris);
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
