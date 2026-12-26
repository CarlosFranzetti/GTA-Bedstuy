// RP-NAMED: the player from behind and in front, in the running game, with the lines handed to the lead put into the SERVED copy of src/main.ts
// (the file itself is not edited):  scripts/swarm-render.sh node scripts/dev/rp-named-ingame.mjs <outDir> [--q medium] [--port 4542] [--off]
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
  // the change asked of the lead, applied to the served module only
  if (!a.includes('--off')) await page.route('**/src/main.ts*', async (r) => {
    const res = await r.fetch(); let t = await res.text();
    const at = t.indexOf('const player = new Player(');
    const old = /if \([^\n]*?\)\s*await \(await import\([^\n]*?rocketSwitch[^\n]*?maybeEnableRocket\(quality\);/;
    console.log('patch main', at > 0, old.test(t));
    t = t.replace(old, '');
    t = t.replace('const player = new Player(', "if (await (await import('/src/entities/rocketSwitch.ts')).maybeEnableRocket('medium', scene)) await (await import('/src/entities/models/rocketNamed.ts')).enableRocketNamed();\nconst player = new Player(");
    await r.fulfill({ response: res, body: t });
  });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=${map}&rocket=1`, { waitUntil: 'commit', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); d.step(200); try { d.tutorial?.skip?.(); } catch { /* none */ } });
  const cap = () => page.evaluate(() => { const d = window.__gtaDebug; const r = d.renderOnce(); return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: r.total, tris: r.triangles }; });
  const info = await page.evaluate(() => { const d = window.__gtaDebug; let who = null; d.player.object3D.traverse((o) => { who ??= o.userData.rocket ?? null; });
    return { player: who, peds: d.traffic.peds.length, rocket: d.traffic.peds.filter((p) => p.object3D.userData.rocket).length }; });
  console.log('people', JSON.stringify(info));
  let c = await cap(); c = await cap(); save('start', c.url); console.log('start draws', c.total, 'tris', c.tris);
  await page.evaluate(() => { for (const p of window.__gtaDebug.traffic.peds) p.object3D.visible = false; });      // so nobody stands between the lens and the player
  for (const [name, back] of [['player-front', 2.9], ['player-behind', -2.9]]) {
    await page.evaluate((b) => { const d = window.__gtaDebug, o = d.player.object3D, y = o.rotation.y, P = o.position; d.setFreeCam(P.x - Math.sin(y) * b + Math.cos(y) * 0.5, P.y + 1.55, P.z - Math.cos(y) * b - Math.sin(y) * 0.5, P.x, P.y + 1.0, P.z); }, back);
    c = await cap(); c = await cap(); save(name, c.url); console.log(name, 'draws', c.total, 'tris', c.tris);
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
