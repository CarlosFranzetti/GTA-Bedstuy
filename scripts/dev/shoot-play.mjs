// FRIENDS3: "Golden Hour" played in the running game (canvas hidden, stepped by hand, software drawing). F and W are real key events;
// the long walks are teleports. Pictures: the 3D frame is laid under the page's own interface and the page is photographed.
//   scripts/swarm-render.sh node scripts/dev/shoot-play.mjs <outDir> [--q low] [--port 4641] [--again]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4641)), q = arg('q', 'low'), again = a.includes('--again');
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, '--bypass-lock', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (/photo not taken/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await sleep(2000); await page.keyboard.press('Space'); await sleep(1500);
  await page.evaluate(() => window.__gtaDebug.stopLoop());

  /** `n` game frames in small pieces, so the page can breathe */
  const step = async (n) => { for (let i = 0; i < n; i += 15) { await page.evaluate((k) => window.__gtaDebug.step(k), Math.min(15, n - i)); await sleep(15); } };
  const press = async (key, hold = 4) => { await page.keyboard.down(key); await step(hold); await page.keyboard.up(key); await step(4); };
  const settle = (x, z) => page.evaluate(async ([x, z]) => { const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(x, z, 2); await rw?.landmarks?.settle(x, z, 2); }, [x, z]);
  const tp = async (x, z, h = 0) => { await page.evaluate(([x, z, h]) => window.__gtaDebug.teleport(x, z, h), [x, z, h]); await settle(x, z); await step(20); };
  const state = () => page.evaluate(() => {
    const d = window.__gtaDebug, k = d.traffic.npc?.friends, j = k?.shoot, m = d.missions, b = k?.berserker.ped?.body.pos, p = d.player.body.pos;
    const o = j?.run?.obstacles.find((q) => !q.done);
    return { hour: +(d.dayNight?.timeOfDay ?? -1).toFixed(2), doing: k?.berserker.doing, b: b ? [+b.x.toFixed(2), +b.z.toFixed(2)] : null, me: [+p.x.toFixed(2), +p.z.toFixed(2)], car: d.player.inVehicle,
      title: m?.hud.title, step: m?.hud.step, steps: m?.hud.steps, status: m?.hud.status, sub: m?.hud.subText, cash: m?.hud.cash, next: o ? { kind: o.kind, at: [+o.at.x.toFixed(2), o.at.z], said: o.said } : null, tally: j?.tally };
  });
  const log = async (tag) => { const s = await state(); console.log(tag, JSON.stringify(s)); return s; };

  /** the picture as the player would see it: the 3D frame under the interface. `cam` null keeps the game's own camera. */
  const shot = async (name, cam, to, ui = true) => {
    const r = await page.evaluate(async ([cam, to]) => {
      const d = window.__gtaDebug, g = (await import('/src/world/Ground.ts')).groundAt;
      if (cam) d.setFreeCam(cam[0], g(to[0], to[2]) + cam[1], cam[2], to[0], g(to[0], to[2]) + to[1], to[2]);
      for (let i = 0; i < 4; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 120)); }
      const s = d.renderOnce(), url = d.renderer.domElement.toDataURL('image/jpeg', 0.9);
      let under = document.getElementById('shot-under');
      if (!under) { under = document.createElement('img'); under.id = 'shot-under'; under.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none'; const c = d.renderer.domElement; c.parentNode.insertBefore(under, c.nextSibling); }
      under.src = url; await under.decode();
      return { total: s.total, tris: s.triangles, url };
    }, [cam, to]);
    if (ui) writeFileSync(`${out}/${name}.jpg`, await page.screenshot({ type: 'jpeg', quality: 88 }));
    else writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    await page.evaluate(() => { document.getElementById('shot-under')?.remove(); window.__gtaDebug.clearFreeCam(); });
    console.log(name, 'draws', r.total, 'tris', r.tris);
  };

  await page.evaluate(() => window.__gtaDebug.setHour(13.6));
  await tp(-2, 40);
  await page.evaluate(async () => {
    const d = window.__gtaDebug;
    for (let i = 0; i < 60 && !d.traffic.npc?.friends; i++) { d.step(15); await new Promise((r) => setTimeout(r, 250)); }
    const k = d.traffic.npc.friends; k.host.seen = () => false;
    for (const f of k.all) if (f.ped && f.doing !== f.want) k.remove(f);
    for (let i = 0; i < 400 && !(k.berserker.ped && k.cart); i++) { d.step(20); await new Promise((r) => setTimeout(r, 100)); }
    k.host.seen = undefined;
  });
  if (again) await page.evaluate(() => window.__gtaDebug.missions.story.set('golden.shot'));
  let s = await log('met');

  // the pitch and the yes, with the real action key
  const beside = async () => { let st = await state(); for (let i = 0; i < 120 && Math.abs(st.b[1] - 34) < 5; i++) { await step(60); st = await state(); } await tp(st.b[0] - 0.3, st.b[1] + 1.5, 0); };
  await beside(); await press('KeyF'); s = await log('pitch');
  await shot('shoot-offer', [s.b[0] + 1.9, 1.8, s.b[1] + 2.9], [s.b[0] - 0.2, 1.1, s.b[1]]);
  await beside(); await press('KeyF'); s = await log('taken');
  if (s.title !== 'Golden Hour' || s.status !== 'active') throw new Error('the job was not taken');

  if (!again) {
    await tp(-9.6, 13, -Math.PI / 2); await step(30); s = await log('deli');
    await shot('shoot-deli', [-4.5, 2.4, 9.0], [-10.6, 1.2, 13.5]);
    await tp(7.6, 58, 0); await step(30); s = await log('delivered');
  }

  // the pull
  const pullStep = again ? 1 : 3;
  let shots = 0, last = '', stuck = 0, t = 0;
  const seen = [];
  for (let i = 0; i < 260; i++) {
    s = await state();
    if (s.status !== 'active' || s.step > pullStep) break;
    if (s.next?.said) {
      if (!seen.includes(s.next.kind)) seen.push(s.next.kind);
      await log('stopped');
      const [ox, oz] = s.next.at;
      if (s.next.kind === 'bags') await shot('shoot-bags', [ox - 3.2, 1.9, oz + (again ? -2.8 : 2.8)], [ox, 0.6, oz]);
      if (s.next.kind === 'barrier') await shot('shoot-barrier', [ox - 3.2, 1.9, oz + 2.8], [ox, 0.7, oz]);
      if (s.next.kind === 'person') { await tp(ox - 1.1, oz, Math.PI / 2); await shot('shoot-person', [ox - 3.0, 1.9, oz - 2.6], [ox, 1.0, oz]); await press('KeyF'); }
      else {
        // walk into it with the W key: a short hold first shows which way the camera takes W
        const clear = [s.next.at[0] - 2.4, oz];
        await tp(clear[0], clear[1], 0); const from = (await state()).me; await press('KeyW', 20); const went = (await state()).me;
        const dx = went[0] - from[0], dz = went[1] - from[1], l = Math.hypot(dx, dz) || 1;
        await tp(ox - (dx / l) * 1.4, oz - (dz / l) * 1.4, 0); await press('KeyW', 45);
        const now = await state();
        if (now.next?.kind === s.next.kind) { console.log('W did not reach it, ended at', now.me); await tp(ox, oz, 0); }
      }
      if (s.next.kind !== 'person') console.log('walked in with W', s.next.kind, (await state()).next?.kind !== s.next.kind);
      await log('cleared');
      continue;
    }
    // alongside, out of his way
    await tp(s.b[0] - 2.4, s.b[1], 0); await step(70); t += 90 / 60;
    const here = JSON.stringify(s.b);
    stuck = here === last ? stuck + 1 : 0; last = here;
    if (stuck === 8) await log('STUCK?');
    if (i % 12 === 0) await log('pull');
    if (shots === 0 && s.b[1] > (again ? 0 : 62) && s.b[1] < (again ? 50 : 70)) { shots++; await shot('shoot-pull', [s.b[0] - 4.2, 2.0, s.b[1] + (again ? -3.6 : 3.6)], [s.b[0], 0.9, s.b[1]]); }
    if (!again && shots === 1 && s.b[1] > 80) { shots++; await shot('shoot-lafayette', [3.2, 2.6, 93], [s.b[0], 0.8, s.b[1]]); }
  }
  s = await log('at the wall');
  console.log('obstacles seen', seen.join(','));

  // the tape and the picture
  const wall = again ? { z: 11.4 } : { z: 139.5 };
  await tp(8.9, wall.z + 3, Math.PI / 2); await step(40);
  await shot('shoot-setup', [6.0, 2.6, wall.z + 4.5], [9.4, 0.7, wall.z]);
  await tp(10.0, wall.z, -Math.PI / 2); await step(40); s = await log('on the tape');
  await shot('shoot-cross', [5.4, 2.0, wall.z - 2.8], [9.6, 1.0, wall.z]);
  for (let i = 0; i < 30 && (await state()).status === 'active'; i++) await step(15);
  await step(3);
  s = await log('paid');
  await sleep(300);
  writeFileSync(`${out}/shoot-after-flash.jpg`, await page.screenshot({ type: 'jpeg', quality: 80 }));
  const pic = await page.evaluate(() => {
    const k = window.__gtaDebug.traffic.npc.friends, img = k.cart?.screen.map?.image;
    return { url: img?.toDataURL ? img.toDataURL('image/jpeg', 0.92) : null, print: (localStorage.getItem('gta-bedstuy.golden-print') ?? '').length };
  });
  if (pic.url) writeFileSync(`${out}/shoot-photo.jpg`, Buffer.from(pic.url.split(',')[1], 'base64'));
  console.log('photo', !!pic.url, 'print bytes', pic.print);
  await sleep(1200);
  await shot('shoot-screens', [10.4, 1.65, wall.z - 0.9], [7.7, 1.25, wall.z + 0.1]);
  await shot('shoot-screens-wide', [10.3, 2.1, wall.z - 2.8], [8.2, 1.0, wall.z + 0.2]);
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
