// SLOWDOWN soak: drive a route across the real map and BACK, sampling everything that could grow with play.
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir --minify false
//   scripts/swarm-render.sh node scripts/dev/slow-soak.mjs <out.json> --dist <dist> [--q high] [--metres 1200] [--laps 1] [--port 4491]
// Each iteration moves 1 m (3 fixed steps, one frame of render preparation with the GPU draw stubbed). A real draw is made at
// every sample (every --every metres). Times are this box's and are only compared with the same run's first segment.
// Anything that is larger back at the start than it was at the start, and stays larger, is a suspect.
// The stubbed draw never steps the GPU warm-up queue (GpuWarm.ts), so with the queue on every block built on the way would wait in
// it for ever and look like a leak (it did, on 24 Dec: +1 GB that was the probe's own doing). The page is therefore opened with
// warm=0 unless --warm is given. --alloc lists live JS objects by allocation site; --arrays follows typed arrays of 16 kB or more
// (it cannot see arrays three.js makes through `new array.constructor`); heapSplitStart/End is V8's own split.
// --listeners lists who called addEventListener and removeEventListener during the drive (a `once` listener is never removed by a call).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'slow-soak.json');
const port = Number(arg('port', 4491)), q = arg('q', 'high'), dist = resolve(arg('dist', 'dist'));
const metres = Number(arg('metres', 1200)), laps = Number(arg('laps', 1)), every = Number(arg('every', 300)), extra = [arg('url', ''), a.includes('--warm') ? '' : 'warm=0'].filter(Boolean).join('&');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const hard = setTimeout(() => { console.log('{"fatal":"timed out"}'); srv.kill(); process.exit(2); }, Number(arg('minutes', 25)) * 60_000);
let code = 0;
const T0 = Date.now(), note = (m) => console.error(`[soak ${((Date.now() - T0) / 1000).toFixed(0)}s] ${m}`);
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.text().startsWith('[soak]')) note(m.text()); });
  // counters that must exist before the game's code runs: canvases, timers, listeners, audio connections, storage writes
  await page.addInitScript(() => {
    const c = (window.__soak = { canvases: [], intervals: new Set(), listeners: 0, audioNodes: 0, storageWrites: 0, storageBytes: 0 });
    const ce = document.createElement.bind(document);
    document.createElement = (tag, ...r) => { const el = ce(tag, ...r); if (String(tag).toLowerCase() === 'canvas') c.canvases.push(new WeakRef(el)); return el; };
    const si = window.setInterval, ci = window.clearInterval;
    window.setInterval = (...r) => { const id = si(...r); c.intervals.add(id); return id; };
    window.clearInterval = (id) => { c.intervals.delete(id); return ci(id); };
    const ael = EventTarget.prototype.addEventListener, rel = EventTarget.prototype.removeEventListener;
    // c.trace (set by --listeners once the drive starts): who adds and who removes, by event type, target class and calling code
    c.by = {};
    const site = (t, r, sign) => { if (!c.trace) return; const o = r[2]; const k = `${r[0]} on ${t?.constructor?.name}${o && typeof o === 'object' && o.once ? ' (once)' : ''} < ` + (new Error().stack || '').split('\n').slice(3, 7).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\/assets\//, '')).join(' < '); const e = (c.by[k] ??= { add: 0, remove: 0 }); if (sign > 0) e.add++; else e.remove++; };
    EventTarget.prototype.addEventListener = function (...r) { c.listeners++; site(this, r, 1); return ael.apply(this, r); };
    EventTarget.prototype.removeEventListener = function (...r) { c.listeners--; site(this, r, -1); return rel.apply(this, r); };
    const con = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (...r) { c.audioNodes++; return con.apply(this, r); };
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { c.storageWrites++; c.storageBytes += String(v).length; return set.call(this, k, v); };
  });
  // --arrays: every typed array of 16 kB or more is followed to its death; what is alive at the end is listed by the code that made it
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real${extra ? '&' + extra : ''}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 12 * 60_000 });
  note('booted');
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500);
  await page.keyboard.press('Space');
  await page.waitForTimeout(1000);
  // (installed after boot: the game's start-up does not like its typed arrays wrapped)
  if (a.includes('--arrays')) await page.evaluate(() => {
    const live = new Map(); let seq = 0;
    const reg = new FinalizationRegistry((id) => live.delete(id));
    window.__arrays = { live, on: false };
    for (const name of ['Float32Array', 'Uint8Array', 'Uint16Array', 'Uint32Array', 'Uint8ClampedArray', 'Int8Array', 'Int16Array', 'Float64Array', 'ArrayBuffer']) {
      const C = window[name];
      const P = new Proxy(C, { construct(t, args, nt) {
        const o = Reflect.construct(t, args, nt === P ? t : nt);
        if (window.__arrays.on && o.byteLength >= 16384 && !(args[0] instanceof ArrayBuffer)) { const id = ++seq; live.set(id, { bytes: o.byteLength, stack: (new Error().stack || '').split('\n').slice(2, 9).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\/assets\//, '')).join(' < ') }); reg.register(o, id); }
        return o;
      } });
      window[name] = P;
    }
  });
  const alloc = a.includes('--alloc');
  const cdp = await page.context().newCDPSession(page);
  // --alloc: allocation sampling WITHOUT the collected objects: what is listed at the end is still alive, by the site that made it
  if (alloc) { await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 32768 }); }
  // V8's own split: JS objects, typed-array storage (backingStorage) and the embedder's share
  const heapSplit = async () => { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); const u = await cdp.send('Runtime.getHeapUsage'); return { jsObjectsMB: +(u.usedSize / 1048576).toFixed(1), typedArraysMB: +((u.backingStorageSize ?? 0) / 1048576).toFixed(1), embedderMB: +((u.embedderHeapUsedSize ?? 0) / 1048576).toFixed(1) }; };
  const split0 = await heapSplit();
  const run = await page.evaluate(async ({ metres, laps, every, listenersOn }) => {
    const d = window.__gtaDebug, rw = window.__gtaRealWorld(), soak = window.__soak;
    d.stopLoop(); d.setHour(15); d.step(120); d.settle(30); d.renderOnce(); d.renderOnce();
    // route: the straightest next edge at every node, as scripts/dev/smooth-probe.mjs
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
    // one position per metre, out then back, `laps` times
    const line = [];
    for (let i = 1; i < pts.length; i++) { const s = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z), n = Math.max(1, Math.round(s)); for (let k = 0; k < n; k++) line.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k / n, z: pts[i - 1].z + (pts[i].z - pts[i - 1].z) * k / n }); }
    const path = [];
    for (let l = 0; l < laps; l++) { path.push(...line); path.push(...[...line].reverse()); }
    const acc = {};
    const wrap = (obj, name, key) => { if (!obj || typeof obj[name] !== 'function') return; const f = obj[name]; obj[name] = function (...args) { const t = performance.now(); try { return f.apply(this, args); } finally { acc[key] = (acc[key] ?? 0) + performance.now() - t; } }; };
    wrap(rw.streamer, 'update', 'buildings'); wrap(rw.ringProps, 'update', 'furniture'); wrap(rw.landmarks, 'update', 'landmarks'); wrap(rw.lotTiles, 'update', 'lotTiles');
    wrap(d.traffic, 'update', 'traffic'); wrap(d.cops, 'update', 'cops'); wrap(d.physics, 'step', 'physics'); wrap(d.nightLights, 'update', 'nightLights'); wrap(d.weather, 'update', 'weather');
    wrap(d.culler, 'update', 'culler'); wrap(d.carLod, 'update', 'carLod'); wrap(d.blobs, 'endFrame', 'blobs'); wrap(d.proxies, 'endFrame', 'proxies'); wrap(d.sky, 'update', 'sky'); wrap(d.audio, 'update', 'audio'); wrap(d.combat, 'update', 'combat');
    const realRender = d.pipeline.render;
    const stub = () => { d.scene.updateMatrixWorld(); };
    const ch = new MessageChannel(); let wake; ch.port1.onmessage = () => wake();
    const yld = () => new Promise((r) => { wake = r; ch.port2.postMessage(0); });
    const sample = (label, m) => {
      d.pipeline.render = realRender;
      const r = d.renderOnce(1, 0);
      d.pipeline.render = stub;
      window.gc?.(); window.gc?.();
      let objects = 0, meshes = 0, autoUpdate = 0, visible = 0;
      const mats = new Set(), sheets = new Set(), geos = new Set();
      d.scene.traverse((o) => { objects++; if (o.matrixAutoUpdate) autoUpdate++; if (o.visible) visible++; if (o.isMesh) { meshes++; geos.add(o.geometry); for (const x of Array.isArray(o.material) ? o.material : [o.material]) { if (!x) continue; mats.add(x); if (x.name?.startsWith('sf:')) sheets.add(x); } } });
      let canv = 0, canvPx = 0;
      soak.canvases = soak.canvases.filter((w) => w.deref());
      for (const w of soak.canvases) { const c = w.deref(); if (c && c.width * c.height > 1) { canv++; canvPx += c.width * c.height; } }
      const st = rw.streamer?.stats?.() ?? {}, lm = rw.landmarks?.stats?.() ?? {};
      let bodies = 0; try { for (const _ of d.physics.bodies()) bodies++; } catch { bodies = -1; }
      const size = (v) => (v == null ? -1 : typeof v.size === 'number' ? v.size : typeof v.length === 'number' ? v.length : -1);
      const info = d.renderer.info;
      return {
        label, m, draws: r.total, drawsShadow: r.shadow, triangles: r.triangles, geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs.length,
        objects, meshes, visible, autoUpdate, sceneGeos: geos.size, materials: mats.size, storefrontSheetsInScene: sheets.size,
        heapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1), canvases: canv, canvasMP: +(canvPx / 1e6).toFixed(1),
        intervals: soak.intervals.size, listeners: soak.listeners, audioConnects: soak.audioNodes, storageWrites: soak.storageWrites, storageKB: Math.round(soak.storageBytes / 1024),
        peds: d.traffic.peds.length, cars: d.traffic.vehicles.length, cops: d.cops.cops.length, bodies, culledHeld: size(d.culler.hiddenDyn), cullerStatic: d.culler.count,
        chunks: st.chunks, near: st.near, far: st.far, streamGeos: st.geometries, colliders: st.colliders, built: st.builtChunks, lots: rw.lots.length,
        lmNear: lm.near, lmFar: lm.far, lmBuilt: lm.built, ringTiles: rw.ringProps?.groups?.().length ?? -1, domNodes: document.getElementsByTagName('*').length,
      };
    };
    if (window.__arrays) window.__arrays.on = true;
    soak.trace = listenersOn;
    const samples = [sample('start', 0)], segs = [];
    let seg = { step: [], prep: [], parts: {} }, nextAt = every;
    const closeSeg = (m) => {
      const med = (xs) => { const s = [...xs].sort((u, v) => u - v); return +(s[s.length >> 1] ?? 0).toFixed(2); };
      const p95 = (xs) => { const s = [...xs].sort((u, v) => u - v); return +(s[Math.floor(s.length * 0.95)] ?? 0).toFixed(2); };
      segs.push({ m, n: seg.step.length, stepMed: med(seg.step), stepP95: p95(seg.step), prepMed: med(seg.prep), prepP95: p95(seg.prep), worst: +Math.max(...seg.step.map((s, i) => s + seg.prep[i])).toFixed(1), parts: Object.fromEntries(Object.entries(seg.parts).map(([k, v]) => [k, +(v / seg.step.length).toFixed(3)])) });
      seg = { step: [], prep: [], parts: {} };
    };
    d.pipeline.render = stub;
    for (let i = 0; i < path.length; i++) {
      const p = path[i], n = path[Math.min(path.length - 1, i + 1)];
      for (const k in acc) acc[k] = 0;
      const t0 = performance.now();
      d.teleport(p.x, p.z, Math.atan2(n.x - p.x, -(n.z - p.z)));
      d.step(3);
      const t1 = performance.now();
      d.renderOnce(1, 1 / 20);
      const t2 = performance.now();
      seg.step.push(t1 - t0); seg.prep.push(t2 - t1);
      for (const k in acc) seg.parts[k] = (seg.parts[k] ?? 0) + acc[k];
      if (i + 1 >= nextAt || i === path.length - 1) { nextAt += every; closeSeg(i + 1); const s = sample(i === path.length - 1 ? 'back at start' : i + 1 === line.length ? 'far end' : '', i + 1); samples.push(s); console.log(`[soak] ${i + 1}/${path.length} m heap ${s.heapMB} tex ${s.textures} geo ${s.geometries} canvasMP ${s.canvasMP}`); }
      await yld();
    }
    // stand still at the start for a while: does anything come back down?
    for (let i = 0; i < 300; i++) { d.step(3); d.renderOnce(1, 1 / 20); if (i % 50 === 0) await yld(); }
    samples.push(sample('rested at start', path.length));
    d.pipeline.render = realRender;
    let arrays = null;
    if (window.__arrays) {
      window.__arrays.on = false;
      for (let i = 0; i < 4; i++) { window.gc?.(); await new Promise((r) => setTimeout(r, 300)); }
      const by = {}; let total = 0;
      for (const v of window.__arrays.live.values()) { by[v.stack] = (by[v.stack] ?? 0) + v.bytes; total += v.bytes; }
      arrays = { totalMB: +(total / 1048576).toFixed(1), top: Object.entries(by).sort((u, v) => v[1] - u[1]).slice(0, 25).map(([k, v]) => `${(v / 1048576).toFixed(1)}MB ${k}`) };
    }
    return { routeM: line.length, samples, segs, arrays, listenerSites: listenersOn ? Object.entries(soak.by).sort((u, v) => (v[1].add - v[1].remove) - (u[1].add - u[1].remove)).slice(0, 30).map(([k, v]) => `+${v.add} -${v.remove} ${k}`) : undefined };
  }, { metres, laps, every, listenersOn: a.includes('--listeners') });
  const split1 = await heapSplit();
  const first = run.samples[0], last = run.samples[run.samples.length - 1], growth = {};
  for (const k of Object.keys(first)) if (typeof first[k] === 'number' && first[k] !== last[k]) growth[k] = `${first[k]} -> ${last[k]}`;
  const report = { q, routeM: run.routeM, laps, heapSplitStart: split0, heapSplitEnd: split1, growth, samples: run.samples, segs: run.segs, arraysAliveMadeDuringTheDrive: run.arrays, listenerSites: run.listenerSites, errors };
  if (alloc) {
    const { profile: heap } = await cdp.send('HeapProfiler.stopSampling');
    const sites = {}, stacks = {};
    const walk = (n, path) => {
      const l = `${n.callFrame.functionName || '(anon)'} ${(n.callFrame.url || '').split('/').pop()}:${n.callFrame.lineNumber + 1}`;
      const here = [...path, l];
      if (n.selfSize) { sites[l] = (sites[l] ?? 0) + n.selfSize; const k = here.slice(-6).join(' < '); stacks[k] = (stacks[k] ?? 0) + n.selfSize; }
      for (const c of n.children) walk(c, here);
    };
    walk(heap.head, []);
    const top = (o, k) => Object.entries(o).sort((u, v) => v[1] - u[1]).slice(0, k).map(([n, v]) => `${(v / 1048576).toFixed(1)}MB ${n}`);
    report.liveAllocSites = top(sites, 40); report.liveAllocStacks = top(stacks, 30);
  }
  writeFileSync(out, JSON.stringify(report, null, 1));
  console.log(JSON.stringify({ q, routeM: run.routeM, heapSplitStart: split0, heapSplitEnd: split1, growth, firstSeg: run.segs[0], lastSeg: run.segs[run.segs.length - 1], errors }, null, 1));
} catch (e) { console.log(JSON.stringify({ fatal: String(e).slice(0, 600) })); code = 1; }
clearTimeout(hard);
await browser.close(); srv.kill(); process.exit(code);
