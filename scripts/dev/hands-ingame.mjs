// HANDS2: McBibbims holding his flyer and the player aiming a pistol, in the built game (hosted); `--player` takes the second (one page each: memory). Software drawing: never read frames per second.
//   VITE_HOSTED=1 npx vite build --outDir <dist> && scripts/swarm-render.sh node scripts/dev/hands-ingame.mjs <outDir> --dist <dist> [--port 4751]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4751));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--outDir', arg('dist', 'dist'), '--port', String(port), '--strictPort'], { stdio: 'ignore', env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; const say = (k, v) => console.log(k, JSON.stringify(v));
try {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=low&map=real&rocket=1`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.keyboard.press('Backspace'); await page.waitForTimeout(800);
  await page.evaluate(() => {
    const d = window.__gtaDebug; d.stopLoop(); d.setHour(22.3);
    window.__step = async (n) => { for (let i = 0; i < n; i += 30) { d.step(Math.min(30, n - i)); window.__gtaRocketDress?.(1.5); await new Promise((r) => setTimeout(r, 0)); } };
  });
  const run = (n) => page.evaluate((n) => window.__step(n), n);
  const go = async (x, z, fx, fz) => {
    await page.evaluate(async ([x, z, fx, fz]) => { const d = window.__gtaDebug; d.teleport(x, z, Math.atan2(fx - x, -(fz - z))); const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(x, z, 2); await rw?.landmarks?.settle(x, z, 2); d.settle(30); }, [x, z, fx, fz]);
    await run(60); await page.evaluate(() => window.__gtaDebug.settle(30));
  };
  const shot = async (name, free, hidePlayer) => {
    const r = await page.evaluate(([free, hide]) => { const d = window.__gtaDebug; if (hide) d.player.object3D.visible = false; d.setFreeCam(...free); d.renderOnce(); const t = d.renderOnce(); const url = d.renderer.domElement.toDataURL('image/jpeg', 0.92); d.player.object3D.visible = true; d.clearFreeCam(); return { url, total: t.total, tris: t.triangles }; }, [free, hidePlayer]);
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); say(name, { draws: r.total, tris: r.tris });
  };
  if (!a.includes('--player')) {
  for (let i = 0; i < 100 && !(await page.evaluate(() => !!window.__gtaDebug.traffic.npc?.cameo)); i++) { await run(30); await page.waitForTimeout(200); }
  const door = await page.evaluate(() => window.__gtaDebug.traffic.npc.cameo.o.record);
  const side = { x: -door.outZ, z: door.outX };
  await go(door.x + door.outX * 1.4 + side.x * 20, door.z + door.outZ * 1.4 + side.z * 20, door.x, door.z);
  for (let i = 0; i < 60 && !(await page.evaluate(() => !!window.__gtaDebug.traffic.npc.cameo.ped)); i++) { await run(30); await page.waitForTimeout(300); }
  await run(120);
  const him = await page.evaluate(() => { const p = window.__gtaDebug.traffic.npc.cameo.ped; return { x: p.body.pos.x, z: p.body.pos.z, y: p.object3D.position.y, h: p.body.heading, pose: p.object3D.userData.hands?.pose, rocket: p.object3D.userData.rocket, offer: p.npcOffer }; });
  say('mcbibbims', him);
  const f = { x: Math.sin(him.h), z: -Math.cos(him.h) }, r = { x: Math.cos(him.h), z: Math.sin(him.h) };
  await shot('mcbibbims-flyer', [him.x + f.x * 1.9 + r.x * 0.5, him.y + 1.55, him.z + f.z * 1.9 + r.z * 0.5, him.x, him.y + 1.15, him.z], true);
  await shot('mcbibbims-flyer-close', [him.x + f.x * 0.95 + r.x * 0.35, him.y + 1.45, him.z + f.z * 0.95 + r.z * 0.35, him.x + r.x * 0.05, him.y + 1.2, him.z + r.z * 0.05], true);
  } else {
  // the player, a pistol, the action key held (aims and fires)
  await page.evaluate(() => { const d = window.__gtaDebug; const h = d.combat.hands; h.add('pistol'); h.current = 'pistol'; d.setHour(15); });
  await run(30);
  await page.keyboard.down('KeyG'); await run(45);
  const me = await page.evaluate(() => { const d = window.__gtaDebug, o = d.player.object3D; let who = null; o.traverse((x) => { who ??= x.userData.rocket ?? null; }); const g = o.getObjectByName('human'); return { x: o.position.x, y: o.position.y, z: o.position.z, h: d.player.body.heading, who, pose: (g ?? o).userData.hands?.pose }; });
  say('player', me);
  const mf = { x: Math.sin(me.h), z: -Math.cos(me.h) }, mr = { x: Math.cos(me.h), z: Math.sin(me.h) };
  if (!a.includes('--close')) await shot('player-aim-side', [me.x + mr.x * 2.0 + mf.x * 0.3, me.y + 1.5, me.z + mr.z * 2.0 + mf.z * 0.3, me.x + mf.x * 0.3, me.y + 1.25, me.z + mf.z * 0.3]);
  await shot('player-aim-close', [me.x + mr.x * 0.8 + mf.x * 0.55, me.y + 1.55, me.z + mr.z * 0.8 + mf.z * 0.55, me.x + mf.x * 0.5, me.y + 1.38, me.z + mf.z * 0.5]);
  await page.keyboard.up('KeyG');
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 600)); }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : 0);
