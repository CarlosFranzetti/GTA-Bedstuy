// COYOTTOIN: Coyotto's inside in the running game (canvas hidden, stepped by hand, software drawing): in through the street door,
// the bar and its bend with the decks, a regular spinning from the customers' side, the booths, Lalila petted, the photobooth's
// strip, the banner and the poster, the big bathroom. Prints draws and triangles of every view and the longest room update on entry.
//   scripts/swarm-render.sh node scripts/dev/coyottoin-shoot.mjs <outDir> [--q low|medium] [--port 4671] [--root <frozen copy>]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const ROOT = resolve(arg('root', resolve(dirname(fileURLToPath(import.meta.url)), '../..')));
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4671)), q = arg('q', 'low'), extra = arg('extra', '');
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, '--bypass-lock', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
const O = { x: 4020, z: 3000 }, WC = { x: 4020, z: 3120 };
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'warning' && m.text().startsWith('coyotto')) errors.push(m.text().slice(0, 300)); if (m.text().startsWith('no door')) console.log(m.text()); });
  await page.addInitScript(() => { window.__opened = []; window.open = (...x) => { window.__opened.push(x); return null; }; });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real${extra}`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(22); d.step(5); d.tutorial?.cancel?.(); });
  // to the bar's pavement: the front goes up, and with it the inside goes on the door list
  const door = await page.evaluate(async () => {
    const d = window.__gtaDebug;
    for (let i = 0; i < 80 && !d.traffic.npc?.crowd; i++) { d.step(10); await new Promise((r) => setTimeout(r, 250)); }
    d.teleport(6.5, 147, Math.PI / 2);
    const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(8.6, 147, 2); await rw?.landmarks?.settle(8.6, 147, 2);
    let at = null;
    for (let i = 0; i < 150 && !at; i++) { d.step(10); await new Promise((r) => setTimeout(r, 200)); const f = d.traffic.npc?.crowd?.front; if (f && d.interiors.doorAt({ x: f.door.x, z: f.door.z })) at = { x: f.door.x, z: f.door.z }; }
    if (!at) { console.log('no door: crowd ' + !!d.traffic.npc?.crowd + ' front ' + !!d.traffic.npc?.crowd?.front + ' inside ' + !!d.traffic.npc?.crowd?.inside); return null; }
    const shut = () => !!d.traffic.npc.crowd.front.group.getObjectByName('coyotto-shutter')?.visible;
    d.setHour(10); d.step(30); const closed = { prompt: d.interiors.prompt(at), entered: d.interiors.tryEnter(at), shutter: shut() };
    d.setHour(22); d.step(30); const open = { prompt: d.interiors.prompt(at), shutter: shut(), id: d.interiors.doorAt(at) };
    return { at, closed, open };
  });
  console.log('door', JSON.stringify(door));
  if (!door) throw new Error('the door never went on the list');

  const only = arg('only', '');
  const frame = async (name, origin, cam, to, o = {}) => {
    if (only === 'photo') return;
    const r = await page.evaluate(async ({ origin, cam, to, o }) => {
      const d = window.__gtaDebug; d.player.object3D.visible = !!o.player;
      d.setFreeCam(origin.x + cam[0], cam[1], origin.z + cam[2], origin.x + to[0], to[1], origin.z + to[2]);
      for (let i = 0; i < (o.run ?? 10); i++) { d.interiors.update(1 / 30); d.step(1); }
      for (let i = 0; i < 4; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 150)); }
      const s = d.renderOnce();
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: s.total, tris: s.triangles };
    }, { origin, cam, to, o });
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(name, 'draws', r.total, 'tris', r.tris);
  };
  if (arg('only', '') === 'street') {
    await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(10); d.step(20); });
    await frame('street-shut', { x: 0, z: 0 }, [2.5, 1.7, 150.5], [door.at.x + 1, 1.3, door.at.z]);
    await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(22); d.step(20); });
    await frame('street-open', { x: 0, z: 0 }, [2.5, 1.7, 150.5], [door.at.x + 1, 1.3, door.at.z]);
  }

  // in through the door: the longest room update on the way in, and who is there after it
  const inside = await page.evaluate(async (at) => {
    const d = window.__gtaDebug;
    d.teleport(at.x, at.z, Math.PI / 2); d.step(10);
    const dd = d.interiors.d, tm = {}; for (const k of ['onChange', 'teleport', 'onFade']) { const f = dd[k]; if (f) dd[k] = (...x) => { const t0 = performance.now(); const r = f(...x); tm[k] = +((tm[k] ?? 0) + performance.now() - t0).toFixed(0); return r; }; }
    const ok = d.interiors.interact({ x: at.x, z: at.z });
    let worst = 0, n = 0; const long = [];
    const tick = () => { const a = performance.now(); d.interiors.update(1 / 20); const ms = performance.now() - a; worst = Math.max(worst, ms); if (ms > 40) long.push(n + ':' + ms.toFixed(0)); n++; };
    for (let i = 0; i < 40; i++) { tick(); d.step(1); }
    for (let i = 0; i < 90; i++) { tick(); d.step(1); await new Promise((r) => setTimeout(r, 200)); }
    const room = d.interiors.rooms.get('coyotto'), c = room?.group.userData.coyotto;
    for (let i = 0; i < 100 && !(c?.folk && c?.dogs && c?.photo); i++) { tick(); await new Promise((r) => setTimeout(r, 200)); }
    for (let i = 0; i < 200 && c.folk.people.filter(Boolean).length < c.folk.count; i++) { tick(); d.step(1); await new Promise((r) => setTimeout(r, 100)); }
    const p = d.player.body.pos;
    return { ok, room: d.interiors.current, worst: +worst.toFixed(0), long, ofWhich: tm, people: c.folk.people.map((f) => f ? (f.m.group.userData.rocket ?? 'own') : null), tender: c.folk.tender ? (c.folk.tender.m.group.userData.rocket ?? 'own') : null,
      dogs: [!!c.dogs.lalila, !!c.dogs.other], player: [+(p.x - 4020).toFixed(2), +(p.z - 3000).toFixed(2)] };
  }, door.at);
  console.log('inside', JSON.stringify(inside));
  const force = (s, sec) => page.evaluate(async ({ s, sec }) => { const d = window.__gtaDebug, c = d.interiors.rooms.get('coyotto').group.userData.coyotto; c.folk.force(s); for (let i = 0; i < sec * 20; i++) { d.interiors.update(1 / 20); if (i % 10 === 0) d.step(1); } return c.folk.spinning; }, { s, sec });

  await frame('bar-long', O, [-1.5, 2.05, 7.2], [1.4, 1.0, -2.0]);
  await frame('bar-mid', O, [-1.3, 1.75, 3.6], [2.4, 1.25, 0.4]);
  console.log('spin front', await force('front', 5));
  await frame('bend-front', O, [-1.2, 1.85, -0.3], [1.9, 1.0, -3.4]);
  await frame('decks-front', O, [-0.4, 1.7, -1.6], [1.6, 1.05, -2.6]);
  console.log('spin back', await force('back', 9));
  await frame('bend-back', O, [-1.2, 1.85, -0.3], [1.9, 1.0, -3.4]);
  await force('none', 6);
  await frame('booths', O, [0.7, 1.75, 6.3], [-2.8, 0.75, 1.6]);
  await frame('booth-near', O, [-0.2, 1.4, 2.9], [-2.9, 0.8, 4.3]);
  await frame('back', O, [1.1, 1.9, -2.3], [-2.3, 1.25, -7.4]);
  await frame('banner', O, [0.5, 1.75, -3.2], [-3.3, 1.9, -3.8]);
  await frame('poster', O, [-0.4, 1.6, 1.4], [-3.3, 1.65, 0.3]);
  await frame('doors', O, [0.2, 1.75, -4.4], [0.1, 1.3, -8]);

  // Lalila: looked at, then petted with the action key, then followed a few steps
  const pet = await page.evaluate(async () => {
    const d = window.__gtaDebug, c = d.interiors.rooms.get('coyotto').group.userData.coyotto, O = { x: 4020, z: 3000 };
    d.teleport(O.x - 0.75, O.z + 2.75, -Math.PI / 2);
    for (let i = 0; i < 40; i++) { d.interiors.update(1 / 20); d.step(1); }
    const prompt = d.interiors.prompt(d.player.body.pos), before = d.vitals.health;
    d.vitals.health = Math.max(1, before - 10); const low = d.vitals.health;
    const used = d.interiors.interact(d.player.body.pos);
    for (let i = 0; i < 16; i++) d.interiors.update(1 / 20);
    return { prompt, used, said: c.dogs.said, state: c.dogs.state, healed: +(d.vitals.health - low).toFixed(1), text: (document.body.innerText.match(/[^\n]*Lalila[^\n]*/g) || []).slice(0, 2) };
  });
  console.log('pet', JSON.stringify(pet));
  await frame('lalila-pet', O, [-0.45, 0.95, 1.05], [-1.15, 0.6, 2.6], { player: true, run: 2 });
  await frame('lalila-close', O, [-0.75, 0.6, 3.35], [-1.43, 0.42, 2.45], { run: 2 });
  await frame('lalila-side', O, [-1.3, 0.5, 3.7], [-1.43, 0.36, 2.45], { run: 2 });
  const follow = await page.evaluate(async () => {
    const d = window.__gtaDebug, c = d.interiors.rooms.get('coyotto').group.userData.coyotto, O = { x: 4020, z: 3000 };
    for (let i = 0; i < 60; i++) d.interiors.update(1 / 20);
    d.teleport(O.x - 0.4, O.z - 0.2, 0); const marks = []; let far = 0, last = '';
    for (let i = 0; i < 500; i++) { d.interiors.update(1 / 20); if (i % 10 === 0) d.step(1); const s = c.dogs.state; if (s !== last) { marks.push((i / 20).toFixed(1) + 's ' + s); last = s; } far = Math.max(far, Math.hypot(c.dogs.at.x + 1.43, c.dogs.at.z - 2.45)); if (i === 45) window.__mid = [c.dogs.at.x, c.dogs.at.z]; }
    return { marks, far: +far.toFixed(2), home: [+c.dogs.at.x.toFixed(2), +c.dogs.at.z.toFixed(2)], pose: c.dogs.lalila.pose };
  });
  console.log('follow', JSON.stringify(follow));
  await frame('dog2', O, [-0.5, 0.7, -0.9], [-1.47, 0.2, -1.75], { run: 2 });

  // the photobooth: four frames, the strip on the screen, nothing kept
  const photo = await page.evaluate(async () => {
    const d = window.__gtaDebug, c = d.interiors.rooms.get('coyotto').group.userData.coyotto, O = { x: 4020, z: 3000 };
    d.clearFreeCam(); d.player.object3D.visible = true;
    d.teleport(O.x - 1.55, O.z - 6.15, -Math.PI / 2);
    for (let i = 0; i < 20; i++) { d.interiors.update(1 / 20); d.step(1); }
    d.renderOnce();
    const prompt = d.interiors.prompt(d.player.body.pos), used = d.interiors.interact(d.player.body.pos);
    const busy = []; let mid = null;
    for (let i = 0; i < 100; i++) { d.interiors.update(1 / 20); d.step(1); if (i % 10 === 0) d.renderOnce(); if (i === 30) { busy.push(d.interiors.locked); mid = d.renderer.domElement.toDataURL('image/jpeg', 0.85); } await new Promise((r) => setTimeout(r, 30)); }
    const strip = document.querySelector('.coyotto-strip canvas');
    const url = strip ? strip.toDataURL('image/jpeg', 0.92) : null;
    const p = d.player.body.pos;
    const r = { prompt, used, lockedDuring: busy[0], lockedAfter: d.interiors.locked, shots: c.photo.shots, strip: !!strip, at: [+(p.x - O.x).toFixed(2), +(p.z - O.z).toFixed(2)], keys: Object.keys(localStorage).filter((k) => /coyotto|photo|strip/i.test(k)) };
    for (let i = 0; i < 160; i++) d.interiors.update(1 / 20);
    r.gone = !document.querySelector('.coyotto-strip');
    return { r, url, mid };
  });
  console.log('photo', JSON.stringify(photo.r));
  if (photo.url) writeFileSync(`${out}/strip.jpg`, Buffer.from(photo.url.split(',')[1], 'base64'));
  if (photo.mid) writeFileSync(`${out}/booth-lens.jpg`, Buffer.from(photo.mid.split(',')[1], 'base64'));

  if (only === 'photo') { console.log('mem', JSON.stringify(await page.evaluate(() => { const i = window.__gtaDebug.renderer.info; return { geometries: i.memory.geometries, textures: i.memory.textures, heapMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6) }; }))); console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : 0); }
  // the two apps: the action key at the banner and at the poster
  const links = await page.evaluate(async () => {
    const d = window.__gtaDebug, O = { x: 4020, z: 3000 }, got = [];
    for (const [x, z] of [[-2.35, -3.75], [-1.55, 0.3]]) { d.teleport(O.x + x, O.z + z, -Math.PI / 2); for (let i = 0; i < 10; i++) { d.interiors.update(1 / 20); d.step(1); } got.push([d.interiors.prompt(d.player.body.pos), d.interiors.interact(d.player.body.pos)]); }
    return { got, opened: window.__opened };
  });
  console.log('links', JSON.stringify(links));

  // the game's own camera at the bar, and a drink
  const own = await page.evaluate(async () => {
    const d = window.__gtaDebug, O = { x: 4020, z: 3000 };
    d.clearFreeCam(); d.player.object3D.visible = true; d.teleport(O.x + 0.75, O.z + 1.5, Math.PI / 2);
    for (let i = 0; i < 40; i++) { d.interiors.update(1 / 30); d.step(1); }
    d.settle?.(90);
    const cash = d.inventory.cash, prompt = d.interiors.prompt(d.player.body.pos); d.interiors.interact(d.player.body.pos);
    for (let i = 0; i < 4; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 150)); }
    const s = d.renderOnce();
    return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: s.total, tris: s.triangles, prompt, paid: cash - d.inventory.cash };
  });
  writeFileSync(`${out}/own-bar.jpg`, Buffer.from(own.url.split(',')[1], 'base64'));
  console.log('own-bar draws', own.total, 'tris', own.tris, 'prompt', own.prompt, 'paid', own.paid);

  // the big bathroom, by its door
  const wc = await page.evaluate(async () => {
    const d = window.__gtaDebug, O = { x: 4020, z: 3000 };
    d.teleport(O.x + 1.3, O.z - 7.25, 0); for (let i = 0; i < 10; i++) { d.interiors.update(1 / 20); d.step(1); }
    const prompt = d.interiors.prompt(d.player.body.pos), used = d.interiors.interact(d.player.body.pos);
    for (let i = 0; i < 40; i++) { d.interiors.update(1 / 20); d.step(1); }
    for (let i = 0; i < 150; i++) { d.interiors.update(1 / 20); d.step(1); await new Promise((r) => setTimeout(r, 100)); }
    const room = d.interiors.rooms.get('coyotto:wc');
    return { prompt, used, room: d.interiors.current, people: room ? room.group.children.filter((c) => c.name === 'human' || c.userData.rocket).map((c) => c.userData.rocket ?? 'own') : null, text: (document.body.innerText.match(/[^\n]*: "[^\n]*/g) || []).slice(-1) };
  });
  console.log('wc', JSON.stringify(wc));
  await frame('wc', WC, [1.5, 2.05, 1.7], [-0.3, 1.15, -0.9]);
  await frame('wc-mirror', WC, [-0.6, 1.7, 0.9], [2.0, 1.3, -0.5]);
  const back = await page.evaluate(async () => {
    const d = window.__gtaDebug; d.clearFreeCam(); d.player.object3D.visible = true;
    d.teleport(4020 + 0.9, 3120 + 1.45, Math.PI); for (let i = 0; i < 10; i++) { d.interiors.update(1 / 20); d.step(1); }
    const used = d.interiors.interact(d.player.body.pos);
    for (let i = 0; i < 60; i++) { d.interiors.update(1 / 20); d.step(1); }
    const mid = d.interiors.current, p = d.player.body.pos, at = [+(p.x - 4020).toFixed(2), +(p.z - 3000).toFixed(2)];
    d.teleport(4020, 3000 + 7.4, Math.PI); for (let i = 0; i < 10; i++) { d.interiors.update(1 / 20); d.step(1); }
    const out = d.interiors.interact(d.player.body.pos);
    for (let i = 0; i < 60; i++) { d.interiors.update(1 / 20); d.step(1); }
    const q = d.player.body.pos;
    return { used, mid, at, out, room: d.interiors.current, street: [+q.x.toFixed(1), +q.z.toFixed(1)] };
  });
  console.log('back', JSON.stringify(back));
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
