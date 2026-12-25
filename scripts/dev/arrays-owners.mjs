// ARRAYS: who holds the typed arrays (the "backing stores" outside the script heap) of the running game, at boot and after the
// test drive of picfix-stream (same route, same speed, drawing stubbed after boot with --nodraw).
// Two views of the same bytes:
//   1. HOLDERS: a walk of the scene (geometry attributes, indices, instance matrices, skeletons, data textures, userData) and then of
//      everything reachable from `__gtaDebug` and `__gtaRealWorld()`; every ArrayBuffer is counted ONCE, for the first holder found.
//   2. MAKERS: every typed array and ArrayBuffer of 1 kB or more is remembered weakly with the functions that made it (also the
//      results of fetch().arrayBuffer() and getImageData). After a forced collection the live ones are summed by maker; the ones
//      no holder was found for (module caches, closures) are listed by maker, so the remainder has names too.
// `explained` = bytes with a holder or a maker, against the engine's own figure (Runtime.getHeapUsage.backingStorageSize).
// The ledger slows the page: NO timing from this tool. Build with --minify false for readable names.
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir --minify false
//   scripts/swarm-render.sh node scripts/dev/arrays-owners.mjs <out.json> --dist <dist> [--q medium] [--metres 741] [--speed 20] [--port 4541] [--url a=b] [--draw-every N] [--nodrive]
// `--draw-every N`: one REAL draw every N frames of the drive (so uploads happen and upload callbacks fire); default 0 = never.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]), port = Number(arg('port', 4541)), q = arg('q', 'medium'), dist = resolve(arg('dist', 'dist'));
const metres = Number(arg('metres', 741)), speed = Number(arg('speed', 20)), drawEvery = Number(arg('draw-every', 0));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hard = setTimeout(() => { console.log('{"fatal":"timed out"}'); srv.kill(); process.exit(2); }, Number(arg('minutes', 40)) * 60_000);
let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 256, height: 144 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.text().startsWith('[arrays]')) console.error(m.text()); });
  await page.addInitScript(() => {
    // ---- the ledger of makers
    const L = (window.__ledger = { list: [], sites: [], siteId: new Map(), smallBytes: 0, smallN: 0, audio: [], gl: { buf: 0, calls: 0 } });
    Error.stackTraceLimit = 14;
    const SKIPF = /^(construct|Reflect\.construct|Object\.construct|Proxy|new|<anonymous>|Array\.map|Array\.forEach|eval)$/;
    const site = (tag) => {
      const names = [];
      for (const line of (new Error().stack ?? '').split('\n').slice(3)) { const m = /at (?:async )?(?:new )?([\w$.<> \[\]]+?) \(/.exec(line); const n = m ? m[1].replace(/^Object\./, '') : ''; if (n && !SKIPF.test(n)) names.push(n); if (names.length >= 6) break; }
      const k = (tag ? tag + ' ' : '') + (names.join(' < ') || '(top level)');
      let id = L.siteId.get(k); if (id === undefined) { id = L.sites.length; L.sites.push(k); L.siteId.set(k, id); }
      return id;
    };
    let sinceSweep = 0;
    const note = (buf, tag) => { L.list.push({ w: new WeakRef(buf), b: buf.byteLength, s: site(tag) }); if (++sinceSweep > 300000) { sinceSweep = 0; L.list = L.list.filter((e) => e.w.deref()); } };
    window.__ledgerNote = note;
    for (const name of ['Float32Array', 'Float64Array', 'Uint8Array', 'Uint8ClampedArray', 'Uint16Array', 'Uint32Array', 'Int8Array', 'Int16Array', 'Int32Array', 'BigInt64Array', 'BigUint64Array', 'ArrayBuffer']) {
      const T = window[name];
      window[name] = new Proxy(T, { construct(t, args, nt) {
        const o = Reflect.construct(t, args, nt);
        const x = args[0];
        if (x instanceof ArrayBuffer || (typeof SharedArrayBuffer !== 'undefined' && x instanceof SharedArrayBuffer)) return o; // a view: nothing new
        const b = o.byteLength;
        if (b < 1024) { L.smallBytes += b; L.smallN++; return o; } // (asking a tiny array for its buffer would move it out of the heap)
        note(name === 'ArrayBuffer' ? o : o.buffer, '');
        return o;
      } });
      T.prototype.constructor = window[name]; // slice(), three.js' `new array.constructor(n)`
    }
    const wrapAsync = (proto, name, tag) => { const f = proto[name]; proto[name] = function (...x) { const url = this.url ? ' ' + String(this.url).replace(/^https?:\/\/[^/]+/, '').slice(0, 80) : ''; return f.apply(this, x).then((buf) => { if (buf?.byteLength >= 1024) note(buf, tag + url); return buf; }); }; };
    wrapAsync(Response.prototype, 'arrayBuffer', 'fetch'); wrapAsync(Blob.prototype, 'arrayBuffer', 'blob');
    for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) { if (!C) continue; const g = C.prototype.getImageData; C.prototype.getImageData = function (...x) { const d = g.apply(this, x); if (d.data.byteLength >= 1024) note(d.data.buffer, 'getImageData'); return d; }; const c = C.prototype.createImageData; C.prototype.createImageData = function (...x) { const d = c.apply(this, x); if (d.data.byteLength >= 1024) note(d.data.buffer, 'createImageData'); return d; }; }
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (AC) { const B = window.BaseAudioContext?.prototype ?? AC.prototype; const cb = B.createBuffer; B.createBuffer = function (...x) { const r = cb.apply(this, x); L.audio.push(new WeakRef(r)); return r; }; const dd = B.decodeAudioData; B.decodeAudioData = function (...x) { const p = dd.apply(this, x); p?.then?.((r) => { L.audio.push(new WeakRef(r)); }); return p; }; }
    const P = WebGL2RenderingContext.prototype, bd = P.bufferData;
    P.bufferData = function (...x) { L.gl.buf += typeof x[1] === 'number' ? x[1] : (x[1]?.byteLength ?? 0); L.gl.calls++; return bd.apply(this, x); };

    // ---- the census
    window.__census = (opts = {}) => {
      const d = window.__gtaDebug, rw = window.__gtaRealWorld?.();
      const own = new Map(), rows = new Map(); // buffer -> row key; row key -> [bytes, buffers]
      let tiny = 0, tinyBytes = 0;
      const add = (arr, owner, kind) => {
        if (!arr || typeof arr !== 'object') return;
        let buf;
        if (arr instanceof ArrayBuffer) buf = arr; else if (ArrayBuffer.isView(arr)) { if (arr.byteLength < 128 && arr.byteOffset === 0) { tiny++; tinyBytes += arr.byteLength; return; } buf = arr.buffer; } else return;
        if (own.has(buf)) return;
        const k = owner + ' | ' + kind; own.set(buf, k);
        const r = rows.get(k); if (r) { r[0] += buf.byteLength; r[1]++; } else rows.set(k, [buf.byteLength, 1]);
      };
      const seenObj = new Set();
      const tex = (t, owner, kind) => { if (!t || seenObj.has(t)) return; seenObj.add(t); const im = t.image ?? t.source?.data; if (im) { add(im.data, owner, kind); if (Array.isArray(im)) for (const f of im) add(f?.data, owner, kind); } for (const m of t.mipmaps ?? []) add(m?.data, owner, kind + ' mips'); if (t.source) seenObj.add(t.source); };
      const geo = (g, owner) => {
        if (!g || seenObj.has(g)) return; seenObj.add(g);
        for (const n in g.attributes ?? {}) { const at = g.attributes[n]; seenObj.add(at); if (at.data) seenObj.add(at.data); add(at.data ? at.data.array : at.array, owner, 'geometry ' + (at.data ? 'interleaved' : /^(position|normal|uv|uv1|uv2|color|skinIndex|skinWeight|tangent)$/.test(n) ? n : 'other attribute')); }
        if (g.index) { seenObj.add(g.index); add(g.index.array, owner, 'geometry index'); }
        for (const n in g.morphAttributes ?? {}) for (const at of g.morphAttributes[n] ?? []) { seenObj.add(at); add(at.array, owner, 'geometry morph'); }
        if (g.boundsTree) scan(g.boundsTree, owner, 'geometry bvh', 3);
        if (g.userData) scan(g.userData, owner, 'geometry userData', 3);
      };
      const mat = (m, owner) => { if (!m || seenObj.has(m)) return; seenObj.add(m); for (const k in m) { const v = m[k]; if (v && typeof v === 'object') { if (v.isTexture) tex(v, owner, 'texture data'); else if (k === 'uniforms') for (const u in v) { const x = v[u]?.value; if (x?.isTexture) tex(x, owner, 'texture data'); else if (ArrayBuffer.isView(x)) add(x, owner, 'uniform array'); } else if (k === 'userData') scan(v, owner, 'material userData', 2); } } };
      // a shallow generic scan (typed arrays hung on userData and the like)
      const scan = (o, owner, kind, depth) => {
        if (!o || typeof o !== 'object' || seenObj.has(o)) return;
        if (ArrayBuffer.isView(o) || o instanceof ArrayBuffer) { add(o, owner, kind); return; }
        if (o.isObject3D || o instanceof Node) return;
        seenObj.add(o);
        if (o.isBufferGeometry) { seenObj.delete(o); geo(o, owner); return; }
        if (o.isTexture) { seenObj.delete(o); tex(o, owner, kind); return; }
        if (depth <= 0) return;
        if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { const v = o[i]; if (v && typeof v === 'object') scan(v, owner, kind, depth - 1); else if (i > 8 && typeof v !== 'object') break; } return; }
        if (o instanceof Map) { for (const v of o.values()) scan(v, owner, kind, depth - 1); return; }
        if (o instanceof Set) { for (const v of o) scan(v, owner, kind, depth - 1); return; }
        for (const k in o) { let v; try { v = o[k]; } catch { continue; } if (v && typeof v === 'object') scan(v, owner, kind, depth - 1); }
      };
      const node = (o, owner) => {
        if (seenObj.has(o)) return; seenObj.add(o);
        if (o.geometry) geo(o.geometry, owner);
        const m = o.material; if (m) { if (Array.isArray(m)) for (const x of m) mat(x, owner); else mat(m, owner); }
        if (o.customDepthMaterial) mat(o.customDepthMaterial, owner);
        if (o.instanceMatrix) { seenObj.add(o.instanceMatrix); add(o.instanceMatrix.array, owner, 'instance matrices'); }
        if (o.instanceColor) { seenObj.add(o.instanceColor); add(o.instanceColor.array, owner, 'instance colours'); }
        if (o.morphTexture) tex(o.morphTexture, owner, 'morph texture');
        if (o.skeleton && !seenObj.has(o.skeleton)) { seenObj.add(o.skeleton); add(o.skeleton.boneMatrices, owner, 'skeleton'); tex(o.skeleton.boneTexture, owner, 'skeleton texture'); }
        if (o.morphTargetInfluences) add(o.morphTargetInfluences, owner, 'morph influences');
        if (o.userData) scan(o.userData, owner, 'userData', 3);
      };
      const label = (o) => (o.name || o.userData?.kind || o.constructor?.name || o.type || '?').toString().replace(/[0-9]+/g, '#').slice(0, 40);
      const tree = (root, prefix) => {
        const walk = (o, depth, owner) => { const ow = depth === 0 ? prefix : depth <= 2 ? owner + '/' + label(o) : owner; node(o, ow); for (const c of o.children) walk(c, depth + 1, ow); if (o.isLOD) for (const l of o.levels ?? []) if (l.object && !seenObj.has(l.object)) walk(l.object, depth + 1, ow); };
        walk(root, 0, prefix);
      };
      tree(d.scene, 'scene');
      if (d.scene.environment) tex(d.scene.environment, 'scene', 'environment'); if (d.scene.background?.isTexture) tex(d.scene.background, 'scene', 'background');
      // everything else reachable from the debug object and the real world: breadth first, so the shortest path names the holder
      let visited = 0, capped = false; const CAP = opts.cap ?? 5_000_000;
      const SKIP3 = (o) => o.isVector3 || o.isVector2 || o.isVector4 || o.isMatrix4 || o.isMatrix3 || o.isColor || o.isQuaternion || o.isEuler || o.isBox3 || o.isSphere || o.isLayers;
      let queue = [];
      const push = (v, owner) => {
        if (!v || typeof v !== 'object' || seenObj.has(v)) return;
        if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer) { add(v, owner, 'data'); return; }
        if (v instanceof Node || v === window || v instanceof WeakRef || (typeof AudioNode !== 'undefined' && (v instanceof AudioNode || v instanceof BaseAudioContext || v instanceof AudioParam)) || v instanceof Promise || v instanceof WebGL2RenderingContext || v instanceof Event) return;
        if (v.isObject3D) { if (!v.parent || !seenObj.has(v.parent)) { let top = v; while (top.parent) top = top.parent; if (!seenObj.has(top)) tree(top, owner + ' (not in the scene)'); } return; }
        if (v.isBufferGeometry) { geo(v, owner + ' (geometry kept)'); return; }
        if (v.isTexture) { tex(v, owner, 'texture data (kept)'); return; }
        if (v.isMaterial) { mat(v, owner); return; }
        if (v.isBufferAttribute) { seenObj.add(v); add(v.array, owner, 'attribute kept'); return; }
        if (SKIP3(v)) return;
        seenObj.add(v); queue.push(v, owner);
      };
      const roots = [];
      for (const k of Object.keys(d)) { if (k === 'scene' || k === 'renderer') continue; let v; try { v = d[k]; } catch { continue; } roots.push([v, 'debug.' + k]); }
      if (rw) for (const k of Object.keys(rw)) { let v; try { v = rw[k]; } catch { continue; } roots.push([v, 'realWorld.' + k]); }
      for (const [v, name] of roots) push(v, name);
      let depthOf = 0;
      while (queue.length && !capped) {
        const q = queue; queue = []; depthOf++;
        for (let i = 0; i < q.length; i += 2) {
          const o = q[i], base = q[i + 1], owner = depthOf <= 1 ? null : base;
          if (++visited > CAP) { capped = true; break; }
          if (Array.isArray(o)) { const ow = owner ?? base + '[]'; for (let j = 0; j < o.length; j++) { const v = o[j]; if (v && typeof v === 'object') push(v, ow); } continue; }
          if (o instanceof Map) { const ow = owner ?? base + '{map}'; for (const [kk, v] of o) { push(v, ow); if (kk && typeof kk === 'object') push(kk, ow); } continue; }
          if (o instanceof Set) { const ow = owner ?? base + '{set}'; for (const v of o) push(v, ow); continue; }
          for (const k of Object.keys(o)) { let v; try { v = o[k]; } catch { continue; } if (v && typeof v === 'object') push(v, owner ?? base + '.' + k); }
        }
      }
      // ---- makers: the live ledger
      const live = [], bySite = new Map(), lostBySite = new Map();
      let ledgerLive = 0, ledgerOwned = 0;
      for (const e of L.list) { const buf = e.w.deref(); if (!buf) continue; live.push(e); ledgerLive += e.b; const k = L.sites[e.s]; const r = bySite.get(k); if (r) { r[0] += e.b; r[1]++; } else bySite.set(k, [e.b, 1]); if (own.has(buf)) ledgerOwned += e.b; else { const u = lostBySite.get(k); if (u) { u[0] += e.b; u[1]++; } else lostBySite.set(k, [e.b, 1]); } }
      L.list = live;
      // holders x makers for the biggest holder rows (what made the bytes this holder keeps)
      const cross = new Map();
      for (const e of live) { const buf = e.w.deref(); const k = own.get(buf); if (!k) continue; const kk = k + ' <= ' + L.sites[e.s]; cross.set(kk, (cross.get(kk) ?? 0) + e.b); }
      let held = 0; for (const r of rows.values()) held += r[0];
      let audioBytes = 0, audioN = 0; L.audio = L.audio.filter((w) => { const b = w.deref(); if (!b) return false; audioBytes += b.length * b.numberOfChannels * 4; audioN++; return true; });
      const top = (m, n) => [...m.entries()].sort((u, v) => (v[1][0] ?? v[1]) - (u[1][0] ?? u[1])).slice(0, n).map(([k, v]) => Array.isArray(v) ? [v[0], v[1], k] : [v, k]);
      let canvases = 0, canvasPx = 0; for (const c of document.querySelectorAll('canvas')) { canvases++; canvasPx += c.width * c.height; }
      return { heldBytes: held, buffersHeld: own.size, tiny, tinyBytes, visited, capped, ledger: { liveBytes: ledgerLive, live: live.length, ownedBytes: ledgerOwned, smallMadeBytes: L.smallBytes, smallMade: L.smallN }, audio: { buffers: audioN, bytes: audioBytes }, glBufferData: { ...L.gl }, domCanvases: { n: canvases, px: canvasPx },
        holders: top(rows, 400), makers: top(bySite, 120), unheldByMaker: top(lostBySite, 120), cross: top(cross, 250),
        info: { geometries: d.renderer.info.memory.geometries, textures: d.renderer.info.memory.textures, programs: d.renderer.info.programs?.length ?? -1, cars: d.traffic.vehicles.length, peds: d.traffic.peds.length } };
    };
  });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real&warm=0${arg('url', '') ? '&' + arg('url') : ''}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 20 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500); await page.keyboard.press('Space'); await page.waitForTimeout(1000);
  console.error('booted');
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate(async () => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); try { d.tutorial?.skip?.(); } catch { /* none */ } for (let i = 0; i < 24; i++) { d.step(10); d.renderOnce(1, 1 / 60); if (i % 4 === 0) await new Promise((r) => setTimeout(r, 0)); } });
  const census = async (name) => {
    for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(200); }
    const h = await cdp.send('Runtime.getHeapUsage');
    const c = await page.evaluate(() => window.__census());
    for (let i = 0; i < 2; i++) await cdp.send('HeapProfiler.collectGarbage'); // the census' own sets
    const engine = h.backingStorageSize ?? 0;
    const lost = c.unheldByMaker.reduce((t, r) => t + r[0], 0);
    console.error(`[${name}] engine ${(engine / 1048576).toFixed(1)} MB of arrays, script heap ${(h.usedSize / 1048576).toFixed(1)} MB; holders found for ${(c.heldBytes / 1048576).toFixed(1)} MB; ledger live ${(c.ledger.liveBytes / 1048576).toFixed(1)} MB (of it ${(c.ledger.ownedBytes / 1048576).toFixed(1)} with a holder)`);
    return { name, engineArraysBytes: engine, scriptHeapBytes: h.usedSize, explainedByHolderOrMaker: +((c.heldBytes + lost) / Math.max(1, engine)).toFixed(3), ...c };
  };
  const boot = await census('boot');
  let drive = null;
  if (!a.includes('--nodrive')) {
    const n = await page.evaluate(async ({ metres, speed, drawEvery }) => {
      const d = window.__gtaDebug, rw = window.__gtaRealWorld();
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
        for (const j of at.get(node) ?? []) { if (used.has(j) || edges[j].width < 7) continue; const qq = edges[j].a === node ? edges[j].pts : [...edges[j].pts].reverse(); const dx = qq[1].x - qq[0].x, dz = qq[1].z - qq[0].z, s = (dx * hx + dz * hz) / (hl * Math.hypot(dx, dz) || 1); if (s > score) { score = s; next = j; } }
        e = next;
      }
      const hop = speed / 60, line = [];
      for (let i = 1; i < pts.length; i++) { const s = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z), n = Math.max(1, Math.round(s / hop)); for (let k = 0; k < n; k++) line.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k / n, z: pts[i - 1].z + (pts[i].z - pts[i - 1].z) * k / n, h: Math.atan2(pts[i].x - pts[i - 1].x, -(pts[i].z - pts[i - 1].z)) }); }
      const real = d.pipeline.render; let stub = true;
      d.pipeline.render = function (...x) { if (stub) { d.scene.updateMatrixWorld(); return undefined; } return real.apply(this, x); };
      for (let i = 0; i < line.length; i++) {
        const p = line[i];
        d.teleport(p.x, p.z, p.h); d.step(1);
        stub = !(drawEvery > 0 && i % drawEvery === drawEvery - 1);
        d.renderOnce(1, 1 / 60);
        if (d.peopleForge?.enabled) d.peopleForge.step(1.5);
        if (i % 8 === 7) await new Promise((r) => setTimeout(r, 0));
        if (i % 200 === 199) console.log(`[arrays] ${i + 1}/${line.length}`);
      }
      if (drawEvery > 0) { stub = false; d.renderOnce(1, 1 / 60); }
      stub = true;
      return line.length;
    }, { metres, speed, drawEvery });
    console.error('drove ' + n + ' frames');
    drive = await census('drive');
  }
  writeFileSync(out, JSON.stringify({ q, url: arg('url', ''), metres, speed, drawEvery, errors, boot, drive }));
  const mb = (x) => +(x / 1048576).toFixed(1);
  const brief = (c) => c && { engineMB: mb(c.engineArraysBytes), heapMB: mb(c.scriptHeapBytes), heldMB: mb(c.heldBytes), ledgerLiveMB: mb(c.ledger.liveBytes), explained: c.explainedByHolderOrMaker, capped: c.capped, visited: c.visited, tiny: c.tiny, audio: c.audio, glMB: mb(c.glBufferData.buf), info: c.info };
  console.log(JSON.stringify({ errors, boot: brief(boot), drive: brief(drive) }, null, 1));
} catch (e) { console.log(JSON.stringify({ fatal: String(e).slice(0, 900) })); code = 1; }
clearTimeout(hard);
await browser.close(); srv.kill(); process.exit(code);
