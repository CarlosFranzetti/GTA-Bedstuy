// NPCLIFE street frames: boots a hosted build made with VITE_NPCLIFE=1, runs the simulation by hand with the player on the
// busiest street it can find, then photographs a stoop or corner group, a queue and a dog walker.
//   VITE_HOSTED=1 VITE_NPCLIFE=1 npx vite build --outDir <dist> --emptyOutDir
//   scripts/swarm-render.sh node scripts/dev/npclife-shoot.mjs <outDir> --dist <dist> [--map grid|real] [--hour 16]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'npclife-out'); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4478)), map = arg('map', 'real'), hour = Number(arg('hour', 16)), dist = resolve(arg('dist', 'dist'));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const report = { map, hour, frames: [] }, errors = [];
try {
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 620 } })).newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=low&map=${map}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2500);
  await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.waitForFunction(() => !!window.__gtaDebug.traffic.npc, null, { timeout: 240_000 });
  // run a few minutes of play; the player stays put, so everyone near the start street gets objectives
  await page.evaluate(() => { window.__gtaDebug.stopLoop(); });
  for (let i = 0; i < 240; i++) { await page.evaluate(() => window.__gtaDebug.step(15)); report.chunk = i; }
  // the street is quiet in a minute of play: seed one stoop group and one queue by hand through the same planner the clock uses
  report.forced = await page.evaluate(() => {
    const n = window.__gtaDebug.traffic.npc, out = [];
    const idle = [...n.npcs.values()].filter((m) => m.phase === 'idle' && !m.ped.isMinor && !m.dog);
    const dm = idle[7]; if (dm) { dm.dog = n.giveDog(dm); dm.aff = 'dogwalker'; out.push('dog ' + !!dm.dog); }
    for (const [obj, k] of [['stoopGroup', 0], ['queue', 3], ['queue', 4], ['cornerGroup', 5]]) { const m = idle[k]; if (!m) continue; m.obj = obj; try { out.push(obj + ':' + n.planGroup(m, obj)); } catch (e) { out.push(obj + ' err ' + e); } }
    return out;
  });
  const shot = async (name, pick) => {
    const target = await page.evaluate(pick);
    if (!target) return false;
    const url = await page.evaluate((t) => {
      const d = window.__gtaDebug;
      d.teleport(t.px, t.pz); d.setFreeCam(t.cx, t.cy, t.cz, t.lx, 1.1, t.lz); d.renderOnce();
      return d.renderer.domElement.toDataURL('image/jpeg', 0.9);
    }, target);
    const f = `${out}/${name}.jpg`; writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); report.frames.push(`${f} ${target.info}`);
    return true;
  };
  const cam = `
    const view = (members, info) => { const ps = members.map((m) => m.ped); const cx = ps.reduce((s, p) => s + p.body.pos.x, 0) / ps.length, cz = ps.reduce((s, p) => s + p.body.pos.z, 0) / ps.length; const h = ps[0].body.heading ?? 0; const fx = Math.sin(h), fz = Math.cos(h); return { px: cx + 9, pz: cz, cx: cx + fx * 4.5 + fz * 1.2, cy: 1.7, cz: cz + fz * 4.5 - fx * 1.2, lx: cx, lz: cz, info }; };`;
  const picks = {
    'npclife-group': new Function(`const d = window.__gtaDebug, n = d.traffic.npc; ${cam}
      const g = n.gatherings.filter((g) => g.kind !== 'queue').map((g) => ({ g, k: g.members.filter((m) => m.phase === 'standing' && m.ped.npcHolding).length })).sort((x, y) => y.k - x.k)[0];
      if (!g || g.k < 2) return null; return view(g.g.members.filter((m) => m.phase === 'standing'), g.g.kind + ' standing ' + g.k);`),
    'npclife-queue': new Function(`const d = window.__gtaDebug, n = d.traffic.npc; ${cam}
      const g = n.gatherings.filter((g) => g.kind === 'queue').map((g) => ({ g, k: g.members.filter((m) => m.phase === 'standing' && m.ped.npcHolding).length })).sort((x, y) => y.k - x.k)[0];
      if (!g || g.k < 1) return null; return view(g.g.members.filter((m) => m.phase === 'standing'), 'queue standing ' + g.k);`),
    'npclife-dog': new Function(`const d = window.__gtaDebug, n = d.traffic.npc; ${cam}
      const m = [...n.npcs.values()].find((m) => m.dog); if (!m) return null; return view([m], 'dog walker');`),
  };
  const got = new Set();
  for (let i = 0; i < 400 && got.size < 3; i++) {
    await page.evaluate(() => window.__gtaDebug.step(15));
    if (false) (report.trace ??= []).push(await page.evaluate(() => { const n = window.__gtaDebug.traffic.npc; return n.gatherings.map((g) => g.kind + ' ' + g.members.map((m) => m.phase + '/' + (m.ped.state) + '/' + Math.round(Math.hypot(m.ped.body.pos.x - g.place.centre.x, m.ped.body.pos.z - g.place.centre.z))).join(',') + ' end' + Math.round(g.endAt - n.clock)).join(' | '); }));
    for (const [name, pick] of Object.entries(picks)) if (!got.has(name) && i % 4 === 0 && await shot(name, pick)) got.add(name);
  }
  report.missing = Object.keys(picks).filter((k) => !got.has(k));
  const found = await page.evaluate(() => { const n = window.__gtaDebug.traffic.npc; return { ticks: n.stats.ticks, count: n.count, updated: n.stats.updated, avgMs: +(n.stats.totalMs / Math.max(1, n.stats.ticks)).toFixed(3), groups: n.gatherings.length, queues: n.stats.queues, dogs: n.stats.dogs, standing: n.stats.standing }; });
  report.sim = found;
  report.errors = errors;
  console.log(JSON.stringify(report, null, 1));
} catch (e) { console.log(JSON.stringify({ ...report, fatal: String(e).slice(0, 400), errors })); }
await browser.close(); srv.kill();
