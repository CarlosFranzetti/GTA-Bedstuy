// Where does memory go with the realistic people? Steps the hosted build by hand (nothing drawn) and prints heap, buffers and process size each 30 game seconds.
//   scripts/swarm-render.sh node scripts/dev/rocket-leak.mjs --dist <dist> [--query "&rocket=0"] [--secs 180] [--dress 1] [--move 1]
import { createRequire } from 'node:module';
import { spawn, execSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const port = Number(arg('port', 4731)), secs = Number(arg('secs', 180));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', arg('dist', 'dist'), '--port', String(port), '--strictPort'], { stdio: 'ignore' });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const rss = () => execSync(`ps -eo rss,args | grep -- '--type=renderer' | grep -v grep | sort -rn | head -1 | awk '{print int($1/1024)}'`).toString().trim();
try {
  const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)));
  await page.goto(`http://localhost:${port}/?perf=0&q=low&map=real&npclife=${arg('life', '0')}${arg('query', '')}`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 600000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => window.__gtaDebug.stopLoop());
  const dress = arg('dress', '1') === '1', move = arg('move', '1') === '1';
  for (let t = 0; t <= secs; t += 30) {
    const r = await page.evaluate(async ({ dress, move, t, yieldy, forge }) => {
      const d = window.__gtaDebug, p = d.player.body.pos;
      if (move && t) d.teleport(p.x + (t % 60 ? 120 : -120), p.z, 0);
      for (let i = 0; i < 1800; i++) { if (forge) { d.peopleForge.enable(true); if (i % 4 === 0) d.peopleForge.step(1.5); } d.step(1); if (dress) window.__gtaRocketDress?.(1.5); if (yieldy && i % 60 === 0) await new Promise((r2) => setTimeout(r2, 0)); }
      window.gc?.(); await new Promise((r2) => setTimeout(r2, 100)); window.gc?.();
      let geo = 0, n = 0; const seen = new Set();
      d.scene.traverse((o) => { const g = o.geometry; if (g && !seen.has(g)) { seen.add(g); n++; for (const k in g.attributes) geo += g.attributes[k].array?.byteLength ?? 0; } });
      const m = performance.memory;
      return { t, heap: Math.round(m.usedJSHeapSize / 1e6), sceneGeoMB: Math.round(geo / 1e6), geos: n, info: d.renderer.info.memory.geometries + '/' + d.renderer.info.memory.textures, peds: d.traffic.peds.length };
    }, { dress, move, t, yieldy: arg('yield', '1') === '1', forge: arg('forge', '0') === '1' });
    console.log(JSON.stringify(r), 'rss', rss());
  }
} catch (e) { console.log('fatal', String(e).slice(0, 200)); }
await browser.close(); srv.kill(); process.exit(0);
