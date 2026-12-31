// STREET2: Coyotto's corner in the running game (real map, canvas hidden, software drawing).
//   VITE_HOSTED=1 npx vite build --outDir <dist>; then
//   scripts/swarm-render.sh node scripts/dev/street2-shoot.mjs <outDir> --dist <dist> [--q low] [--only measure,pics,asker,pass,pretzel] [--port 4652]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4652)), q = arg('q', 'low'), only = arg('only', 'measure').split(',');
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, 'preview', '--outDir', resolve(arg('dist', 'dist')), '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  // the captions are drawn by the game's own loop: leave it running for that one
  if (!only.includes('caption')) await page.evaluate(() => { window.__gtaDebug.stopLoop(); });
  /** stand at `at`, load round `look`, step until the placed people are there */
  const go = (hour, at, look, n = 45) => page.evaluate(async ({ hour, at, look, n }) => {
    const d = window.__gtaDebug;
    d.setHour(hour); d.teleport(at[0], at[1], 0);
    const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(look[0], look[1], 2); await rw?.landmarks?.settle(look[0], look[1], 2);
    for (let i = 0; i < n; i++) { d.step(20); await new Promise((r) => setTimeout(r, 120)); }
    const npc = d.traffic.npc, t = npc?.taco;
    return { truck: !!t?.model, cook: !!t?.cook, queue: t?.queue.length ?? 0, asker: npc?.asker?.state ?? null, front: !!npc?.crowd?.front };
  }, { hour, at, look, n });
  /** a picture and its cost; `bare`: the same frame again with every person and vehicle hidden (what stands there) */
  const shot = async (name, cam, to, save = true) => {
    const r = await page.evaluate(async ([cam, to, save]) => {
      const d = window.__gtaDebug; d.player.object3D.visible = false;
      d.setFreeCam(cam[0], cam[1], cam[2], to[0], to[1], to[2]);
      for (let i = 0; i < 6; i++) { d.step(3); d.renderOnce(); await new Promise((r) => setTimeout(r, 200)); }
      const s = d.renderOnce();
      const url = save ? d.renderer.domElement.toDataURL('image/jpeg', 0.9) : '';
      const list = [...d.traffic.peds.map((p) => p.object3D), ...d.traffic.vehicles.map((v) => v.object3D)].filter(Boolean);
      const was = list.map((o) => o.visible); for (const o of list) o.visible = false; const w = d.renderOnce(); list.forEach((o, i) => { o.visible = was[i]; });
      d.player.object3D.visible = true;
      return { url, total: s.total, tris: s.triangles, bare: w.total, bareTris: w.triangles };
    }, [cam, to, save]);
    if (save) writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(name, q, 'draws', r.total, 'tris', r.tris, '| no people or cars: draws', r.bare, 'tris', r.bareTris);
  };
  if (!only.includes('caption')) await go(12, [-6, 290], [0, 270], 10);
  if (only.includes('measure')) for (const [tag, hour] of [['day', 13], ['night', 22]]) {
    console.log(tag, JSON.stringify(await go(hour, [-8, 168], [9, 143])));
    await shot(`m-front-${tag}`, [-5.2, 3.0, 143], [11, 2.4, 143]);
    await shot(`m-along-${tag}`, [1.0, 4.0, 124], [8, 1.5, 146]);
    await shot(`m-south-${tag}`, [3.0, 4.0, 172], [8, 1.5, 142]);
  }
  const extra = await import('./street2-extra.mjs').catch(() => null);
  if (extra) await extra.run({ page, go, shot, only, out, q });
  if (errors.length) { console.log('ERRORS', errors.slice(0, 6)); code = 1; } else console.log('no page errors');
} catch (e) { console.log('FAIL', String(e).slice(0, 600), errors.slice(0, 4)); code = 1; }
finally { await browser.close(); srv.kill(); }
process.exit(code);
