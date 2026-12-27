// DEKALB4: walk both pavements of Throop and DeKalb in the RUNNING game with the real W key, find every door prompt round the
// two crossings and open each with the real F key, and check that mission markers stand free. Canvas hidden, loop stopped.
// Usage: scripts/swarm-render.sh node scripts/dev/dk4-walk.mjs <out.json> --dist <hostedDist> [--port 4474] [--pos]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); const dist = resolve(arg('--dist', 'dist')); const port = Number(arg('--port', 4474));
const preview = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--js-flags=--expose-gc', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; const report = { snags: [], lines: [], doors: [], markers: [], errors };
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
  await page.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true }); });
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto(`${base}/?map=real&q=low&perf=0`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 420_000 });
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); });
  await page.keyboard.press('Space'); await page.waitForTimeout(500);
  const resume = async () => { const b = page.getByRole('button', { name: 'Resume' }); if (await b.isVisible().catch(() => false)) await b.click(); };
  await resume();
  // people and cars are moved out of the way before every stretch: only what is built may stop him
  await page.evaluate(() => {
    const d = window.__gtaDebug;
    // a car or a person is given a body of no size (moving them away makes the game spawn others without end)
    window.__clear = () => { for (const b of d.physics.bodies()) if (b !== d.player.body) b.shape = { kind: 'circle', r: 0.001 }; };
    window.__go = (x, z, h) => { const rw = window.__gtaRealWorld(); d.teleport(x, z, h); d.step(2); rw.streamer.settle(x, z, 2); rw.landmarks.settle(x, z, 2); d.step(4); d.cam.yaw = h; };
    d.setHour(13);
  });
  // ---- the walks: [name, x0, z0, x1, z1]; north is -z; forward = (sin h, -cos h)
  const lines = [];
  for (const x of [-9.6, -8.4, 8.4, 9.6]) lines.push([`throop x=${x} north`, x, 40, x, -135], [`throop x=${x} south`, x, -135, x, 40]);
  for (const z of [-74.6, -73.4, -90.4, -91.6]) lines.push([`dekalb z=${z} east`, -60, z, 60, z], [`dekalb z=${z} west`, 60, z, -60, z]);
  for (const [name, x0, z0, x1, z1] of lines) {
    const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, h = Math.atan2(ux, -uz);
    let at = 0, snagged = 0;
    await page.evaluate(([x, z, hh]) => { window.__go(x, z, hh); window.__clear(); }, [x0, z0, h]);
    await page.keyboard.down('KeyW');
    for (let guard = 0; guard < 800 && at < L - 0.6; guard++) {
      if (guard % 20 === 0) console.log('  .', name, at.toFixed(0), await page.evaluate(() => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576)), 'MB');
      if (guard % 25 === 24) await page.evaluate(() => window.gc?.());
      const r = await page.evaluate(([hh, x0, z0, ux, uz]) => {
        const d = window.__gtaDebug; window.__clear(); d.cam.yaw = hh; d.step(20);
        const p = d.player.body.pos; return { x: p.x, z: p.z, at: (p.x - x0) * ux + (p.z - z0) * uz, off: Math.abs((p.x - x0) * uz - (p.z - z0) * ux) };
      }, [h, x0, z0, ux, uz]);
      await page.waitForTimeout(40); // the browser must breathe or it never collects (MEMORY: npcmind-play)
      if (r.at - at < 0.12 || r.off > 1.6) { // stopped, or pushed well off the line
        snagged++; report.snags.push({ line: name, x: +r.x.toFixed(1), z: +r.z.toFixed(1), off: +r.off.toFixed(2) });
        at = Math.max(at, r.at) + 1.2;
        await page.keyboard.up('KeyW');
        await page.evaluate(([x, z, hh]) => window.__go(x, z, hh), [x0 + ux * at, z0 + uz * at, h]);
        await page.keyboard.down('KeyW');
      } else at = r.at;
    }
    await page.keyboard.up('KeyW');
    await page.evaluate(() => window.gc?.()); await page.waitForTimeout(300);
    writeFileSync(out, JSON.stringify(report, null, 1));
    report.lines.push({ name, reached: +at.toFixed(1), of: +L.toFixed(1), snags: snagged });
    console.log(name, `${at.toFixed(0)}/${L.toFixed(0)}`, 'snags', snagged);
  }
  // ---- doors: every place a prompt "Enter ..." is offered round the crossings, opened with the F key
  const doors = await page.evaluate(() => {
    const d = window.__gtaDebug, found = new Map();
    for (let x = -90; x <= 100; x += 0.4) for (let z = -140; z <= 60; z += 0.4) {
      const t = d.interiors.prompt({ x, z }); if (!t || !/Enter/.test(t)) continue;
      const e = found.get(t) ?? { sx: 0, sz: 0, n: 0, pts: [] }; e.sx += x; e.sz += z; e.n++; e.pts.push([x, z]); found.set(t, e);
    }
    return [...found].map(([name, e]) => { const cx = e.sx / e.n, cz = e.sz / e.n; e.pts.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cz) - Math.hypot(q[0] - cx, q[1] - cz)); return { name, x: +e.pts[0][0].toFixed(2), z: +e.pts[0][1].toFixed(2), cells: e.n }; });
  });
  for (const door of doors) {
    await resume();
    const at = await page.evaluate(([x, z]) => { window.__go(x, z, 0); window.__clear(); const d = window.__gtaDebug; d.step(20); const p = d.player.body.pos; return { moved: Math.hypot(p.x - x, p.z - z), prompt: d.interiors.prompt(p) }; }, [door.x, door.z]);
    await page.keyboard.down('KeyF'); await page.evaluate(() => window.__gtaDebug.step(3)); await page.keyboard.up('KeyF');
    const inside = await page.evaluate(async () => { const d = window.__gtaDebug; for (let i = 0; i < 40; i++) { d.step(15); await new Promise((r) => setTimeout(r, 30)); if (d.interiors.current && !d.interiors.locked) break; } const c = d.interiors.current; d.interiors.abandon(); d.step(4); return c; });
    report.doors.push({ ...door, pushed: +at.moved.toFixed(2), prompt: at.prompt, opened: inside });
    console.log('door', door.name, door.x, door.z, 'pushed', at.moved.toFixed(2), 'opened', inside);
  }
  // ---- mission markers near the two crossings stand free
  report.markers = await page.evaluate(() => {
    const d = window.__gtaDebug, list = [];
    for (const m of d.missions.markers ?? []) {
      const x = m.x ?? m.pos?.x, z = m.z ?? m.pos?.z; if (x === undefined || Math.abs(x) > 150 || z < -200 || z > 120) continue;
      window.__go(x, z, 0); window.__clear(); d.step(20); const p = d.player.body.pos;
      list.push({ label: m.label ?? m.id ?? m.kind, x: +x.toFixed(1), z: +z.toFixed(1), pushed: +Math.hypot(p.x - x, p.z - z).toFixed(2) });
    }
    return list;
  });
  console.log('markers', JSON.stringify(report.markers));
} finally { writeFileSync(out, JSON.stringify(report, null, 1)); await browser.close(); preview.kill(); }
if (errors.length) console.error('errors', errors.slice(0, 8));
