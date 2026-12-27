// CROWD: the regulars and COYOTTO as the game places them, on the real map. Canvas hidden, stepped by hand, software drawing.
//   scripts/swarm-render.sh node scripts/dev/crowd-shoot.mjs <outDir> [--q low] [--port 4593] [--only bar,regulars,day]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
if (existsSync('/tmp/claude-0/s/790617274491/scratchpad/release-lock')) { console.log('release-lock: holding'); process.exit(75); }
const port = Number(arg('port', 4593)), q = arg('q', 'low'), only = arg('only', 'bar,regulars,day').split(',');
const viteBin = createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1', VITE_CROWD: a.includes('--off') ? '' : '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); });

  // stand the player at a place at an hour, let the streets load and the people settle
  const go = async (hour, at, look, day = 4) => page.evaluate(async ({ hour, at, look, day }) => {
    const d = window.__gtaDebug;
    d.setHour(hour); d.teleport(at[0], at[1], 0);
    const c = () => d.traffic.npc?.crowd;
    for (let i = 0; i < 60 && !c(); i++) { d.step(15); await new Promise((r) => setTimeout(r, 250)); }
    if (!c()) return { none: true };
    c().day = day;
    // the game sends its own count of days (0 Monday): the pictures ask for a Friday
    if (!c().pinned) { const k = c(), u = k.update.bind(k); k.update = (dt, st) => u(dt, { ...st, day: k.pinned }); }
    c().pinned = day;
    const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(look[0], look[1], 2); await rw?.landmarks?.settle(look[0], look[1], 2);
    for (let i = 0; i < 50; i++) { d.step(20); await new Promise((r) => setTimeout(r, 120)); }
    const t = c();
    return { front: t.front ? { x: +t.front.group.position.x.toFixed(2), z: t.front.group.position.z, tris: t.front.triangles } : null, want: t.wanted(), peds: d.traffic.peds.length, limit: d.traffic.pedTarget,
      actors: [...t.actors.values()].map((x) => [x.key, x.state, +x.ped.body.pos.x.toFixed(1), +x.ped.body.pos.z.toFixed(1), x.ped.object3D.userData.rocket ?? x.ped.object3D.userData.pedVariant]) };
  }, { hour, at, look, day });
  const shot = async (name, cam, to) => {
    const r = await page.evaluate(async ([cam, to]) => {
      const d = window.__gtaDebug; d.player.object3D.visible = false;
      d.setFreeCam(cam[0], cam[1], cam[2], to[0], to[1], to[2]);
      for (let i = 0; i < 8; i++) { d.step(3); d.renderOnce(); await new Promise((r) => setTimeout(r, 200)); }
      const s = d.renderOnce();
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: s.total, tris: s.triangles };
    }, [cam, to]);
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(name, 'draws', r.total, 'tris', r.tris);
  };

  // CROWD2: the same two views at the bar with the switch on or off (--off), for draws and triangles
  if (only.includes('measure')) {
    await page.evaluate(async () => {
      const d = window.__gtaDebug; d.setHour(12); d.teleport(-9, 260, 0); for (let i = 0; i < 20; i++) { d.step(15); await new Promise((r) => setTimeout(r, 200)); }
      d.setHour(22); d.teleport(-9, 158, 0); const rw = window.__gtaRealWorld?.(); await rw?.streamer?.settle(11, 147, 2); await rw?.landmarks?.settle(11, 147, 2);
      for (let i = 0; i < 90; i++) { d.step(20); await new Promise((r) => setTimeout(r, 150)); }
      const c = d.traffic.npc?.crowd; if (c) { const u = c.update.bind(c); c.update = (dt, st) => u(dt, { ...st, day: 4 }); } for (let i = 0; i < 30; i++) { d.step(20); await new Promise((r) => setTimeout(r, 150)); }
    });
    await shot('measure-street', [-3.5, 3.0, 147], [11, 1.8, 147]);
    await shot('measure-close', [4.6, 1.9, 141.7], [10.4, 1.35, 147.3]);
    console.log('out', JSON.stringify(await page.evaluate(() => { const d = window.__gtaDebug, c = d.traffic.npc?.crowd; return { crowd: c ? [...c.actors.values()].filter((x) => x.role === 'bar' || x.role === 'door').length : 0, peds: d.traffic.peds.length }; })));
  }
  // CROWD2: everybody of the bar and Miss Verna in a row on the east pavement at noon, eight to a picture
  if (only.includes('lineup')) {
    await go(12, [-6, 138], [9, 138]);
    console.log('line', JSON.stringify(await page.evaluate(async () => {
      const d = window.__gtaDebug, c = d.traffic.npc.crowd, m = await import('/src/game/npc/crowd/crowdData.ts');
      c.day = 4; c.hour = 12;
      const verna = m.REGULARS.find((r) => r.key === 'verna').who, who = [...m.CROWD, m.DOORMAN, verna], out = [];
      for (let i = 0; i < who.length; i++) {
        const w = who[i], z = 134 + (i % 8) * 0.8, at = { x: 8.8, z };
        for (let k = 0; k < 200 && !c.bodyFor(w, !!w.dress, 0.02); k++) { d.step(2); await new Promise((r) => setTimeout(r, 250)); }
        const n = c.spawn(`line-${i}`, 'day', w, at, at, -Math.PI / 2);
        out.push([w.id, n.ped.object3D.userData.rocket ?? 'ours']);
        if (i === 7) { window.__line2 = who.slice(8); break; }
      }
      return out;
    })));
    const row = async (name) => shot(name, [4.9, 1.3, 136.8], [8.8, 0.92, 136.8]);
    await page.evaluate(() => { for (let i = 0; i < 10; i++) window.__gtaDebug.step(10); });
    await row('lineup-a');
    console.log('line2', JSON.stringify(await page.evaluate(async () => {
      const d = window.__gtaDebug, c = d.traffic.npc.crowd, out = [];
      for (const a of [...c.actors.values()]) if (a.key.startsWith('line-')) c.remove(a);
      const who = window.__line2;
      for (let i = 0; i < who.length; i++) {
        const w = who[i], at = { x: 8.8, z: 134 + i * 0.8 };
        for (let k = 0; k < 200 && !c.bodyFor(w, !!w.dress, 0.02); k++) { d.step(2); await new Promise((r) => setTimeout(r, 250)); }
        const n = c.spawn(`line-${8 + i}`, 'day', w, at, at, -Math.PI / 2);
        out.push([w.id, n.ped.object3D.userData.rocket ?? 'ours']);
      }
      for (let i = 0; i < 10; i++) d.step(10);
      return out;
    })));
    await row('lineup-b');
  }
  if (only.includes('probe')) {      // pictures of Throop's east side, to choose a front
    for (const z of [42, 90, 128, 146, 175, 215]) { await go(13, [-12, z], [11, z]); await shot(`probe-${z}`, [-7, 3.2, z], [11, 2.6, z]); }
  }
  if (only.includes('bar')) {
    await go(12, [-9, 260], [11, 147]);
    console.log('bar', JSON.stringify(await go(22, [-9, 158], [11, 147])));
    await shot('coyotto-street', [-3.5, 3.0, 147], [11, 1.8, 147]);
    await shot('coyotto-close', [4.6, 1.9, 141.7], [10.4, 1.35, 147.3]);
    await shot('coyotto-front', [5.4, 2.0, 147], [11, 1.9, 147]);
    await shot('coyotto-crowd', [7.2, 1.75, 154.5], [10, 1.2, 144.5]);
    const c = await page.evaluate(() => { const x = [...window.__gtaDebug.traffic.npc.crowd.actors.values()].find((a) => a.role === 'bar' && a.partner); return x ? [(x.ped.body.pos.x + x.partner.ped.body.pos.x) / 2, (x.ped.body.pos.z + x.partner.ped.body.pos.z) / 2] : null; });
    if (c) await shot('hands', [c[0] - 2.3, 1.35, c[1] + 0.1], [c[0], 0.95, c[1]]);
    const d2 = await page.evaluate(() => { const c = window.__gtaDebug.traffic.npc.crowd, x = c.dancers ?? []; return x.length === 2 ? [(x[0].ped.body.pos.x + x[1].ped.body.pos.x) / 2, (x[0].ped.body.pos.z + x[1].ped.body.pos.z) / 2] : null; });
    console.log('dancers', JSON.stringify(d2));
    if (d2) { await shot('dance-a', [d2[0] - 3.2, 1.5, d2[1] + 1.2], [d2[0], 1.05, d2[1]]); await page.evaluate(() => { for (let i = 0; i < 7; i++) window.__gtaDebug.step(1); }); await shot('dance-b', [d2[0] - 3.2, 1.5, d2[1] + 1.2], [d2[0], 1.05, d2[1]]); }
    console.log('frontcost', JSON.stringify(await page.evaluate(() => { const d = window.__gtaDebug, f = d.traffic.npc.crowd.front; if (!f) return null; const a = d.renderOnce(); f.group.visible = false; const b = d.renderOnce(); f.group.visible = true; return { draws: a.total - b.total, tris: a.triangles - b.triangles }; })));
  }
  if (only.includes('regulars')) {
    await go(3.5, [180, -84], [58, -92]);
    console.log('dell', JSON.stringify(await go(9, [120, -84], [58, -92])));
    await go(9, [80, -84], [58, -92]);
    await shot('dell', [55.6, 1.6, -88.6], [58, 0.85, -92.3]);
    // the real keys: stand by Dell, talk, press 2
    const before = await page.evaluate(() => { const d = window.__gtaDebug, c = d.traffic.npc.crowd, x = c.actors.get('dell'); if (!x) return null; d.inventory.add(50); c.talk({ x: x.ped.body.pos.x, z: x.ped.body.pos.z + 1.3 }, 0); return { cash: d.inventory.cash, panel: !!document.querySelector('.crowd-give') }; });
    await page.keyboard.press('Digit2');
    console.log('give', JSON.stringify(before), JSON.stringify(await page.evaluate(() => ({ cash: window.__gtaDebug.inventory.cash, panel: !!document.querySelector('.crowd-give'), gave: window.__gtaDebug.traffic.npc.crowd.gifts('dell') }))));
    await shot('rico', [19.5, 1.7, -71.4], [16.8, 1.1, -75]);
    console.log('abernathy', JSON.stringify(await go(18, [-2, 74], [10, 62])));
    await shot('abernathy', [6.3, 1.5, 59.6], [10, 0.8, 62.2]);
    await go(8, [-200, -500], [-500, -506]); await go(8, [-420, -500], [-500, -506]);
    console.log('june', JSON.stringify(await go(8, [-470, -500], [-500, -506])));
    await shot('june', [-496.8, 1.65, -510.5], [-500, 1.0, -506]);
    console.log('verna', JSON.stringify(await go(12, [132, -84], [147, -92])));
    await shot('verna', [145, 1.6, -88.4], [147, 1.0, -92.3]);
    await shot('verna-near', [146.6, 1.55, -90.4], [147, 1.2, -92.2]);
  }
  if (only.includes('day')) {
    console.log('day', JSON.stringify(await go(14, [-6, 56], [9, 60])));
    const p = await page.evaluate(() => { const x = window.__gtaDebug.traffic.npc.crowd.actors.get('day-dez'); return x ? [x.ped.body.pos.x, x.ped.body.pos.z, x.ped.body.heading] : null; });
    if (p) { const f = [Math.sin(p[2]), -Math.cos(p[2])]; await shot('couple', [p[0] - 1.2 + f[0] * 3.4, 1.5, p[1] + f[1] * 3.4], [p[0] - 0.35, 0.95, p[1]]); }
    else console.log('no couple');
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 600)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
