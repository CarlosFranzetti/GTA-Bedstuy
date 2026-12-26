// RP-FINAL: the realistic people driven through a boot of the built game: player, a minute of play with every person's posed edges
// measured against their length at rest, a car, a vault, a hit, officers, a shop, a change of body, the Copy button, the crash guard.
//   scripts/swarm-render.sh node scripts/dev/rp-final-check.mjs <outDir> --dist <dist> --q low|medium|phone [--noframes] [--port 4491]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4491)), q = arg('q', 'low'), dist = resolve(arg('dist', 'dist')), phone = q === 'phone', frames = !a.includes('--noframes');
const srv = spawn('node', [ROOT + '/node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const report = { q }, errors = [];
const say = (k, v) => { report[k] = v; console.log(k, JSON.stringify(v)); writeFileSync(`${out}/${q}${a.includes('--late') ? '-late' : ''}.json`, JSON.stringify(report, null, 1)); };
const hard = setTimeout(() => { say('fatal', 'timed out'); srv.kill(); process.exit(2); }, 18 * 60_000);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
try {
  const ctx = await browser.newContext(phone ? { ...devices['iPhone 13'] } : { viewport: { width: 960, height: 540 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  const watch = (page) => {
    page.on('console', (m) => { const t = m.text().slice(0, 400); if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(t)) errors.push(t); else if (m.type() === 'warning' && /NaN|non-finite|computed min\/max|rocket/i.test(t)) errors.push('warn: ' + t); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  };
  let page = await ctx.newPage(); watch(page);
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  const url = `http://localhost:${port}/?perf=0&rocket=1&debug=mem&map=real${phone ? '' : `&q=${q}`}`;
  await page.goto(url, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500);
  if (phone) await page.touchscreen.tap(195, 420); else await page.keyboard.press('Space');
  await page.waitForTimeout(1000);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(14); d.step(120); d.settle(30); d.renderOnce(); });
  say('rocketAtStart', await page.evaluate(() => window.__gtaRocket?.()));
  const step = (n) => page.evaluate((n) => { window.__gtaDebug.step(n); for (let i = 0; i < 60; i++) window.__gtaRocketDress?.(5); }, n);
  const rest = (ms) => page.waitForTimeout(ms);
  /** a picture from `dist` m in front (k 1) or behind (-1) of a place facing `h` (0 = -z) */
  const shot = async (name, at, k = 1, dist = 2.8, up = 1.25) => {
    if (!frames || !at) return;
    const u = await page.evaluate(({ at, k, dist, up }) => {
      const d = window.__gtaDebug, fx = Math.sin(at.h) * k, fz = -Math.cos(at.h) * k;
      d.setFreeCam(at.x + fx * dist + fz * 0.4, at.y + up, at.z + fz * dist - fx * 0.4, at.x, at.y + 0.95, at.z); d.renderOnce();
      return d.renderer.domElement.toDataURL('image/jpeg', 0.9);
    }, { at, k, dist, up });
    writeFileSync(`${out}/${q}-${name}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
  };
  const playerAt = () => page.evaluate(() => { const p = window.__gtaDebug.player, o = p.object3D.position; return { x: o.x, y: o.y, z: o.z, h: p.body.heading, body: p.model?.group.userData.rocket ?? null }; });
  const p = await playerAt(); say('playerBody', p.body);
  await step(30); await shot('player-front', p, 1); await shot('player-back', p, -1);

  // ---- every person's posed edges against their length at rest
  await page.evaluate(() => {
    window.__scan = () => {
      const d = window.__gtaDebug, V = d.camTarget, people = [];
      d.scene.updateMatrixWorld(true);
      d.scene.traverse((o) => { if (o.userData.rocket && o.getObjectByName('pedLod')) people.push(o); });
      const res = { people: people.length, edges: 0, long: 0, worst: 0, who: {} };
      for (const g of people) {
        const lod = g.getObjectByName('pedLod');
        lod.levels.forEach((l, li) => {
          if (li > 1) return;
          l.object.traverse((m) => {
            if (!m.isSkinnedMesh) return;
            m.skeleton.update();
            const P = m.geometry.attributes.position, I = m.geometry.index, n = P.count, at = new Float32Array(n * 3), t = P.clone().array.constructor;
            const v = m.position.clone();
            for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); m.applyBoneTransform(i, v); at[i * 3] = v.x; at[i * 3 + 1] = v.y; at[i * 3 + 2] = v.z; }
            for (let k = 0; k < I.count; k += 3) for (let e = 0; e < 3; e++) {
              const i = I.getX(k + e), j = I.getX(k + ((e + 1) % 3));
              const r = Math.hypot(P.getX(i) - P.getX(j), P.getY(i) - P.getY(j), P.getZ(i) - P.getZ(j)), now = Math.hypot(at[i * 3] - at[j * 3], at[i * 3 + 1] - at[j * 3 + 1], at[i * 3 + 2] - at[j * 3 + 2]);
              res.edges++;
              // long: more than 25 cm longer than at rest and over twice as long (li 0), or over 45 cm longer (the coarse level)
              if (now - r > (li ? 0.45 : 0.25) && now > r * 2) { res.long++; const key = `${g.userData.rocket} L${li}`; res.who[key] = (res.who[key] ?? 0) + 1; }
              if (now - r > res.worst) res.worst = now - r;
            }
          });
        });
      }
      return res;
    };
  });
  // --late: only the shop, the change of body, the Copy button and the guard (after a page lost for memory)
  if (!a.includes('--late')) {
  const total = { samples: 0, people: 0, edges: 0, long: 0, worstCm: 0, who: {} };
  for (let i = 0; i < 24; i++) {
    await step(150); await rest(60);
    const r = await page.evaluate(() => window.__scan());
    total.samples++; total.people = Math.max(total.people, r.people); total.edges += r.edges; total.long += r.long; total.worstCm = Math.max(total.worstCm, Math.round(r.worst * 100));
    for (const [k, v] of Object.entries(r.who)) total.who[k] = (total.who[k] ?? 0) + v;
  }
  say('stretch60s', total);

  // ---- a car: in and out
  const car = await page.evaluate(() => {
    const d = window.__gtaDebug, pp = d.player.body.pos;
    const list = d.traffic.vehicles.filter((v) => v.body && !/bus|truck|bike|moto|skate/i.test(v.spec.type)).map((v) => [v, Math.hypot(v.body.pos.x - pp.x, v.body.pos.z - pp.z)]).sort((a, b) => a[1] - b[1]);
    if (!list.length) return null;
    const v = list[0][0], h = v.body.heading; window.__car = v;
    d.teleport(v.body.pos.x - Math.cos(h) * 2.0, v.body.pos.z - Math.sin(h) * 2.0, h); d.step(20);
    return { type: v.spec.type };
  });
  await page.keyboard.press('KeyF'); await step(12);
  await shot('car-entering', await playerAt(), 1, 4.5, 2);
  await step(90);
  say('car', { ...car, inVehicle: await page.evaluate(() => window.__gtaDebug.player.inVehicle) });
  await shot('car-inside', await playerAt(), 1, 4.5, 1.7);
  await page.keyboard.press('KeyF'); await step(90);
  say('carOut', await page.evaluate(() => ({ inVehicle: window.__gtaDebug.player.inVehicle })));
  await shot('car-out', await playerAt(), 1, 3);

  // ---- a vault over the bonnet
  const vault = await page.evaluate(() => {
    const d = window.__gtaDebug, v = window.__car; if (!v) return null;
    const h = v.body.heading, fx = Math.sin(h), fz = -Math.cos(h), rx = Math.cos(h), rz = Math.sin(h), fwd = v.spec.length * 0.36;
    d.teleport(v.body.pos.x + fx * fwd - rx * (v.spec.width / 2 + 0.55), v.body.pos.z + fz * fwd - rz * (v.spec.width / 2 + 0.55), h + Math.PI / 2); d.step(4);
    d.player.jumpPressed(); d.step(16);
    return { vaulting: !!d.player.vault };
  });
  say('vault', vault);
  await shot('vault', await playerAt(), 1, 3.2, 1.4);
  await step(90);

  // ---- somebody is hit
  const hit = await page.evaluate(() => {
    const d = window.__gtaDebug, pp = d.player.body.pos;
    const q = d.traffic.peds.filter((p) => !p.isMinor && p.object3D.userData.rocket).sort((a, b) => Math.hypot(a.body.pos.x - pp.x, a.body.pos.z - pp.z) - Math.hypot(b.body.pos.x - pp.x, b.body.pos.z - pp.z))[0];
    if (!q) return null;
    window.__hit = q; const r = q.hitBy({ x: q.body.pos.x - 1, z: q.body.pos.z }, 'heavy', 60); d.step(45);
    const o = q.object3D.position; return { result: r, body: q.object3D.userData.rocket, x: o.x, y: o.y, z: o.z, h: q.body.heading };
  });
  say('hit', hit && { result: hit.result, body: hit.body });
  await shot('hit', hit && { ...hit, h: hit.h + Math.PI / 2 }, 1, 3, 2);
  await page.evaluate(() => { const b = window.__hit?.body.pos; if (b) window.__gtaDebug.teleport(b.x + 2, b.z + 2); window.__gtaDebug.step(20); });
  say('stretchAfterHit', await page.evaluate(() => { const r = window.__scan(); return { long: r.long, who: r.who, worstCm: Math.round(r.worst * 100) }; }));

  // ---- officers: wanted, then wait for one to get out of a car; else one is made on foot
  let cops = { natural: false };
  await page.evaluate(() => { const d = window.__gtaDebug; d.wanted.raiseTo(2); });
  for (let i = 0; i < 40; i++) { await step(90); if (await page.evaluate(() => window.__gtaDebug.police.officers.length > 0)) { cops.natural = true; break; } }
  if (!cops.natural) await page.evaluate(() => { const d = window.__gtaDebug, pp = d.player.body.pos, P = d.police, o = P.d.makeOfficer('officer-test', { x: pp.x + 3, z: pp.z + 1 }, 0); P.d.scene.add(o.object3D); P.d.world.addBody(o.body); P.officers.push(o); });
  await step(20); await rest(200);
  const off = await page.evaluate(() => window.__gtaDebug.police.officers.map((o) => ({ x: o.object3D.position.x, y: o.object3D.position.y, z: o.object3D.position.z, h: o.body.heading, body: o.object3D.userData.rocket ?? null })));
  say('officers', { ...cops, bodies: off.map((o) => o.body) });
  if (off[0]) { await shot('officer-front', off[0], 1, 2.6); await shot('officer-back', off[0], -1, 2.6); }
  say('stretchOfficers', await page.evaluate(() => { const r = window.__scan(); return { long: r.long, who: r.who, worstCm: Math.round(r.worst * 100) }; }));
  await page.evaluate(() => { const d = window.__gtaDebug; d.wanted.clear?.(); d.step(60); });

  }

  // ---- a shop with a keeper: every door found near home is tried until one has a realistic person inside
  const doors = await page.evaluate(() => {
    const d = window.__gtaDebug, pp = d.player.body.pos, found = new Map();
    for (let x = -700; x <= 700; x += 0.8) for (let z = -700; z <= 700; z += 0.8) { const id = d.interiors.doorAt({ x: pp.x + x, z: pp.z + z }); if (id && !found.has(id)) found.set(id, { x: pp.x + x, z: pp.z + z }); }
    return [...found];
  });
  say('doors', doors.map((x) => x[0]));
  const inside = [];
  for (const id of ['deli', ...doors.map((x) => x[0]).filter((x) => x !== 'deli')].slice(0, 4)) {
    const door = doors.find((x) => x[0] === id)?.[1]; if (!door) continue;
    const r = await page.evaluate(({ door }) => {
      const d = window.__gtaDebug; d.teleport(door.x, door.z); d.step(10);
      const ok = d.interiors.tryEnter(d.player.body.pos); for (let i = 0; i < 30; i++) { d.step(4); if (i % 10 === 9) d.renderOnce(); }
      const who = []; d.scene.updateMatrixWorld(true);
      d.scene.traverse((o) => { if (o.name === 'human' && o !== d.player.object3D && !d.traffic.peds.some((p) => p.object3D === o)) { let vis = true; for (let q = o; q; q = q.parent) vis &&= q.visible; if (!vis) return; const e = o.matrixWorld.elements, f = o.rotation.y; who.push({ body: o.userData.rocket ?? null, look: o.userData.pedVariant, x: e[12], y: e[13], z: e[14], h: -f }); } });
      return { ok, who };
    }, { door });
    inside.push({ id, entered: r.ok, people: r.who.map((w) => `${w.look}:${w.body}`) });
    const w = r.who.find((x) => x.body) ?? r.who[0];
    if (w) await shot(`room-${id}`, w, 1, 2.2, 1.45);
    await page.evaluate(() => { const d = window.__gtaDebug; d.interiors.exit(); for (let i = 0; i < 40; i++) { d.step(4); if (i % 20 === 19) d.renderOnce(); } d.interiors.abandon(); d.clearFreeCam(); });
  }
  say('rooms', inside);

  // ---- a change of body: everybody left behind, then the stock's own clock
  const before = await page.evaluate(() => window.__gtaRocket());
  for (let i = 0; i < 3; i++) {
    await page.evaluate((i) => { const d = window.__gtaDebug, b = d.player.body.pos; d.teleport(b.x + (i % 2 ? -450 : 450), b.z); d.step(300); d.settle(30); }, i);
    await rest(phone ? 48_000 : 33_000);
    await step(200);
  }
  say('swap', { before, after: await page.evaluate(() => window.__gtaRocket()) });
  say('stretchAfterSwap', await page.evaluate(() => { const r = window.__scan(); return { people: r.people, long: r.long, who: r.who, worstCm: Math.round(r.worst * 100) }; }));
  await page.evaluate(() => window.__gtaDebug.renderOnce());
  await shot('after-swap', await playerAt(), 1, 6, 2.2);

  // ---- the Copy button of ?debug=mem
  const copy = await page.evaluate(async () => {
    const b = [...document.querySelectorAll('button')].find((x) => /copy/i.test(x.textContent ?? '')); if (!b) return { button: false };
    b.click(); await new Promise((r) => setTimeout(r, 400));
    let text = ''; try { text = await navigator.clipboard.readText(); } catch { /* refused */ }
    return { button: true, label: b.textContent, text: text.slice(0, 500) };
  });
  say('copy', copy);
  say('errorsInPlay', errors.slice(0, 12));

  // ---- the crash guard: the last run "never left the page"
  await page.close();
  page = await ctx.newPage(); watch(page);
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  await page.addInitScript(() => localStorage.setItem('gtabs.rocket.running', '1'));
  await page.goto(url, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  say('guard', await page.evaluate(() => ({ note: document.querySelector('[data-rocket-note]')?.textContent ?? null, rocket: window.__gtaRocket?.(), playerBody: window.__gtaDebug.player.model?.group.userData.rocket ?? null })));
} catch (e) { errors.push('script: ' + String(e).slice(0, 600)); }
say('errors', errors.slice(0, 20));
clearTimeout(hard); await browser.close(); srv.kill();
process.exit(errors.length ? 1 : 0);
