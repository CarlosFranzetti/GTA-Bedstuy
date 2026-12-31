// ARCADE4: LOST QUARTER's crooked front (day, night), the wider room from the door and from above, the four laserdiscs (YouTube is
// blocked on this box: the request is caught and answered with a stand-in) and Lil Dee. Canvas hidden, stepped by hand, software
// drawing. Draws and triangles are reported, never frames per second.
//   first: node scripts/dev/arcade3-build.mjs <dist>
//   scripts/swarm-render.sh node scripts/dev/arcade4-shoot.mjs <outDir> --dist <dist> [--q low|medium] [--only out,in,disc,dude]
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
const port = Number(arg('port', 4641)), q = arg('q', 'low'), dist = resolve(arg('dist', 'dist')), only = arg('only', 'out,in,disc,dude').split(',');
const viteBin = require_.resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, 'preview', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], youtube = [];
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (/youtube|ytimg|googlevideo/.test(u.hostname)) {
      youtube.push(u.href);
      return r.fulfill({ status: 200, contentType: 'text/html', body: `<body style="margin:0;background:#101018;color:#9ab;font:20px sans-serif;display:grid;place-items:center;height:100vh;text-align:center">stand-in for YouTube's player<br>(blocked on this box)<br><small>${u.pathname}</small></body>` });
    }
    return u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.protocol === 'data:' ? r.continue() : r.abort();
  });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' || /arcade/i.test(m.text())) console.log('console:', m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500); await page.keyboard.press('Space'); await page.waitForTimeout(1200);
  await page.evaluate(() => window.__gtaDebug.stopLoop());
  const step = async (rounds, n = 6, wait = 60) => { for (let i = 0; i < rounds; i++) await page.evaluate(async ([n, wait]) => { const d = window.__gtaDebug; for (let k = 0; k < n; k++) { d.step(1); d.interiors.update(1 / 60); } await new Promise((r) => setTimeout(r, wait)); }, [n, wait]); };
  const shot = async (name, cam, to, hidePlayer = true) => {
    const r = await page.evaluate(([cam, to, hide]) => {
      const d = window.__gtaDebug; if (d.player?.object3D) d.player.object3D.visible = !hide;
      if (cam) d.setFreeCam(cam[0], cam[1], cam[2], to[0], to[1], to[2]); else d.clearFreeCam();
      d.renderOnce(); const s = d.renderOnce();
      return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), draws: s?.total, tris: s?.triangles };
    }, [cam, to, hidePlayer]);
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(name, 'draws', r.draws, 'tris', r.tris);
  };
  const press = async (key) => { await page.keyboard.down(key); await step(1); await page.keyboard.up(key); };
  const caption = () => page.evaluate(() => (document.body.innerText.match(/(Lil Dee|Attendant)[^\n]*/) || [''])[0]);
  const hour = (h) => page.evaluate((h) => window.__gtaDebug.setHour(h), h);
  await hour(14); await page.evaluate(() => window.__gtaDebug.teleport(-7.5, 141, 0)); await step(40, 15, 120);
  if (only.includes('out')) {
    for (const [tag, h] of [['day', 14], ['night', 21.5]]) {
      await hour(h); await step(6, 4);
      await shot(`front-${tag}`, [-4.6, 1.9, 138.3], [-10.7, 2.2, 138.2]);
      await shot(`block-${tag}`, [-5.2, 2.6, 146], [-10.6, 2.7, 137.5]);
    }
    await shot('front-near', [-8.2, 2.2, 137.2], [-10.7, 2.2, 139.6]);
  }
  if (only.some((o) => o !== 'out')) {
    await hour(21);
    await page.evaluate(() => window.__gtaDebug.teleport(-9.2, 138.2, -Math.PI / 2)); await step(4);
    await press('KeyF');
    await step(30, 3, 250);
    const r = (x, y, z) => [3900 + x, y, 3000 + z];
    if (only.includes('in')) {
      await shot('in-door', null, null, false);
      await shot('in-wide', r(4.6, 2.6, 4.2), r(-2.5, 0.6, -1.0));
      await shot('in-back', r(-0.4, 2.5, 3.6), r(0.3, 0.8, -4));
      await shot('in-west', r(0.6, 2.4, -1.6), r(-6, 0.7, 1.2));
      await shot('in-east', r(0.5, 2.2, 0.8), r(6.5, 0.8, -2.6));
      await shot('in-plan', r(0, 11.6, 0.05), r(0, 0, 0));
    }
    if (only.includes('disc')) {
      console.log('youtube requests before any disc is touched', youtube.length);
      // each disc's own play spot, as the room has it
      for (const id of ['ld1', 'ld2', 'ld3', 'ld4']) {
        const at = await page.evaluate((id) => {
          const d = window.__gtaDebug; let room = null; d.scene.traverse((o) => { if (o.name === 'arcade') room = o; });
          return { ld1: [-7.86, -3.13, Math.PI / 2 + 0.05], ld2: [7.08, -3.86, -Math.PI / 4], ld3: [-7.8, -2.38, Math.PI / 2 - 0.07], ld4: [-1.75, 0.75, -Math.PI / 2 - 0.05] }[id];
        }, id);
        const [x, z, yaw] = at, far = Math.abs(Math.sin(2 * yaw)) > 0.3 ? 1.43 : 1.33;
        await page.evaluate(([px, pz, h]) => window.__gtaDebug.teleport(px, pz, h), [3900 + x + far * Math.sin(yaw), 3000 + z + far * Math.cos(yaw), yaw + Math.PI]); await step(3);
        console.log(id, 'prompt', await page.evaluate(() => window.__gtaDebug.interiors.prompt(window.__gtaDebug.player.body.pos)));
        await press('KeyF'); await step(4, 6, 200); await page.waitForTimeout(900);
        console.log(id, JSON.stringify(await page.evaluate(() => { const f = document.querySelector('#arcade-screen iframe'); return { src: f?.src?.slice(0, 80), line: document.querySelector('#arcade-screen > div')?.textContent }; })));
        await page.screenshot({ path: `${out}/disc-${id}.jpg`, type: 'jpeg', quality: 85 });
        await page.keyboard.press('Escape'); await page.waitForTimeout(300); await step(3);
      }
      console.log('youtube requests', youtube.length, JSON.stringify(youtube.map((u) => u.split('?')[0])));
    }
    if (only.includes('dude')) {
      await page.evaluate(() => window.__gtaDebug.teleport(3900 + 1.8, 3000 + 0.2, 0)); await step(8, 6);
      let said = '';
      for (let i = 0; i < 60 && !said.startsWith('Lil Dee'); i++) { await step(1, 12); said = await caption(); if (i === 20) await shot('dude-walking', r(3.6, 2.2, 3.6), r(2.6, 0.8, -0.4), false); }
      console.log('said', said);
      await shot('dude-talking', r(0.2, 1.9, 3.2), r(2.4, 0.9, -0.2), false);
    }
  }
} finally {
  console.log('page errors', errors.length, JSON.stringify(errors.slice(0, 4)));
  await browser.close(); srv.kill();
}
