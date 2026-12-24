// BARKS: what do people near the player say in the running game, and does a child ever get a grown-up's line?
// Headless Chromium has no speech voices, so speechSynthesis is replaced by a recorder. Nothing is heard here.
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir
//   scripts/swarm-render.sh node scripts/dev/barks-check.mjs <dist> [--natural 120] [--forced 200]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const dist = resolve(a[0] ?? 'dist'), port = Number(arg('port', 4488)), natural = Number(arg('natural', 120)), forced = Number(arg('forced', 200)), map = arg('map', 'grid');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
  await ctx.addInitScript(() => {
    window.__spoken = [];
    const voice = { name: 'Test', lang: 'en-US', default: true, localService: true, voiceURI: 'test' };
    const fake = { getVoices: () => [voice], speak: (u) => { window.__spoken.push(u.text); setTimeout(() => u.onend?.(), 200); }, cancel: () => {}, pause: () => {}, resume: () => {}, speaking: false, pending: false, addEventListener: () => {}, removeEventListener: () => {} };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, get: () => fake });
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  });
  const page = await ctx.newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=low&map=${map}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space');
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    const d = window.__gtaDebug; d.stopLoop(); d.setHour(13); d.step(150);
    window.__said = [];
    d.audio.onSpeech((type, p) => {
      if (type !== 'speech:subtitle' || p.kind !== 'ped') return;
      const ped = d.traffic.peds.find((x) => x.id === p.who);
      window.__said.push({ who: p.who, age: ped?.person?.age ?? '?', text: p.text });
    });
  });
  const run = (seconds, force) => page.evaluate(async ({ seconds, force }) => {
    const d = window.__gtaDebug, end = performance.now() + seconds * 1000;
    let n = 0, last = 0;
    while (performance.now() < end) {
      d.step(15); d.audio.update(0.25);
      if (force && performance.now() - last > 4100) {
        // scripted trigger: a pedestrian near the player is asked to speak (PedSocial's own range and rate checks still apply)
        last = performance.now();
        const pp = d.player.body.pos;
        const near = d.traffic.peds.filter((p) => p.person && p.state !== 'down').map((p) => ({ p, r: Math.hypot(p.body.pos.x - pp.x, p.body.pos.z - pp.z) }));
        near.sort((x, y) => x.r - y.r);
        const young = near.filter((x) => x.p.person.age === 'kid' || x.p.person.age === 'teen');
        const pool = n % 2 && young.length ? young : near.slice(0, 12);
        const t = pool[n % pool.length].p;
        // bring the speaker into earshot
        t.body.pos.x = pp.x + 3; t.body.pos.z = pp.z + 1;
        d.traffic.social.bark(t, ['chat', 'chat', 'greet', 'chat'][n % 4]);
        n++;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
  }, { seconds, force });
  // in chunks, so a page killed for memory still leaves what was said up to then
  const kept = { map, errors, crashed: false, pedsByAge: {}, spokenByBrowserVoice: 0, linesNatural: 0, said: [] };
  const collect = async () => Object.assign(kept, await page.evaluate(() => {
    const d = window.__gtaDebug, ages = {}; for (const p of d.traffic.peds) ages[p.person?.age ?? '?'] = (ages[p.person?.age ?? '?'] ?? 0) + 1;
    return { said: window.__said, spokenByBrowserVoice: window.__spoken.length, pedsByAge: ages };
  }));
  try {
    for (let t = 0; t < natural; t += 30) { await run(30, false); await collect(); }
    kept.linesNatural = kept.said.length;
    for (let t = 0; t < forced; t += 30) { await run(30, true); await collect(); console.error(`forced ${t + 30}s, ${kept.said.length} lines`); }
  } catch (e) { kept.crashed = String(e).slice(0, 200); }
  console.log(JSON.stringify(kept));
} finally { await browser.close(); srv.kill(); }
