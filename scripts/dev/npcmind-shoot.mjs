// NPCMIND: eight moments of street life from the running game (real map, low), and what the system costs in draws and triangles.
// Needs the three NPCMIND lines in src/main.ts (docs/swarm/tasks/NPCMIND.md) and a hosted build:
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir
//   scripts/swarm-render.sh node scripts/dev/npcmind-shoot.mjs <outDir> --dist <dist>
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
  await page.goto(`http://localhost:${port}/?perf=0&q=low&map=real&npclife=1`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2500);
  await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.waitForFunction(() => !!window.__gtaDebug.traffic.npc, null, { timeout: 240_000 });
  await page.evaluate(() => {
    const d = window.__gtaDebug, n = d.traffic.npc; d.stopLoop(); d.setHour(15);
    window.__step = (k) => { for (let i = 0; i < k; i++) { d.peopleForge.enable(true); d.peopleForge.step(1.5); d.step(1); } };
    window.__send = (want) => {
      const idle = [...n.npcs.values()].filter((m) => m.phase === 'idle' && !m.ped.isMinor && !m.dog && !m.prop && !m.job && n.free(m.ped));
      for (const obj of want) { const m = idle.shift(); if (!m) return; m.obj = obj; const ok = obj === 'argue' || obj === 'stoopGroup' || obj === 'queue' ? n.planGroup(m, obj) : obj === 'busStop' ? n.planBus(m) : n.planSolo(m, obj); if (!ok) m.obj = null; }
    };
    const N = () => [...n.npcs.values()].filter((m) => Math.hypot(m.ped.body.pos.x - d.player.body.pos.x, m.ped.body.pos.z - d.player.body.pos.z) < 58);
    window.__find = {
      bag: () => { const m = N().find((m) => m.prop?.kind === 'bag' && m.phase !== 'inside' && !m.job); return m && [m]; },
      bus: () => { const m = N().filter((m) => m.obj === 'busStop' && m.ped.npcHolding); return m.length ? m : null; },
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
  const shoot = async (name) => {
    const n = await page.evaluate(({ name }) => {
      const d = window.__gtaDebug, m = window.__find[name](); if (!m) return null;
      const ps = m.slice(0, 3).map((q) => q.ped), cx = ps.reduce((s, p) => s + p.body.pos.x, 0) / ps.length, cz = ps.reduce((s, p) => s + p.body.pos.z, 0) / ps.length;
      let fx, fz; const pl = m[0].place;
      if (pl && m[0].ped.npcHolding) { fx = pl.outward.x; fz = pl.outward.z; } else { const h = ps[0].body.heading; fx = Math.sin(h); fz = -Math.cos(h); }
      const shots = [], y = ps[0].object3D.position.y;
      for (const [f, s] of [[3.6, 2.4], [3.6, -2.4], [5.6, 0.4]]) { const x = cx + fx * f - fz * s, z = cz + fz * f + fx * s; d.setFreeCam(x, y + 1.65, z, cx, y + 1.0, cz); d.renderOnce(); shots.push(d.renderer.domElement.toDataURL('image/jpeg', 0.9)); }
      return { shots, info: m.map((q) => q.aff + '/' + q.temper + '/' + q.obj + '/' + q.phase + '/' + (q.ped.currentReaction ?? '')).join(' '), hud: d.missions.hud };
    }, { name });
    if (!n) return false;
    n.shots.forEach((u, i) => writeFileSync(`${out}/${name}-${i}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
    report.frames.push(name + ' ' + n.info + (name === 'job' ? ' prompt=' + JSON.stringify(n.hud.prompt) : ''));
    return true;
  };
  const got = new Set(), hunt = async (names, send, rounds) => {
    for (let i = 0; i < rounds && names.some((x) => !got.has(x)); i++) {
      if (i % 24 === 0 && send.length) await page.evaluate((w) => window.__send(w), send.filter(([k]) => !got.has(k)).map(([, o]) => o));
      await page.evaluate(() => window.__step(15));
      for (const x of names) if (!got.has(x) && await shoot(x)) got.add(x);
    }
  };
  for (let i = 0; i < 60; i++) await page.evaluate(() => window.__step(15));
  // the cost of the system on one still view: the props mesh and nothing else
  report.cost = await page.evaluate(() => { const d = window.__gtaDebug, n = d.traffic.npc, o = {}; d.clearFreeCam(); d.settle(60); const r = () => { const x = d.renderOnce(); return { draws: x.total, tris: x.triangles }; }; r(); const vis = n.props.mesh.visible; o.on = r(); n.props.mesh.visible = false; o.off = r(); n.props.mesh.visible = vis; o.props = n.props.count; return o; });
  await hunt(['bag', 'bus', 'argue', 'vendor', 'group', 'job', 'dog'], [['bag', 'errand'], ['bus', 'busStop'], ['argue', 'argue'], ['vendor', 'vend'], ['group', 'stoopGroup']], 900);
  await page.evaluate(() => { const d = window.__gtaDebug; d.wanted.stars = 2; });
  for (let i = 0; i < 200 && !got.has('filming'); i++) {
    await page.evaluate(() => { const d = window.__gtaDebug, n = d.traffic.npc, pl = d.player.body.pos; d.wanted.stars = 2; const m = [...n.npcs.values()].filter((m) => m.temper === 'nosy' && !m.ped.isMinor && m.phase === 'idle').sort((a, b) => Math.hypot(a.ped.body.pos.x - pl.x, a.ped.body.pos.z - pl.z) - Math.hypot(b.ped.body.pos.x - pl.x, b.ped.body.pos.z - pl.z))[0]; if (m && Math.hypot(m.ped.body.pos.x - pl.x, m.ped.body.pos.z - pl.z) > 9) { const h = m.ped.body.heading; d.teleport(m.ped.body.pos.x + Math.sin(h) * 7, m.ped.body.pos.z - Math.cos(h) * 7); } window.__step(15); });
    if (await shoot('filming')) got.add('filming');
  }
  await page.evaluate(() => { const d = window.__gtaDebug; d.wanted.stars = 0; d.setWeather('rain', true); });
  await hunt(['shelter'], [], 300);
  report.missing = ['bag', 'bus', 'argue', 'vendor', 'group', 'job', 'dog', 'filming', 'shelter'].filter((x) => !got.has(x));
  report.sim = await page.evaluate(() => { const n = window.__gtaDebug.traffic.npc; return { ticks: n.stats.ticks, avgMs: +(n.stats.totalMs / Math.max(1, n.stats.ticks)).toFixed(3), did: n.did, tally: n.jobs.tally }; });
  report.errors = errors;
  console.log(JSON.stringify(report, null, 1));
} catch (e) { console.log(JSON.stringify({ ...report, fatal: String(e).slice(0, 400), errors })); }
await browser.close(); srv.kill();
