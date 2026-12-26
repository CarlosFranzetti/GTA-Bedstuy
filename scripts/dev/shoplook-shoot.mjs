// SHOPLOOK: pictures of the DeKalb shops in the RUNNING hosted build (?map=real): the game's own camera at set places, one try-on
// through the game's own F (with the longest slice of the look), the mirror, triangles and draws. Canvas hidden, loop stopped.
// Usage: scripts/swarm-render.sh node scripts/dev/shoplook-shoot.mjs <outDir> --dist <hostedDist> [--q medium|phone] [--only cardigan,fade] [--port 4493] [--tag after]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'shoplook-shots'); mkdirSync(out, { recursive: true });
const dist = resolve(arg('--dist', 'dist')), port = Number(arg('--port', 4493)), q = arg('--q', 'medium'), only = arg('--only', 'cardigan,fade'), tag = arg('--tag', 'after');
const preview = spawn('node', [resolve(createRequire(import.meta.url).resolve('vite/package.json'), '../bin/vite.js'), 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], report = {};
// per shop: views [name, x, z, heading] in the room's own frame; `rail` the stand whose F tries something on
// views as [name, x, z, heading] with x and z as parts of the room's half width and depth, so a resized room keeps them
const std = (rail) => ({ rail, views: [['b-west', 0.4, 0.4, -0.55], ['c-east', -0.4, 0.45, 0.5], ['d-counter', -0.25, -0.1, 0.3]] });
const VIEWS = {
  cardigan: std('rail-top'), fade: { rail: 'rail-hair', views: [['b-chairs', 0.3, 0.47, -0.6], ['c-bench', -0.22, 0.47, 0.55], ['d-counter', 0.13, 0.07, -0.1]] },
  hype: std('rail-top'), crease: std('rail-shoes'), screws: std('rail-hat'), battery: std('phone-case'),
};
const ORIGIN = { hype: [3720, 3400], cardigan: [3720, 3480], crease: [3720, 3560], screws: [3720, 3640], fade: [3720, 3720], battery: [3720, 3800] };
const prof = a.includes('--prof');
try {
  const phone = q === 'phone';
  const page = await browser.newPage(phone ? { ...devices['iPhone 13 landscape'] } : { viewport: { width: 1024, height: 576 } });
  await page.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true }); });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto(`${base}/?map=real&q=${q}&perf=0`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 420_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(15); d.step(5); d.tutorial?.cancel?.(); d.inventory.add(1000); });
  const shot = async (name) => {
    const r = await page.evaluate(() => { const d = window.__gtaDebug; let i; for (let k = 0; k < 3; k++) i = d.renderOnce(1, 1 / 30);
      // what was really drawn, biggest first (a hook on every mesh for one frame)
      let sc = d.interiors.rooms.get(d.interiors.current).group; while (sc.parent) sc = sc.parent;
      const drawn = new Map(), hooked = [];
      sc.traverse((o) => { if (!o.isMesh) return; const was = o.onBeforeRender; hooked.push([o, was]); o.onBeforeRender = function (r, s2, c, g, m, grp) { const n = Math.round(((grp ? grp.count : g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1)); let path = o.name || o.type; for (let q = o.parent; q && q !== sc; q = q.parent) if (q.name) path = `${q.name}/${path}`; drawn.set(path, (drawn.get(path) ?? 0) + n); was.apply(this, arguments); }; });
      d.renderOnce(1, 1 / 30);
      for (const [o, was] of hooked) o.onBeforeRender = was;
      const big = [...drawn].map(([p, n]) => [n, p]).sort((x, y) => y[0] - x[0]);
      return { big: big.slice(0, 7), url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), tris: i.triangles, calls: i.total, room: d.interiors.current }; });
    writeFileSync(`${out}/${tag}-${q}-${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    delete r.url; report[name] = r; writeFileSync(`${out}/report-${tag}-${q}.json`, JSON.stringify({ report, errors }, null, 1)); console.log(name, JSON.stringify(r));
  };
  const frames = (n) => page.evaluate((n) => { const d = window.__gtaDebug; for (let i = 0; i < n; i++) { d.step(2); d.interiors.update(1 / 30); } d.renderOnce(1, 1 / 30); }, n);
  const tp = (x, z, h) => page.evaluate(([x, z, h]) => { const d = window.__gtaDebug; d.teleport(x, z, h); d.cam.yaw = h; d.step(12); d.cam.yaw = h; d.step(3); }, [x, z, h]);
  const cdp = prof ? await page.context().newCDPSession(page) : null;
  if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 2000 }); }
  const pressF = async (label) => {
    if (cdp) await cdp.send('Profiler.start');
    await page.keyboard.down('KeyF'); const pressMs = await page.evaluate(() => { const s = performance.now(); window.__gtaDebug.step(2); return Math.round(performance.now() - s); }); await page.keyboard.up('KeyF');
    // 120 steps: enough for a look made 3 ms a frame
    const r = await page.evaluate(() => { const d = window.__gtaDebug; let worst = 0, over = 0, at = null; let framesToDress = 0; for (let i = 0; i < 1500 && (i < 40 || d.player.dressing); i++) { const s = performance.now(); d.interiors.update(1 / 30); const mid = performance.now(); d.step(1); const t = performance.now() - s; if (t > worst) at = { i, update: Math.round(mid - s), step: Math.round(t - (mid - s)), dressing: !!d.player.dressing }; worst = Math.max(worst, t); if (t > 30) over++; if (d.player.dressing) framesToDress = i + 2; } return { at, framesToDress, worstStepMs: Math.round(worst), stepsOver30: over, sliceMs: Math.round((d.player.dressWorstMs ?? -1) * 10) / 10, variant: d.player.model?.variant }; });
    if (cdp) {
      const { profile } = await cdp.send('Profiler.stop');
      const byId = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map();
      for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
      // the longest unbroken run of busy samples: the long step
      let best = [0, 0, 0], from = 0, sum = 0;
      for (let i = 0; i <= profile.samples.length; i++) {
        const n = byId.get(profile.samples[i]), idle = !n || n.callFrame.functionName === '(idle)' || n.callFrame.functionName === '(program)';
        if (idle) { if (sum > best[0]) best = [sum, from, i]; sum = 0; from = i + 1; } else sum += profile.timeDeltas[i];
      }
      const self = new Map(), total = new Map();
      for (let i = best[1]; i < best[2]; i++) {
        let id = profile.samples[i]; const dt = profile.timeDeltas[i] / 1000, seen = new Set();
        const name = (n) => `${n.callFrame.functionName || '(anon)'}@${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}:${n.callFrame.columnNumber}`;
        self.set(name(byId.get(id)), (self.get(name(byId.get(id))) ?? 0) + dt);
        for (; id; id = parent.get(id)) { const k = name(byId.get(id)); if (!seen.has(k)) { seen.add(k); total.set(k, (total.get(k) ?? 0) + dt); } }
      }
      const top = (m) => [...m].sort((p, q) => q[1] - p[1]).slice(0, 14).map(([k, v]) => `${Math.round(v)} ${k}`);
      r.busiest = { ms: Math.round(best[0] / 1000), self: top(self), total: top(total) };
    }
    await frames(3); r.pressMs = pressMs; console.log('F', label, JSON.stringify(r)); report[`F ${label}`] = r;
  };
  for (const id of only.split(',')) {
    // the door band on the avenue, found by asking the game
    const door = await page.evaluate((id) => { const it = window.__gtaDebug.interiors, at = []; for (let x = -400; x <= 400; x += 0.5) for (let z = -96; z <= -68; z += 0.5) if (it.doorAt({ x, z }) === `shop:${id}`) at.push([x, z]); if (!at.length) return null; const m = (k) => at.reduce((s, p) => s + p[k], 0) / at.length; return { x: m(0), z: m(1) }; }, id);
    const [ox, oz] = ORIGIN[id];
    if (!door) throw new Error(`no door for ${id}`);
    const heading = door.z < -82 ? 0 : Math.PI;
    await tp(door.x, door.z, heading);
    await page.evaluate(([x, z]) => { const rw = window.__gtaRealWorld?.(); rw?.streamer?.settle(x, z, 3); rw?.landmarks?.settle(x, z, 3); window.__gtaDebug.step(30); }, [door.x, door.z]);
    await tp(door.x, door.z, heading);
    await pressF(`${id} enter`); await frames(12);
    await shot(`${id}-a-enter`);
    const cam = await page.evaluate((id) => window.__gtaDebug.interiors.rooms.get(`shop:${id}`).camera, id);
    for (const [name, x, z, h] of VIEWS[id].views) { await tp(ox + x * cam.maxX, oz + z * cam.maxZ, h); await frames(3); await shot(`${id}-${name}`); }
    const spotOf = (sid) => page.evaluate(([id, sid]) => { const s = window.__gtaDebug.interiors.rooms.get(`shop:${id}`).spots.find((s) => s.id === sid); return s ? [s.x, s.z] : null; }, [id, sid]);
    const spot = await spotOf(VIEWS[id].rail);
    await tp(ox + spot[0], oz + spot[1], -Math.PI / 2);
    if (a.includes('--nopress')) { const ex2 = await spotOf('exit'); await tp(ox + ex2[0], oz + ex2[1], Math.PI); await pressF(`${id} leave`); await frames(20); continue; }
    await pressF(`${id} try1`); await pressF(`${id} try2`); await shot(`${id}-e-trial`);
    const m = await spotOf('mirror');
    if (m) { await tp(ox + m[0], oz + m[1], Math.PI / 2); await pressF(`${id} mirror`); await frames(6); await shot(`${id}-f-mirror`); }
    const ex = await spotOf('exit');
    await tp(ox + ex[0], oz + ex[1], Math.PI);
    await pressF(`${id} leave`); await frames(20);
  }
} finally {
  writeFileSync(`${out}/report-${tag}-${q}.json`, JSON.stringify({ report, errors }, null, 1));
  await browser.close(); preview.kill();
}
if (errors.length) console.log('errors', errors.slice(0, 8));
