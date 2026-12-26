// MCBIBBIMS3: him as the street life system places him (not put there by this script), flyers at night and the door at sunrise, plus the flyer.
//   scripts/swarm-render.sh node scripts/dev/mcbibbims-street.mjs <outDir> [--q low] [--port 4561] [--only night-flyers|sunrise-door] [--shots wide,close]
// Canvas hidden, stepped by hand, software drawing: never read frames per second from this.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4561)), q = arg('q', 'low');
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
const save = (n, url) => writeFileSync(`${out}/${n}.${url.startsWith('data:image/png') ? 'png' : 'jpg'}`, Buffer.from(url.split(',')[1], 'base64'));
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  save('flyer', await page.evaluate(async () => {
    const f = await import('/src/game/npc/mcbibbimsFlyer.ts');
    await document.fonts.load('100px Anton'); await document.fonts.load('40px "Barlow Condensed"'); await document.fonts.ready;
    const cv = document.createElement('canvas'); cv.width = 500; cv.height = 700; f.paintFlyer(cv.getContext('2d'), 500, 700);
    return cv.toDataURL('image/png');
  }));
  for (const [name, hour] of [['night-flyers', 23.2], ['sunrise-door', Number(arg('dawn', 6.4))]].filter((x) => !arg('only') || x[0] === arg('only'))) {
    const info = await page.evaluate(async (h) => {
      const d = window.__gtaDebug;
      const { INTERIORS } = await import('/src/world/interiors/defs.ts');
      d.stopLoop(); d.setHour(h);
      const door = INTERIORS.deli.door, side = { x: -door.outZ, z: door.outX };
      d.teleport(door.x + door.outX * 6 + side.x * 12, door.z + door.outZ * 6 + side.z * 12, 0);
      const c = () => d.traffic.npc?.cameo;
      d.clearFreeCam?.();
      for (let i = 0; i < 160 && !(c()?.ped); i++) { d.step(15); await new Promise((r) => setTimeout(r, 200)); }
      if (!c()?.ped) return { none: true, npc: !!d.traffic.npc, cameo: !!c() };
      // the real facades are built by the frame loop, which is stopped: ask for them here
      const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(door.x, door.z, 2); await rw?.landmarks?.settle(door.x, door.z, 2);
      for (let i = 0; i < 16; i++) { d.step(30); await new Promise((r) => setTimeout(r, 200)); }
      const t = c(), p = t.ped, s = t.spots;
      return { at: { x: p.body.pos.x, z: p.body.pos.z }, spot: h >= 4 && h < 10 ? s.door : s.record, front: s.front, out: s.recordOut, side: s.side,
        body: p.object3D.userData.rocket ?? 'own body', door: { x: door.x, z: door.z },
        // the errand's three places: inside something solid? how far a walk from him?
        flyers: t.errandDef().objectives[1].points.map((q) => ({ x: +q.x.toFixed(1), z: +q.z.toFixed(1), solid: t.o.host.solidAt(q, 0.3), m: Math.round(Math.hypot(q.x - p.body.pos.x, q.z - p.body.pos.z)) })) };
    }, hour);
    console.log(name, JSON.stringify(info));
    if (info.none) { errors.push('no cameo for ' + name); continue; }
    // [suffix, metres out from the wall, metres along it (towards the door front when positive), lens height, looked-at height]
    for (const [sfx, fwd, sd, eye, look] of [['', 4.6, 1.6, 1.55, 1.2], ['-close', 2.6, 0.9, 1.6, 1.6]].filter((x) => !arg('shots') || arg('shots').split(',').includes(x[0].slice(1) || 'wide'))) {
      const c = await page.evaluate(async ([info, fwd, sd, eye, look, sfx]) => {
        const d = window.__gtaDebug, t = d.traffic.npc.cameo, p = t.ped;
        const o = info.out, al = { x: -o.z * info.side, z: o.x * info.side };
        d.player.object3D.visible = false;
        for (const q of d.traffic.peds) q.object3D.visible = q === p || Math.hypot(q.body.pos.x - p.body.pos.x, q.body.pos.z - p.body.pos.z) > 2.5;
        const y = p.object3D.position.y;
        // the arm held out with a flyer, to whoever is beside him
        { p.react('point', { x: p.body.pos.x + o.x * 2 + al.x, z: p.body.pos.z + o.z * 2 + al.z }); d.step(30); }
        d.setFreeCam(p.body.pos.x + o.x * fwd + al.x * sd, y + eye, p.body.pos.z + o.z * fwd + al.z * sd, p.body.pos.x + al.x * sd * 0.2, y + look, p.body.pos.z + al.z * sd * 0.2);
        for (let i = 0; i < 12; i++) { d.renderOnce(); await new Promise((r) => setTimeout(r, 250)); }
        const r = d.renderOnce();
        return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: r.total, tris: r.triangles, sign: t.sign ? t.sign.material.emissiveIntensity : null };
      }, [info, fwd, sd, eye, look, sfx]);
      save(name + sfx, c.url); console.log(name + sfx, 'draws', c.total, 'tris', c.tris, 'sign', c.sign);
    }
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
