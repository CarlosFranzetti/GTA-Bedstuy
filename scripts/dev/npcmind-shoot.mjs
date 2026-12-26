// NPCMIND: eight moments of street life from the running game (real map, low), and what the system costs in draws and triangles.
// Needs the three NPCMIND lines in src/main.ts (docs/swarm/tasks/NPCMIND.md), `game` added to `__gtaDebug` in a scratch copy (for the captions) and a hosted build:
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir
//   scripts/swarm-render.sh node scripts/dev/npcmind-shoot.mjs <outDir> --dist <dist> [--only dog,job]
//   scripts/swarm-render.sh node scripts/dev/npcmind-shoot.mjs <outDir> --dist <dist> --cost 1 --life 1|0     (counts only, on against off)
// People are sent on their way by the system's own planner; a picture is taken only when the thing is really happening.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'npcmind-out'); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4479)), dist = resolve(arg('dist', 'dist'));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const report = { frames: [] }, errors = [];
try {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 600 } })).newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errors.push('console: ' + m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=low&map=real&npclife=${arg('life', '1')}${arg('query', '')}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2500);
  await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  if (arg('cost')) {
    // the same place, hour and minutes with the system on or off: people near, cost of a step, draws and triangles, sampled every five seconds
    if (arg('life', '1') === '1') await page.waitForFunction(() => !!window.__gtaDebug.traffic.npc, null, { timeout: 240_000 });
    await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); d.settle(60); });
    report.samples = [];
    for (let k = 0; k < 24; k++) {
      report.samples.push(await page.evaluate((shot) => {
        const d = window.__gtaDebug, pl = d.player.body.pos; let ms = 0;
        for (let i = 0; i < 300; i++) { d.peopleForge.enable(true); d.peopleForge.step(1.5); const t = performance.now(); d.step(1); ms += performance.now() - t; }
        const near = d.traffic.peds.filter((p) => !p.npcInside && Math.hypot(p.body.pos.x - pl.x, p.body.pos.z - pl.z) < 70);
        const o = { near: near.length, all: d.traffic.peds.length, standing: near.filter((p) => p.pose !== 'walk').length, stepMs: +(ms / 300).toFixed(2) };
        if (shot) { const r = d.renderOnce(); o.draws = r.total; o.tris = r.triangles; }
        return o;
      }, k % 4 === 3));
    }
    const mean = (k) => { const v = report.samples.map((x) => x[k]).filter((x) => x !== undefined); return +(v.reduce((p, q) => p + q, 0) / v.length).toFixed(2); };
    report.mean = Object.fromEntries(['near', 'all', 'standing', 'stepMs', 'draws', 'tris'].map((k) => [k, mean(k)]));
    report.npc = await page.evaluate(() => { const n = window.__gtaDebug.traffic.npc; return n && { tickMs: +(n.stats.totalMs / Math.max(1, n.stats.ticks)).toFixed(3), did: n.did, props: n.props.count }; });
    report.errors = errors; console.log(JSON.stringify({ ...report, samples: undefined, draws: report.samples.map((x) => x.draws).filter(Boolean) }, null, 1));
    await browser.close(); srv.kill(); process.exit(0);
  }
  await page.waitForFunction(() => !!window.__gtaDebug.traffic.npc, null, { timeout: 240_000 });
  await page.evaluate(() => {
    const d = window.__gtaDebug, n = d.traffic.npc; d.stopLoop(); d.setHour(13);
    let left = 0;
    window.__step = (k) => { if ((left -= k) < 0) { left = 600; d.setHour(13); } // the light of early afternoon in every picture
      for (let i = 0; i < k; i++) { d.peopleForge.enable(true); d.peopleForge.step(1.5); d.step(1); } };
    window.__send = (want) => {
      const idle = [...n.npcs.values()].filter((m) => m.phase === 'idle' && !m.ped.isMinor && !m.dog && !m.prop && !m.job && n.free(m.ped));
      for (const obj of want) { const m = idle.shift(); if (!m) return;
        if (obj === 'dogWalk') { if (!window.__near().some((q) => q.dog)) { m.aff = 'dogwalker'; m.dog = n.giveDog(m); } continue; } // one person in twenty owns a dog: this makes sure of one near by
        m.obj = obj; const ok = obj === 'argue' || obj === 'stoopGroup' || obj === 'queue' ? n.planGroup(m, obj) : obj === 'busStop' ? n.planBus(m) : n.planSolo(m, obj); if (!ok) m.obj = null; }
    };
    const N = window.__near = () => [...n.npcs.values()].filter((m) => Math.hypot(m.ped.body.pos.x - d.player.body.pos.x, m.ped.body.pos.z - d.player.body.pos.z) < 58);
    window.__find = {
      bag: () => { const m = N().find((m) => m.prop?.kind === 'bag' && m.phase !== 'inside' && !m.job); return m && [m]; },
      bus: () => { const all = N().filter((m) => m.obj === 'busStop' && m.ped.npcHolding); for (const m of all) { const g = all.filter((q) => q.place === m.place); if (g.length > 1) return g; } return null; },
      argue: () => { const g = n.gatherings.find((g) => g.kind === 'argue' && g.members.length === 2 && g.members.every((m) => m.ped.npcHolding && m.ped.currentReaction)); return g && g.members; },
      vendor: () => { const m = N().find((m) => m.prop?.kind === 'table'); return m && [m]; },
      group: () => { const g = n.gatherings.find((g) => g.kind !== 'argue' && g.members.filter((m) => m.ped.npcHolding).length > 1); return g && g.members.filter((m) => m.ped.npcHolding); },
      job: () => { const c = n.jobs?.current; if (!c || c.phase !== 'offered') return null; const m = N().find((m) => m.ped.body.pos === c.giver); return m && m.ped.npcHolding ? [m] : null; },
      dog: () => { const m = N().find((m) => m.dog && m.ped.pose === 'walk'); return m && [m]; },
      shelter: () => { const m = N().filter((m) => m.obj === 'shelter' && m.ped.npcHolding); return m.length ? m : null; },
      filming: () => { const m = N().find((m) => m.prop?.kind === 'phone'); return m && [m]; },
    };
  });
  /** side 0: ahead of them and to one side, 1: the other side, 2: across the street */
  const count = {};
  const shoot = async (name) => {
    const n = await page.evaluate(({ name }) => {
      const d = window.__gtaDebug, m = window.__find[name](); if (!m) return null;
      const ps = m.slice(0, 3).map((q) => q.ped), cx = ps.reduce((s, p) => s + p.body.pos.x, 0) / ps.length, cz = ps.reduce((s, p) => s + p.body.pos.z, 0) / ps.length;
      let fx, fz; const pl = m[0].place;
      if (pl && m[0].ped.npcHolding) { fx = pl.outward.x; fz = pl.outward.z; } else { const h = ps[0].body.heading; fx = Math.sin(h); fz = -Math.cos(h); }
      const shots = [], y = ps[0].object3D.position.y;
      const snap = (x, z, h, lx, ly, lz) => { d.setFreeCam(x, y + h, z, lx, y + ly, lz); d.renderOnce(); shots.push(d.renderer.domElement.toDataURL('image/jpeg', 0.9)); };
      if (name === 'vendor') { // the table itself, then the stall with its seller
        const t = m[0].prop.at, sx = m[0].place.along.x, sz = m[0].place.along.z;
        snap(t.x + fx * 1.55 + sx * 0.35, t.z + fz * 1.55 + sz * 0.35, 1.6, t.x, 0.8, t.z);
        snap(t.x + fx * 3 - sx * 1.2, t.z + fz * 3 - sz * 1.2, 1.7, (t.x + cx) / 2, 0.95, (t.z + cz) / 2);
        return { shots, info: m.map((q) => q.aff + '/' + q.temper + '/' + q.obj + '/' + q.phase).join(' '), hud: {} };
      }
      if (name === 'bus') { // the pole and the row, from the road side, both ways
        const pl = m[0].place, ax = pl.along.x, az = pl.along.z, mx = pl.centre.x + ax * 1.2 + pl.outward.x * 1.3, mz = pl.centre.z + az * 1.2 + pl.outward.z * 1.3;
        snap(mx + fx * 4.2 - ax * 2.2, mz + fz * 4.2 - az * 2.2, 1.7, mx, 1.15, mz);
        snap(mx + fx * 1.4 - ax * 5, mz + fz * 1.4 - az * 5, 1.75, mx, 1.15, mz);
        return { shots, info: m.map((q) => q.aff + '/' + q.obj + '/' + q.phase).join(' '), hud: {} };
      }
      for (const [f, s] of name === 'dog' ? [[0.5, 2.9], [2, 2.5]] : name === 'job' || name === 'bag' || name === 'filming' ? [[2.3, 1.6], [2.3, -1.6]] : [[2.9, 1.8], [2.9, -1.8]]) { const x = cx + fx * f - fz * s, z = cz + fz * f + fx * s; d.setFreeCam(x, y + (name === 'dog' ? 1.25 : 1.6), z, cx, y + (name === 'dog' ? 0.75 : 1.05), cz); d.renderOnce(); shots.push(d.renderer.domElement.toDataURL('image/jpeg', 0.9)); }
      return { shots, info: m.map((q) => q.aff + '/' + q.temper + '/' + q.obj + '/' + q.phase + '/' + (q.ped.currentReaction ?? '')).join(' '), hud: d.missions.hud };
    }, { name });
    if (!n) return false;
    n.shots.forEach((u, i) => writeFileSync(`${out}/${name}-${count[name] ?? 0}${'abc'[i]}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
    count[name] = (count[name] ?? 0) + 1;
    report.frames.push(name + ' ' + n.info + (name === 'job' ? ' prompt=' + JSON.stringify(n.hud.prompt) : ''));
    return true;
  };
  const wait = {};
  /** the job taken: the frame with the game's own captions over it */
  const caption = async () => {
    if (count.caption) return;
    const url = await page.evaluate(async () => {
      const d = window.__gtaDebug, m = window.__find.job(); if (!m) return null;
      d.tutorial.skip();
      const p = m[0].ped, h = p.body.heading, fx = Math.sin(h), fz = -Math.cos(h), y = p.object3D.position.y;
      d.teleport(p.body.pos.x + fx * 1.5, p.body.pos.z + fz * 1.5, h + Math.PI); window.__step(20);
      const took = d.missions.interact(d.player.body.pos); window.__step(50);
      d.setFreeCam(p.body.pos.x + fx * 2.6 - fz * 2.6, y + 1.7, p.body.pos.z + fz * 2.6 + fx * 2.6, p.body.pos.x + fx * 0.7, y + 1, p.body.pos.z + fz * 0.7);
      d.game.start(); await new Promise((r) => setTimeout(r, 6000)); d.game.stop(); d.renderOnce(); // the captions are drawn by the frame loop
      return { took, url: d.renderer.domElement.toDataURL('image/jpeg', 0.92), title: d.missions.hud.title ?? '' };
    });
    if (!url) return;
    count.caption = 1; report.frames.push('caption took=' + url.took + ' ' + url.title);
    await page.evaluate((u) => { const g = document.createElement('img'); g.id = '__shot'; g.src = u; g.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:cover;z-index:0'; document.body.prepend(g); return g.decode(); }, url.url);
    await page.screenshot({ path: `${out}/caption.png` });
    await page.evaluate(() => { document.getElementById('__shot').remove(); window.__gtaDebug.missions.abandon(); });
  };
  const got = new Set((arg('only') ? ['bag', 'bus', 'argue', 'vendor', 'group', 'job', 'dog', 'filming', 'shelter'].filter((x) => !arg('only').split(',').includes(x)) : [])), hunt = async (names, send, rounds) => {
    for (let i = 0; i < rounds && names.some((x) => !got.has(x)); i++) {
      if (i % 24 === 0 && send.length) await page.evaluate((w) => window.__send(w), send.filter(([k]) => !got.has(k)).map(([, o]) => o));
      if (i % 12 === 0 && names.includes('job') && !got.has('job')) await page.evaluate((k) => { const j = window.__gtaDebug.traffic.npc.jobs; if (!j.current) j.force(k); }, arg('job', 'eggs')); // no waiting for the seventy seconds between offers
      await page.evaluate(() => window.__step(15));
      for (const x of names) if (!got.has(x) && i >= (wait[x] ?? 0) && await shoot(x)) { wait[x] = i + 14; if (x === 'job') await caption(); if (count[x] >= 2) got.add(x); }
    }
  };
  if (arg('stop')) await page.evaluate(() => { const d = window.__gtaDebug, n = d.traffic.npc, p = d.player.body.pos; const s = [...n.o.stops].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; d.teleport(s.x + 9, s.z + 9); d.settle(60); });
  for (let i = 0; i < 60; i++) await page.evaluate(() => window.__step(15));
  if (!arg('only')) // the cost of the system on one still view: the props mesh and nothing else
  report.cost = await page.evaluate(() => { const d = window.__gtaDebug, n = d.traffic.npc, o = {}; d.clearFreeCam(); d.settle(60); const r = () => { const x = d.renderOnce(); return { draws: x.total, tris: x.triangles }; }; r(); const vis = n.props.mesh.visible; o.on = r(); n.props.mesh.visible = false; o.off = r(); n.props.mesh.visible = vis; o.props = n.props.count; return o; });
  await hunt(['bag', 'bus', 'argue', 'vendor', 'group', 'job', 'dog'], [['bag', 'errand'], ['bus', 'busStop'], ['argue', 'argue'], ['vendor', 'vend'], ['group', 'stoopGroup'], ['dog', 'dogWalk']], 900);
  await page.evaluate(() => { const d = window.__gtaDebug; d.wanted.stars = 2; });
  for (let i = 0; i < 200 && !got.has('filming'); i++) {
    await page.evaluate(() => { const d = window.__gtaDebug, n = d.traffic.npc, pl = d.player.body.pos; d.wanted.stars = 2; const m = [...n.npcs.values()].filter((m) => m.temper === 'nosy' && !m.ped.isMinor && m.phase === 'idle').sort((a, b) => Math.hypot(a.ped.body.pos.x - pl.x, a.ped.body.pos.z - pl.z) - Math.hypot(b.ped.body.pos.x - pl.x, b.ped.body.pos.z - pl.z))[0]; if (m && Math.hypot(m.ped.body.pos.x - pl.x, m.ped.body.pos.z - pl.z) > 9) { const h = m.ped.body.heading; d.teleport(m.ped.body.pos.x + Math.sin(h) * 7, m.ped.body.pos.z - Math.cos(h) * 7); } window.__step(15); });
    if (i >= (wait.filming ?? 0) && await shoot('filming')) { wait.filming = i + 14; if (count.filming >= 2) got.add('filming'); }
  }
  await page.evaluate(() => { const d = window.__gtaDebug; d.wanted.stars = 0; d.setWeather('rain', true); });
  await hunt(['shelter'], [], 300);
  report.missing = ['bag', 'bus', 'argue', 'vendor', 'group', 'job', 'dog', 'filming', 'shelter'].filter((x) => !got.has(x));
  report.sim = await page.evaluate(() => { const n = window.__gtaDebug.traffic.npc; return { ticks: n.stats.ticks, avgMs: +(n.stats.totalMs / Math.max(1, n.stats.ticks)).toFixed(3), did: n.did, tally: n.jobs.tally }; });
  report.errors = errors;
  console.log(JSON.stringify(report, null, 1));
} catch (e) { console.log(JSON.stringify({ ...report, fatal: String(e).slice(0, 400), errors })); }
await browser.close(); srv.kill();
