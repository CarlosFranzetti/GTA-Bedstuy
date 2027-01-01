// CUTDROP: films a cutscene of the game to a video file. The game runs headless with its canvas hidden and its clock stepped by hand;
// every picture is drawn by the game's own renderer, then the bars, the caption and the fade are laid over it as the game shows them,
// and the recorded lines are placed at the moments the scene says them. Rendering here is in software: this takes a long time.
//   scripts/swarm-render.sh node scripts/dev/scene-video.mjs <sceneId> <out.mp4> [--q low|medium] [--fps 24] [--size 1280x720] [--hour 15]
//        [--seg 9] [--frames <dir>] [--sheet <jpg>] [--every 1] [--only 0,3] [--join] [--port 4672]
// It works in parts of about --seg seconds (whole shots), each on a fresh page that plays the scene from its start without drawing up to
// the part: one page for the whole film runs this box out of memory. --every 12 draws one picture in twelve (a quick look at the staging);
// --only films just those parts; --join skips filming and joins what is in --frames. Voices only: the game has no street sound as a file.
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url), { chromium } = req('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), FFMPEG = existsSync('/usr/local/bin/ffmpeg') ? '/usr/local/bin/ffmpeg' : 'ffmpeg';
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; }, flag = (k) => a.includes('--' + k);
const id = a[0], out = resolve(a[1] ?? 'scene.mp4');
if (!id || id.startsWith('--')) { console.error('usage: scene-video.mjs <sceneId> <out.mp4>'); process.exit(2); }
const q = arg('q', 'low'), fps = Number(arg('fps', 24)), [W, H] = arg('size', '1280x720').split('x').map(Number), hour = Number(arg('hour', 15));
const segLen = Number(arg('seg', 9)), every = Number(arg('every', 1)), port = Number(arg('port', 4672));
const frames = resolve(arg('frames', out.replace(/\.mp4$/, '') + '-frames')); mkdirSync(frames, { recursive: true });
const only = arg('only', '') ? arg('only', '').split(',').map(Number) : null;
const STEP = 1 / 60, stepsAt = (k) => Math.round((k * 60) / fps); // picture k shows the game after this many steps of the scene
const name = (k) => join(frames, `f${String(k).padStart(5, '0')}.jpg`);

