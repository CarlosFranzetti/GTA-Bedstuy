// FRIENDS4: Los Fiesta's looks, what he does, and Berserker's shout and drop-off, in the running game (canvas hidden, stepped by hand, software drawing).
//   scripts/swarm-render.sh node scripts/dev/friends4-shoot.mjs <outDir> [--q low] [--port 4634] [--only looks,heavy,karate,taco,shop,shout,bit]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4634)), q = arg('q', 'low'), only = arg('only', 'looks,heavy,karate,taco,shop,shout,bit').split(',');
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  // other seats edit files while this runs: the dev server's client would reload the page under us, so it gets a client that never does
  await page.route('**/@vite/client', (r) => r.fulfill({ contentType: 'text/javascript', body: "export const createHotContext = () => ({ accept() {}, acceptExports() {}, dispose() {}, prune() {}, invalidate() {}, on() {}, off() {}, send() {}, data: {} }); export const updateStyle = (id, css) => { let s = document.querySelector(`style[data-vite-dev-id=\"${id}\"]`); if (!s) { s = document.createElement('style'); s.setAttribute('data-vite-dev-id', id); document.head.appendChild(s); } s.textContent = css; }; export const removeStyle = () => {}; export const injectQuery = (u) => u; export class ErrorOverlay {}" }));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(12); d.step(5); d.tutorial?.cancel?.(); });

  /** the player at a place at an hour; waits for the named ones (nobody is "looking" while they arrive); `look`: Los's look, by its letters */
  const go = (hour, at, names, look) => page.evaluate(async ({ hour, at, names, look }) => {
    const d = window.__gtaDebug, L = await import('/src/game/npc/friendsLooks.ts');
    d.setHour(hour); d.teleport(at[0], at[1], 0);
    const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(at[0], at[1], 2); await rw?.landmarks?.settle(at[0], at[1], 2);
    const fr = () => d.traffic.npc?.friends;
    for (let i = 0; i < 60 && !fr(); i++) { d.step(15); await new Promise((r) => setTimeout(r, 250)); }
    if (!fr()) return { none: true };
    const k = fr(); k.o.host.seen = () => false;
    if (look !== undefined) { const forced = L.lookOfId('cameo-losfiesta-' + look); Object.defineProperty(k, 'look', { get: () => forced, set: () => {}, configurable: true }); if (k.los.ped) k.remove(k.los); }
    if (!window.__said) { window.__said = []; const say = k.missions.say.bind(k.missions); k.missions.say = (w, t) => { window.__said.push(`${w}: ${t}`); say(w, t); }; k.dropOff.nextTry = 1e9; }
    for (const f of k.all) if (f.ped && f.doing !== f.want) k.remove(f);
    for (let i = 0; i < 400 && !names.every((n) => k[n].ped); i++) { d.step(20); await new Promise((r) => setTimeout(r, 150)); }
    for (let i = 0; i < 14; i++) { d.step(15); await new Promise((r) => setTimeout(r, 100)); }
    k.o.host.seen = undefined;
    return Object.fromEntries(k.all.map((f) => [f.key, f.ped ? { doing: f.doing, id: f.spec.id, x: +f.ped.body.pos.x.toFixed(2), z: +f.ped.body.pos.z.toFixed(2), body: f.ped.object3D.children[0]?.userData.rocket ?? f.ped.object3D.userData.rocket ?? 'our own' } : null]));
  }, { hour, at, names, look });

  /** a picture from `cam` to `to` (heights above the ground at `to`), `run` frames further on */
  const shot = async (name, cam, to, run = 0) => {
    const r = await page.evaluate(async ([cam, to, run]) => {
      const d = window.__gtaDebug, g = (await import('/src/world/Ground.ts')).groundAt; d.player.object3D.visible = false;
      for (let i = 0; i < run; i++) d.step(1);
      d.setFreeCam(cam[0], g(to[0], to[2]) + cam[1], cam[2], to[0], g(to[0], to[2]) + to[1], to[2]);
      for (let i = 0; i < 4; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 120)); }
      const s = d.renderOnce(), url = d.renderer.domElement.toDataURL('image/jpeg', 0.9);
      return { url, total: s.total, tris: s.triangles };
    }, [cam, to, run]);
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(name, 'draws', r.total, 'tris', r.tris);
  };
  const said = () => page.evaluate(() => { const s = window.__said ?? []; window.__said = s.slice(s.length); return s; });
  const STOOP = [10.7, 34], away = [9.3, 50];

  if (only.includes('looks')) for (const key of arg('looks', ',c,b,k,cb,ck,bk,cbk').split(',')) {
    console.log('look', key || 'base', JSON.stringify(await go(10.5, away, ['los'], key)));
    await shot(`look-${key || 'base'}`, [8.25, 1.5, 34.7], [STOOP[0], 1.08, STOOP[1]]);
    if (key === 'k' || key === 'cbk') await shot(`look-${key}-head`, [9.75, 1.72, 34.35], [STOOP[0], 1.66, STOOP[1]]);
  }
  if (only.includes('heavy')) for (const key of ['', 'h', 'bh']) {
    console.log('look', key || 'base', JSON.stringify(await go(10.5, away, ['los'], key)));
    await page.evaluate(() => { window.__gtaDebug.traffic.npc.friends.karate(null); });
    await shot(`heavy-${key || 'base'}-side`, [10.7, 1.25, 32.1], [STOOP[0], 1.15, STOOP[1]]);
    await shot(`heavy-${key || 'base'}-front`, [8.25, 1.5, 34.0], [STOOP[0], 1.08, STOOP[1]]);
  }
  if (only.includes('karate')) {
    console.log('karate', JSON.stringify(await go(10.5, away, ['los'], '')));
    for (const move of ['stance', 'punch', 'block', 'kick']) {
      await page.evaluate((move) => { window.__gtaDebug.traffic.npc.friends.karate(move); }, move);
      await shot(`karate-${move}`, [9.0, 1.4, 31.6], [STOOP[0], 1.05, STOOP[1]], 20);
    }
    await page.evaluate(() => { window.__gtaDebug.traffic.npc.friends.karate(null); });
    console.log('kata starts', await page.evaluate(() => window.__gtaDebug.traffic.npc.friends.startKata()));
    await shot('karate-idle-kick', [9.0, 1.4, 31.6], [STOOP[0], 1.05, STOOP[1]], 136);
  }
  if (only.includes('taco')) {
    console.log('taco', JSON.stringify(await go(18.6, [9.3, 118], ['los'], 'k')));
    const up = await page.evaluate(async () => { const d = window.__gtaDebug, k = d.traffic.npc.friends, M = await import('/src/game/npc/friendsMoves.ts'); let n = 0; while (M.biteAt(k.clock) < 0.95 && n++ < 900) d.step(1); return { bite: M.biteAt(k.clock), prop: !!k.los.prop, at: k.los.ped && [k.los.ped.body.pos.x, k.los.ped.body.pos.z] }; });
    console.log('bite', JSON.stringify(up));
    await shot('taco-bite', [9.9, 1.55, 138.9], [7.75, 1.2, 136.9]);
    await shot('taco-truck', [11.2, 1.9, 141.5], [6.6, 1.2, 136.0], 150);
  }
  if (only.includes('shout') || only.includes('bit')) {
    console.log('cart', JSON.stringify(await go(11, [-2, 40], ['berserker'])));
    await said();
    const b = await page.evaluate(() => { const d = window.__gtaDebug, k = d.traffic.npc.friends, p = k.berserker.ped.body.pos; k.shoutAt = 0; d.teleport(p.x - 5, p.z + 1, 0); for (let i = 0; i < 100; i++) d.step(1); return { x: p.x, z: p.z, shouts: k.tally.shouts, doing: k.berserker.doing, cart: !!k.cart }; });
    console.log('shout while pulling', JSON.stringify(b), JSON.stringify(await said()));
    await shot('berserker-shout', [b.x - 4.2, 1.6, b.z + 2.2], [b.x, 1.0, b.z + 0.6]);
  }
  if (only.includes('bit')) {
    const at = (dx, dz) => page.evaluate(([dx, dz]) => { const d = window.__gtaDebug, k = d.traffic.npc.friends, p = k.berserker.ped.body.pos; d.teleport(p.x + dx, p.z + dz, 0); return [p.x, p.z]; }, [dx, dz]);
    const state = () => page.evaluate(() => { const d = window.__gtaDebug, k = d.traffic.npc.friends, p = k.berserker.ped?.body.pos; return { state: k.dropOff.state, z: p && +p.z.toFixed(1), x: p && +p.x.toFixed(1), tally: k.dropOff.tally, index: k.missions.objectiveIndex, active: k.missions.isActive }; });
    let p = await at(-6, 0.5);
    console.log('begin', await page.evaluate(() => window.__gtaDebug.traffic.npc.friends.dropOff.begin()));
    for (let i = 0; i < 40 && (await state()).state === 'come'; i++) await page.evaluate(() => window.__gtaDebug.step(10));
    p = await page.evaluate(() => { const k = window.__gtaDebug.traffic.npc.friends, q = k.berserker.ped.body.pos; return [q.x, q.z, k.playerPos.x, k.playerPos.z]; });
    console.log('ask', JSON.stringify(await state()), JSON.stringify(await said()));
    await shot('bit-ask', [p[2] - 1.2, 1.7, p[3] + 2.6], [p[0], 1.1, p[1]], 30);
    // the player runs after him, six metres behind
    for (let i = 0; i < 60; i++) {
      const s = await state(); if (s.state !== 'ask' && s.state !== 'run') break;
      await page.evaluate(() => { const d = window.__gtaDebug, q = d.traffic.npc.friends.berserker.ped.body.pos; for (let j = 0; j < 30; j++) { d.teleport(q.x - 0.8, q.z - 6, 0); d.step(1); } });
      if (i === 5) { const q = await at(-0.8, -6); await shot('bit-run', [q[0] - 2.6, 1.7, q[1] + 6.5], [q[0], 1.0, q[1] + 0.5]); }
    }
    console.log('door', JSON.stringify(await state()), JSON.stringify(await said()));
    const door = await page.evaluate(() => { const k = window.__gtaDebug.traffic.npc.friends, c = k.cart.axle, q = k.berserker.ped.body.pos; return { door: k.dropOff.door, cart: [c.x, c.z], he: [q.x, q.z] }; });
    console.log(JSON.stringify(door));
    if (door.door) {
      await shot('bit-door', [door.he[0] - 4.5, 2.0, door.he[1] - 3.2], [door.he[0] + 0.6, 0.8, door.he[1] + 1.2]);
      const money = () => page.evaluate(() => { const d = window.__gtaDebug; return d.player?.money ?? d.inventory?.money ?? d.inventory?.cash ?? null; });
      console.log('money before', await money());
      // to the cart, then cart and stoop three times
      for (let i = 0; i < 8; i++) {
        const to = i % 2 === 0 ? [door.cart[0] + 0.9, door.cart[1] + 0.2] : [door.door.x - 0.3, door.door.z];
        await page.evaluate(([x, z]) => { const d = window.__gtaDebug; d.teleport(x, z, 0); for (let j = 0; j < 45; j++) d.step(1); }, to);
        console.log(i, JSON.stringify(await state()));
        if (i === 3) await shot('bit-carry', [door.he[0] - 4.5, 2.0, door.he[1] - 3.2], [door.he[0] + 0.6, 0.8, door.he[1] + 1.2]);
      }
      await shot('bit-done', [door.he[0] - 4.5, 2.0, door.he[1] - 3.2], [door.he[0] + 0.6, 0.8, door.he[1] + 1.2], 60);
      console.log('after', JSON.stringify(await state()), JSON.stringify(await said()), 'money', await money());
    }
  }
  if (only.includes('shop')) {
    const r = await page.evaluate(async () => {
      const d = window.__gtaDebug; d.setHour(14);
      const w = (d.interiors.cur = 'deli', d.interiors.doorway); d.interiors.cur = null;
      d.teleport(w.x, w.z, w.heading + Math.PI); d.step(30);
      for (let i = 0; i < 60; i++) { d.step(10); await new Promise((r) => setTimeout(r, 200)); }
      d.interiors.tryEnter({ x: w.x, z: w.z });
      for (let i = 0; i < 40; i++) { d.interiors.update(1 / 20); d.step(1); }
      const inside = d.traffic.npc.friends.inside;
      for (let i = 0; i < 100 && !inside.model; i++) { inside.friends.o.host.seen = () => false; d.interiors.update(1 / 20); await new Promise((r) => setTimeout(r, 200)); }
      inside.friends.o.host.seen = undefined; inside.age = 30;
      return { room: d.interiors.current, there: !!inside.model };
    });
    console.log('shop', JSON.stringify(r));
    const O = { x: 3000, z: 3000 };
    const room = async (name, cam, to, until) => {
      const x = await page.evaluate(async ({ O, cam, to, until }) => {
        const d = window.__gtaDebug, inside = d.traffic.npc.friends.inside; d.player.object3D.visible = false;
        for (let i = 0; i < 900 && inside.buyT < until && inside.model; i++) { d.interiors.update(1 / 30); d.step(1); }
        d.setFreeCam(O.x + cam[0], cam[1], O.z + cam[2], O.x + to[0], to[1], O.z + to[2]);
        for (let i = 0; i < 4; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 120)); }
        d.renderOnce(); return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), buyT: inside.buyT, there: !!inside.model };
      }, { O, cam, to, until });
      writeFileSync(`${out}/${name}.jpg`, Buffer.from(x.url.split(',')[1], 'base64')); console.log(name, 'buyT', x.buyT, 'there', x.there);
    };
    await room('shop-counter', [-1.6, 1.7, 3.2], [0.95, 1.1, 1.25], 6.6);
    await room('shop-bag', [-2.2, 1.7, 0.4], [0.4, 1.0, 2.6], 11.2);
    console.log('left', JSON.stringify(await page.evaluate(() => { const d = window.__gtaDebug, k = d.traffic.npc.friends; for (let i = 0; i < 120; i++) { d.interiors.update(1 / 30); d.step(1); } return { there: !!k.inside.model, bought: k.tally.bought, soldBackIn3: k.soldBack(k.boughtDay + 3) }; })), JSON.stringify(await said()));
  }
} catch (e) { console.error('FAILED', e); code = 1; }
console.log('page errors', errors.length, errors.slice(0, 5));
await browser.close(); srv.kill();
process.exit(code || (errors.length ? 1 : 0));
