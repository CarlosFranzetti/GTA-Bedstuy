// LOSFIESTA: him outside COYOTTO on a Friday evening and outside the Afterloft at sunrise. Canvas hidden, stepped by hand, software drawing.
//   scripts/swarm-render.sh node scripts/dev/losfiesta-shoot.mjs <outDir> [--q low] [--port 4613] [--only bar,regulars,day]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
if (existsSync('/tmp/claude-0/s/790617274491/scratchpad/release-lock')) { console.log('release-lock: holding'); process.exit(75); }
const port = Number(arg('port', 4613)), q = arg('q', 'low'), only = arg('only', 'coyotto,cart,afterloft').split(',');
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1', VITE_CROWD: a.includes('--off') ? '' : '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); });

  // stand the player at a place at an hour, let the streets load and the people settle
  const go = async (hour, at, look, day = 4) => page.evaluate(async ({ hour, at, look, day }) => {
    const d = window.__gtaDebug;
    d.setHour(hour); d.teleport(at[0], at[1], 0);
    const c = () => d.traffic.npc?.crowd;
    for (let i = 0; i < 60 && !c(); i++) { d.step(15); await new Promise((r) => setTimeout(r, 250)); }
    if (!c()) return { none: true };
    c().day = day;
    // the game sends its own count of days (0 Monday): the pictures ask for a Friday
    if (!c().pinned) { const k = c(), u = k.update.bind(k); k.update = (dt, st) => u(dt, { ...st, day: k.pinned }); }
    c().pinned = day;
    const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(look[0], look[1], 2); await rw?.landmarks?.settle(look[0], look[1], 2);
    for (let i = 0; i < 50; i++) { d.step(20); await new Promise((r) => setTimeout(r, 120)); }
    const t = c();
    return { front: t.front ? { x: +t.front.group.position.x.toFixed(2), z: t.front.group.position.z, tris: t.front.triangles } : null, want: t.wanted(), peds: d.traffic.peds.length, limit: d.traffic.pedTarget,
      actors: [...t.actors.values()].map((x) => [x.key, x.state, +x.ped.body.pos.x.toFixed(1), +x.ped.body.pos.z.toFixed(1), x.ped.object3D.userData.rocket ?? x.ped.object3D.userData.pedVariant]) };
  }, { hour, at, look, day });
  const shot = async (name, cam, to) => {
    const r = await page.evaluate(async ([cam, to]) => {
      const d = window.__gtaDebug; d.player.object3D.visible = false;
      d.setFreeCam(cam[0], cam[1], cam[2], to[0], to[1], to[2]);
      for (let i = 0; i < 8; i++) { d.step(3); d.renderOnce(); await new Promise((r) => setTimeout(r, 200)); }
      const s = d.renderOnce();
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: s.total, tris: s.triangles };
    }, [cam, to]);
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(name, 'draws', r.total, 'tris', r.tris);
  };

  /** puts people in the street: [who, x, z, looks at x, looks at z, turned off by]; anybody standing where they stand steps out of the picture */
  const put = (list) => page.evaluate(async (list) => { const d = window.__gtaDebug, m = await import('/scripts/dev/losfiesta-load.ts'); for (const g of window.__cast ?? []) d.scene.remove(g); window.__cast = []; let y = 0;
    for (const [who, x, z, tx, tz, off] of list) { const yaw = Math.atan2(-(tx - x), -(tz - z)) + off, p = who === 'cart' ? await m.berserkerPulling(x, z, yaw) : await m.losFiesta(x, z, yaw, who === 'losfiesta' ? 1.5 : 3.1, who); d.scene.add(p.group); window.__cast.push(p.group); d.teleport(x, z, 0); d.step(1); y = (await import('/src/world/Ground.ts')).groundAt(x, z); for (const q of d.traffic.peds) if (Math.hypot(q.body.pos.x - x, q.body.pos.z - z) < (who === 'cart' ? 2 : 0.8)) q.object3D.visible = false; } return y; }, list);
  if (only.includes('coyotto')) {
    await go(21.6, [-6, 158], [11, 147]); const cam = [5.4, 143.0], y = await put([['losfiesta', 7.15, 145.9, ...cam, -0.35], ['berserker', 8.2, 145.0, ...cam, 0.35]]);
    await shot('coyotto-both', [cam[0], y + 1.55, cam[1]], [8.5, y + 1.36, 146.2]); await shot('coyotto-close', [6.2, y + 1.6, 143.8], [7.85, y + 1.42, 145.6]);
  }
  if (only.includes('cart')) {
    await go(16.4, [-6, 128], [8, 131]); const y = await put([['cart', 7.6, 132, 7.6, 160, 0]]);
    await shot('cart-1', [3.6, y + 1.45, 133.2], [7.4, y + 1.0, 131.2]); await shot('cart-2', [5.2, y + 1.55, 135.0], [7.5, y + 1.08, 131.5]);
  }
  if (only.includes('afterloft')) {
    const at = await page.evaluate(async () => { const d = window.__gtaDebug, { INTERIORS } = await import('/src/world/interiors/defs.ts'), door = INTERIORS.deli.door, side = { x: -door.outZ, z: door.outX }, c = () => d.traffic.npc?.cameo; d.clearFreeCam?.(); d.setHour(6.4); d.teleport(door.x + door.outX * 6 + side.x * 12, door.z + door.outZ * 6 + side.z * 12, 0);
      for (let i = 0; i < 160 && !c()?.ped; i++) { d.step(15); await new Promise((r) => setTimeout(r, 200)); } if (!c()?.ped) return null; const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(door.x, door.z, 2); await rw?.landmarks?.settle(door.x, door.z, 2); for (let i = 0; i < 16; i++) { d.step(30); await new Promise((r) => setTimeout(r, 200)); }
      const t = c(), p = t.ped.body.pos; return { x: p.x, z: p.z, front: t.spots.front, side: t.spots.side, door: t.spots.door }; });
    console.log('afterloft', JSON.stringify(at)); if (!at) throw new Error('no host at the door');
    const cam = [4.7, 22.3], y = await put([['losfiesta', 8.75, 21.95, ...cam, 0.25], ['berserker', 8.35, 23.2, ...cam, -0.3]]); await shot('afterloft-a', [cam[0], y + 1.55, cam[1]], [9.3, y + 1.55, 21.9]); await shot('afterloft-b', [5.9, y + 1.6, 23.6], [9.2, y + 1.5, 21.6]);
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
