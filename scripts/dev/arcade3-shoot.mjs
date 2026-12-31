// ARCADE3: LOST QUARTER's front (day, night, shut), the room, and Lil Dee, on a hosted build. Canvas hidden, stepped by hand,
// software drawing. Draws and triangles are reported, never frames per second.
//   first: node scripts/dev/arcade3-build.mjs <dist>
//   scripts/swarm-render.sh node scripts/dev/arcade3-shoot.mjs <outDir> --dist <dist> [--q low] [--only out,in,dude]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require_ = createRequire(import.meta.url);
const { chromium } = require_('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4611)), q = arg('q', 'low'), dist = resolve(arg('dist', 'dist')), only = arg('only', 'out,in,dude').split(',');
const viteBin = require_.resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, 'preview', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
const ORIGIN = [3900, 3000];
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' || /arcade/i.test(m.text())) console.log('console:', m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500); await page.keyboard.press('Space'); await page.waitForTimeout(1200);
  await page.evaluate(() => window.__gtaDebug.stopLoop());
  const step = async (rounds, n = 6, wait = 60) => { for (let i = 0; i < rounds; i++) await page.evaluate(async ([n, wait]) => { const d = window.__gtaDebug; for (let k = 0; k < n; k++) { d.step(1); d.interiors.update(1 / 60); } await new Promise((r) => setTimeout(r, wait)); }, [n, wait]); };
  const shot = async (name, cam, to, hidePlayer = false) => {
    const r = await page.evaluate(([cam, to, hide]) => {
      const d = window.__gtaDebug; if (d.player?.object3D) d.player.object3D.visible = !hide;
      if (cam) d.setFreeCam(cam[0], cam[1], cam[2], to[0], to[1], to[2]); else d.clearFreeCam();
      d.renderOnce(); const s = d.renderOnce();
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), draws: s?.total, tris: s?.triangles };
    }, [cam, to, hidePlayer]);
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(name, 'draws', r.draws, 'tris', r.tris);
  };
  /** the frame with the page's own captions over it: the picture goes under the DOM, the canvas stays hidden */
  const captioned = async (name) => {
    await page.evaluate(async () => {
      const d = window.__gtaDebug; if (d.player?.object3D) d.player.object3D.visible = true; d.clearFreeCam(); d.renderOnce(); d.renderOnce();
      let img = document.getElementById('a3-frame'); if (!img) { img = document.createElement('img'); img.id = 'a3-frame'; img.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:0'; document.body.prepend(img); }
      img.src = d.renderer.domElement.toDataURL('image/jpeg', 0.9); img.style.display = 'block'; await img.decode();
    });
    await page.waitForTimeout(900);
    // software drawing is slow: the toast (the same one the game shows) may have timed out while the frame was made
    await page.evaluate(() => { const t = document.querySelector('.hud-toast'); if (t?.textContent) { t.hidden = false; t.classList.remove('out'); } });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88 });
    await page.evaluate(() => { document.getElementById('a3-frame').style.display = 'none'; });
  };
  const caption = async () => page.evaluate(() => (document.body.innerText.match(/(Lil Dee|Attendant)[^\n]*/) || [''])[0]);

  const hour = (h) => page.evaluate((h) => window.__gtaDebug.setHour(h), h);
  await hour(14); await page.evaluate(() => window.__gtaDebug.teleport(-7.5, 141, 0)); await step(40, 15, 120);
  if (only.includes('out')) {
    for (const [tag, h] of [['day', 14], ['night', 21.5], ['shut', 8]]) {
      await hour(h); await step(6, 4);
      await shot(`front-${tag}`, [-4.6, 1.9, 139.4], [-10.7, 1.9, 138.1], true);
      if (tag !== 'shut') await shot(`block-${tag}`, [-3.2, 2.6, 154], [-10.6, 2.4, 138], true);
      if (tag === 'night') await shot('front-near', [-7.6, 1.5, 135.8], [-10.7, 1.0, 138.6], true);
    }
    // what the front itself costs
    console.log('front', JSON.stringify(await page.evaluate(() => { let n = []; window.__gtaDebug.scene.traverse((o) => { if (o.name === 'arcade-front') n = o.children.map((c) => [c.visible, Math.round((c.geometry.index?.count ?? c.geometry.attributes.position.count) / 3)]); }); return n; })));
  }
  if (only.includes('in') || only.includes('dude')) {
    await hour(21);
    await page.evaluate(() => window.__gtaDebug.teleport(-9.2, 138.2, -Math.PI / 2)); await step(4);
    await page.keyboard.down('KeyF'); await step(1); await page.keyboard.up('KeyF');
    await step(20, 3, 250);
    const room = async () => page.evaluate(() => { let r = null; window.__gtaDebug.scene.traverse((o) => { if (o.name === 'arcade') r = o; }); if (!r) return null; return { kids: r.children.map((c) => [c.name || c.type, c.visible]), player: [window.__gtaDebug.player.body.pos.x - 3900, window.__gtaDebug.player.body.pos.z - 3000].map((v) => +v.toFixed(2)) }; });
    console.log('room', JSON.stringify(await room()));
    const r = (x, y, z) => [ORIGIN[0] + x, y, ORIGIN[1] + z];
    const inShots = async () => {
      await shot('in-door', null, null);
      await shot('in-wide', r(4.6, 2.3, 3.9), r(-1.5, 0.9, -1.5), true);
      await shot('in-booth', r(-2.2, 1.8, 0.2), r(-4.8, 1.3, 3.6), true);
      await shot('in-south', r(1.8, 2.0, -0.2), r(-1.2, 1.1, 4.4), true);
      await shot('in-claw', r(1.6, 1.9, -0.2), r(6, 1.2, -1.9), true);
      await shot('in-ash', r(-3.2, 1.75, 0.6), r(-5.6, 1.35, 2.0), true);
      await page.evaluate(() => window.__gtaDebug.clearFreeCam());
    };
    if (only.includes('in')) {
      await inShots();
      // what the new things cost, seen from the same two places with and without them
      for (const [tag, cam, to] of [['door', r(3.9, 1.95, 4.2), r(1.5, 1.1, -2)], ['machine', r(1.1, 1.95, 0), r(1.1, 1.1, -4.3)], ['booth', r(2, 2.2, -1), r(-4, 1, 3)]]) {
        const m = await page.evaluate(([cam, to]) => {
          const d = window.__gtaDebug; d.setFreeCam(cam[0], cam[1], cam[2], to[0], to[1], to[2]);
          let room = null; d.scene.traverse((o) => { if (o.name === 'arcade') room = o; });
          const mine = room.children.filter((c) => c.name === 'arcade-dressing' || c.name === 'human');
          d.renderOnce(); const w = d.renderOnce(); for (const c of mine) c.visible = false; d.renderOnce(); const wo = d.renderOnce(); for (const c of mine) c.visible = true;
          return { with: [w.total, w.triangles], without: [wo.total, wo.triangles], people: mine.length - 1 };
        }, [cam, to]);
        console.log('cost', tag, JSON.stringify(m));
      }
      await page.evaluate(() => window.__gtaDebug.clearFreeCam());
    }
    if (only.includes('dude')) {
      // stand about in the middle of the floor
      await page.evaluate(() => window.__gtaDebug.teleport(3900 + 0.6, 3000 + 0.2, 0)); await step(8, 6);
      let said = '';
      for (let i = 0; i < 60 && !said.startsWith('Lil Dee'); i++) { await step(1, 12); said = await caption(); if (i === 20) await shot('dude-walking', r(3.2, 2.0, 3.4), r(0.8, 0.9, 0)); }
      console.log('said', said);
      await captioned('dude-talking');
      await shot('dude-face', r(0.4, 1.7, 2.4), r(0.6, 1.0, 0));
      await page.keyboard.down('KeyF'); await step(1); await page.keyboard.up('KeyF'); await step(2, 3);
      console.log('answered', await caption());
      await captioned('dude-answer');
      await page.evaluate(() => window.__gtaDebug.clearFreeCam());
      // to a machine, a quarter in: he stops, and says nothing while it is played
      await page.evaluate(() => { const d = window.__gtaDebug; d.teleport(3900 + 1.15 - Math.sin(0.16) * 1.33, 3000 - 4.36 + Math.cos(0.16) * 1.33, 0); }); await step(2);
      await page.keyboard.down('KeyF'); await step(1); await page.keyboard.up('KeyF'); await step(4, 12, 400);
      const open = await page.evaluate(() => document.body.classList.contains('arcade-open'));
      await page.waitForTimeout(5000); await step(20, 30);
      console.log('game open', open, 'caption while open', JSON.stringify(await caption()));
      await page.screenshot({ path: `${out}/dude-playing.jpg`, type: 'jpeg', quality: 85 });
      await page.evaluate(() => window.dispatchEvent(new Event('arcade:close'))); await step(2, 3, 100);
      console.log('after', await caption());
      await captioned('dude-after');
    }
  }
} finally {
  console.log('page errors', errors.length, JSON.stringify(errors.slice(0, 4)));
  await browser.close(); srv.kill();
}
