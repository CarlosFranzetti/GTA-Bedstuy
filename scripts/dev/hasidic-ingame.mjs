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
  const stepOn = async (n) => { for (let i = 0; i < n; i++) { await page.evaluate(() => { window.__gtaDebug.step(300); window.__gtaRocketDress?.(50); }); await page.waitForTimeout(1500); } };
  for (const [x, z] of [[-300, -700], [-250, -800], [-700, -800]]) {
    await page.evaluate(([x, z]) => { const d = window.__gtaDebug, n = d.grid.nearestSidewalkNode({ x, z }), b = d.player.body.pos; b.x = n.pos.x; b.z = n.pos.z; }, [x, z]);
    await stepOn(16); console.log(`at ${x},${z}`, JSON.stringify(await count()));
  }
  // the lens goes where most of them can be seen together
  const shot = await page.evaluate(() => {
    const d = window.__gtaDebug, P = d.traffic.peds, hj = P.filter((p) => String(p.object3D.userData.rocket).startsWith('Hasid')), at = d.player.body.pos;
    const near = (p, r) => hj.filter((q) => Math.hypot(q.body.pos.x - p.body.pos.x, q.body.pos.z - p.body.pos.z) < r);
    const best = hj.slice().sort((a, b) => near(b, 14).length - near(a, 14).length || Math.hypot(a.body.pos.x - at.x, a.body.pos.z - at.z) - Math.hypot(b.body.pos.x - at.x, b.body.pos.z - at.z))[0];
    if (!best) return null;
    const g = near(best, 14), c = g.reduce((s, q) => [s[0] + q.body.pos.x / g.length, s[1] + q.body.pos.z / g.length], [0, 0]), y = best.object3D.position.y;
    // stand across from them, on the side the first of them faces
    const h = best.object3D.rotation.y, f = [-Math.sin(h), -Math.cos(h)], r = [Math.cos(h), -Math.sin(h)];
    d.player.object3D.visible = false;
    at.x = c[0] + 25; at.z = c[1] + 25; d.step(20);      // the world is built round the player
    const far = 3.6 + Math.max(...g.map((q) => Math.hypot(q.body.pos.x - c[0], q.body.pos.z - c[1]))) * 0.8;
    d.setFreeCam(c[0] + f[0] * far + r[0] * far * 0.5, y + 1.7, c[1] + f[1] * far + r[1] * far * 0.5, c[0], y + 0.9, c[1]);
    return { together: g.length, who: g.map((q) => q.object3D.userData.rocket ?? 'our old body') };
  });
  console.log('in the picture', JSON.stringify(shot));
  let c = await cap(); c = await cap(); save('street', c.url); console.log('draws', c.total, 'tris', c.tris);
} catch (e) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
