// GFXCHECK: graphics-fault sweep of the real game. One boot per (map, tier); inside it six fixed viewpoints, each drawn at
// late afternoon, dusk, night, dusk in rain and dusk with SMAA, plus one second dusk frame a step (and a 3 cm camera nudge)
// later for the flicker diff. Frames go to <out>/<map>-<tier>/<view>-<cond>.jpg and a report json; `gfx-sheet.py` builds the
// contact sheets and the pixel statistics from them.
//
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir
//   scripts/swarm-render.sh node scripts/dev/gfx-sweep.mjs <outDir> --dist <dist> --map real|grid --tier phone|low|medium|high
//        [--views street,building,park,junction,alley,car] [--conds aft,dusk,night,rain,smaa,b] [--port 4620]
//
// Canvas hidden (MEMORY: otherwise the page is killed), loop stopped, frames drawn by hand. Software rendering: looks only,
// never frames per second; triangles and draw calls come from renderer.info. Keep one job under about ten minutes: split with
// --views / --conds. On this box a phone-sized GRID page may be killed by the frame read-back (MEMORY, hard-won lessons).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const map = arg('map', 'real'), tier = arg('tier', 'low'), port = Number(arg('port', 4620)), dist = resolve(arg('dist', 'dist'));
const out = resolve(a[0] ?? 'gfx-out', `${map}-${tier}`); mkdirSync(out, { recursive: true });
const VIEWS = arg('views', 'street,building,park,junction,alley,car').split(',');
const CONDS = arg('conds', 'aft,dusk,b,smaa,rain,night').split(',');
const COND = {
  aft: { hour: 16.5, rain: false, aa: false }, dusk: { hour: 19, rain: false, aa: false }, night: { hour: 23, rain: false, aa: false },
  rain: { hour: 19, rain: true, aa: false }, smaa: { hour: 19, rain: false, aa: true }, b: { hour: 19, rain: false, aa: false, nudge: true },
};
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const hard = setTimeout(() => { console.log(JSON.stringify({ fatal: 'timed out after 25 minutes' })); srv.kill(); process.exit(2); }, 25 * 60_000);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
let errors = [], report = { map, tier, views: {}, frames: [] };
import { execSync } from 'node:child_process';
const rssMB = () => { try { const pid = browser.process()?.pid; if (!pid) return -1; const all = [pid]; for (let i = 0; i < all.length; i++) { try { all.push(...execSync(`pgrep -P ${all[i]}`).toString().split('\n').filter(Boolean).map(Number)); } catch { /* none */ } } return Math.round(all.map((p) => { try { return Number(execSync(`ps -o rss= -p ${p}`).toString().trim() || 0); } catch { return 0; } }).reduce((x, y) => x + y, 0) / 1024); } catch { return -1; } };
const jsonFile = `${out}/report.json`;
if (existsSync(jsonFile)) { try { const old = JSON.parse(readFileSync(jsonFile, 'utf8')); report.views = old.views ?? {}; report.frames = old.frames ?? []; } catch { /* fresh */ } }
try {
  const ctx = await browser.newContext(tier === 'phone' ? { ...devices['iPhone 13'] } : { viewport: { width: Number(arg('w', 640)), height: Number(arg('h', 360)) } });
  const page = await ctx.newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('console', (m) => { const t = m.text().slice(0, 240); if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(t)) errors.push(t); else if (m.type() === 'warning' && /NaN|non-finite|computed min\/max|shader|GL_/i.test(t)) errors.push('warn: ' + t); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${tier}&map=${map}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2500);
  if (tier === 'phone') await page.touchscreen.tap(195, 420); else await page.keyboard.press('Space');
  await page.waitForTimeout(1500);
  report.start = await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); try { d.tutorial?.skip?.(); } catch { /* none */ } d.setHour(17); d.step(120); d.settle(30); const r = d.renderOnce(); const p = d.player.body.pos; return { x: p.x, z: p.z, h: d.player.body.heading, triangles: r.triangles, draws: r.total, shadowTris: r.shadowTris, quality: String(d.perf?.quality ?? '') }; });

  // ---- viewpoint finders (run in the page) -----------------------------------------------------------------------------
  report.memLog = [];
  for (let i = 0; i < 4; i++) { // the hosted build swaps bigger texture tiers in after the first paint: let it finish before the frames
    report.memLog.push(await page.evaluate(() => ({ heapMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576), tex: window.__gtaDebug.renderer.info.memory.textures, tiersDone: window.__gtaDebug.hostedTextures })));
    report.memLog.at(-1).browserRssMB = rssMB(); console.error('mem', JSON.stringify(report.memLog.at(-1))); await page.waitForTimeout(3000);
  }
  const find = (view) => page.evaluate((view) => {
    const d = window.__gtaDebug, P = d.player.body.pos, H = d.player.body.heading;
    const f = (h) => ({ x: Math.sin(h), z: Math.cos(h) });
    const ray = (x, z, dx, dz, m) => { try { return d.physics.raycast({ x, z }, { x: dx, z: dz }, m); } catch { return null; } };
    const statics = (r) => r && r.body && r.body.kind === 'static';
    if (view === 'street') {
      const vs = (d.traffic.vehicles ?? []).map((v) => v.vehicle ?? v).filter((v) => v && v.body);
      vs.sort((p, q) => Math.hypot(p.body.pos.x - P.x, p.body.pos.z - P.z) - Math.hypot(q.body.pos.x - P.x, q.body.pos.z - P.z));
      const v = vs.find((c) => Math.hypot(c.body.pos.x - P.x, c.body.pos.z - P.z) > 6) ?? vs[0];
      if (!v) return { x: P.x, z: P.z, cam: [P.x - f(H).x * 6, 2.0, P.z - f(H).z * 6], look: [P.x, 1.0, P.z], note: 'no car; player' };
      const b = v.body.pos, ff = f(v.body.heading);
      return { x: b.x, z: b.z, cam: [b.x - ff.x * 7, 2.1, b.z - ff.z * 7], look: [b.x + ff.x * 3, 0.9, b.z + ff.z * 3], note: 'car ' + (v.spec?.id ?? v.type ?? '') };
    }
    if (view === 'building') {
      let best = null;
      for (let k = 0; k < 24; k++) {
        const ang = (k / 24) * Math.PI * 2, dx = Math.sin(ang), dz = Math.cos(ang), r = ray(P.x, P.z, dx, dz, 30);
        if (statics(r) && r.dist > 2.5 && (!best || r.dist < best.dist)) best = { dist: r.dist, px: r.point.x, pz: r.point.z, dx, dz };
      }
      if (!best) return { x: P.x, z: P.z, cam: [P.x, 2, P.z], look: [P.x + f(H).x, 3, P.z + f(H).z], note: 'no wall found' };
      return { x: P.x, z: P.z, cam: [best.px - best.dx * 6, 1.8, best.pz - best.dz * 6], look: [best.px, 3.2, best.pz], note: 'wall at ' + best.dist.toFixed(1) + ' m' };
    }
    if (view === 'junction') {
      const ff = f(H);
      return { x: P.x, z: P.z, cam: [P.x, 1.9, P.z], look: [P.x + ff.x * 300, 6, P.z + ff.z * 300], note: 'along start heading' };
    }
    if (view === 'alley') {
      let best = null;
      for (let gx = -120; gx <= 120; gx += 6) for (let gz = -120; gz <= 120; gz += 6) {
        const x = P.x + gx, z = P.z + gz;
        for (const [ax, az] of [[1, 0], [0, 1]]) { // gap across (ax,az): walls both sides within 5 m, open 25 m along the other axis both ways
          const w1 = ray(x, z, ax, az, 6), w2 = ray(x, z, -ax, -az, 6);
          if (!statics(w1) || !statics(w2) || w1.dist < 0.8 || w2.dist < 0.8 || w1.dist + w2.dist > 8) continue;
          const o1 = ray(x, z, az, ax, 28), o2 = ray(x, z, -az, -ax, 28);
          if (o1 || o2) continue;
          const score = Math.hypot(gx, gz); if (!best || score < best.score) best = { score, x, z, ox: az, oz: ax, w: w1.dist + w2.dist };
        }
      }
      if (!best) return { x: P.x, z: P.z, cam: [P.x, 2, P.z], look: [P.x + f(H).x * 5, 2, P.z + f(H).z * 5], note: 'no alley found' };
      return { x: best.x, z: best.z, cam: [best.x - best.ox * 9, 1.8, best.z - best.oz * 9], look: [best.x + best.ox * 12, 1.4, best.z + best.oz * 12], note: 'gap ' + best.w.toFixed(1) + ' m wide, ' + Math.hypot(best.x - P.x, best.z - P.z).toFixed(0) + ' m away' };
    }
    return null;
  }, view);

  // trees: read the instanceMatrix arrays directly (no THREE in the page)
  const findPark = () => page.evaluate(() => {
    const d = window.__gtaDebug, P = d.player.body.pos, pts = [];
    d.scene.updateMatrixWorld(true);
    d.scene.traverse((o) => {
      if (!o.isInstancedMesh || o.count < 20) return;
      const nm = (o.name || '') + '|' + (o.parent?.name || '') + '|' + (o.material?.name || '');
      if (!/tree|crown|leaf|foliage|canopy|cloud|shrub|hedge/i.test(nm)) return;
      const a = o.instanceMatrix.array, w = o.matrixWorld.elements;
      for (let i = 0; i < o.count; i++) { const x = a[i * 16 + 12], z = a[i * 16 + 14]; pts.push([w[0] * x + w[12], w[0] * z + w[14]]); }
    });
    if (pts.length < 10) return { note: 'no tree instances', n: pts.length };
    // grid the trees in 30 m cells, pick the densest cell within 900 m of the start (the real map is 15 km2)
    const cell = new Map();
    for (const [x, z] of pts) { if (Math.hypot(x - P.x, z - P.z) > 900) continue; const k = Math.round(x / 30) + ',' + Math.round(z / 30); const c = cell.get(k) ?? { n: 0, sx: 0, sz: 0 }; c.n++; c.sx += x; c.sz += z; cell.set(k, c); }
    let best = null; for (const c of cell.values()) if (!best || c.n > best.n) best = c;
    if (!best) return { note: 'no cluster', n: pts.length };
    const cx = best.sx / best.n, cz = best.sz / best.n, dx = cx - P.x, dz = cz - P.z, l = Math.hypot(dx, dz) || 1;
    return { x: cx, z: cz, cam: [cx - (dx / l) * 14, 2.4, cz - (dz / l) * 14], look: [cx, 4, cz], note: `${best.n} trees in a 30 m cell, ${l.toFixed(0)} m from the start (of ${pts.length})` };
  });

  for (const view of VIEWS) {
    if (view === 'car') continue;
    const v = view === 'park' ? await findPark() : await find(view);
    report.views[view] = v;
    if (!v || !v.cam) { errors.push(`view ${view}: ${v?.note ?? 'not found'}`); continue; }
    let first = true;
    for (const c of CONDS) {
      const cd = COND[c]; if (!cd) continue;
      if (existsSync(`${out}/${view}-${c}.jpg`) && !a.includes('--redo')) continue;
      report.lastStep = `${view}-${c}`;
      const r = await page.evaluate(({ v, cd, first }) => {
        const d = window.__gtaDebug;
        if (first) { d.teleport(v.x, v.z); d.step(90); d.settle(30); }
        d.setHour(cd.hour); d.setWeather(cd.rain ? 'rain' : 'dry', true);
        d.pipeline.setPostOptions({ aa: cd.aa });
        d.setFreeCam(v.cam[0], v.cam[1], v.cam[2], v.look[0], v.look[1], v.look[2]); d.renderOnce(1, 8); d.renderOnce(1, 8); // let the smoothed hour, grade and rain converge
        const nx = cd.nudge ? 0.03 : 0;
        if (cd.nudge) d.step(1);
        d.setFreeCam(v.cam[0] + nx, v.cam[1], v.cam[2], v.look[0], v.look[1], v.look[2]);
        const info = d.renderOnce();
        return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.92), triangles: info.triangles, draws: info.total, shadowTris: info.shadowTris };
      }, { v, cd, first });
      console.error(`frame ${view}-${c} browser rss ${rssMB()} MB`);
      first = false; writeFileSync(jsonFile, JSON.stringify(report, null, 1));
      writeFileSync(`${out}/${view}-${c}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
      report.frames = report.frames.filter((f) => !(f.view === view && f.cond === c));
      report.frames.push({ view, cond: c, triangles: r.triangles, draws: r.draws, shadowTris: r.shadowTris });
    }
    await page.evaluate(() => { const d = window.__gtaDebug; d.setWeather('dry', true); d.pipeline.setPostOptions({ aa: false }); });
  }

  if (VIEWS.includes('car')) {
    const ok = await page.evaluate(() => {
      const d = window.__gtaDebug; d.clearFreeCam(); d.setHour(19);
      const vs = (d.traffic.vehicles ?? []).map((v) => v.vehicle ?? v).filter((v) => v && v.body);
      const pp = d.player.body.pos; vs.sort((x, y) => Math.hypot(x.body.pos.x - pp.x, x.body.pos.z - pp.z) - Math.hypot(y.body.pos.x - pp.x, y.body.pos.z - pp.z));
      const v = vs[0]; if (!v) return 'no car';
      const h = v.body.heading; d.player.body.pos.x = v.body.pos.x + Math.cos(h) * 1.6; d.player.body.pos.z = v.body.pos.z - Math.sin(h) * 1.6;
      const got = d.player.tryEnter([v]); d.step(90);
      try { d.cam.views.setView('vehicle', 'hood'); } catch { /* older names */ }
      d.settle(240); return got ? 'in car' : 'tryEnter refused';
    });
    report.views.car = { note: ok + ', hood view (game camera)' };
    for (const c of CONDS) {
      const cd = COND[c]; if (!cd) continue;
      if (existsSync(`${out}/car-${c}.jpg`) && !a.includes('--redo')) continue;
      report.lastStep = `car-${c}`;
      const r = await page.evaluate(({ cd }) => {
        const d = window.__gtaDebug; d.clearFreeCam();
        d.setHour(cd.hour); d.setWeather(cd.rain ? 'rain' : 'dry', true); d.pipeline.setPostOptions({ aa: cd.aa });
        if (cd.nudge) d.step(1);
        d.settle(30); d.renderOnce(1, 8); d.renderOnce(1, 8);
        const info = d.renderOnce();
        return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.92), triangles: info.triangles, draws: info.total, shadowTris: info.shadowTris };
      }, { cd });
      writeFileSync(`${out}/car-${c}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
      report.frames.push({ view: 'car', cond: c, triangles: r.triangles, draws: r.draws, shadowTris: r.shadowTris });
    }
  }
  report.heapMB = await page.evaluate(() => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576));
} catch (e) { errors.push('script: ' + String(e).slice(0, 400)); }
report.errors = errors;
report.crashed = errors.some((e) => /crashed|closed/i.test(e));
writeFileSync(jsonFile, JSON.stringify(report, null, 1));
console.log(JSON.stringify({ map, tier, out, start: report.start, views: Object.fromEntries(Object.entries(report.views).map(([k, v]) => [k, v?.note])), frames: report.frames.length, errors }, null, 1));
clearTimeout(hard); await browser.close(); srv.kill(); process.exit(report.crashed ? 3 : errors.some((e) => !/^warn:/.test(e)) ? 1 : 0);
