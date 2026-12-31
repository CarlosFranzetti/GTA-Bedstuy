// ARCADE2: LOST QUARTER's four later machines on a hosted build. Canvas hidden, stepped by hand, software drawing. YouTube is not
// reachable from the build box: the player's request is caught and answered with a stand-in (and with a refusal, error 150).
//   scripts/swarm-render.sh node scripts/dev/arcade2-shoot.mjs <outDir> --dist <dist> [--sittings 10]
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
const port = Number(arg('port', 4627)), dist = resolve(arg('dist', 'dist')), sittings = Number(arg('sittings', 10));
const viteBin = require_.resolve('vite/package.json').replace('package.json', 'bin/vite.js');
const srv = spawn('node', [viteBin, 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const errors = [], youtube = [];
let refuse = false;
// cabinet places (layout.ts): x, z, yaw
const CAB = { phonyix: [-1.85, -4.36, 0.2], tadpole: [-5.86, -1.55, Math.PI / 2 - 0.08], terry: [-5.86, 0.15, Math.PI / 2 + 0.05], ld1: [-5.86, 1.85, Math.PI / 2 - 0.06], ld2: [-5.86, -3.2, Math.PI / 2 + 0.07] };
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (/youtube|ytimg|googlevideo/.test(u.hostname)) {
      youtube.push(u.href);
      const body = `<body style="margin:0;background:#101018;color:#9ab;font:20px sans-serif;display:grid;place-items:center;height:100vh;text-align:center">stand-in for YouTube's player<br>(blocked on this box)<br><small>${u.pathname}</small>` +
        (refuse ? `<script>addEventListener('message',(e)=>{ if (String(e.data).includes('onError')) e.source.postMessage(JSON.stringify({event:'onError',info:150}), e.origin); });</script>` : '') + '</body>';
      return r.fulfill({ status: 200, contentType: 'text/html', body });
    }
    return u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.protocol === 'data:' ? r.continue() : r.abort();
  });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' || /arcade/i.test(m.text())) console.log('console:', m.text().slice(0, 200)); });
  const cdp = await page.context().newCDPSession(page);
  const sounds = new Map();
  cdp.on('WebAudio.contextCreated', ({ context }) => sounds.set(context.contextId, context.contextState));
  cdp.on('WebAudio.contextChanged', ({ context }) => sounds.set(context.contextId, context.contextState));
  cdp.on('WebAudio.contextWillBeDestroyed', ({ contextId }) => sounds.delete(contextId));
  await cdp.send('WebAudio.enable'); await cdp.send('Performance.enable');
  await page.goto(`http://localhost:${port}/?perf=0&q=low&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(1500); await page.keyboard.press('Space'); await page.waitForTimeout(1200);
  await page.evaluate(() => window.__gtaDebug.stopLoop());
  const step = async (rounds, n = 6, wait = 60) => { for (let i = 0; i < rounds; i++) await page.evaluate(async ([n, wait]) => { window.__gtaDebug.step(n); window.__gtaDebug.interiors.update(0.1); /* the doors and the machines move with the frame loop, not with step */ await new Promise((r) => setTimeout(r, wait)); }, [n, wait]); };
  const press = async (key) => { await page.keyboard.down(key); await step(1); await page.keyboard.up(key); };
  await page.evaluate(() => { const d = window.__gtaDebug; d.setHour(21); d.teleport(-9.2, 138.2, -Math.PI / 2); }); await step(30, 10, 100);
  await page.evaluate(() => { window.__heard = []; for (const t of ['keydown', 'keyup']) window.addEventListener(t, (e) => window.__heard.push(`${t}:${e.code}:${e.repeat}`), true); });
  await step(4); await press('KeyF'); await step(25, 3, 250);
  const where = () => page.evaluate(() => { const d = window.__gtaDebug; return { inside: d.interiors.current, x: +d.player.body.pos.x.toFixed(1), z: +d.player.body.pos.z.toFixed(1), prompt: d.interiors.prompt(d.player.body.pos) }; });
  console.log('room', JSON.stringify(await where()));
  if ((await where()).inside !== 'arcade') throw new Error('not in the arcade');
  const isOpen = () => page.evaluate(() => document.body.classList.contains('arcade-open'));
  const sit = async (id) => {
    const [x, z, yaw] = CAB[id];
    await page.evaluate(([px, pz, h]) => window.__gtaDebug.teleport(px, pz, h), [3900 + x + 1.33 * Math.sin(yaw), 3000 + z + 1.33 * Math.cos(yaw), yaw + Math.PI]); await step(2);
    await press('KeyF');
    for (let i = 0; i < 40 && !(await isOpen()); i++) {
      await step(1, 6, 100);
      if (i === 15) { console.log(`\n${id}: no screen yet; keys heard`, await page.evaluate(() => JSON.stringify(window.__heard.slice(-6))), 'pressing again'); await press('KeyF'); }
    }
    if (!(await isOpen())) throw new Error(`no screen for ${id}: ${JSON.stringify(await page.evaluate(() => { const d = window.__gtaDebug; return { menu: d.menu.isOpen, panel: d.panels.top?.id ?? null, locked: d.interiors.locked, body: document.body.className, focus: document.activeElement?.tagName, prompt: d.interiors.prompt(d.player.body.pos), inside: d.interiors.current, cash: d.inventory.cash, items: d.inventory.items(), x: d.player.body.pos.x, z: d.player.body.pos.z }; }))}`);
    await page.waitForTimeout(900);
  };
  const walk = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(250); if (await isOpen()) throw new Error('Esc did not leave'); await step(2); };
  const room = async (name, cam, to) => {
    const r = await page.evaluate(([cam, to]) => {
      const d = window.__gtaDebug, v = (p) => [3900 + p[0], p[1], 3000 + p[2]]; d.player.object3D && (d.player.object3D.visible = false);
      d.setFreeCam(...v(cam), ...v(to)); d.renderOnce(); const s = d.renderOnce();
      const url = d.renderer.domElement.toDataURL('image/jpeg', 0.9); d.clearFreeCam(); d.player.object3D && (d.player.object3D.visible = true);
      return { url, draws: s?.total, tris: s?.triangles };
    }, [cam, to]);
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(name, 'draws', r.draws, 'tris', r.tris);
  };
  const shot = (name) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88 });
  const metrics = async () => { await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])); return { documents: m.Documents, nodes: m.Nodes, listeners: m.JSEventListeners, frames: page.frames().length, running: [...sounds.values()].filter((s) => s === 'running').length, contexts: sounds.size }; };

  if (a.includes('--probe')) {
    const state = (tag) => page.evaluate((tag) => { const i = window.__gtaDebug.input; return `${tag} gate=${i.gateClosed} held=[${[...i.rawDown]}] ignored=[${[...i.suppressed]}]`; }, tag);
    for (const id of ['ld1', 'terry']) { await sit(id); console.log(await state(`${id} open`)); await walk(); console.log(await state(`${id} left`)); await sit('tadpole'); await walk(); }
  }
  await room('cab-wall', [-1.6, 1.85, -0.4], [-6, 1.05, -0.7]);
  await room('cab-wide', [1.8, 2.2, 2.4], [-4.2, 0.9, -2.2]);
  await room('cab-south', [-3.3, 1.6, 0.0], [-6, 1.15, 1.2]);
  await room('cab-north', [-3.3, 1.6, -1.8], [-6, 1.15, -2.8]);
  console.log('youtube requests before any disc is touched', youtube.length);

  await sit('tadpole'); await shot('game-tadpole-title'); await page.keyboard.press('Space'); await page.waitForTimeout(1500); await shot('game-tadpole');
  await page.keyboard.press('ArrowUp'); await page.waitForTimeout(300); await walk();
  await sit('tadpole'); await shot('game-tadpole-again'); await walk();
  await sit('terry'); await shot('game-terry-title'); await page.keyboard.press('Space'); await page.waitForTimeout(2200); await shot('game-terry'); await walk();
  await sit('terry'); await shot('game-terry-again'); await walk();
  await sit('phonyix'); await page.keyboard.press('Space'); await page.waitForTimeout(400); await step(2); await shot('game-phonyix'); await walk();
  await sit('phonyix'); await shot('game-phonyix-again'); await walk();
  await sit('ld1'); await page.waitForTimeout(600); await shot('game-ld1');
  console.log('player frame', await page.evaluate(() => { const f = document.querySelector('#arcade-screen iframe'); const r = f.getBoundingClientRect(); return { src: f.src, allow: f.allow, referrer: f.referrerPolicy, w: Math.round(r.width), h: Math.round(r.height) }; }));
  // a click into the player takes the keys away; they come back by themselves
  await page.mouse.click(480, 270); await page.waitForTimeout(2500); await walk();
  console.log('frames after leaving the disc', page.frames().length);
  refuse = true; await sit('ld2'); await page.waitForTimeout(1500); await shot('game-ld2-refused');
  console.log('refused:', await page.evaluate(() => ({ iframes: document.querySelectorAll('#arcade-screen iframe').length, text: document.querySelector('#arcade-screen .order')?.textContent })));
  await walk(); refuse = false;
  console.log('youtube requests', JSON.stringify(youtube));

  const before = await metrics();
  for (let i = 0; i < sittings; i++) for (const id of ['tadpole', 'terry', 'ld1']) {
    process.stdout.write(`${i}:${id} `); await sit(id); if (id !== 'ld1') { await page.keyboard.press('Space'); await page.waitForTimeout(250); } await walk();
  }
  await page.waitForTimeout(1500);
  console.log('before', JSON.stringify(before)); console.log(`after ${sittings} sittings at each`, JSON.stringify(await metrics()));
} finally {
  console.log('page errors', errors.length, JSON.stringify(errors.slice(0, 4)));
  await browser.close(); srv.kill();
}
