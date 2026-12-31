// COYOTTO2: Coyotto and the plumbing corner in the running game (real map, canvas hidden, software drawing).
//   build first (VITE_HOSTED=1 npx vite build --outDir <dist>; add VITE_COYOTTO2=0 VITE_PLUMBING=0 for the 'off' one), then
//   scripts/swarm-render.sh node scripts/dev/coyotto2-shoot.mjs <outDir> --dist <dist> [--q low] [--off (labels only)] [--only pics,measure] [--port 4631]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4631)), q = arg('q', 'low'), only = arg('only', 'pics,measure').split(','), off = a.includes('--off');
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
  await page.evaluate(() => { window.__gtaDebug.stopLoop(); });
  const go = (hour, at, look) => page.evaluate(async ({ hour, at, look }) => {
    const d = window.__gtaDebug;
    d.setHour(hour); d.teleport(at[0], at[1], 0);
    const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(look[0], look[1], 2); await rw?.landmarks?.settle(look[0], look[1], 2);
    for (let i = 0; i < 45; i++) { d.step(20); await new Promise((r) => setTimeout(r, 120)); }
    const c = d.traffic.npc?.crowd;
    return { front: c?.front ? c.front.triangles : null, bar: c ? [...c.actors.values()].filter((x) => x.role === 'bar' || x.role === 'door').length : 0 };
  }, { hour, at, look });
  const shot = async (name, cam, to, save = true) => {
    const r = await page.evaluate(async ([cam, to, save]) => {
      const d = window.__gtaDebug; d.player.object3D.visible = false;
      d.setFreeCam(cam[0], cam[1], cam[2], to[0], to[1], to[2]);
      for (let i = 0; i < 6; i++) { d.step(3); d.renderOnce(); await new Promise((r) => setTimeout(r, 200)); }
      const s = d.renderOnce();
      return { url: save ? d.renderer.domElement.toDataURL('image/jpeg', 0.9) : '', total: s.total, tris: s.triangles };
    }, [cam, to, save]);
    if (save) writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(name, q, off ? 'off' : 'on', 'draws', r.total, 'tris', r.tris);
  };
  // stand far first so the clock change and the streets settle from nothing
  await go(12, [-6, 290], [0, 270]);
  for (const [tag, hour] of [['day', 13], ['night', 22]]) {
    console.log(tag, JSON.stringify(await go(hour, [-8, 160], [11, 147])));
    await shot(`m-coyotto-${tag}`, [-5.2, 3.0, 147], [11, 2.6, 147], only.includes('pics'));
    if (only.includes('pics')) {
      await shot(`coyotto-close-${tag}`, [3.4, 1.9, 141.8], [10.6, 1.7, 148]);
      await shot(`coyotto-wide-${tag}`, [-6, 5.5, 168], [11, 4, 144]);
      await shot(`coyotto-door-${tag}`, [5.0, 1.7, 147.9], [10.7, 1.7, 147.9]);
    }
    await shot(`m-plumb-${tag}`, [4.8, 3.0, 150], [-11, 3.0, 150], only.includes('pics'));
    if (only.includes('pics')) {
      await shot(`plumb-wide-${tag}`, [1.5, 4.5, 168], [-13, 3.5, 151]);
      await shot(`plumb-close-${tag}`, [-2.6, 2.2, 146], [-11, 2.0, 151]);
    }
  }
  if (errors.length) { console.log('ERRORS', errors.slice(0, 6)); code = 1; }
} catch (e) { console.log('FAIL', String(e).slice(0, 600), errors.slice(0, 4)); code = 1; }
finally { await browser.close(); srv.kill(); }
process.exit(code);
