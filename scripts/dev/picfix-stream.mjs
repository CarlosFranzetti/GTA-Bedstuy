// PICFIX: what lands in ONE frame when new streets come near. A drive at 20 m/s (one simulation step and one drawn frame per
// 1/60 s, so 0.33 m a frame, as in play) along the straightest streets from the start, with a sampling CPU profile running.
// Per frame: main-thread milliseconds outside the draw call, split by part; what went to the GPU (texture pixels, buffer bytes,
// shader links). For the worst frames the profile names the functions that ran. Build with --minify false for readable names.
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir --minify false
//   scripts/swarm-render.sh node scripts/dev/picfix-stream.mjs <out.json> --dist <dist> [--q high] [--metres 700] [--speed 20] [--port 4533] [--url warm=0] [--nodraw] [--prewarm]
// STOPS2: with `peopleForge` and `carWarm` in the build, each frame also gives the forge its turn (`--forge <ms>`, default 1.5; part `forge`). The car types are made on the title screen only.
// Software drawing: the draw call itself is not judged (it is left out of the milliseconds). Times are this box's; compare runs
// made at the same load only. Never frames per second.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]), port = Number(arg('port', 4533)), q = arg('q', 'high'), dist = resolve(arg('dist', 'dist'));
const nodraw = a.includes('--nodraw');
const metres = Number(arg('metres', 700)), speed = Number(arg('speed', 20)), LIMIT = Number(arg('limit', 8));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
// STOPS5: `--gctrace` records the browser's own collection events (kind, length, heap before and after) and gives them to the frames; `--jsflags "<flags>"` goes to the engine
const gcTrace = a.includes('--gctrace'), gcRaw = [];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(arg('jsflags', '') ? ['--js-flags=' + arg('jsflags')] : [])] });
const hard = setTimeout(() => { console.log('{"fatal":"timed out"}'); srv.kill(); process.exit(2); }, Number(arg('minutes', 28)) * 60_000);
let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 256, height: 144 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.text().startsWith('[stream]')) console.error(m.text()); });
  await page.addInitScript(() => {
    const c = (window.__gpu = { tex: 0, px: 0, buf: 0, links: 0 });
    const P = WebGL2RenderingContext.prototype;
    const wrap = (name, f) => { const g = P[name]; P[name] = function (...x) { f(x); return g.apply(this, x); }; };
    const add = (w, h, d = 1) => { const n = (w || 0) * (h || 0) * (d || 1); if (n < 64) return; c.tex++; c.px += n; };
    const src = (s) => [s?.width ?? s?.videoWidth, s?.height ?? s?.videoHeight];
    wrap('texSubImage2D', (x) => { if (x.length === 7) add(...src(x[6])); else add(x[4], x[5]); });
    wrap('texImage2D', (x) => { if (x.length === 6) add(...src(x[5])); else if (x[8]) add(x[3], x[4]); });
    wrap('texSubImage3D', (x) => add(x[5], x[6], x[7]));
    wrap('bufferData', (x) => { c.buf += typeof x[1] === 'number' ? x[1] : (x[1]?.byteLength ?? 0); });
    wrap('linkProgram', () => { c.links++; });
  });
  // STOPS5 `--allocs`: every typed array and ArrayBuffer made by the page is counted (bytes outside the script heap: they are what
  // pushes the engine to a full collection), the ones of 32 kB and more by the functions that asked for them. Slows the page: not for timing.
  if (a.includes('--allocs')) await page.addInitScript(() => {
    const A = (window.__alloc = { bytes: 0, n: 0, big: 0, sites: {} });
    const site = () => { const l = (new Error().stack ?? '').split('\n').slice(3).map((x) => (/at (?:new )?([\w$.<>]+) /.exec(x)?.[1] ?? '?')).filter((x) => !/^(construct|Reflect|Object\.construct|\?)$/.test(x)); return l.slice(0, 4).join(' < '); };
    for (const name of ['Float32Array', 'Float64Array', 'Uint8Array', 'Uint8ClampedArray', 'Uint16Array', 'Uint32Array', 'Int8Array', 'Int16Array', 'Int32Array', 'ArrayBuffer']) {
      const T = window[name];
      window[name] = new Proxy(T, { construct(t, args, nt) {
        const o = Reflect.construct(t, args, nt);
        if (args[0] instanceof ArrayBuffer || (typeof SharedArrayBuffer !== 'undefined' && args[0] instanceof SharedArrayBuffer)) return o; // a view, nothing new
        const b = o.byteLength; A.bytes += b; A.n++;
        if (b >= 32768) { A.big += b; const k = site(); const e = (A.sites[k] ??= [0, 0]); e[0] += b; e[1]++; }
        return o;
      } });
      T.prototype.constructor = window[name]; // `new array.constructor(n)` (three.js' merges) is counted too
    }
  });
  const tBoot = Date.now();
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real${nodraw ? '&warm=0' : ''}${arg('url', '') ? '&' + arg('url') : ''}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 12 * 60_000 });
  const bootMs = Date.now() - tBoot; // PARKED: page open to ready
  await page.evaluate(() => { const d = window.__gtaDebug; d.renderer.domElement.style.visibility = 'hidden'; });
  // --prewarm: stay on the title screen until the people made ahead of time are all there (PeoplePrewarm), as a patient player would
  if (a.includes('--prewarm')) { await page.waitForFunction(() => window.__gtaDebug.peoplePrewarm?.done === true, null, { timeout: 14 * 60_000, polling: 1000 }); console.error('people made on the title screen: ' + await page.evaluate(() => window.__gtaDebug.peoplePrewarm.built)); }
  await page.waitForTimeout(1500); await page.keyboard.press('Space'); await page.waitForTimeout(1000);
  console.error('booted');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
  // settle at the start first, so the drive measures new ground and not the end of the boot
  await page.evaluate(async () => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); try { d.tutorial?.skip?.(); } catch { /* none */ } for (let i = 0; i < 24; i++) { d.step(10); d.renderOnce(1, 1 / 60); if (i % 4 === 0) await new Promise((r) => setTimeout(r, 0)); } });
  // PARKED: script heap and typed-array stores (outside the heap) after a forced collection, at the start and the end of the drive; the parked-car builder's own numbers
  const heapNow = async () => { await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage'); const mb = (x) => +((x ?? 0) / 1048576).toFixed(1); return { heapMB: mb(h.usedSize), arraysMB: mb(h.backingStorageSize), embedderMB: mb(h.embedderHeapUsedSize) }; };
  const parkedNow = () => page.evaluate(() => { const d = window.__gtaDebug, b = d.traffic.parkedBuilder; let models = 0, shells = 0; for (const v of d.traffic.vehicles) { if (v.modelBuilt === false) shells++; else models++; } return { on: !!b, cars: d.traffic.vehicles.length, models, shells, stats: b ? { ...b.stats } : null, programs: d.renderer.info.programs?.length ?? -1 }; });
  const heapStart = await heapNow(), parkedStart = await parkedNow();
  let traceDone = null;
  if (gcTrace) {
    cdp.on('Tracing.dataCollected', (e) => { for (const v of e.value) if (/GC/.test(v.name)) gcRaw.push({ name: v.name, ph: v.ph, ts: v.ts, dur: v.dur, tid: v.tid, pid: v.pid, args: v.args }); });
    traceDone = new Promise((r) => cdp.on('Tracing.tracingComplete', r));
    await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['v8', 'devtools.timeline', 'disabled-by-default-v8.gc'] } });
  }
  await cdp.send('Profiler.start');
  const run = await page.evaluate(async ({ metres, speed, nodraw, forgeMs, pauseMs }) => {
    const d = window.__gtaDebug, rw = window.__gtaRealWorld(), gpu = window.__gpu;
    // the sync marker: a named function that spins 40 ms, found again in the profile to line the two clocks up
    function picfixSyncMarker() { const t = performance.now(); let x = 0; while (performance.now() - t < 40) x += Math.sqrt(x + 1); return x; }
    const sync0 = performance.now(); picfixSyncMarker(); const sync1 = performance.now();
    const net = rw.net.data ?? rw.net, edges = net.edges, at = new Map();
    edges.forEach((e, i) => { if (e.level !== 0 || e.pts.length < 2) return; for (const n of [e.a, e.b]) { let l = at.get(n); if (!l) at.set(n, (l = [])); l.push(i); } });
    const p0 = d.player.body.pos;
    let best = -1, bd = Infinity;
    edges.forEach((e, i) => { if (e.level !== 0 || e.cls === 'path' || e.width < 8) return; for (const p of e.pts) { const dd = Math.hypot(p.x - p0.x, p.z - p0.z); if (dd < bd) { bd = dd; best = i; } } });
    const used = new Set(), pts = [];
    let e = best, node = edges[best].a, len = 0;
    while (len < metres && e >= 0) {
      used.add(e);
      const ps = edges[e].a === node ? edges[e].pts : [...edges[e].pts].reverse();
      for (const p of ps) { const l = pts[pts.length - 1]; if (l) { const s = Math.hypot(p.x - l.x, p.z - l.z); if (s < 0.05) continue; len += s; } pts.push({ x: p.x, z: p.z }); }
      node = edges[e].a === node ? edges[e].b : edges[e].a;
      const l = pts[pts.length - 1], k = pts[pts.length - 2], hx = l.x - k.x, hz = l.z - k.z, hl = Math.hypot(hx, hz);
      let next = -1, score = -2;
      for (const j of at.get(node) ?? []) {
        if (used.has(j) || edges[j].width < 7) continue;
        const qq = edges[j].a === node ? edges[j].pts : [...edges[j].pts].reverse();
        const dx = qq[1].x - qq[0].x, dz = qq[1].z - qq[0].z, s = (dx * hx + dz * hz) / (hl * Math.hypot(dx, dz) || 1);
        if (s > score) { score = s; next = j; }
      }
      e = next;
    }
    const hop = speed / 60, line = [];
    for (let i = 1; i < pts.length; i++) { const s = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z), n = Math.max(1, Math.round(s / hop)); for (let k = 0; k < n; k++) line.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k / n, z: pts[i - 1].z + (pts[i].z - pts[i - 1].z) * k / n, h: Math.atan2(pts[i].x - pts[i - 1].x, -(pts[i].z - pts[i - 1].z)) }); }
    const acc = {};
    if (window.__alloc) { window.__alloc.bytes = 0; window.__alloc.n = 0; window.__alloc.big = 0; window.__alloc.sites = {}; }
    const wrap = (obj, name, key) => { const f = obj?.[name]; if (typeof f !== 'function') return; obj[name] = function (...x) { const t = performance.now(); try { return f.apply(this, x); } finally { acc[key] = (acc[key] ?? 0) + performance.now() - t; } }; };
    wrap(rw.streamer, 'update', 'buildings'); wrap(rw.landmarks, 'update', 'landmarks'); wrap(rw.ringProps, 'update', 'furniture'); wrap(rw.lotTiles, 'update', 'lotTiles');
    wrap(d.traffic, 'update', 'traffic'); wrap(d.cops, 'update', 'cops'); wrap(d.physics, 'step', 'physics'); wrap(d.pipeline, 'render', 'draw'); wrap(d.culler, 'update', 'culler'); wrap(d.nightLights, 'update', 'nightLights');
    const ch = new MessageChannel(); let wake; ch.port1.onmessage = () => wake();
    const yld = () => new Promise((r) => { wake = r; ch.port2.postMessage(0); });
    // --nodraw: the draw call is replaced by the matrix update alone (fast on this box; nothing goes to the GPU, so open with warm=0
    // or blocks wait for ever in the warm-up queue). The milliseconds outside the draw are the same thing either way.
    if (nodraw) { const real = d.pipeline.render; d.pipeline.render = function () { const t = performance.now(); d.scene.updateMatrixWorld(); acc.draw = (acc.draw ?? 0) + performance.now() - t; }; void real; }
    const frames = [];
    for (let i = 0; i < line.length; i++) {
      const p = line[i];
      for (const k in acc) acc[k] = 0;
      const g0 = { ...gpu }, ped0 = d.traffic.peds.length, ext0 = window.__alloc?.bytes ?? 0;
      const t0 = performance.now();
      d.teleport(p.x, p.z, p.h); d.step(1);
      const t1 = performance.now();
      d.renderOnce(1, 1 / 60);
      // STOPS2: the frame's share of the looks made in slices and the car types made ahead (the game's loop is stopped here, so the probe calls them as the loop would)
      if (d.peopleForge?.enabled) { const tf = performance.now(); d.peopleForge.step(forgeMs); acc.forge = performance.now() - tf; }
      const t2 = performance.now();
      const draw = acc.draw ?? 0;
      frames.push({ i, m: Math.round(i * hop), t0, t2, js: t2 - t0 - draw, step: t1 - t0, prep: t2 - t1 - draw, draw, px: gpu.px - g0.px, buf: gpu.buf - g0.buf, links: gpu.links - g0.links, peds: d.traffic.peds.length - ped0, ext: (window.__alloc?.bytes ?? 0) - ext0, parts: { ...acc } });
      await yld();
      if (pauseMs) await new Promise((r) => setTimeout(r, pauseMs)); // STOPS5 `--pause <ms>`: idle time between frames (does a collection come by the clock or by the work?)
      if (i % 100 === 99) console.log(`[stream] ${i + 1}/${line.length}`);
    }
    return { alloc: window.__alloc ? { MB: +(window.__alloc.bytes / 1048576).toFixed(1), arrays: window.__alloc.n, bigMB: +(window.__alloc.big / 1048576).toFixed(1), sites: Object.entries(window.__alloc.sites).sort((u, v) => v[1][0] - u[1][0]).slice(0, 40).map(([k, v]) => [+(v[0] / 1048576).toFixed(1), v[1], k]) } : undefined, frames, sync0, sync1, forge: d.peopleForge ? { enabled: d.peopleForge.enabled, built: d.peopleForge.built, deferred: d.peopleForge.deferred, direct: d.peopleForge.direct, pending: d.peopleForge.pending, worstSliceMs: d.peopleForge.worstSliceMs } : null, carWarm: d.carWarm ? { made: d.carWarm.made, pending: d.carWarm.pending, worstMs: d.carWarm.worstMs } : null };
  }, { metres, speed, nodraw, forgeMs: Number(arg('forge', 1.5)), pauseMs: Number(arg('pause', 0)) });
  const { profile } = await cdp.send('Profiler.stop');
  const parkedEnd = await parkedNow();
  if (gcTrace) { await cdp.send('Tracing.end'); await traceDone; }
  // line the clocks up on the marker, then give each long frame the functions sampled inside it
  const byId = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const ts = []; { let t = profile.startTime; for (let i = 0; i < profile.samples.length; i++) { t += profile.timeDeltas[i]; ts.push(t / 1000); } }
  const chain = (id) => { const o = []; for (let x = id; x !== undefined; x = parent.get(x)) o.push(byId.get(x).callFrame); return o; };
  const name = (f) => `${f.functionName || '(anon)'}:${f.lineNumber + 1}`;
  let first = -1, lastM = -1;
  profile.samples.forEach((id, i) => { if (chain(id).some((f) => f.functionName === 'picfixSyncMarker')) { if (first < 0) first = i; lastM = i; } });
  const offset = first >= 0 ? ts[first] - run.sync0 : NaN; // profile ms = page ms + offset
  const SKIP = /^(\(program\)|\(idle\)|\(garbage collector\)|\(root\))$/;
  const explain = (f) => {
    const a0 = f.t0 + offset, a1 = f.t2 + offset, self = {}, incl = {};
    let n = 0, gc = 0;
    for (let i = 0; i < ts.length; i++) {
      if (ts[i] < a0 || ts[i] > a1) continue;
      const c = chain(profile.samples[i]);
      if (c.some((x) => x.functionName === 'render' && /Pipeline|main/.test(x.url) && false)) continue;
      n++;
      if (c[0].functionName === '(garbage collector)') gc++;
      self[name(c[0])] = (self[name(c[0])] ?? 0) + 1;
      for (const k of new Set(c.map(name))) incl[k] = (incl[k] ?? 0) + 1;
    }
    const top = (o, k) => Object.entries(o).filter(([x]) => !SKIP.test(x.split(':')[0])).sort((u, v) => v[1] - u[1]).slice(0, k).map(([x, v]) => `${Math.round(v / Math.max(1, n) * 100)}% ${x}`);
    return { samples: n, gcShare: +(gc / Math.max(1, n)).toFixed(2), inclusive: top(incl, 28), self: top(self, 10) };
  };
  // STOPS5: the collections by kind. MinorGC = the young generation only (short); MajorGC = the whole heap (the long ones).
  let gc = null;
  if (gcTrace) {
    const top = gcRaw.filter((e) => (e.name === 'MinorGC' || e.name === 'MajorGC') && e.ph === 'X');
    const byThread = {}; for (const e of top) byThread[`${e.pid}:${e.tid}`] = (byThread[`${e.pid}:${e.tid}`] ?? 0) + 1;
    const main = Object.entries(byThread).sort((u, v) => v[1] - u[1])[0]?.[0];
    const names = {}; for (const e of gcRaw) names[e.name] = (names[e.name] ?? 0) + 1;
    const ev = top.filter((e) => `${e.pid}:${e.tid}` === main).map((e) => ({ t: e.ts / 1000 - offset, ms: (e.dur ?? 0) / 1000, kind: e.name === 'MajorGC' ? 'major' : 'minor', before: (e.args?.usedHeapSizeBefore ?? 0) / 1048576, after: (e.args?.usedHeapSizeAfter ?? 0) / 1048576, type: e.args?.type }));
    const t0 = run.frames[0]?.t0 ?? 0, t1 = run.frames[run.frames.length - 1]?.t2 ?? 0;
    const inRun = ev.filter((e) => e.t + e.ms >= t0 && e.t <= t1);
    for (const e of inRun) { const f = run.frames.find((x) => e.t < x.t2 && e.t + e.ms > x.t0); e.frame = f ? f.i : -1; if (f) (f.gcs ??= []).push(e); }
    const sum = (k) => { const l = inRun.filter((e) => e.kind === k); return { n: l.length, inFrames: l.filter((e) => e.frame >= 0).length, ms: +l.reduce((t, e) => t + e.ms, 0).toFixed(1), maxMs: +Math.max(0, ...l.map((e) => e.ms)).toFixed(1), freedMB: +l.reduce((t, e) => t + e.before - e.after, 0).toFixed(0) }; };
    gc = { threads: byThread, eventNames: names, minor: sum('minor'), major: sum('major'), events: inRun.map((e) => [e.frame, +e.t.toFixed(1), +e.ms.toFixed(2), e.kind, +e.before.toFixed(1), +e.after.toFixed(1), e.type ?? '']) };
  }
  const gcText = (f) => (f.gcs ?? []).map((e) => `${e.kind} ${e.ms.toFixed(1)}ms ${e.before.toFixed(0)}->${e.after.toFixed(0)}MB`);
  const F = run.frames, med = (xs) => [...xs].sort((u, v) => u - v)[Math.floor(xs.length / 2)] ?? 0, pct = (xs, p) => [...xs].sort((u, v) => u - v)[Math.floor(xs.length * p)] ?? 0;
  const keys = [...new Set(F.flatMap((f) => Object.keys(f.parts)))].filter((k) => k !== 'draw');
  const long = F.filter((f) => f.js > LIMIT);
  const slim = (f) => ({ ...(gcTrace ? { gcs: gcText(f), gcMs: +(f.gcs ?? []).reduce((t, e) => t + Math.max(0, Math.min(e.t + e.ms, f.t2) - Math.max(e.t, f.t0)), 0).toFixed(1) } : {}), frame: f.i, m: f.m, jsMs: +f.js.toFixed(1), stepMs: +f.step.toFixed(1), prepMs: +f.prep.toFixed(1), Mpx: +(f.px / 1e6).toFixed(2), bufKB: Math.round(f.buf / 1024), links: f.links, newPeople: f.peds, parts: Object.fromEntries(keys.filter((k) => (f.parts[k] ?? 0) > 1).map((k) => [k, +f.parts[k].toFixed(1)])) });
  const heapEnd = await heapNow();
  const report = {
    bootMs, heapStart, heapEnd, parkedStart, parkedEnd,
    q, nodraw, url: arg('url', ''), forge: run.forge, carWarm: run.carWarm, frames: F.length, metres: F.length ? F[F.length - 1].m : 0, speed, errors, clockOffsetFound: first >= 0,
    jsMs: { median: +med(F.map((f) => f.js)).toFixed(2), p95: +pct(F.map((f) => f.js), 0.95).toFixed(2), p99: +pct(F.map((f) => f.js), 0.99).toFixed(2), max: +Math.max(...F.map((f) => f.js)).toFixed(1) },
    framesOver: { [`${LIMIT}ms`]: long.length, '16ms': F.filter((f) => f.js > 16).length, '33ms': F.filter((f) => f.js > 33).length, '100ms': F.filter((f) => f.js > 100).length },
    sumOverLimitMs: +long.reduce((t, f) => t + f.js - LIMIT, 0).toFixed(0),
    partMedianMs: Object.fromEntries(keys.map((k) => [k, +med(F.map((f) => f.parts[k] ?? 0)).toFixed(2)])),
    partMaxMs: Object.fromEntries(keys.map((k) => [k, +Math.max(...F.map((f) => f.parts[k] ?? 0)).toFixed(1)])),
    partFramesOverLimit: Object.fromEntries(keys.map((k) => [k, F.filter((f) => (f.parts[k] ?? 0) > LIMIT).length])),
    // SPIKES: the frames over 33 ms by part: milliseconds each part spent inside them (`rest` = outside every timed part; `gc` = collections, which lie inside the parts too), and how often it was the biggest
    over33: (() => { const big = F.filter((f) => f.js > 33), ms = {}, top = {}; for (const f of big) { const p = { ...f.parts }; delete p.draw; p.rest = Math.max(0, f.js - Object.values(p).reduce((t, x) => t + x, 0)); let bk = '', bv = -1; for (const k in p) { ms[k] = (ms[k] ?? 0) + p[k]; if (p[k] > bv) { bv = p[k]; bk = k; } } top[bk] = (top[bk] ?? 0) + 1; if (gcTrace) ms.gc = (ms.gc ?? 0) + (f.gcs ?? []).reduce((t, e) => t + e.ms, 0); } const r = (o) => Object.fromEntries(Object.entries(o).sort((u, v) => v[1] - u[1]).map(([k, v]) => [k, Math.round(v)])); return { frames: big.length, sumMs: Math.round(big.reduce((t, f) => t + f.js, 0)), sumOver33Ms: Math.round(big.reduce((t, f) => t + f.js - 33, 0)), msByPart: r(ms), biggestPart: r(top) }; })(),
    gpu: { texMpx: +(F.reduce((t, f) => t + f.px, 0) / 1e6).toFixed(1), maxMpxInAFrame: +(Math.max(...F.map((f) => f.px)) / 1e6).toFixed(2), framesOver1_5Mpx: F.filter((f) => f.px > 1.5e6).length, bufMB: +(F.reduce((t, f) => t + f.buf, 0) / 1048576).toFixed(1), maxBufKBInAFrame: Math.round(Math.max(...F.map((f) => f.buf)) / 1024), framesOver512KB: F.filter((f) => f.buf > 524288).length, links: F.reduce((t, f) => t + f.links, 0), framesWithLinks: F.filter((f) => f.links).length },
    worst: [...long].sort((u, v) => v.js - u.js).slice(0, 24).map((f) => ({ ...slim(f), ...explain(f) })),
    alloc: run.alloc, extKBByFrame: run.alloc ? F.map((f) => Math.round(f.ext / 1024)) : undefined,
    gc, gcByFrame: gcTrace ? F.filter((f) => f.gcs).map((f) => [f.i, +f.js.toFixed(1), ...gcText(f)]) : undefined,
    worstUploads: [...F].sort((u, v) => (v.px + v.buf * 2) - (u.px + u.buf * 2)).slice(0, 8).map(slim),
    all: F.map((f) => [f.m, +f.js.toFixed(1), +(f.px / 1e6).toFixed(2), Math.round(f.buf / 1024), f.links]),
  };
  writeFileSync(out, JSON.stringify(report));
  console.log(JSON.stringify({ ...report, worst: report.worst.slice(0, 6).map((w) => ({ ...w, inclusive: w.inclusive.slice(0, 12) })), all: undefined, gcByFrame: undefined, extKBByFrame: undefined, gc: gc ? { ...gc, events: undefined } : undefined }, null, 1));
} catch (e) { console.log(JSON.stringify({ fatal: String(e).slice(0, 600) })); code = 1; }
clearTimeout(hard);
await browser.close(); srv.kill(); process.exit(code);
