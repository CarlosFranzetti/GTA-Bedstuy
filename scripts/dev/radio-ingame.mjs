// RADIOLOOK: the radio in the RUNNING GAME with the network open (nobody hears anything: "playing" = the media clock moved).
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir
//   NODE_PATH=/opt/node-tools/node_modules:$PWD/node_modules scripts/swarm-render.sh node scripts/dev/radio-ingame.mjs <outDir> --dist <dist>
//        [--stations bkhouse,flashback,weird,dublab,wnyc] [--secs 25] [--port 4488] [--shots]
// Boots the hosted build with the canvas hidden (see MEMORY.md, Builds and checks), presses Space, steps the sim by hand in a timer,
// gets into a car, tunes each station through the game's own AudioSystem and reports: state, set title, upload date (the widget's own
// created_at: proves it came from the newest uploads), seconds from tuning to the first SoundCloud playProgress message, the DJ name the
// announcer would use. Then opens the pause menu / radio screen and photographs the DOM (desktop and 390 px) with --shots.
// Network: only localhost, soundcloud.com, sndcdn.com and the catalog's stream hosts.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'radio-ingame-out'); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4488)), dist = resolve(arg('dist', 'dist')), secs = Number(arg('secs', 25));
const stations = arg('stations', 'bkhouse,flashback,weird,dublab,wnyc').split(',');
const shotDir = arg('shotdir', out);
const ALLOW = /(^|\.)(soundcloud\.com|sndcdn.com|soundcloud\.cloud|kexp\.org|streamguys1\.com|wnyc\.org|somafm\.com|181fm\.com|181\.fm|radioparadise\.com|wfmu\.org|kcrw\.com)$/;
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const hard = setTimeout(() => { console.log(JSON.stringify({ fatal: 'timed out after 25 minutes' })); srv.kill(); process.exit(2); }, 25 * 60_000);
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ proxy: proxy ? { server: proxy, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const errors = [], blocked = new Set(), failed = new Set();
try {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, ignoreHTTPSErrors: true });
  await ctx.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; if (h === 'localhost' || h === '127.0.0.1' || ALLOW.test(h)) return r.continue(); blocked.add(h); return r.abort(); });
  const page = await ctx.newPage();
  page.on('console', (m) => { const t = m.text().slice(0, 240); if (m.type() === 'error' && !/net::ERR_|Failed to load resource/.test(t)) errors.push(t); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 240)));
  page.on('requestfailed', (r) => { const h = new URL(r.url()).hostname; if (ALLOW.test(h)) failed.add(h + ' ' + (r.failure()?.errorText ?? '')); });
  // record SoundCloud widget messages (playProgress) with the page clock
  await page.addInitScript(() => {
    window.__scMsgs = [];
    window.addEventListener('message', (e) => {
      if (!/soundcloud\.com$/.test(new URL(e.origin).hostname)) return;
      try { const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; if (d && d.method === 'playProgress') window.__scMsgs.push({ t: performance.now(), pos: d.value?.currentPosition }); } catch { /* not json */ }
    });
  });
  await page.goto(`http://localhost:${port}/?perf=0&q=low`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000);
  await page.keyboard.press('Space');
  await page.waitForTimeout(1500);
  // step the simulation by hand in a timer (the audio director updates inside the sim step)
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(18); d.step(60); d.settle(10); window.__stepTimer = setInterval(() => d.step(6), 100); });
  // into a car: teleport beside the nearest car and press enter; else switch the radio on directly
  const car = await page.evaluate(() => {
    const d = window.__gtaDebug, pp = d.player.body.pos;
    const vs = (d.traffic.vehicles ?? d.traffic.cars ?? []).filter((v) => v.body && !v.dead);
    vs.sort((p, q) => Math.hypot(p.body.pos.x - pp.x, p.body.pos.z - pp.z) - Math.hypot(q.body.pos.x - pp.x, q.body.pos.z - pp.z));
    const v = vs[0]; if (!v) return { ok: false, why: 'no vehicle' };
    d.teleport(v.body.pos.x + 2.2, v.body.pos.z, 0);
    d.player.tryEnter(vs);
    return { ok: !!d.player.inVehicle, type: v.spec?.type };
  });
  await page.waitForTimeout(1500);
  const inCar = await page.evaluate(() => !!window.__gtaDebug.player.inVehicle);
  if (!inCar) await page.evaluate(() => window.__gtaDebug.audio.setRadioOn(true));
  const report = { car, inCar, stations: [] };
  for (const id of stations) {
    const r = await page.evaluate(async ({ id, secs }) => {
      const d = window.__gtaDebug, au = d.audio, rad = au.radio, sleep = (ms) => new Promise((r2) => setTimeout(r2, ms));
      const n0 = window.__scMsgs.length, t0 = performance.now();
      const ok = au.selectRadioStation(id);
      const sc = rad.scStations.find((s) => s.id === id) ?? null;
      let tProg = null, tPlay = null, prog2 = null, dj = '', title = '', state = '', created = '', stateSeen = '';
      // RADIOSTART: wall seconds from tuning to first media progress, the dip, the announcer's line and the music's level back
      const at = { progress: null, dip: null, line: null, lineEnd: null, back: null, minDuck: 1, game: {}, stillAtEnd: null, still: 0, text: '', kind: '' };
      const g0 = rad.libraryClock, mark = (k) => { at.game[k] = Math.round((rad.libraryClock - g0) * 10) / 10; };
      let clk = null;
      for (let i = 0; i < secs * 10; i++) {
        await sleep(100);
        const live = rad.currentLive;
        {
          const t = (performance.now() - t0) / 1000, c = (sc ?? live)?.musicClock ?? null, dk = sc ? sc.duckLevel : live?.duck ?? 1;
          if (at.progress === null && c && clk !== null && c.pos !== clk) { at.progress = t; mark('progress'); }
          if (at.line !== null && at.lineEnd === null) at.still = Math.max(at.still, Math.round(rad.gate.still * 10) / 10);
          clk = c ? c.pos : clk;
          at.minDuck = Math.min(at.minDuck, dk);
          if (at.dip === null && dk < 1) { at.dip = t; mark('dip'); at.text = rad.announcerLine.slice(0, 60); at.kind = rad.announcer.currentKind ?? ''; }
          if (at.dip !== null && at.back === null && dk >= 1) at.back = t;
          if (at.line === null && rad.announcerLine) at.line = t;
          if (at.line !== null && at.lineEnd === null && !rad.announcerLine) { at.lineEnd = t; mark('lineEnd'); at.stillAtEnd = Math.round(rad.gate.still * 10) / 10; }
          if (at.back !== null) break;
        }
        if (sc) {
          if (tPlay === null && sc.playState === 'playing') tPlay = (performance.now() - t0) / 1000;
          const m = window.__scMsgs.slice(n0).filter((x) => x.t >= t0);
          if (tProg === null && m.length) tProg = (m[0].t - t0) / 1000;
          if (m.length >= 3) prog2 = [m[0].pos, m[m.length - 1].pos];
          const dc = sc.djClock; if (dc && dc.dj) dj = dc.dj;
        } else if (live) {
          stateSeen = live.status + ':' + (live.playState ?? '');
          if (live.playState === 'playing' && tPlay === null) tPlay = (performance.now() - t0) / 1000;
        }
      }
      if (sc) {
        title = sc.nowPlaying?.title ?? ''; state = sc.status + '/' + sc.playState;
        // the widget's own list: when was the playing set uploaded?
        try { const w = sc.widget; if (w && w.getSounds) { created = await new Promise((res) => { const to = setTimeout(() => res('(getSounds timeout)'), 4000); w.getSounds((ss) => { clearTimeout(to); const hit = ss.find((s) => s.title === title); res(hit ? `${hit.created_at} (#${ss.indexOf(hit) + 1} of ${ss.length} loaded; ${Math.round((hit.duration ?? 0) / 60000)} min)` : `(title not in ${ss.length} loaded sounds; newest of them ${ss[0]?.created_at})`); }); }); } } catch (e) { created = 'err ' + e; }
        const dc = sc.djClock; if (dc) dj = dj || dc.dj;
      } else { title = rad.trackName; state = stateSeen; }
      return { id, ok, at, kind: sc ? 'sc' : 'stream', station: au.stationName, state, title, created, secondsToFirstProgress: tProg, secondsToPlayingState: tPlay, progressPos: prog2, dj, announcerLine: rad.announcerLine, autoFill: sc ? !!sc.config.autoFill : null };
    }, { id, secs });
    r.failedHosts = [...failed].slice(0, 6);
    report.stations.push(r);
    console.log(JSON.stringify(r));
  }
  // the radio screen in the running game: pause menu, Radio tab, then the screen itself (DOM pictures)
  if (a.includes('--shots')) {
    const shoot = async (tag, w, h) => {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(() => { const d = window.__gtaDebug; if (d.panels.top === 'radio') d.panels.back(); if (d.menu.isOpen) d.menu.toggle(); });
      await page.waitForTimeout(300);
      await page.evaluate(() => { const d = window.__gtaDebug; d.menu.open(); d.menu.showTab('radio', true); });
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${shotDir}/radiolook-game-${tag}-menu.png` });
      await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
      const opened = await page.evaluate(() => window.__gtaDebug.panels.top);
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${shotDir}/radiolook-game-${tag}-radio.png` });
      const m = await page.evaluate(() => { const p = document.querySelector('.rl-panel'); return p ? { h: p.scrollHeight, small: [...p.querySelectorAll('button,input,select,summary,a')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 44 || r.height < 44); }).length, now: document.querySelector('.rl-now')?.textContent } : null; });
      console.log(JSON.stringify({ shot: tag, opened, m }));
      report['screen_' + tag] = { opened, m };
    };
    const only = arg('only', '');
    if (only !== 'phone') await shoot('desktop', 1280, 800);
    if (only !== 'desktop') await shoot('phone', 390, 844);
  }
  report.errors = [...new Set(errors)].slice(0, 8); report.blockedHosts = [...blocked].slice(0, 20); report.failedHosts = [...failed].slice(0, 10);
  console.log(JSON.stringify({ summary: { car: report.car, inCar: report.inCar, errors: report.errors, blockedHosts: report.blockedHosts, failedHosts: report.failedHosts } }));
} finally { clearTimeout(hard); await browser.close(); srv.kill(); }
