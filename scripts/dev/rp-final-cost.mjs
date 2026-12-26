// RP-FINAL: what the realistic people cost, same place and same crowd seed, path off against on.
//   scripts/swarm-render.sh node scripts/dev/rp-final-cost.mjs <out.json> --dist <dist> --q low|medium|phone --rocket 0|1 [--port 4541]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const q = arg('q', 'low'), on = arg('rocket', '1') === '1', port = Number(arg('port', 4541)), dist = resolve(arg('dist', 'dist')), phone = q === 'phone';
const srv = spawn('node', [ROOT + '/node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const report = { q, rocket: on }, errors = [];
const hard = setTimeout(() => { console.log('timed out'); srv.kill(); process.exit(2); }, 9 * 60_000);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
try {
  const ctx = await browser.newContext(phone ? { ...devices['iPhone 13'] } : { viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${port}/?perf=0&map=real&rocket=${on ? 1 : 0}${phone ? '' : `&q=${q}`}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 8 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500);
  if (phone) await page.touchscreen.tap(195, 420); else await page.keyboard.press('Space');
  await page.waitForTimeout(1000);
  Object.assign(report, await page.evaluate(() => {
    const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); d.step(150); d.settle(30);
    for (let i = 0; i < 400; i++) window.__gtaRocketDress?.(10);
    const r = d.renderOnce();
    const people = d.traffic.peds.map((p) => p.object3D);
    // picture memory of the people: every texture their materials hold, mipmaps counted
    const maps = new Set();
    for (const g of [...people, d.player.object3D]) g.traverse((o) => { const m = o.material; if (!m) return; for (const x of Array.isArray(m) ? m : [m]) { if (x.map) maps.add(x.map); const mask = x.userData?.look?.uMask?.value; if (mask) maps.add(mask); } });
    let worn = 0; for (const t of maps) { const i = t.image; if (i?.width) worn += i.width * i.height * (t.format === 1028 ? 1 : 4) * 4 / 3; }
    const pp = d.player.body.pos;
    return { draws: r.total, triangles: r.triangles, peds: people.length, within60m: d.traffic.peds.filter((p) => Math.hypot(p.body.pos.x - pp.x, p.body.pos.z - pp.z) < 60).length, pictureMBworn: Math.round(worn / 1048576 * 10) / 10, rocketLine: window.__gtaRocket?.() ?? null, textures: d.renderer.info.memory.textures, geometries: d.renderer.info.memory.geometries, heapMB: Math.round(performance.memory.usedJSHeapSize / 1048576) };
  }));
  // new people arriving: jumps to fresh ground, one step at a time with the dressing, the longest one timed (drawing left out)
  report.stepMs = await page.evaluate(async () => {
    const d = window.__gtaDebug, b = d.player.body.pos, all = [];
    for (let j = 0; j < 4; j++) {
      d.teleport(b.x + (j % 2 ? -300 : 300), b.z);
      for (let i = 0; i < 150; i++) { const t = performance.now(); d.step(1); window.__gtaRocketDress?.(1.5); all.push(performance.now() - t); }
      await new Promise((r) => setTimeout(r, 300));
    }
    all.sort((x, y) => x - y);
    return { longest: Math.round(all[all.length - 1]), p99: Math.round(all[Math.floor(all.length * 0.99)]), median: Math.round(all[all.length >> 1] * 10) / 10 };
  });
  report.heapMBend = await page.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1048576));
} catch (e) { errors.push('script: ' + String(e).slice(0, 300)); }
report.errors = errors.slice(0, 6);
console.log(JSON.stringify(report));
writeFileSync(resolve(a[0]), JSON.stringify(report));
clearTimeout(hard); await browser.close(); srv.kill(); process.exit(0);
