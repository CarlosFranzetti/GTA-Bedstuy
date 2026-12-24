// SPEED2: what lands in single steps of a walk and a drive over new ground. Counts per step: textures uploaded (and their pixels),
// shader programs built, geometries made, and JS time per part relative to the median step. Software rendering: relative only.
//   scripts/swarm-render.sh node scripts/dev/speed-walk.mjs <out.json> --dist <hosted dist> [--q low] [--port 4563] [--off]
// --off runs with ?warm=0 (the old behaviour: everything uploaded and built in the frame that first draws it).
// The route: the start, Kosciuszko, Throop, DeKalb (2 m a step), then a fast drive past the landmarks furthest from the start.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]), off = a.includes('--off');
const port = Number(arg('port', 4563)), q = arg('q', 'low'), dist = resolve(arg('dist', 'dist'));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let code = 0;
try {
  const page = await (await browser.newContext({ viewport: { width: 320, height: 180 } })).newPage();
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.text().startsWith('[walk]')) console.error(m.text()); });
  // count what goes to the GPU
  await page.addInitScript(() => {
    const c = (window.__gpu = { tex: 0, px: 0, buf: 0, links: 0, big: [] });
    const P = WebGL2RenderingContext.prototype;
    const wrap = (name, f) => { const g = P[name]; P[name] = function (...x) { f(x, this); return g.apply(this, x); }; };
    const add = (w, h, d = 1) => { const n = (w || 0) * (h || 0) * (d || 1); if (n < 64) return; c.tex++; c.px += n; if (n >= 250000) c.big.push(`${w}x${h}x${d}`); };
    const src = (s) => [s?.width ?? s?.videoWidth, s?.height ?? s?.videoHeight];
    wrap('texSubImage2D', (x) => { if (x.length === 7) add(...src(x[6])); else add(x[4], x[5]); });
    wrap('texImage2D', (x) => { if (x.length === 6) add(...src(x[5])); else if (x[8]) add(x[3], x[4]); });
    wrap('texSubImage3D', (x) => add(x[5], x[6], x[7]));
    wrap('bufferData', (x) => { c.buf += typeof x[1] === 'number' ? x[1] : (x[1]?.byteLength ?? 0); });
    wrap('linkProgram', () => { c.links++; });
  });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real${off ? '&warm=0' : ''}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 8 * 60_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(800);
  console.error('booted');
  const run = await page.evaluate(async () => {
    const d = window.__gtaDebug, rw = window.__gtaRealWorld(), gpu = window.__gpu;
    const acc = {};
    const wrap = (obj, name, key) => { const f = obj?.[name]; if (typeof f !== 'function') return; obj[name] = function (...x) { const t = performance.now(); try { return f.apply(this, x); } finally { acc[key] = (acc[key] ?? 0) + performance.now() - t; } }; };
    wrap(rw.streamer, 'update', 'buildings'); wrap(rw.landmarks, 'update', 'landmarks'); wrap(rw.ringProps, 'update', 'furniture'); wrap(rw.lotTiles, 'update', 'lotTiles');
    wrap(d.traffic, 'update', 'traffic'); wrap(d.cops, 'update', 'cops'); wrap(d.physics, 'step', 'physics'); wrap(d.pipeline, 'render', 'draw'); wrap(d.weather, 'update', 'weather'); wrap(d.sky, 'update', 'sky'); wrap(d.nightLights, 'update', 'nightLights');
    const ch = new MessageChannel(); let wake; ch.port1.onmessage = () => wake();
    const yld = () => new Promise((r) => { wake = r; ch.port2.postMessage(0); });
    d.setHour(17.5); d.step(60); d.settle(10);
    for (let i = 0; i < 40; i++) { d.renderOnce(1, 1 / 60); await new Promise((r) => setTimeout(r, 15)); }
    const s = d.player.body.pos;
    const walk = [[s.x, s.z], [150, 3], [-3.5, 3], [-3.5, 62], [-3.5, -82], [150, -83], [-260, -83]].map(([x, z]) => ({ x, z }));
    const sites = rw.landmarks.rows.map((r) => ({ x: r.site.ax, z: r.site.az })).filter((p) => { const r = Math.hypot(p.x - s.x, p.z - s.z); return r > 450 && r < 1500; });
    const drive = [walk[walk.length - 1]];
    while (drive.length < 9 && sites.length) {
      const l = drive[drive.length - 1];
      let bi = -1, bd = Infinity; sites.forEach((p, i) => { const r = Math.hypot(p.x - l.x, p.z - l.z); if (r > 200 && r < bd) { bd = r; bi = i; } });
      if (bi < 0) break; drive.push(sites.splice(bi, 1)[0]);
    }
    const pts = [];
    const lay = (path, hop, leg, max) => { let n = 0; for (let i = 1; i < path.length; i++) { const A = path[i - 1], B = path[i], L = Math.hypot(B.x - A.x, B.z - A.z); for (let t = 0; t < L && n < max; t += hop, n++) pts.push({ leg, x: A.x + (B.x - A.x) * t / L, z: A.z + (B.z - A.z) * t / L, h: Math.atan2(B.x - A.x, -(B.z - A.z)) }); } };
    lay(walk, 3, 'walk', 400); lay(drive, 8, 'drive', 320);
    const frames = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      for (const k in acc) acc[k] = 0;
      const g0 = { ...gpu, big: gpu.big.length }, pr0 = d.renderer.info.programs.length, ge0 = d.renderer.info.memory.geometries;
      const t0 = performance.now();
      d.teleport(p.x, p.z, p.h); d.step(4); d.settle(4);
      const t1 = performance.now();
      d.renderOnce(1, 1 / 15);
      const t2 = performance.now();
      frames.push({ i, leg: p.leg, x: Math.round(p.x), z: Math.round(p.z), ms: t2 - t0, step: t1 - t0, tex: gpu.tex - g0.tex, px: gpu.px - g0.px, big: gpu.big.slice(g0.big), buf: gpu.buf - g0.buf, links: gpu.links - g0.links, prog: d.renderer.info.programs.length - pr0, geo: d.renderer.info.memory.geometries - ge0, parts: { ...acc } });
      await yld();
      if (i % 100 === 99) console.log(`[walk] ${i + 1}/${pts.length}`);
    }
    return frames;
  });
  const med = (xs) => [...xs].sort((u, v) => u - v)[Math.floor(xs.length / 2)] || 1;
  const m = med(run.map((f) => f.ms)), ms = med(run.map((f) => f.step));
  const keys = [...new Set(run.flatMap((f) => Object.keys(f.parts)))];
  const mp = Object.fromEntries(keys.map((k) => [k, med(run.map((f) => f.parts[k] ?? 0))]));
  const rel = (f) => ({ i: f.i, leg: f.leg, at: `${f.x},${f.z}`, time: +(f.ms / m).toFixed(1), step: +(f.step / ms).toFixed(1), tex: f.tex, Mpx: +(f.px / 1e6).toFixed(2), big: f.big, programs: f.links, geometries: f.geo, bufKB: Math.round(f.buf / 1024),
    parts: Object.fromEntries(keys.filter((k) => (f.parts[k] ?? 0) > m * 0.3).map((k) => [k, +((f.parts[k]) / m).toFixed(1)])) });
  const sum = (k) => run.reduce((t, f) => t + f[k], 0);
  const report = {
    q, warm: !off, steps: run.length, errors,
    totals: { tex: sum('tex'), Mpx: +(sum('px') / 1e6).toFixed(1), programs: sum('links') },
    stepsWith: { programs: run.filter((f) => f.links).length, over1Mpx: run.filter((f) => f.px > 1e6).length, over2Mpx: run.filter((f) => f.px > 2e6).length, over1_5x: run.filter((f) => f.ms > 1.5 * m).length, over2x: run.filter((f) => f.ms > 2 * m).length, over3x: run.filter((f) => f.ms > 3 * m).length },
    maxMpxInAStep: +(Math.max(...run.map((f) => f.px)) / 1e6).toFixed(2), maxProgramsInAStep: Math.max(...run.map((f) => f.links)),
    partMedianShare: Object.fromEntries(keys.map((k) => [k, +(mp[k] / m).toFixed(2)])),
    worstByTime: [...run].sort((u, v) => v.ms - u.ms).slice(0, 20).map(rel),
    worstByUpload: [...run].sort((u, v) => v.px - u.px).slice(0, 10).map(rel),
    withPrograms: run.filter((f) => f.links).map(rel).slice(0, 40),
  };
  writeFileSync(out, JSON.stringify(report, null, 1));
  console.log(JSON.stringify({ ...report, worstByTime: undefined, worstByUpload: undefined, withPrograms: undefined }));
} catch (e) { console.log(JSON.stringify({ fatal: String(e).slice(0, 600) })); code = 1; }
await browser.close(); srv.kill(); process.exit(code);
