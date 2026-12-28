// FRIENDS2: Los at the decks and in the crates, in the running game (canvas hidden, stepped by hand, software drawing).
//   scripts/swarm-render.sh node scripts/dev/friends-inside-shoot.mjs <outDir> [--q medium] [--port 4631]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4631)), q = arg('q', 'medium'), extra = arg('extra', '');
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, '--bypass-lock', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real${extra}`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(12); d.step(5); d.tutorial?.cancel?.(); d.inventory.setFlag('aftersloth.unlocked'); });
  console.log('friends', await page.evaluate(async () => { const d = window.__gtaDebug; for (let i = 0; i < 80 && !d.traffic.npc?.friends; i++) { d.step(10); await new Promise((r) => setTimeout(r, 250)); } return !!d.traffic.npc?.friends; }));

  /** into a room at an hour, by its own door */
  const enter = (id, hour) => page.evaluate(async ({ id, hour }) => {
    const d = window.__gtaDebug;
    d.setHour(hour);
    const w = (d.interiors.cur = id, d.interiors.doorway); d.interiors.cur = null;
    d.teleport(w.x, w.z, w.heading + Math.PI); d.step(30);
    // near the door for a while, so his body is asked for and arrives
    for (let i = 0; i < 60; i++) { d.step(10); await new Promise((r) => setTimeout(r, 200)); }
    d.interiors.tryEnter({ x: w.x, z: w.z });
    for (let i = 0; i < 40; i++) { d.interiors.update(1 / 20); d.step(1); }
    const inside = d.traffic.npc.friends.inside;
    for (let i = 0; i < 100 && !inside.model; i++) { inside.friends.o.host.seen = () => false; d.interiors.update(1 / 20); await new Promise((r) => setTimeout(r, 200)); }
    inside.friends.o.host.seen = undefined;
    return { room: d.interiors.current, there: !!inside.model, body: inside.model?.group.userData.rocket ?? 'our own' };
  }, { id, hour });

  /** a frame from `cam` to `to`, both in the room's own coordinates, `run` sixtieths further on */
  const shot = async (name, origin, cam, to, run) => {
    const r = await page.evaluate(async ({ origin, cam, to, run }) => {
      const d = window.__gtaDebug; d.player.object3D.visible = false;
      d.setFreeCam(origin.x + cam[0], cam[1], origin.z + cam[2], origin.x + to[0], to[1], origin.z + to[2]);
      for (let i = 0; i < run; i++) { d.interiors.update(1 / 30); d.step(1); }
      for (let i = 0; i < 4; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 150)); }
      const s = d.renderOnce(), url = d.renderer.domElement.toDataURL('image/jpeg', 0.9);
      const m = d.traffic.npc.friends.inside.model; let hands = null;
      if (m) { const h = m.group.userData.hands; hands = [['holdL', 0], ['holdR', 1]].map(([k, i]) => { const v = m.elbows[i].position.clone().copy(h[k]); m.elbows[i].localToWorld(v); return [+(v.x - origin.x).toFixed(2), +v.y.toFixed(2), +(v.z - origin.z).toFixed(2)]; }); }
      return { url, total: s.total, tris: s.triangles, hands };
    }, { origin, cam, to, run });
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(name, 'draws', r.total, 'tris', r.tris, 'hands', JSON.stringify(r.hands));
  };

  const club = { x: 3000, z: 3120 }, deli = { x: 3000, z: 3000 };
  console.log('club', JSON.stringify(await enter('club', 23)));
  await shot('club-floor', club, [0.9, 1.9, -2.8], [0, 1.4, -6], 20);
  await shot('club-side', club, [-2.1, 1.85, -5.6], [0, 1.3, -5.8], 7);
  await shot('club-over', club, [0.5, 2.5, -6.6], [-0.1, 1.25, -5.4], 11);
  await page.evaluate(() => { const d = window.__gtaDebug; d.teleport(3000, 3120 - 4.6, 0); d.traffic.npc.friends.inside.booth(); });
  await shot('club-aside', club, [0.9, 2.1, -2.4], [-0.3, 1.3, -6], 90);
  await page.evaluate(async () => { const d = window.__gtaDebug; d.interiors.exit(); for (let i = 0; i < 40; i++) d.interiors.update(1 / 20); d.step(5); });
  console.log('shop', JSON.stringify(await enter('deli', 14)));
  await shot('crates-back', deli, [-1.0, 1.95, 2.9], [-2.6, 1.05, 1.3], 20);
  await shot('crates-front', deli, [-3.9, 1.75, 0.1], [-2.5, 1.15, 1.6], 8);
  await shot('crates-sleeve', deli, [-1.2, 1.7, 0.6], [-2.5, 1.2, 1.5], 64);
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
