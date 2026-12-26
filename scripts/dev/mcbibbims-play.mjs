// MCBIBBIMS4: the cameo played in the hosted build with the real keys (F talks and puts up, G hits, W drives). The page is stepped by hand and
// yields to the browser as it goes (as rocket-leak.mjs does). Build with VITE_MCBIBBIMS=1 first, then:
//   scripts/swarm-render.sh node scripts/dev/mcbibbims-play.mjs <outDir> --dist <dist> [--q low] [--port 4741]
// Software drawing: never read frames per second from this.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4741)), q = arg('q', 'low');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--outDir', arg('dist', 'dist'), '--port', String(port), '--strictPort'], { stdio: 'ignore', env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
const say = (k, v) => console.log(k, JSON.stringify(v));
try {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  // the game's own frame loop, held: once __hold() is called each __frame() runs exactly one of its frames (the HUD is drawn there)
  await page.addInitScript(() => {
    const real = window.requestAnimationFrame.bind(window); let held = null, t = 0;
    window.requestAnimationFrame = (f) => (held ? (held.push(f), -1) : real((now) => { if (held) held.push(f); else f(now); }));
    window.__hold = () => { held = []; t = performance.now(); };
    window.__frame = () => { const q = held; held = []; t += 1000 / 60; for (const f of q) f(t); };
  });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.keyboard.press('Backspace'); await page.waitForTimeout(800);      // skip the tutorial: its card covers the lines
  await page.evaluate(() => {
    const d = window.__gtaDebug; window.__hold();
    window.__t = () => d.traffic.npc?.cameo;
    window.__step = async (n) => { for (let i = 0; i < n; i += 30) { d.step(Math.min(30, n - i)); window.__gtaRocketDress?.(1.5); await new Promise((r) => setTimeout(r, 0)); } window.__frames(2); };
    window.__frames = (n) => { for (let i = 0; i < n; i++) window.__frame(); };
    /** what the player would read on the screen */
    window.__read = () => [...document.querySelectorAll('body *')].filter((e) => !e.children.length && e.textContent.trim() && e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })).map((e) => e.textContent.trim()).join(' | ').slice(0, 500);
  });
  const run = (n) => page.evaluate((n) => window.__step(n), n);
  const ev = (f, x) => page.evaluate(f, x);
  const press = async (key, steps = 20) => { await page.keyboard.press(key); await run(steps); };
  const state = () => ev(() => { const d = window.__gtaDebug, t = window.__t(), p = t?.ped, m = t?.missions;
    return { hour: +(t?.hour ?? -1).toFixed(2), player: [+d.player.body.pos.x.toFixed(1), +d.player.body.pos.z.toFixed(1)], mcbibbims: p ? [+p.body.pos.x.toFixed(1), +p.body.pos.z.toFixed(1), p.state] : null,
      job: t?.job?.phase ?? null, mission: m?.isActive ? 'active' : m?.isFailed ? 'failed ' + m.failReason : 'none', cash: m?.cash, flyers: t?.bag?.itemCount('afterloft-flyer'), tally: t?.tally, posters: t?.posters.filter(Boolean).length }; });
  const read = () => ev(() => { const h = window.__t()?.missions?.hud; return { prompt: h?.prompt, toast: h?.toast, objective: h?.objective, line: h?.subtitle ?? h?.line, screen: window.__read() }; });
  /** the frame the game draws, under its own HUD (the canvas itself stays hidden) */
  const shot = async (name, free) => {
    await ev(async (free) => {
      const d = window.__gtaDebug;
      if (free) { d.player.object3D.visible = false; d.setFreeCam(...free); } else d.clearFreeCam();
      for (let i = 0; i < 8; i++) { window.__frame(); await new Promise((r) => setTimeout(r, 200)); }
      d.renderOnce();
      const url = d.renderer.domElement.toDataURL('image/jpeg', 0.9);
      let img = document.getElementById('__shot'); if (!img) { img = document.createElement('img'); img.id = '__shot'; img.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; document.body.prepend(img); }
      img.src = url; await img.decode();
      d.player.object3D.visible = true;
    }, free ?? null);
    await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88 });
    await ev(() => window.__gtaDebug.clearFreeCam());
  };
  /** puts the player at a point, turned to a second one, and has the street's real fronts built round them */
  const go = async (x, z, fx, fz, steps = 30) => {
    await ev(async ([x, z, fx, fz]) => { const d = window.__gtaDebug; d.teleport(x, z, Math.atan2(fx - x, -(fz - z))); const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(x, z, 2); await rw?.landmarks?.settle(x, z, 2); d.settle(30); }, [x, z, fx, fz]);
    await run(steps);
    await ev(() => window.__gtaDebug.settle(30));
  };

  // ---- ten o'clock at night, sixty metres off: he turns up
  const { INTERIORS_DOOR } = await ev(async () => {
    const d = window.__gtaDebug; d.setHour(22.3);
    for (let i = 0; i < 200 && !window.__t(); i++) { await window.__step(30); await new Promise((r) => setTimeout(r, 200)); }
    return { INTERIORS_DOOR: null };
  });
  // the record shop's door (the built game has no module paths): the sign and his spot are worked out from it once he is placed
  const door = await ev(() => { const t = window.__t(); return t.o.record; });
  const side = { x: -door.outZ, z: door.outX };
  await go(door.x + door.outX * 1.4 + side.x * 55, door.z + door.outZ * 1.4 + side.z * 55, door.x, door.z);
  for (let i = 0; i < 60 && !(await ev(() => !!window.__t().ped)); i++) { await run(30); await page.waitForTimeout(300); }
  say('arrived', await state());
  const s = await ev(() => window.__t().spots);
  const him = () => ev(() => { const p = window.__t().ped.body.pos; return { x: p.x, z: p.z }; });
  const near = async (dist, lat = 0) => { const h = await him(), o = s.recordOut; await go(h.x + o.x * dist - o.z * lat, h.z + o.z * dist + o.x * lat, h.x, h.z); };

  // ---- walk up and greet him
  await near(1.6);
  await shot('01-before-greeting');
  await press('KeyF', 40);
  say('greeted', await state()); say('read', await read());
  await shot('02-greeting-and-flyer');
  { const h = await him(), o = s.recordOut; await shot('03-street-night', [h.x + o.x * 4.6 - o.z * 1.6 * s.side, 1.75, h.z + o.z * 4.6 + o.x * 1.6 * s.side, h.x, 1.3, h.z]);
    await shot('03b-him-night-close', [h.x + o.x * 1.7 - o.z * 0.5, 1.85, h.z + o.z * 1.7 + o.x * 0.5, h.x, 1.65, h.z]); }

  // ---- step back: he offers the errand; walk up and take it
  await near(9); await run(600);
  say('offered', await state());
  await near(1.6);
  say('read', await read());
  await shot('04-prompt-errand');
  await press('KeyF', 40);
  say('taken', await state()); say('read', await read());
  await shot('05-errand-taken');

  // ---- three posters
  const spots = await ev(() => window.__t().posterSpots);
  say('spots', spots.map((p) => ({ at: [+p.at.x.toFixed(2), +p.at.z.toFixed(2)], wall: [+p.wall.x.toFixed(2), +p.wall.z.toFixed(2)], depth: +(((p.wall.x - p.at.x) * -p.out.x + (p.wall.z - p.at.z) * -p.out.z)).toFixed(2) })));
  for (let i = 0; i < spots.length; i++) {
    const p = spots[i];
    await go(p.at.x, p.at.z, p.wall.x, p.wall.z, 40);
    say(`spot ${i + 1} read`, await read());
    await shot(`06-spot${i + 1}-prompt`);
    // the last one pays: run it on the game's own frames, one step each, so the HUD sees the job finish as a player's would
    // (a software frame takes seconds, longer than the pay line stays up: its hide timer is held back until the picture is taken)
    if (i === 2) { await ev(() => { const real = window.setTimeout; window.__real = real; window.setTimeout = (f, ms, ...x) => (ms > 1500 ? 0 : real(f, ms, ...x)); }); await page.keyboard.press('KeyF'); await ev(() => window.__frames(4)); } else await press('KeyF', 45);
    say(`spot ${i + 1}`, await state()); say('read', await read());
    if (i === 2) {      // the pay: its banner and line fade in on the browser's own clock
      await shot('07-paid'); say('pay', await read());
      await ev(() => { window.setTimeout = window.__real; });
      if (a.includes('--quick')) break;
    }
    const o = p.out, w = p.wall;
    await shot(`08-poster${i + 1}-wide`, [w.x + o.x * 4.2 - o.z * 1.8, 1.8, w.z + o.z * 4.2 + o.x * 1.8, w.x, 1.4, w.z]);
    await shot(`09-poster${i + 1}-close`, [w.x + o.x * 1.3 - o.z * 0.35, 1.65, w.z + o.z * 1.3 + o.x * 0.35, w.x, 1.55, w.z]);
  }
  await run(240); say('after pay', await state());
  if (a.includes('--quick')) throw new Error('quick: stopped after the pay');

  // ---- a fist
  await near(0.95);
  const before = await state();
  await press('KeyG', 12);
  const mid = await state();
  await shot('10-fist');
  await press('KeyG', 12); await press('KeyG', 40);
  say('fist', { before: before.mcbibbims, mid: mid.mcbibbims, after: (await state()).mcbibbims, dodged: (await state()).tally.dodged, stars: await ev(() => window.__gtaDebug.traffic.stars ?? null) }); say('read', await read());

  // ---- a car: get into the nearest one with F, set it up along the pavement, and drive at him with W
  await run(400);
  const car = await ev(() => { const d = window.__gtaDebug, p = d.player.body.pos; let best = null, bd = 1e9;
    for (const v of d.traffic.vehicles) { const k = Math.hypot(v.body.pos.x - p.x, v.body.pos.z - p.z); if (k < bd) { bd = k; best = v; } }
    return best && { x: best.body.pos.x, z: best.body.pos.z, h: best.body.heading, d: bd }; });
  let inCar = false;
  for (let tries = 0; tries < 4 && car && !inCar; tries++) {
    const sgn = tries % 2 ? -1 : 1;
    await ev(([sgn]) => { const d = window.__gtaDebug, p = d.player.body.pos; let best = null, bd = 1e9; for (const v of d.traffic.vehicles) { const k = Math.hypot(v.body.pos.x - p.x, v.body.pos.z - p.z); if (k < bd) { bd = k; best = v; } }
      const h = best.body.heading; d.teleport(best.body.pos.x + Math.cos(h) * 1.7 * sgn, best.body.pos.z + Math.sin(h) * 1.7 * sgn, h); }, [sgn]);
    await run(10); await press('KeyF', 180);
    inCar = await ev(() => window.__gtaDebug.player.inVehicle);
  }
  say('in a car', inCar);
  if (inCar) {
    const h = await him(), o = s.recordOut, al = { x: -o.z, z: o.x };
    for (const [n, k] of [[1, 1], [2, -1]]) {
      const from = { x: h.x + al.x * 16 * k, z: h.z + al.z * 16 * k };
      await ev(([f, h]) => { const d = window.__gtaDebug; d.teleport(f.x, f.z, Math.atan2(h.x - f.x, -(h.z - f.z))); d.settle(30); }, [from, h]);
      const d0 = (await state()).tally.dodged;
      await page.keyboard.down('KeyW');
      let closest = 1e9, pictured = false, states = new Set();
      for (let i = 0; i < 24; i++) {
        await run(10);
        const now = await ev(() => { const d = window.__gtaDebug, p = window.__t().ped, v = d.player.vehicle.body; return { gap: Math.hypot(v.pos.x - p.body.pos.x, v.pos.z - p.body.pos.z), speed: Math.hypot(v.vel.x, v.vel.z), state: p.state }; });
        states.add(now.state);
        if (now.gap < closest) { closest = now.gap; if (now.gap < 4 && !pictured) { pictured = true; await shot(`11-car${n}`, [h.x + o.x * 6.5, 2.6, h.z + o.z * 6.5, h.x, 0.9, h.z]); } }
        if (now.gap > closest + 5) break;
      }
      await page.keyboard.up('KeyW'); await run(120);
      say(`car pass ${n}`, { closest: +closest.toFixed(2), states: [...states], dodged: (await state()).tally.dodged - d0, mcbibbims: (await state()).mcbibbims }); say('read', await read());
    }
    await ev(() => window.__gtaDebug.player.vehicle && window.__gtaDebug.player.exit()); await run(200);
  }

  // ---- ten in the morning takes the posters down; a new night, and this time the errand runs past four
  await ev(() => window.__gtaDebug.setHour(9.9)); await run(60); say('9.9', await state());
  await ev(() => window.__gtaDebug.setHour(10.05)); await run(60); say('10.05', await state());
  await ev(() => window.__gtaDebug.setHour(12)); await go(door.x + door.outX * 1.4 + side.x * 55, door.z + door.outZ * 1.4 + side.z * 55, door.x, door.z, 120);
  await ev(() => window.__gtaDebug.setHour(22.3));
  for (let i = 0; i < 60 && !(await ev(() => !!window.__t().ped)); i++) { await run(30); await page.waitForTimeout(300); }
  say('second night', await state());
  await near(9); await run(600); say('second night offered', await state());
  await near(1.6); await press('KeyF', 40); say('second night taken', await state()); say('read', await read());
  await ev(() => window.__gtaDebug.setHour(3.9)); await run(60); say('3.9', await state());
  await ev(() => window.__gtaDebug.setHour(4.03)); await run(60); say('4.03', await state()); say('read', await read());
  await shot('12-past-four');
  await run(600); say('ten seconds later', await state()); say('read', await read());

  // ---- sunrise at the door
  await ev(() => window.__gtaDebug.setHour(6.4)); await near(30); await run(900);
  say('6.4', await state());
  await near(1.8); await press('KeyF', 40); say('door greeting', await read());
  await shot('13-door-greeting');
  { const h = await him(), o = s.recordOut; await shot('14-sunrise-door', [h.x + o.x * 5 - o.z * 1.6 * s.side, 1.7, h.z + o.z * 5 + o.x * 1.6 * s.side, h.x, 1.45, h.z]); }
  say('draws', await ev(() => window.__gtaDebug.renderOnce()));
} catch (e) { errors.push('fatal ' + String(e).slice(0, 600)); }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : 0);
