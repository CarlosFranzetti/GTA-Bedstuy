// CUTPREP: proves the street trigger of the cutscene "Drop Off" in a hosted build: a new game, Monday noon, the player on Berserker's
// pavement; the game's own loop finds the moment; a picture of the film; Space skips it.
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir
//   scripts/swarm-render.sh node scripts/dev/cutprep-trigger.mjs <dist> <outDir> [--port 4688]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const req = createRequire(import.meta.url), { chromium } = req('playwright');
const [dist, out] = process.argv.slice(2).map((p) => resolve(p)), port = Number(process.argv.includes('--port') ? process.argv[process.argv.indexOf('--port') + 1] : 4688);
mkdirSync(out, { recursive: true });
const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const srv = spawn('node', [req.resolve('vite/package.json').replace('package.json', 'bin/vite.js'), 'preview', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
for (let i = 0; i < 160; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' ? r.continue() : r.abort(); });
  const errors = [], mp3 = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('response', (r) => { if (r.url().includes('scenes/dropoff')) mp3.push(`${r.status()} ${r.url().split('/').pop()}`); });
  await page.goto(`http://localhost:${port}/?perf=0&cutscene=1&q=low&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  // the opening of a new game is skipped, then the player is put on east Throop beside the cart's round
  const put = () => page.evaluate(() => { const d = window.__gtaDebug; if (d.cutscene.active && d.cutscene.id === 'opening') d.cutscene.abort(); d.tutorial?.cancel?.(); d.setHour(12); const f = d.traffic.npc?.friends, p = f?.berserker.ped;
    const b = d.player.body; if (!p) { b.pos.x = 9.3; b.pos.z = -8; } else if (!d.cutscene.active) { const z = p.body.pos.z - 9; if (Math.hypot(b.pos.x - 9.3, b.pos.z - z) > 6) { b.pos.x = 9.3; b.pos.z = z; } f.dropOff.nextTry = Math.min(f.dropOff.nextTry, 1); } b.vel.x = 0; b.vel.z = 0;
    return { active: d.cutscene.active ? d.cutscene.id : null, out: p ? f.berserker.doing : null, calm: f?.calm, tally: f?.dropOff.tally, state: f?.dropOff.state }; });
  const wait = async (want, secs) => { let r; for (let i = 0; i < secs; i++) { r = await put(); if (want(r)) return r; if (i % 20 === 0) console.log('  ', JSON.stringify(r)); await page.waitForTimeout(1000); } throw new Error('timed out ' + JSON.stringify(r)); };
  const began = await wait((r) => r.active && r.active !== 'opening', 600);
  console.log('TRIGGERED', JSON.stringify(began));
  // One picture, two seconds in, then the skip: stepping or playing the film for longer in one page ran this box out of memory.
  const r = await page.evaluate(async () => {
    const d = window.__gtaDebug, cs = d.cutscene; d.stopLoop();
    const breathe = () => Promise.race([new Promise((q) => requestAnimationFrame(q)), new Promise((q) => setTimeout(q, 250))]);
    while (cs.active && cs.time < 2) { d.step(3); d.peopleForge?.enable(true); d.peopleForge?.step(1.5); window.__gtaRocketDress?.(1.5); await breathe(); }
    const rw = window.__gtaRealWorld?.(), p = d.player.body.pos;
    try { rw?.streamer?.settle(p.x, p.z, 2); rw?.landmarks?.settle?.(p.x, p.z, 2); rw?.props?.settle?.(p.x, p.z); } catch { /* */ }
    for (let i = 0; i < 3; i++) { d.renderOnce(); await breathe(); }
    const info = d.renderOnce(), can = Object.assign(document.createElement('canvas'), { width: 960, height: 540 }), g = can.getContext('2d');
    g.drawImage(d.renderer.domElement, 0, 0, 960, 540); g.fillStyle = '#000'; g.fillRect(0, 0, 960, 65); g.fillRect(0, 475, 960, 65);
    return { url: can.toDataURL('image/jpeg', 0.9), t: cs.time, shot: cs.shot?.id, player: d.player.body.pos, tris: info?.triangles, draws: info?.total };
  });
  writeFileSync(`${out}/film-1.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); delete r.url; console.log('film-1', JSON.stringify(r));
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);
  console.log('AFTER SPACE', JSON.stringify(await page.evaluate(() => { const d = window.__gtaDebug; return { active: d.cutscene.active, player: d.player.body.pos, seen: localStorage.getItem('gta-bedstuy.cutscenes-seen.v1') }; })));
  console.log('mp3 responses', mp3.join(', ') || 'none');
  console.log('page errors', errors.length, errors.join(' | '));
} finally { await browser.close(); srv.kill(); }
