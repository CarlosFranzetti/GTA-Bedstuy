// Crashes one car into another in the built game and photographs the dent landing. node scripts/dev/crash-shoot.mjs <outDir> <dist>
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(process.cwd() + '/')('playwright');
const [out, dist] = process.argv.slice(2);
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', '4793', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } }); const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
await p.route('**/*', (r) => /localhost|^data|^blob/.test(r.request().url()) ? r.continue() : r.abort());
try {
  await p.goto('http://localhost:4793/?perf=0&q=medium', { timeout: 240000 });
  await p.waitForFunction(() => window.__gtaReady, null, { timeout: 400000 });
  const r = await p.evaluate(() => {
    const d = window.__gtaDebug; d.renderer.domElement.style.visibility = 'hidden'; d.stopLoop();
    for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: 'Space', key: ' ' }));
    d.step(30);
    const P = d.player.body.pos, cars = [...d.traffic.vehicles].sort((a, c) => Math.hypot(a.body.pos.x - P.x, a.body.pos.z - P.z) - Math.hypot(c.body.pos.x - P.x, c.body.pos.z - P.z));
    const B = cars[0], A = cars[1], h = B.body.heading, fx = Math.sin(h), fz = Math.cos(h);
    const shots = {}, log = [];
    const key = (v) => { const u = []; v.object3D.traverse((o) => { if (o.isMesh) u.push(o.geometry.uuid); }); return u.join(); };
    const snap = (n) => { const q = A.body.pos; d.setFreeCam(q.x + fz * 5 - fx * 1, 2.2, q.z - fx * 5 - fz * 1, q.x + fx * 2, 0.7, q.z + fz * 2); d.renderOnce(); shots[n] = d.renderer.domElement.toDataURL('image/jpeg', 0.9); };
    A.body.pos.x = B.body.pos.x - fx * 9; A.body.pos.z = B.body.pos.z - fz * 9; A.body.heading = h; A.body.vel.x = fx * 17; A.body.vel.z = fz * 17;
    let hit = -1, landA = -1, landB = -1; let kA = key(A), kB = key(B);
    snap('0-before');
    for (let i = 0; i < 240; i++) {
      d.step(1);
      if (hit < 0) { if (A.damage > 0 || B.damage > 0) { hit = i; snap('1-hit'); } else { kA = key(A); kB = key(B); } continue; }
      if (landA < 0 && key(A) !== kA) { landA = i - hit; snap('2-landed'); }
      if (landB < 0 && key(B) !== kB) landB = i - hit;
    }
    snap('3-after');
    const bad = []; for (const v of [A, B]) v.object3D.traverse((o) => { if (o.isMesh && o.geometry.attributes.position && !Number.isFinite(o.geometry.boundingSphere?.radius ?? 0)) bad.push(o.name); });
    return { shots, types: [A.spec.type, B.spec.type], damage: [A.damage, B.damage], hit, landA, landB, bad };
  });
  for (const [n, u] of Object.entries(r.shots)) writeFileSync(`${out}/crash-${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
  delete r.shots; console.log(JSON.stringify(r), 'page errors:', errs.length, errs.slice(0, 3));
} finally { await b.close(); srv.kill(); }
