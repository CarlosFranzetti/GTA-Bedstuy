// STOPS6: what is in the script heap of the running game, and who throws memory away each frame. Real map, drawing stubbed.
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir --minify false
//   scripts/swarm-render.sh node scripts/dev/heap-holders.mjs <out.json> --dist <dist> [--q medium] [--metres 741] [--mode live|garbage] [--snap <dir>] [--port 4541]
// --mode live (default): a sampling heap profile that keeps only objects still ALIVE, read after boot and again after the same
//   drive as picfix-stream.mjs (20 m/s, a step and a stubbed draw a frame). Bytes by the function that allocated them, and what grew.
// --mode garbage: the profile starts with the drive and also counts objects already collected: bytes a frame by function, and by
//   side (the simulation step, the draw preparation, the forge).
// --snap <dir>: also writes full heap snapshots (boot.heapsnapshot, drive.heapsnapshot) for scripts/dev/heap-snapshot-sum.mjs. Heavy.
// The profiler slows the page: nothing here is a timing. Never frames per second.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, createWriteStream, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]), port = Number(arg('port', 4541)), q = arg('q', 'medium'), dist = resolve(arg('dist', 'dist'));
const metres = Number(arg('metres', 741)), speed = Number(arg('speed', 20)), mode = arg('mode', 'live'), snapDir = arg('snap', '');
const interval = Number(arg('interval', mode === 'live' ? 32768 : 16384));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] });
const hard = setTimeout(() => { console.log('{"fatal":"timed out"}'); srv.kill(); process.exit(2); }, Number(arg('minutes', 40)) * 60_000);
let code = 0;
const MB = (b) => +(b / 1048576).toFixed(2);
// a sampling profile -> bytes by allocating function (self), by any function on the stack (inclusive), and by side
function sum(head, sides = []) {
  const self = new Map(), incl = new Map(), side = {}; let total = 0;
  const nm = (f) => `${f.functionName || '(anon)'} ${(f.url || '').split('/').pop().replace(/-[\w-]{8}\.js$/, '')}:${f.lineNumber + 1}`;
  const walk = (n, path, sd) => {
    const k = nm(n.callFrame), fresh = !path.has(k);
    if (fresh) path.add(k);
    const s2 = sd ?? sides.find((s) => n.callFrame.functionName === s);
    if (n.selfSize) {
      total += n.selfSize; self.set(k, (self.get(k) ?? 0) + n.selfSize);
      for (const p of path) incl.set(p, (incl.get(p) ?? 0) + n.selfSize);
      side[s2 ?? 'other'] = (side[s2 ?? 'other'] ?? 0) + n.selfSize;
    }
    for (const c of n.children ?? []) walk(c, path, s2);
    if (fresh) path.delete(k);
  };
  walk(head, new Set(), undefined);
  return { total, self, incl, side };
}
const top = (m, n, div = 1048576, dec = 2) => [...m.entries()].sort((u, v) => v[1] - u[1]).slice(0, n).map(([k, v]) => [+(v / div).toFixed(dec), k]);
try {
  const page = await browser.newPage({ viewport: { width: 256, height: 144 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.text().startsWith('[stream]')) console.error(m.text()); });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  if (mode === 'live') await cdp.send('HeapProfiler.startSampling', { samplingInterval: interval, includeObjectsCollectedByMajorGC: false, includeObjectsCollectedByMinorGC: false });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real&warm=0${arg('url', '') ? '&' + arg('url') : ''}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 12 * 60_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500); await page.keyboard.press('Space'); await page.waitForTimeout(1000);
  console.error('booted');
  await page.evaluate(async () => {
    const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); try { d.tutorial?.skip?.(); } catch { /* none */ }
    d.pipeline.render = function () { d.scene.updateMatrixWorld(); }; // the draw is stubbed from here on
    for (let i = 0; i < 24; i++) { d.step(10); d.renderOnce(1, 1 / 60); if (i % 4 === 0) await new Promise((r) => setTimeout(r, 0)); }
  });
  const usage = async () => { for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage'); const u = await cdp.send('Runtime.getHeapUsage'); return { usedMB: MB(u.usedSize), totalMB: MB(u.totalSize), embedderMB: MB(u.embedderHeapUsedSize ?? 0), backingStoreMB: MB(u.backingStorageSize ?? 0) }; };
  const snapshot = async (name) => {
    if (!snapDir) return null;
    mkdirSync(resolve(snapDir), { recursive: true });
    const f = resolve(snapDir, name + '.heapsnapshot'), w = createWriteStream(f); let bytes = 0;
    const on = (e) => { bytes += e.chunk.length; w.write(e.chunk); };
    cdp.on('HeapProfiler.addHeapSnapshotChunk', on);
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false, captureNumericValue: false });
    cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
    await new Promise((r) => w.end(r));
    console.error(`snapshot ${name}: ${MB(bytes)} MB`);
    return { file: f, MB: MB(bytes) };
  };
  const report = { q, mode, interval, metres, speed, errors };
  let boot = null;
  if (mode === 'live') {
    report.heapBoot = await usage();
    const { profile } = await cdp.send('HeapProfiler.getSamplingProfile');
    boot = sum(profile.head);
    report.boot = { sampledMB: MB(boot.total), self: top(boot.self, 70), inclusive: top(boot.incl, 110) };
    writeFileSync(out, JSON.stringify(report));
    report.snapBoot = await snapshot('boot');
  } else {
    report.heapBoot = await usage();
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: interval, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  }
  const run = await page.evaluate(async ({ metres, speed, forgeMs }) => {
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
    // the three sides, as named functions the profile can find on a stack
    function stops6StepSide(p) { d.teleport(p.x, p.z, p.h); d.step(1); }
    function stops6DrawSide() { d.renderOnce(1, 1 / 60); }
    function stops6ForgeSide() { if (d.peopleForge?.enabled) d.peopleForge.step(forgeMs); }
    const ch = new MessageChannel(); let wake; ch.port1.onmessage = () => wake();
    const yld = () => new Promise((r) => { wake = r; ch.port2.postMessage(0); });
    for (let i = 0; i < line.length; i++) {
      stops6StepSide(line[i]); stops6DrawSide(); stops6ForgeSide();
      await yld();
      if (i % 200 === 199) console.log(`[stream] ${i + 1}/${line.length}`);
    }
    return { frames: line.length, peds: d.traffic.peds.length, cars: d.traffic.vehicles.length };
  }, { metres, speed, forgeMs: 1.5 });
  report.run = run;
  if (mode === 'live') {
    report.heapDrive = await usage();
    const { profile } = await cdp.send('HeapProfiler.getSamplingProfile');
    const drive = sum(profile.head);
    const grow = (x, y) => { const m = new Map(); for (const [k, v] of y) m.set(k, v - (x.get(k) ?? 0)); for (const [k, v] of x) if (!y.has(k)) m.set(k, -v); return m; };
    const gs = grow(boot.self, drive.self), gi = grow(boot.incl, drive.incl);
    report.drive = { sampledMB: MB(drive.total), self: top(drive.self, 70), inclusive: top(drive.incl, 110) };
    report.grew = { MB: MB(drive.total - boot.total), self: top(gs, 40), inclusive: top(gi, 60), shrankSelf: top(new Map([...gs].map(([k, v]) => [k, -v])), 15) };
    writeFileSync(out, JSON.stringify(report));
    report.snapDrive = await snapshot('drive');
  } else {
    const { profile } = await cdp.send('HeapProfiler.getSamplingProfile');
    const g = sum(profile.head, ['stops6StepSide', 'stops6DrawSide', 'stops6ForgeSide']);
    const perFrame = (m, n) => top(m, n, 1024 * run.frames, 1);
    report.garbage = { sampledMB: MB(g.total), kBPerFrame: +(g.total / 1024 / run.frames).toFixed(0), sideKBPerFrame: Object.fromEntries(Object.entries(g.side).map(([k, v]) => [k, +(v / 1024 / run.frames).toFixed(0)])), selfKBPerFrame: perFrame(g.self, 90), inclusiveKBPerFrame: perFrame(g.incl, 160) };
    report.heapDrive = await usage();
  }
  writeFileSync(out, JSON.stringify(report));
  const cut = (o) => o && { ...o, self: o.self?.slice(0, 30), inclusive: undefined, selfKBPerFrame: o.selfKBPerFrame?.slice(0, 40), inclusiveKBPerFrame: undefined };
  console.log(JSON.stringify({ ...report, boot: cut(report.boot), drive: cut(report.drive), grew: cut(report.grew), garbage: cut(report.garbage) }, null, 1));
} catch (e) { console.log(JSON.stringify({ fatal: String(e).slice(0, 600) })); code = 1; }
clearTimeout(hard);
await browser.close(); srv.kill(); process.exit(code);
