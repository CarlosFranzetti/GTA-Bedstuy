// FRIENDS1: the two friends in the running game (canvas hidden, stepped by hand, software drawing), and what they cost in draws and triangles.
//   scripts/swarm-render.sh node scripts/dev/friends-shoot.mjs <outDir> [--q medium] [--port 4621] [--only day,cart,coyotto]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4621)), q = arg('q', 'medium'), only = arg('only', 'day,cart,coyotto').split(',');
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => window.__gtaDebug.stopLoop());

  /** stand the player at a place at an hour, load the street, and wait for them (nobody is "looking" while they arrive) */
  const go = (hour, at, names) => page.evaluate(async ({ hour, at, names }) => {
    const d = window.__gtaDebug;
    d.setHour(hour); d.teleport(at[0], at[1], 0);
    const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(at[0], at[1], 2); await rw?.landmarks?.settle(at[0], at[1], 2);
    const fr = () => d.traffic.npc?.friends;
    for (let i = 0; i < 60 && !fr(); i++) { d.step(15); await new Promise((r) => setTimeout(r, 250)); }
    if (!fr()) return { none: true };
    const k = fr(); k.o.host.seen = () => false;
    for (const f of k.all) if (f.ped && f.doing !== f.want) k.remove(f);
    for (let i = 0; i < 400 && !names.every((n) => k[n].ped); i++) { d.step(20); await new Promise((r) => setTimeout(r, 150)); }
    for (let i = 0; i < 20; i++) { d.step(15); await new Promise((r) => setTimeout(r, 120)); }
    k.o.host.seen = undefined;
    return Object.fromEntries(k.all.map((f) => [f.key, f.ped ? { doing: f.doing, x: +f.ped.body.pos.x.toFixed(2), z: +f.ped.body.pos.z.toFixed(2), body: f.ped.object3D.children[0]?.userData.rocket ?? f.ped.object3D.userData.rocket } : null]));
  }, { hour, at, names });

  /** put one of them on a given stretch of his round: at the point nearest (x, z) whose way on goes `dz` */
  const set = (name, x, z, dz, run) => page.evaluate(async ({ name, x, z, dz, run }) => {
    const d = window.__gtaDebug, k = d.traffic.npc.friends, f = k[name], P = f.path, n = P.length;
    let best = -1, far = 1e9;
    for (let i = 0; i < n; i++) { const way = P[(i + 2) % n].z - P[i].z; if (dz && Math.sign(way) !== Math.sign(dz)) continue; const e = Math.hypot(P[i].x - x, P[i].z - z); if (e < far) { far = e; best = i; } }
    const p = f.ped, q = P[(best + 2) % n], h = Math.atan2(q.x - P[best].x, -(q.z - P[best].z));
    p.body.pos.x = P[best].x; p.body.pos.z = P[best].z; p.body.heading = h; f.next = (best + 1) % n;
    if (name === 'berserker' && k.cart) { const c = k.cart; c.axle.x = p.body.pos.x - Math.sin(h) * 1.4; c.axle.z = p.body.pos.z + Math.cos(h) * 1.4; }
    for (let i = 0; i < run; i++) d.step(1);
    return { x: p.body.pos.x, z: p.body.pos.z, h: p.body.heading, cart: k.cart ? { x: k.cart.group.position.x, z: k.cart.group.position.z, yaw: k.cart.group.rotation.y } : null };
  }, { name, x, z, dz, run });

  /** a picture from `cam` to `to` (heights above the ground there); with `cost`, the same frame again without the two and the cart */
  const shot = async (name, cam, to, cost) => {
    const r = await page.evaluate(async ([cam, to, cost]) => {
      const d = window.__gtaDebug, g = (await import('/src/world/Ground.ts')).groundAt; d.player.object3D.visible = false;
      d.setFreeCam(cam[0], g(to[0], to[2]) + cam[1], cam[2], to[0], g(to[0], to[2]) + to[1], to[2]);
      for (let i = 0; i < 5; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 150)); }
      const s = d.renderOnce(), url = d.renderer.domElement.toDataURL('image/jpeg', 0.9);
      let without = null;
      if (cost) {
        const k = d.traffic.npc.friends, list = [k.los.ped?.object3D, k.berserker.ped?.object3D, k.cart?.group].filter(Boolean);
        for (const o of list) o.visible = false; const w = d.renderOnce(); without = { total: w.total, triangles: w.triangles }; for (const o of list) o.visible = true;
      }
      return { url, total: s.total, tris: s.triangles, without };
    }, [cam, to, cost]);
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(name, 'draws', r.total, 'tris', r.tris, r.without ? `without them: draws ${r.without.total} tris ${r.without.triangles}` : '');
  };

  if (only.includes('day')) {
    console.log('day', JSON.stringify(await go(15, [4, 45], ['los', 'berserker'])));
    const l = await set('los', 9.3, 33, 1, 45);
    await shot('friends-los-day', [l.x - 1.7, 1.6, l.z + 3.2], [l.x, 1.15, l.z], true);
  }
  if (only.includes('cart')) {
    console.log('cart', JSON.stringify(await go(11, [-2, 40], ['berserker'])));
    let c = await set('berserker', 9.9, 30, 1, 150);
    console.log(JSON.stringify(c));
    await shot('friends-cart-1', [c.x - 3.6, 1.6, c.z + 2.4], [c.x, 1.0, c.z + 0.2], true);
    c = await set('berserker', 9.9, 44, 1, 90);
    await shot('friends-cart-2', [c.x - 2.6, 1.7, c.z - 2.6], [c.x, 1.0, c.z + 0.4], true);
    // the far turn: started short of it and stopped with him round the bend and the cart still coming
    await set('berserker', 9.9, 60, 1, 1);
    c = await page.evaluate(async () => { const d = window.__gtaDebug, p = d.traffic.npc.friends.berserker.ped; for (let i = 0; i < 900 && !(p.body.pos.z > 62.2 && p.body.pos.x < 9.4); i++) d.step(1); const k = d.traffic.npc.friends.cart; return { x: p.body.pos.x, z: p.body.pos.z, cart: { x: k.group.position.x, z: k.group.position.z, yaw: k.group.rotation.y } }; });
    console.log('turn', JSON.stringify(c));
    await shot('friends-cart-3', [5.6, 3.4, 59.6], [9.2, 0.6, 62.2], true);
  }
  if (only.includes('walk')) {
    // two game minutes of their rounds against the street's real furniture: how far each gets, and the longest either stands still
    console.log('walk', JSON.stringify(await go(11, [-2, 30], ['los', 'berserker'])));
    console.log('rounds', JSON.stringify(await page.evaluate(async () => {
      const d = window.__gtaDebug, k = d.traffic.npc.friends, res = { camera: !!k.camera };
      const t = Object.fromEntries(k.all.map((f) => [f.key, { way: 0, still: 0, worst: 0, jump: 0, at: null, x0: 99, x1: -99, z0: 999, z1: -999, lost: 0 }]));
      for (let s = 0; s < 480; s++) {
        d.step(15); if (s % 40 === 0) await new Promise((r) => setTimeout(r, 30));
        for (const f of k.all) { const m = t[f.key], p = f.ped?.body.pos; if (!p) { m.lost++; m.at = null; continue; }
          if (m.at) { const e = Math.hypot(p.x - m.at.x, p.z - m.at.z); m.way += e; m.jump = Math.max(m.jump, e); m.still = e < 0.05 ? m.still + 0.25 : 0; m.worst = Math.max(m.worst, m.still); }
          m.at = { x: p.x, z: p.z }; m.x0 = Math.min(m.x0, p.x); m.x1 = Math.max(m.x1, p.x); m.z0 = Math.min(m.z0, p.z); m.z1 = Math.max(m.z1, p.z); }
      }
      for (const m of Object.values(t)) { delete m.at; delete m.still; for (const key in m) m[key] = +m[key].toFixed(2); }
      return { ...res, ...t };
    })));
  }
  if (only.includes('probe')) {
    // what stands on the pavement of the cart's block, and what he does there: a map of free ground, then his positions second by second
    console.log('probe', JSON.stringify(await go(11, [-2, 40], ['berserker'])));
    console.log(await page.evaluate(() => {
      const d = window.__gtaDebug, k = d.traffic.npc.friends, rows = [];
      for (const side of [1, -1]) for (let z = 12; z <= 70; z += 1) { let row = `${side} z${z} `; for (let x = 7; x <= 11.4; x += 0.2) row += k.o.host.solidAt({ x: side * x, z }, 0.35) ? '#' : '.'; rows.push(row); }
      return rows.join('\n');
    }));
    console.log(await page.evaluate(() => {
      const d = window.__gtaDebug, k = d.traffic.npc.friends, f = k.berserker, out = [];
      for (let s = 0; s < 100; s++) { d.step(60); const p = f.ped?.body.pos; if (!p) { out.push('gone'); continue; } const to = f.path[f.next]; out.push(`${s} p ${p.x.toFixed(2)},${p.z.toFixed(2)} to ${to.x.toFixed(2)},${to.z.toFixed(2)} next ${f.next}/${f.path.length} axle ${k.cart?.axle.x.toFixed(2)},${k.cart?.axle.z.toFixed(2)} aside ${f.asideUntil.toFixed(1)} dodged ${k.tally.dodged} rescues ${d.physics?.rescues ?? ''}`); }
      return out.join('\n');
    }));
  }
  if (only.includes('coyotto')) {
    console.log('coyotto', JSON.stringify(await go(21.6, [-6, 158], ['los', 'berserker'])));
    await page.evaluate(async () => { const d = window.__gtaDebug; for (let i = 0; i < 30; i++) { d.step(20); await new Promise((r) => setTimeout(r, 120)); } });
    await shot('friends-coyotto', [5.3, 1.6, 144.9], [8.5, 1.15, 142.6], true);
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
