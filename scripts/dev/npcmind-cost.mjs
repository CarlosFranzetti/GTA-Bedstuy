// NPCMIND: what street life costs at one corner of the real map, on against off: draws, triangles, time of a simulation step (median and worst of 600), stuck people.
//   scripts/swarm-render.sh node scripts/dev/npcmind-cost.mjs --dist <hosted dist> --tier low|medium|phone --life 1|0
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const port = Number(arg('port', 4483)), dist = resolve(arg('dist', 'dist')), tier = arg('tier', 'low'), life = arg('life', '1');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const out = { tier, life }, errors = [];
try {
  const ctx = await browser.newContext(tier === 'phone' ? { ...devices['iPhone 13 landscape'] } : { viewport: { width: 960, height: 600 } });
  const page = await ctx.newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${tier}&map=real&npclife=${life}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2500);
  await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  if (life === '1') await page.waitForFunction(() => !!window.__gtaDebug.traffic.npc, null, { timeout: 240_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.tutorial.skip(); d.setHour(15); d.settle(60); });
  // two minutes of street to fill up, in pieces
  for (let i = 0; i < 12; i++) await page.evaluate(() => { const d = window.__gtaDebug; for (let i = 0; i < 600; i++) { d.peopleForge.enable(true); d.peopleForge.step(1.5); d.step(1); } });
  Object.assign(out, await page.evaluate(() => {
    const d = window.__gtaDebug, pl = d.player.body.pos, ms = [], draws = [], tris = [], seen = new Map(), stuck = new Set();
    for (let i = 0; i < 600; i++) {
      d.peopleForge.enable(true); d.peopleForge.step(1.5);
      const t = performance.now(); d.step(1); ms.push(performance.now() - t);
      if (i % 150 === 149) { d.settle(10); const r = d.renderOnce(); draws.push(r.total); tris.push(r.triangles); }
    }
    // stuck: walking people who do not move half a metre in forty seconds
    for (let i = 0; i <= 2400; i++) { d.step(1); if (i % 2400 === 0) for (const p of d.traffic.peds) { const s = seen.get(p.id); if (s && p.state === 'walking' && !p.npcStanding && !p.npcInside && !p.isTalking && Math.hypot(p.body.pos.x - s.x, p.body.pos.z - s.z) < 0.5) stuck.add(p.id); seen.set(p.id, { x: p.body.pos.x, z: p.body.pos.z }); } }
    ms.sort((x, y) => x - y);
    const near = d.traffic.peds.filter((p) => !p.npcInside && Math.hypot(p.body.pos.x - pl.x, p.body.pos.z - pl.z) < 70).length, n = d.traffic.npc;
    const mean = (v) => Math.round(v.reduce((x, y) => x + y, 0) / v.length);
    return { draws: mean(draws), tris: mean(tris), stepMedianMs: +ms[300].toFixed(2), stepWorstMs: +ms[599].toFixed(1), stuck: stuck.size, near, people: d.traffic.peds.length, props: n ? n.props.count + n.props.stopCount : 0 };
  }));
} catch (e) { out.fatal = String(e).slice(0, 300); }
out.errors = errors.slice(0, 5);
console.log(JSON.stringify(out));
await browser.close(); srv.kill();
