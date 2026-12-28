// CLUBROOM: the Aftersloth room in the running game (canvas hidden, stepped by hand, software drawing): the same views every run,
// draws and triangles for each, twenty visits for leaks.
//   scripts/swarm-render.sh node scripts/dev/club-shoot.mjs <outDir> [--q medium] [--port 4651] [--root <other checkout>] [--visits 20]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const ROOT = resolve(arg('root', resolve(dirname(fileURLToPath(import.meta.url)), '../..')));
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4651)), q = arg('q', 'medium'), extra = arg('extra', '');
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
  page.on('console', (m) => { if (m.text().startsWith('people ')) console.log(m.text()); });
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
    // CLUB2: the longest single room frame on the way in, and who is in the room after it
    let worst = 0, n = 0; const long = []; const frame = () => { const a = performance.now(); d.interiors.update(1 / 20); const ms = performance.now() - a; worst = Math.max(worst, ms); if (ms > 40) long.push(n + ':' + ms.toFixed(0)); n++; };
    for (let i = 0; i < 40; i++) { frame(); d.step(1); }
    for (let i = 0; i < 60; i++) { frame(); d.step(1); await new Promise((r) => setTimeout(r, 200)); }
    const room = d.interiors.rooms.get(id), folk = room?.group.children.filter((c) => c.name === 'human').map((c) => c.userData.rocket ?? 'own');
    if (folk) console.log('people ' + folk.length + ' worst room frame ms ' + worst.toFixed(0) + ' long ' + long.join(',') + ' ' + folk.join(' '));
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

  const club = { x: 3000, z: 3120 };
  console.log('club', JSON.stringify(await enter('club', 23)));
  /** the game's own camera, the player stood at (x, z) facing `heading` */
  const own = async (name, x, z, heading) => {
    const r = await page.evaluate(async ({ x, z, heading }) => {
      const d = window.__gtaDebug; d.player.object3D.visible = true; d.clearFreeCam();
      d.teleport(3000 + x, 3120 + z, heading);
      for (let i = 0; i < 40; i++) { d.interiors.update(1 / 30); d.step(1); }
      d.settle(90);
      for (let i = 0; i < 4; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 150)); }
      const s = d.renderOnce();
      const p = d.player.body.pos, c = d.cam.camera.position;
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: s.total, tris: s.triangles, at: [p.x - 3000, p.z - 3120, c.x - 3000, c.y, c.z - 3120].map((v) => +v.toFixed(2)) };
    }, { x, z, heading });
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(name, 'draws', r.total, 'tris', r.tris, r.at ? 'player x,z camera x,y,z ' + JSON.stringify(r.at) : '');
  };
  await shot('floor', club, [1.5, 1.85, -1.6], [-0.1, 1.45, -6], 20);
  await shot('decks', club, [0.75, 2.45, -4.75], [-0.1, 1.25, -5.65], 7);
  await shot('hands', club, [-0.15, 2.3, -6.75], [0.05, 1.3, -5.45], 9);
  await shot('booth-room', club, [-1.5, 2.55, -6.8], [1.0, 0.9, 1.0], 11);
  await shot('door', club, [-2.5, 2.2, 0.5], [0.8, 1.4, 7], 13);
  await shot('bar', club, [3.6, 2.1, -1.4], [9, 1.2, 1.8], 8);
  await shot('west', club, [-3.5, 2.4, 4.0], [-9, 1.0, -1], 8);
  await own('own-spawn', 0, 5.5, 0);
  await page.evaluate(() => { window.__gtaDebug.teleport(3000, 3120 - 4.6, 0); window.__gtaDebug.traffic.npc.friends.inside.booth(); });
  await own('own-booth', 0, -4.6, 0);
  await shot('aside', club, [0.9, 2.1, -2.4], [-0.3, 1.3, -6], 90);
  const visits = Number(arg('visits', 0));
  if (visits) console.log('visits', JSON.stringify(await page.evaluate(async (n) => {
    const d = window.__gtaDebug, o = d.interiors.current;
    const count = () => ({ geo: d.renderer.info.memory.geometries, tex: d.renderer.info.memory.textures, programs: d.renderer.info.programs.length });
    const go = async () => {
      d.interiors.exit(); for (let i = 0; i < 40; i++) d.interiors.update(1 / 20); d.step(2); d.renderOnce();
      const w = (d.interiors.cur = 'club', d.interiors.doorway); d.interiors.cur = null; d.teleport(w.x, w.z, w.heading + Math.PI); d.step(2);
      d.interiors.tryEnter({ x: w.x, z: w.z }); for (let i = 0; i < 40; i++) d.interiors.update(1 / 20); d.step(2); d.renderOnce();
      await new Promise((r) => setTimeout(r, 30));
    };
    await go(); await go(); const first = count();
    const marks = [];
    for (let i = 1; i <= n; i++) { await go(); if (i % 5 === 0) marks.push(count()); }
    return { was: o, first, every5: marks };
  }, visits)));
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
