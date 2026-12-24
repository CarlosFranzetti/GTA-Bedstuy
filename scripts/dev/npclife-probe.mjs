// NPCLIFE probe: steps the hosted game in small chunks and prints heap and npc counters (use --off to detach the system).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2); const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const dist = resolve(arg('dist', 'dist')), port = 4479, map = arg('map', 'grid'), off = a.includes('--off');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
try {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)));
  await page.goto(`http://localhost:${port}/?perf=0&q=low&map=${map}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 900_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2500); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.waitForTimeout(8000);
  console.log('npc loaded', await page.evaluate(() => !!window.__gtaDebug.traffic.npc));
  await page.evaluate(({ off }) => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(16); if (off) { d.traffic.npc?.dispose(); d.traffic.npc = null; } }, { off });
  await page.evaluate(() => { window.__gtaDebug.stopLoop(); window.__gtaDebug.step(30); for (let i = 0; i < 40; i++) window.__gtaDebug.step(15); });
  console.log('moved', JSON.stringify(await page.evaluate(() => { const d = window.__gtaDebug, ps = d.traffic.peds, a = ps.map((p) => [p.body.pos.x, p.body.pos.z]); for (let i = 0; i < 20; i++) d.step(30); return { moved: ps.filter((p, i) => Math.hypot(p.body.pos.x - a[i][0], p.body.pos.z - a[i][1]) > 2).length, of: ps.length, sameGraph: d.traffic.grid?.sidewalks === d.grid.sidewalks, nodesTraffic: Object.keys(d.traffic.grid.sidewalks.nodes).length, nodesGrid: Object.keys(d.grid.sidewalks.nodes).length }; })));
  console.log('diag', JSON.stringify(await page.evaluate(() => {
    const n = window.__gtaDebug.traffic.npc, ps = window.__gtaDebug.traffic.peds, pl = window.__gtaDebug.player.body.pos, out = { places: n.places.count, per: [], total: ps.length, withTarget: ps.filter((p) => p.targetNodeId).length, nearWithTarget: ps.filter((p) => p.targetNodeId && Math.hypot(p.body.pos.x - pl.x, p.body.pos.z - pl.z) < 70).length, player: [Math.round(pl.x), Math.round(pl.z)] };
    for (const m of [...n.npcs.values()].slice(0, 6)) {
      const p = m.ped, from = p.targetNodeId, kinds = ['shop', 'stoop'];
      const c = n.places.near(p.body.pos, 20, 100, kinds), anchors = c.map((pl) => n.places.anchorOf(pl)).filter(Boolean);
      const paths = anchors.filter((a) => n.pathTo(from, a.a, a.b)).length;
      out.per.push({ st: p.state, pos: [Math.round(p.body.pos.x), Math.round(p.body.pos.z)], prev: String(p.previousNodeId), aff: m.aff, phase: m.phase, from: String(from), near: c.length, anchors: anchors.length, paths });
    }
    return out;
  })));
  for (let i = 0; i < 2; i++) {
    const r = await page.evaluate(() => { const d = window.__gtaDebug; d.step(10); const n = d.traffic.npc; return { heap: Math.round(performance.memory.usedJSHeapSize / 1048576), st: n?.stats }; });
    console.log(i, JSON.stringify(r));
  }
} catch (e) { console.log('fatal', String(e).slice(0, 200)); }
await browser.close(); srv.kill();