let srv = null;
const errors = [];
async function page0() {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  // files change under a dev server while this runs: its client must never reload the page
  await page.route('**/@vite/client', (r) => r.fulfill({ contentType: 'text/javascript', body: "export const createHotContext = () => ({ accept() {}, acceptExports() {}, dispose() {}, prune() {}, invalidate() {}, on() {}, off() {}, send() {}, data: {} }); export const updateStyle = (id, css) => { let s = document.querySelector(`style[data-vite-dev-id=\"${id}\"]`); if (!s) { s = document.createElement('style'); s.setAttribute('data-vite-dev-id', id); document.head.appendChild(s); } s.textContent = css; }; export const removeStyle = () => {}; export const injectQuery = (u) => u; export class ErrorOverlay {}" }));
  await page.goto(`http://localhost:${port}/?perf=0&cutscene=1&q=${q}&map=real`, { waitUntil: 'commit', timeout: 300_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  // The game's own loop stays on until the scene starts: stepped by hand with pauses between, while it still loads people and streets,
  // the page got slower with every call and grew by gigabytes (31 Dec, four times); running by itself it settles.
  await page.evaluate((hour) => { const d = window.__gtaDebug; d.cutscene.abort(); d.stopLoop(); d.setHour(hour); d.tutorial?.cancel?.(); }, hour);
  return { browser, page };
}
/** starts the scene (waiting for its actors' bodies), the clock at zero */
async function start(page) {
  for (let i = 0; i < 240; i++) {
    const r = await page.evaluate(async ({ id, hour }) => {
      const d = window.__gtaDebug;
      if (d.cutscene.active && d.cutscene.id === id) return { ok: true };
      d.cutscene.abort(); // the opening may start late on a new game
      d.setHour(hour);
      if (d.cutscene.play(id)) return { ok: true };
      // the game goes on by hand, an animation frame after every few steps and no sleeping (see SHOOT), and people's bodies are built as its own loop would
      for (let i = 0; i < 12; i++) { d.step(3); d.peopleForge?.enable(true); d.peopleForge?.step(3); window.__gtaRocketDress?.(1.5); await Promise.race([new Promise((q) => requestAnimationFrame(q)), new Promise((q) => setTimeout(q, 250))]); }
      const el = document.querySelector('.hud-splash');
      return { ok: false, title: !!el && getComputedStyle(el).display !== 'none', panel: d.panels?.top ?? null, paused: !!d.menu?.isOpen };
    }, { id, hour });
    if (r.ok) return;
    if (r.title) { await page.keyboard.press('Space'); await page.waitForTimeout(800); }
    if (i % 10 === 9) console.log('  waiting for the scene to start', JSON.stringify(r));
  }
  throw new Error(`scene ${id} did not start (unknown here, or its actors never loaded)`);
}
/** in the page: one picture of the scene as the game would show it */
const SHOOT = async ({ steps, draw, W, H, warm }) => {
  const d = window.__gtaDebug, cs = d.cutscene, rw = window.__gtaRealWorld?.();
  const S = (window.__film ??= { shot: null, n: 0, can: null });
  // The page must be given an animation frame between batches of steps: stepped back to back with none, each step gets slower
  // (0.03 s to 3 s within fifty calls, measured 31 Dec) and the page grows by gigabytes until it is killed.
  const breathe = () => Promise.race([new Promise((r) => requestAnimationFrame(r)), new Promise((r) => setTimeout(r, 250))]);
  for (let i = 0; i < steps; i++) { d.step(1); if (!cs.active) return { over: true }; }
  d.peopleForge?.enable(true); d.peopleForge?.step(1.5); window.__gtaRocketDress?.(1.5); // passers-by get their bodies as in the running game
  await breathe();
  if (!draw) return { over: false, t: cs.time, shot: cs.shot.id };
  if (cs.shot.id !== S.shot || warm) {
    // a cut to another place: the street there is built before anything is drawn, as a player's machine would have had it
    S.shot = cs.shot.id;
    const p = d.player.body.pos;
    try { rw?.streamer?.settle(p.x, p.z, 2); rw?.landmarks?.settle?.(p.x, p.z, 2); rw?.props?.settle?.(p.x, p.z); } catch { /* the grid map has none */ }
    for (let i = 0; i < 3; i++) { d.renderOnce(); await breathe(); }
  }
  const info = d.renderOnce(), gl = d.renderer.domElement;
  const can = (S.can ??= Object.assign(document.createElement('canvas'), { width: W, height: H })), g = can.getContext('2d');
  g.globalAlpha = 1; g.drawImage(gl, 0, 0, W, H);
  // the bars, the caption and the fade: the view's own numbers (cutscene.css)
  const fade = cs.fade;
  if (fade > 0) { g.globalAlpha = fade; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  g.fillStyle = '#000'; g.fillRect(0, 0, W, Math.round(H * 0.12)); g.fillRect(0, H - Math.round(H * 0.12), W, Math.round(H * 0.12));
  const cap = cs.caption;
  if (cap.line && fade < 1) {
    const el = document.querySelector('.cs-line'), fam = el ? getComputedStyle(el).fontFamily : 'system-ui, sans-serif';
    const px = Math.max(17, Math.min(30, (2.5 * Math.min(W, H)) / 100 + 5)), y = H - H * 0.145;
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,0.95)'; g.shadowBlur = 5; g.shadowOffsetY = 1.5; g.lineJoin = 'round';
    g.font = `600 ${px}px ${fam}`; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.strokeText(cap.line, W / 2, y - 6); g.fillStyle = '#fff'; g.fillText(cap.line, W / 2, y - 6);
    if (cap.who) { g.font = `600 ${px * 0.8}px ${fam}`; g.strokeText(cap.who, W / 2, y - 6 - px * 1.3); g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--c-gold').trim() || '#f2c230'; g.fillText(cap.who, W / 2, y - 6 - px * 1.3); }
    g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
  }
  const url = can.toDataURL('image/jpeg', 0.93);
  if (++S.n % 8 === 0) globalThis.gc?.();
  await breathe();
  return { over: false, url, t: cs.time, shot: cs.shot.id, tris: info?.triangles, draws: info?.total, said: cs.said };
};

let plan = [], total = 0, parts = [];
if (!flag('join')) {
  const viteBin = req.resolve('vite/package.json').replace('package.json', 'bin/vite.js');
  srv = spawn('node', [viteBin, '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
  for (let i = 0; i < 160; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
  let said = [], stats = [];
  try {
    let tries = 0;
    for (let part = 0; ; part++) {
      const { browser, page } = await page0();
      try {
        if (!plan.length) {
          // a scene that comes with other code (the friends') is there once that code has loaded
          for (let i = 0; i < 120 && !plan.length; i++) plan = await page.evaluate(async (id) => { const d = window.__gtaDebug, p = d.cutscene.plan(id); d.cutscene.abort(); if (!p.length) for (let i = 0; i < 8; i++) { d.step(3); await Promise.race([new Promise((r) => requestAnimationFrame(r)), new Promise((r) => setTimeout(r, 250))]); } return p; }, id);
          if (!plan.length) throw new Error(`no scene "${id}" on this map`);
          total = plan.reduce((s, x) => s + x.seconds, 0);
          // parts of whole shots, about segLen seconds each
          let t = 0, from = 0;
          for (const s of plan) { t += s.seconds; if (t - from >= segLen) { parts.push([from, t]); from = t; } }
          if (total - from > 0.01) parts.push([from, total]);
          writeFileSync(join(frames, 'plan.json'), JSON.stringify({ id, fps, plan, parts, total }, null, 1));
          console.log(`scene ${id}: ${plan.length} shots, ${total.toFixed(1)} s, ${Math.ceil(total * fps)} pictures, ${parts.length} parts`);
        }
        if (part >= parts.length) { await browser.close(); break; }
        if (only && !only.includes(part)) { await browser.close(); continue; }
        const [t0, t1] = parts[part], kA = Math.ceil(t0 * fps - 1e-6), k1 = Math.min(Math.ceil(total * fps), Math.ceil(t1 * fps - 1e-6));
        // a part begun before (its page died) goes on from its first missing picture
        let k0 = kA; while (every === 1 && k0 < k1 && existsSync(name(k0))) k0++;
        if (k0 >= k1) { await browser.close(); tries = 0; continue; }
        await start(page);
        const began = Date.now();
        if (flag('verbose')) console.log(`part ${part}: scene started`);
        let done = 0;
        // up to the part without drawing, a second of the scene at a time
        for (let s = 0; s < stepsAt(k0); ) { const n = Math.min(6, stepsAt(k0) - s); await page.evaluate(SHOOT, { steps: n, draw: false, W, H }); s += n; }
        for (let k = k0; k < k1; k++) {
          const steps = k === 0 ? 0 : stepsAt(k) - stepsAt(k - 1), draw = (k - k0) % every === 0;
          const r = await page.evaluate(SHOOT, { steps: k === k0 && k0 > 0 ? 0 : steps, draw, W, H, warm: k === k0 });
          if (flag('verbose') && k - k0 < 40) console.log(`  picture ${k} steps ${steps} draw ${draw} at ${((Date.now() - began) / 1000).toFixed(1)} s`);
          if (r.over) { console.log('the scene ended at picture', k); break; }
          if (!draw) continue;
          writeFileSync(name(k), Buffer.from(r.url.split(',')[1], 'base64')); done++;
          if (r.said) said = r.said;
          stats.push({ k, shot: r.shot, tris: r.tris, draws: r.draws });
          if (done % 24 === 1) console.log(`part ${part} picture ${k} (${r.shot}, ${r.t.toFixed(2)} s) tris ${r.tris} draws ${r.draws}, ${((Date.now() - began) / 1000 / done).toFixed(1)} s a picture`);
        }
        // the lines said up to here (the last part has them all)
        const old = existsSync(join(frames, 'lines.json')) ? JSON.parse(readFileSync(join(frames, 'lines.json'), 'utf8')) : [];
        if (said.length >= old.length) writeFileSync(join(frames, 'lines.json'), JSON.stringify(said, null, 1));
        writeFileSync(join(frames, `stats-${part}.json`), JSON.stringify(stats)); stats = []; tries = 0;
      } catch (e) {
        // the page died (this box kills a page that grows too large): the same part again on a fresh page, three times at most
        if (!plan.length || ++tries > 3) throw e;
        console.log(`part ${part} stopped (${String(e).slice(0, 80)}): again, try ${tries}`); part--;
      } finally { await browser.close().catch(() => undefined); }
    }
  } catch (e) { console.error('FAILED', e); errors.push(String(e)); }
  srv.kill();
  console.log('page errors', errors.length, errors.slice(0, 5));
} else {
  ({ plan, parts, total } = JSON.parse(readFileSync(join(frames, 'plan.json'), 'utf8')));
}

// ---- join: the pictures in order (one left out is filled by the one before it), the voices at their moments
const have = new Set(readdirSync(frames).filter((f) => /^f\d{5}\.jpg$/.test(f)).map((f) => Number(f.slice(1, 6))));
const n = Math.ceil(total * fps);
if (have.size && !flag('nojoin') && every === 1 && !only) {
  let list = '', last = null, missing = 0;
  for (let k = 0; k < n; k++) { if (have.has(k)) last = k; else missing++; if (last !== null) list += `file '${name(last)}'\nduration ${1 / fps}\n`; }
  writeFileSync(join(frames, 'list.txt'), list);
  const lines = (existsSync(join(frames, 'lines.json')) ? JSON.parse(readFileSync(join(frames, 'lines.json'), 'utf8')) : []).filter((l) => l.audio);
  const voice = join(ROOT, 'public', arg('voice', `voice/scenes/${id}`));
  const ins = ['-f', 'concat', '-safe', '0', '-i', join(frames, 'list.txt')], filt = [];
  lines.forEach((l, i) => { ins.push('-i', join(voice, l.audio)); filt.push(`[${i + 1}:a]aresample=48000,volume=${l.gain},adelay=${Math.round(l.t * 1000)}:all=1[a${i}]`); });
  const mix = lines.length ? `${filt.join(';')};${lines.map((_, i) => `[a${i}]`).join('')}amix=inputs=${lines.length}:normalize=0:duration=longest,apad,alimiter=limit=0.95[a]` : 'anullsrc=r=48000:cl=stereo[a]';
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', ...ins, '-filter_complex', mix, '-map', '0:v', '-map', '[a]', '-r', String(fps), '-c:v', 'libx264', '-preset', 'slow', '-crf', arg('crf', '19'), '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-t', total.toFixed(3), '-movflags', '+faststart', out], { stdio: 'inherit' });
  console.log(`wrote ${out}: ${total.toFixed(1)} s, ${n} pictures (${missing} filled), ${lines.length} voice files`);
  for (const l of lines) console.log(`  ${l.t.toFixed(2)} s  ${l.audio}  ${l.who}: ${l.line}`);
}
// ---- the sheet: one picture per shot, a little way into it
const sheet = arg('sheet', '');
if (sheet && have.size) {
  let t = 0; const picks = [];
  for (const s of plan) { const want = Math.round((t + Math.min(s.seconds * 0.55, s.seconds - 0.2)) * fps); let best = null; for (const k of have) if (best === null || Math.abs(k - want) < Math.abs(best - want)) best = k; if (best !== null && Math.abs(best - want) < s.seconds * fps) picks.push(name(best)); t += s.seconds; }
  const cols = 4, rows = Math.ceil(picks.length / cols);
  writeFileSync(join(frames, 'sheet.txt'), picks.map((p) => `file '${p}'\nduration 1\n`).join(''));
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(frames, 'sheet.txt'), '-vf', `scale=480:270,tile=${cols}x${rows}:padding=4:margin=4`, '-frames:v', '1', '-q:v', '3', resolve(sheet)], { stdio: 'inherit' });
  console.log(`wrote ${resolve(sheet)}: ${picks.length} shots`);
}
process.exit(errors.length ? 1 : 0);
