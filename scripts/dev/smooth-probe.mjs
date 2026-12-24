// SMOOTH probe: a scripted drive across the real map, measured where this box can measure honestly.
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir --minify false
//   scripts/swarm-render.sh node scripts/dev/smooth-probe.mjs <out.json> --dist <dist> [--q low] [--metres 1000] [--speed 20] [--profile] [--alloc]
// Each frame = one fixed simulation step plus one frame of render PREPARATION (main.ts drawFrame with the GPU draw replaced by
// scene.updateMatrixWorld). three.js's own draw submission is NOT timed. One real draw every 100 m counts draws, triangles and shader
// programs compiled on the way (each is a hitch on a real machine). Milliseconds are this box's: compare runs, never convert to fps.
// --profile adds a CPU profile and lists the top functions of the ten worst frames; --alloc lists the allocation sites.
// Both add overhead: take timings from a run without them.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'smooth-probe.json');
const port = Number(arg('port', 4488)), q = arg('q', 'low'), dist = resolve(arg('dist', 'dist'));
const metres = Number(arg('metres', 1000)), speed = Number(arg('speed', 20));
const profile = a.includes('--profile'), alloc = a.includes('--alloc');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const hard = setTimeout(() => { console.log('{"fatal":"timed out"}'); srv.kill(); process.exit(2); }, 9.5 * 60_000);
let code = 0;
const T0 = Date.now(), note = (m) => console.error(`[probe ${((Date.now() - T0) / 1000).toFixed(0)}s] ${m}`);
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 8 * 60_000 });
  note('booted');
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500);
  await page.keyboard.press('Space');
  await page.waitForTimeout(1000);
  // warm-up, start view and the route
  const start = await page.evaluate(({ metres }) => {
    const d = window.__gtaDebug, rw = window.__gtaRealWorld();
    d.stopLoop(); d.setHour(15); d.step(120); d.settle(30);
    const r = d.renderOnce(); const r2 = d.renderOnce();
    // route: from the start point, follow the straightest next edge at every node until `metres` is covered
    const net = rw.net.data ?? rw.net, edges = net.edges;
    const at = new Map();
    edges.forEach((e, i) => { if (e.level !== 0 || e.pts.length < 2) return; for (const n of [e.a, e.b]) { let l = at.get(n); if (!l) at.set(n, (l = [])); l.push(i); } });
    const p0 = d.player.body.pos;
    let best = -1, bd = Infinity;
    edges.forEach((e, i) => { if (e.level !== 0 || e.cls === 'path' || e.width < 8) return; for (const p of e.pts) { const dd = Math.hypot(p.x - p0.x, p.z - p0.z); if (dd < bd) { bd = dd; best = i; } } });
    const used = new Set(), route = [];
    let e = best, node = edges[best].a, len = 0;
    while (len < metres && e >= 0) {
      used.add(e);
      const pts = edges[e].a === node ? edges[e].pts : [...edges[e].pts].reverse();
      for (const p of pts) { const l = route[route.length - 1]; if (l) { const s = Math.hypot(p.x - l.x, p.z - l.z); if (s < 0.05) continue; len += s; } route.push({ x: p.x, z: p.z }); }
      node = edges[e].a === node ? edges[e].b : edges[e].a;
      const l = route[route.length - 1], k = route[route.length - 2], hx = l.x - k.x, hz = l.z - k.z, hl = Math.hypot(hx, hz);
      let next = -1, score = -2;
      for (const j of at.get(node) ?? []) {
        if (used.has(j) || edges[j].width < 7) continue;
        const q = edges[j].a === node ? edges[j].pts : [...edges[j].pts].reverse();
        const dx = q[1].x - q[0].x, dz = q[1].z - q[0].z, s = (dx * hx + dz * hz) / (hl * Math.hypot(dx, dz) || 1);
        if (s > score) { score = s; next = j; }
      }
      e = next;
    }
    window.__route = route;
    return { draws: r2.total, scene: r2.scene, shadow: r2.shadow, triangles: r2.triangles, firstDraws: r.total, programs: d.renderer.info.programs.length, peds: d.traffic.peds.length, cars: d.traffic.vehicles.length, routeM: Math.round(len) };
  }, { metres });

  note(`start view ${JSON.stringify(start)}`);
  page.on('console', (m) => { if (m.text().startsWith('[drive]')) note(m.text()); });
  const cdp = await page.context().newCDPSession(page);
  if (profile) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  if (alloc) { await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); }

  const run = await page.evaluate(async ({ speed, profile }) => {
    const d = window.__gtaDebug, rw = window.__gtaRealWorld(), route = window.__route;
    const marker = (function smoothMarker() { const t = performance.now(); while (performance.now() - t < 40) { /* align the profile clock */ } return t; });
    const t0mark = profile ? marker() : 0;
    // time the big subsystems inside each frame (wrappers on the objects main.ts calls)
    const acc = {};
    const wrap = (obj, name, key) => { if (!obj || typeof obj[name] !== 'function') return; const f = obj[name]; obj[name] = function (...args) { const t = performance.now(); try { return f.apply(this, args); } finally { acc[key] = (acc[key] ?? 0) + performance.now() - t; } }; };
    wrap(rw.streamer, 'update', 'buildings'); wrap(rw.ringProps, 'update', 'furniture'); wrap(rw.landmarks, 'update', 'landmarks'); wrap(rw.lotTiles, 'update', 'lotTiles');
    wrap(d.traffic, 'update', 'traffic'); wrap(d.cops, 'update', 'cops'); wrap(d.physics, 'step', 'physics'); wrap(d.traffic, 'stepPeds', 'traffic.peds'); wrap(d.traffic, 'spawnTraffic', 'traffic.spawn'); wrap(d.traffic, 'pickRingNode', 'peds.pickNode'); wrap(d.traffic, 'addPed', 'peds.add'); wrap(d.traffic, 'makePed', 'peds.make'); wrap(d.traffic, 'makeVehicle', 'spawn.makeCar');
    wrap(rw.streamer, 'step', 'bld.step'); wrap(rw.streamer, 'buildFar', 'bld.far'); wrap(d.nightLights, 'update', 'nightLights'); wrap(d.weather, 'update', 'weather');
    const realRender = d.pipeline.render;
    const stub = () => { d.scene.updateMatrixWorld(); };
    d.pipeline.render = stub;
    const ch = new MessageChannel(); let wake; ch.port1.onmessage = () => wake();
    const yld = () => new Promise((r) => { wake = r; ch.port2.postMessage(0); });
    const seg = []; let total = 0;
    for (let i = 1; i < route.length; i++) { const s = Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z); seg.push(s); total += s; }
    const frames = [], views = [];
    let si = 0, so = 0, travelled = 0, nextView = 100, bytes = 0, missing = 0, samples = 0;
    const programs0 = d.renderer.info.programs.length;
    const prog0 = new Set(d.renderer.info.programs);
    const per = speed / 60;
    while (travelled < total - per) {
      so += per; travelled += per;
      while (so > seg[si] && si < seg.length - 1) { so -= seg[si]; si++; }
      const p = route[si], n = route[si + 1], f = so / seg[si];
      const x = p.x + (n.x - p.x) * f, z = p.z + (n.z - p.z) * f;
      for (const k in acc) acc[k] = 0;
      const h0 = performance.memory.usedJSHeapSize;
      const t0 = performance.now();
      d.teleport(x, z, Math.atan2(n.x - p.x, -(n.z - p.z)));
      d.step(1);
      const t1 = performance.now();
      d.renderOnce(1, 1 / 60);
      const t2 = performance.now();
      const dh = performance.memory.usedJSHeapSize - h0;
      if (dh > 0) bytes += dh;
      frames.push({ t: t0, step: t1 - t0, prep: t2 - t1, total: t2 - t0, m: Math.round(travelled), parts: Object.fromEntries(Object.entries(acc).filter(([, v]) => v > 1).map(([k, v]) => [k, +v.toFixed(1)])) });
      if (frames.length % 15 === 0) { samples++; missing += rw.streamer.stats().queued > 0 ? 1 : 0; }
      if (travelled >= nextView) {
        nextView += 100;
        d.pipeline.render = realRender;
        const before = d.renderer.info.programs.length;
        const r = d.renderOnce(1, 0);
        d.pipeline.render = stub;
        views.push({ m: Math.round(travelled), draws: r.total, triangles: r.triangles, newPrograms: d.renderer.info.programs.length - before });
      }
      await yld();
      if (frames.length % 250 === 0) console.log(`[drive] ${frames.length} frames, ${Math.round(travelled)} m, median-ish ${frames[frames.length - 1].total.toFixed(1)} ms`);
    }
    d.pipeline.render = realRender;
    const st = rw.streamer.stats();
    const newPrograms = d.renderer.info.programs.filter((p) => !prog0.has(p)).map((p) => `${p.name} ${String(p.cacheKey).slice(0, 60)}`);
    return { newPrograms, frames, views, bytesPerFrame: Math.round(bytes / frames.length), programsAdded: d.renderer.info.programs.length - programs0, missingNearShare: +(missing / Math.max(1, samples)).toFixed(2), stream: st, t0mark };
  }, { speed, profile });

  const pct = (xs, p) => { const s = [...xs].sort((u, v) => u - v); return +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(2); };
  const stat = (k) => { const xs = run.frames.map((f) => f[k]); return { median: pct(xs, 0.5), p95: pct(xs, 0.95), p99: pct(xs, 0.99), worst: pct(xs, 1) }; };
  const worst = [...run.frames].sort((u, v) => v.total - u.total).slice(0, 10);
  const report = {
    q, frames: run.frames.length, start, total: stat('total'), step: stat('step'), prep: stat('prep'),
    over16ms: run.frames.filter((f) => f.total > 16.7).length, over33ms: run.frames.filter((f) => f.total > 33.3).length, over100ms: run.frames.filter((f) => f.total > 100).length,
    bytesPerFrame: run.bytesPerFrame, programsAdded: run.programsAdded, newPrograms: run.newPrograms, missingNearShare: run.missingNearShare, stream: run.stream,
    viewDrawsMedian: pct(run.views.map((v) => v.draws), 0.5), viewDrawsWorst: pct(run.views.map((v) => v.draws), 1), views: run.views,
    worst: worst.map((f) => ({ m: f.m, total: +f.total.toFixed(1), step: +f.step.toFixed(1), prep: +f.prep.toFixed(1), parts: f.parts })), errors,
  };

  if (profile) {
    const { profile: prof } = await cdp.send('Profiler.stop');
    const byId = new Map(prof.nodes.map((n) => [n.id, n]));
    const parent = new Map();
    for (const n of prof.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    let t = prof.startTime; const times = prof.samples.map((_, i) => (t += prof.timeDeltas[i]));
    const mi = prof.samples.findIndex((id) => byId.get(id).callFrame.functionName === 'smoothMarker');
    const offset = times[mi] / 1000 - run.t0mark;
    const label = (n) => `${n.callFrame.functionName || '(anon)'} ${(n.callFrame.url || '').split('/').pop()}:${n.callFrame.lineNumber + 1}`;
    const top = (ms, k) => Object.entries(ms).sort((u, v) => v[1] - u[1]).slice(0, k).map(([n, v]) => `${v.toFixed(1)}ms ${n}`);
    const analyse = (from, to) => {
      const self = {}, incl = {};
      for (let i = 0; i < times.length; i++) {
        const at = times[i] / 1000 - offset;
        if (at < from || at > to) continue;
        const dt = (prof.timeDeltas[i + 1] ?? 500) / 1000;
        let n = byId.get(prof.samples[i]);
        self[label(n)] = (self[label(n)] ?? 0) + dt;
        const seen = new Set();
        while (n) { const l = label(n); if (!seen.has(l)) { seen.add(l); incl[l] = (incl[l] ?? 0) + dt; } n = byId.get(parent.get(n.id)); }
      }
      return { self, incl };
    };
    report.worstProfile = worst.map((f) => { const r = analyse(f.t, f.t + f.total); return { m: f.m, total: +f.total.toFixed(1), self: top(r.self, 6), inclusive: top(r.incl, 14) }; });
    const all = analyse(run.frames[0].t, run.frames[run.frames.length - 1].t + 50);
    report.wholeRunSelf = top(all.self, 30);
    writeFileSync(out.replace(/\.json$/, '.cpuprofile'), JSON.stringify(prof));
  }
  if (alloc) {
    const { profile: heap } = await cdp.send('HeapProfiler.stopSampling');
    const sites = {};
    const walk = (n) => { if (n.selfSize) { const l = `${n.callFrame.functionName || '(anon)'} ${(n.callFrame.url || '').split('/').pop()}:${n.callFrame.lineNumber + 1}`; sites[l] = (sites[l] ?? 0) + n.selfSize; } for (const c of n.children) walk(c); };
    walk(heap.head);
    report.allocSites = Object.entries(sites).sort((u, v) => v[1] - u[1]).slice(0, 40).map(([n, v]) => `${(v / 1048576).toFixed(1)}MB ${n}`);
  }
  writeFileSync(out, JSON.stringify(report, null, 1));
  const { views, worstProfile, wholeRunSelf, allocSites, ...short } = report;
  console.log(JSON.stringify(short));
} catch (e) { console.log(JSON.stringify({ fatal: String(e).slice(0, 600) })); code = 1; }
clearTimeout(hard);
await browser.close(); srv.kill(); process.exit(code);
