// HASIDIC: the neighbours on the street in the running game.  scripts/swarm-render.sh node scripts/dev/hasidic-ingame.mjs <outDir> [--q low] [--port 4542]
// Counts them as the crowd deals them; then, for a picture of several together, their weight in the mix is raised IN THE PAGE only.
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
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=${map}&rocket=1`, { waitUntil: 'commit', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); d.step(200); try { d.tutorial?.skip?.(); } catch { /* none */ } });
  const cap = () => page.evaluate(() => { const d = window.__gtaDebug; const r = d.renderOnce(); return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: r.total, tris: r.triangles }; });
  const count = () => page.evaluate(() => { const P = window.__gtaDebug.traffic.peds, hj = P.filter((p) => p.model?.spec?.group === 'hj'); return { peds: P.length, hj: hj.length, dressed: hj.filter((p) => String(p.object3D.userData.rocket).startsWith('Hasid')).map((p) => p.object3D.userData.rocket) }; });
  console.log('at boot', JSON.stringify(await count()));
  // the crowd's own mix, raised for the picture
  await page.evaluate(async () => { const m = await import('/src/textures/painters/ped.ts'); for (const s of m.PED_SPECS) if (s.id === 'hj-man') s.weight = 0.5; });
  const jump = async (dx, dz) => { await page.evaluate(([x, z]) => { const d = window.__gtaDebug, b = d.player.body.pos; b.x += x; b.z += z; }, [dx, dz]); for (let i = 0; i < 8; i++) { await page.evaluate(() => { window.__gtaDebug.step(60); window.__gtaRocketDress?.(50); }); await page.waitForTimeout(1500); } };
  for (const [dx, dz] of [[220, 0], [-220, 0]]) { await jump(dx, dz); console.log('after move', JSON.stringify(await count())); }
  // the five, dealt through the crowd's own hook (Pedestrian.rocket) and stood by the player for the lens: a walking pose each
  const placed = await page.evaluate(async () => {
    const d = window.__gtaDebug, { Pedestrian } = await import('/src/entities/Pedestrian.ts'), { Rng } = await import('/src/core/Rng.ts');
    const { AnimController } = await import('/src/entities/anim/controller.ts'), { PED_GAIT, PLAYER_GAIT } = await import('/src/entities/anim/gait.ts');
    const got = new Map();
    for (let i = 0; i < 900 && got.size < 5; i++) {
      const m = Pedestrian.rocket(new Rng(`h${i}`), `hasidic-picture-${i}`);
      if (m && typeof m !== 'string' && String(m.group.userData.rocket).startsWith('Hasid') && !got.has(m.group.userData.rocket)) got.set(m.group.userData.rocket, m);
      if (i % 10 === 9) await new Promise((r) => setTimeout(r, 700));
    }
    const o = d.player.object3D, P = o.position, y = o.rotation.y, f = [-Math.sin(y), -Math.cos(y)], r = [Math.cos(y), -Math.sin(y)];
    for (const p of d.traffic.peds) p.object3D.visible = false;
    o.visible = false;
    let i = 0;
    for (const m of got.values()) {
      const g = m.group, along = 4.2 + (i % 2) * 1.1, side = (i - (got.size - 1) / 2) * 0.8, anim = new AnimController(m, PED_GAIT ?? PLAYER_GAIT);
      for (let k = 0; k < 60 + i * 11; k++) anim.update(1 / 60, { speed: 1.2 });
      g.position.set(P.x + f[0] * along + r[0] * side, P.y, P.z + f[1] * along + r[1] * side); g.rotation.y = y + Math.PI; d.scene.add(g); g.updateMatrixWorld(true); i++;
    }
    d.setFreeCam(P.x - f[0] * 0.2, P.y + 1.55, P.z - f[1] * 0.2, P.x + f[0] * 4.5, P.y + 0.95, P.z + f[1] * 4.5);
    return [...got.keys()];
  });
  console.log('in the picture', placed);
  let c = await cap(); c = await cap(); save('street', c.url); console.log('draws', c.total, 'tris', c.tris);
} catch (e) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
