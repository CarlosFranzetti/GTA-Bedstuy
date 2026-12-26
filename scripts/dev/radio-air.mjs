// RADIOAIR (15 Dec): does the announcer play TOGETHER with each station's audio, in a real browser with the network open?
// It drives the /radio page of the hosted build: the page runs the game's own RadioDirector, Announcer, LiveHost, ScStation and LiveStation
// (the same classes the game uses), without the 3D game. (The full game page is killed by this box's memory limit when other lanes run.)
// NOBODY HEARS ANYTHING here: "playing" = the station's own state / media clock; "announcer line" = the game's own announcer state;
// "duck" = the level the game pushed to the station (and, for SoundCloud, the level the widget reports back).
//   VITE_HOSTED=1 npx vite build --outDir <dist> --emptyOutDir
//   NODE_PATH=/opt/node-tools/node_modules:$PWD/node_modules scripts/swarm-render.sh node scripts/dev/radio-air.mjs <outDir> --dist <dist>
//        [--stations bkhouse,weird,beat,wnyc] [--wait 60] [--line 50] [--port 4489] [--realspeech]
// Headless Chromium has no speech voices, so by default a SIMULATED speechSynthesis is installed (one voice; each utterance "plays" for
// about 70 ms per character and fires start / end). That exercises the game's scheduling, gating and ducking against real stations; it does
// not exercise any voice. `--realspeech` leaves the browser's own (empty) speech alone: lines then run as captions.
// Per station it reports: reached "playing" (and when), the first announcer line (kind, text, whether it started AFTER playing), the lowest
// duck level and its dB, whether the music clock kept moving through the line, whether the duck was released to 1, widget volume mid-line.
// Network: only localhost, soundcloud.com, sndcdn.com and the catalog's stream hosts.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0] ?? 'radio-air-out'); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4600 + Math.floor(Math.random() * 300))), dist = resolve(arg('dist', 'dist'));
const waitPlay = Number(arg('wait', 60)), waitLine = Number(arg('line', 50));
const stations = arg('stations', 'bkhouse,hiphop,dublab,sc,flashback,boogie,yard,latin,weird,beat,rnsoul,wfmu,kexp,u80s,wnyc').split(',');
const fakeSpeech = !a.includes('--realspeech');
const ALLOW = /(^|\.)(soundcloud\.com|sndcdn.com|soundcloud\.cloud|kexp\.org|streamguys1\.com|wnyc\.org|somafm\.com|181fm\.com|181\.fm|radioparadise\.com|wfmu\.org|kcrw\.com)$/;
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { if (srv.exitCode !== null) { console.log(JSON.stringify({ fatal: 'preview server did not start (port in use?)' })); process.exit(3); } try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const hard = setTimeout(() => { console.log(JSON.stringify({ fatal: 'timed out after 28 minutes' })); srv.kill(); process.exit(2); }, 28 * 60_000);
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ proxy: proxy ? { server: proxy, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const errors = [], blocked = new Set(), failed = new Set(), results = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ignoreHTTPSErrors: true });
  await ctx.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; if (h === 'localhost' || h === '127.0.0.1' || ALLOW.test(h)) return r.continue(); blocked.add(h); return r.abort(); });
  async function boot() {
    const page = await ctx.newPage();
    page.on('console', (m) => { const t = m.text().slice(0, 240); if (m.type() === 'error' && !/net::ERR_|Failed to load resource/.test(t)) errors.push(t); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 240)));
    page.on('requestfailed', (r) => { const h = new URL(r.url()).hostname; if (ALLOW.test(h)) failed.add(h + ' ' + (r.failure()?.errorText ?? '')); });
    await page.addInitScript((fake) => {
      window.__spoken = [];
      if (!fake) return;
      // A simulated speech engine: one voice; an utterance "plays" for ~70 ms per character, firing start then end. Nothing is audible.
      const voices = [{ name: 'Simulated', lang: 'en-US', localService: true, default: true, voiceURI: 'sim' }];
      let cur = null, timer = 0;
      const fakeSynth = {
        speaking: false, pending: false, paused: false,
        getVoices: () => voices,
        speak(u) {
          if (cur) { const prev = cur; clearTimeout(timer); cur = null; prev.onerror?.({ error: 'interrupted' }); }
          cur = u; this.speaking = true;
          window.__spoken.push({ t: performance.now(), text: String(u.text).slice(0, 80) });
          u.onstart?.({});
          timer = setTimeout(() => { this.speaking = false; cur = null; u.onend?.({}); }, Math.max(600, String(u.text).length * 70));
        },
        cancel() { if (cur) { const u = cur; clearTimeout(timer); cur = null; this.speaking = false; u.onerror?.({ error: 'canceled' }); } },
        pause() {}, resume() {}, addEventListener() {}, removeEventListener() {},
      };
      Object.defineProperty(window, 'speechSynthesis', { value: fakeSynth, configurable: true });
      // the real utterance class refuses a made-up voice object, so it is replaced by a plain one
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; this.voice = null; this.pitch = 1; this.rate = 1; this.volume = 1; this.lang = ''; this.onend = null; this.onerror = null; this.onstart = null; } };
    }, fakeSpeech);
    await page.goto(`http://localhost:${port}/radio/`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForFunction(() => !!window.__radioPage, null, { timeout: 60_000 });
    await page.mouse.click(640, 300);
    await page.evaluate(() => window.__radioPage.unlockAudio());
    const env = await page.evaluate(() => ({ voices: (speechSynthesis.getVoices?.() ?? []).length, speechType: typeof speechSynthesis }));
    console.log(JSON.stringify({ env, fakeSpeech }));
    return { page, env };
  }
  let page, env;
  for (let tryN = 0; tryN < 4 && !page; tryN++) { try { ({ page, env } = await boot()); } catch (e) { console.log(JSON.stringify({ bootCrash: tryN, why: String(e).slice(0, 100) })); } }
  if (!page) throw new Error('could not open the radio page 4 times');
  for (const id of stations) {
    let r;
    try { r = await page.evaluate(async ({ id, waitPlay, waitLine }) => {
      const rp = window.__radioPage, rad = rp.director, sleep = (ms) => new Promise((r2) => setTimeout(r2, ms));
      const sc = rad.scStations.find((s) => s.id === id) ?? null;
      const live = sc ? null : (rad.liveStations.get(id) ?? null);
      const t0 = performance.now();
      const spokenBefore = window.__spoken.length;
      const histA = rad.announcer.history.length, histL = rad.liveHost.history.length;
      const ok = rp.tune(id);
      const kind = sc ? 'sc' : live ? 'live' : 'talk';
      const host = kind === 'sc' ? rad.announcer : rad.liveHost;
      const dbOf = (x) => (x > 0 ? Math.round(20 * Math.log10(x) * 10) / 10 : -99);
      const duckNow = () => Math.min(...rad.scStations.map((s) => s.duckLevel), ...[...rad.liveStations.values()].map((l) => l.duck));
      const playing = () => (sc ? sc.status === 'ready' && sc.playState === 'playing' : live ? live.playState === 'playing' : false);
      const pos = () => (sc ? sc.position : live?.audio?.currentTime ?? null);
      const o = { id, kind, selected: ok, name: rad.current.name, tProgress: null, tDip: null, tBack: null, tStopped: 0, tPlaying: null, lineStart: null, lineKind: '', lineText: '', lineEnd: null, startedAfterPlaying: null, playingThroughout: null,
        posAtStart: null, posAtEnd: null, minDuck: 1, minDuckDb: 0, releasedTo: null, widgetVolMid: null, rampSteps: 0, histNew: [], spokenCalls: 0, notes: [] };
      let started = false, ended = false, wasPlayingAtStart = false, allPlaying = true, lastDuck = 1, volAsked = false;
      const steps = new Set();
      const limit = (waitPlay + waitLine + 30) * 1000;
      let clk = null;
      while (performance.now() - t0 < limit) {
        await sleep(40);
        const p = playing();
        if (o.tPlaying === null && p) o.tPlaying = (performance.now() - t0) / 1000;
        // RADIOSTART: first real progress (the media position changed), first dip, level back
        const c = (sc ?? live)?.musicClock ?? null;
        if (o.tProgress === null && c && clk !== null && c.pos !== clk) o.tProgress = (performance.now() - t0) / 1000;
        clk = c ? c.pos : clk;
        const d0 = kind === 'talk' ? 1 : duckNow();
        if (o.tDip === null && d0 < 1) o.tDip = (performance.now() - t0) / 1000;
        if (o.tDip !== null && o.tBack === null && d0 >= 1) o.tBack = (performance.now() - t0) / 1000;
        if (kind === 'talk') { if (performance.now() - t0 > 6000) break; continue; }
        const sp = host.speaking;
        const dk = duckNow();
        if (dk < 1) { o.minDuck = Math.min(o.minDuck, dk); if (dk > o.minDuck && dk < 1 && !steps.has(dk)) steps.add(dk); }
        if (sp && !started) {
          started = true; o.lineStart = (performance.now() - t0) / 1000; wasPlayingAtStart = p; o.startedAfterPlaying = p && o.tPlaying !== null && o.lineStart >= o.tPlaying;
          o.lineKind = kind === 'sc' ? (host.currentKind ?? '') : (host.history.at(-1)?.kind ?? ''); o.lineText = (kind === 'sc' ? host.line : host.line).slice(0, 110); o.posAtStart = pos();
        }
        if (started && !ended) {
          if (!p) allPlaying = false;
          if (!volAsked && dk < 0.99) { volAsked = true; if (sc && sc.widget?.getVolume) sc.widget.getVolume((v) => { o.widgetVolMid = v; }); else if (live?.audio) o.widgetVolMid = Math.round(live.audio.volume * 100); }
          if (!sp) { ended = true; o.lineEnd = (performance.now() - t0) / 1000; o.posAtEnd = pos(); }
        }
        if (ended && dk >= 1) { o.releasedTo = dk; await sleep(400); o.volAfter = await new Promise((res) => { if (sc && sc.widget?.getVolume) { const to = setTimeout(() => res(null), 2000); sc.widget.getVolume((v) => { clearTimeout(to); res(v); }); } else res(live?.audio ? Math.round(live.audio.volume * 100) : null); }); break; }
        if (!started && o.tPlaying === null && performance.now() - t0 > waitPlay * 1000) { o.notes.push('never reached playing in ' + waitPlay + ' s'); break; }
        if (!started && o.tPlaying !== null && (performance.now() - t0) / 1000 - o.tPlaying > waitLine) { o.notes.push('no announcer line within ' + waitLine + ' s of playing'); break; }
        if (ended && performance.now() - t0 > limit - 1000) break;
      }
      if (ended && o.releasedTo === null) o.releasedTo = duckNow();
      o.minDuckDb = dbOf(o.minDuck); o.rampSteps = steps.size; o.playingThroughout = started ? allPlaying : null;
      o.musicMoved = o.posAtStart !== null && o.posAtEnd !== null ? Math.round((o.posAtEnd - o.posAtStart) * 10) / 10 : null;
      o.histNew = (kind === 'sc' ? rad.announcer.history.slice(histA) : rad.liveHost.history.slice(histL)).map((h) => `${h.kind}: ${h.text.slice(0, 70)}`);
      o.spokenCalls = window.__spoken.length - spokenBefore;
      o.finalState = sc ? `${sc.status}/${sc.playState}` : live ? `${live.status}/${live.playState}` : '';
      o.title = sc ? (sc.nowPlaying?.title ?? '') : (rad.trackName ?? '');
      o.noVoiceText = !started ? null : (window.__spoken.length - spokenBefore === 0);
      return o;
    }, { id, waitPlay, waitLine }); } catch (e) {
      r = { id, crashed: String(e).slice(0, 120) };
      console.log(JSON.stringify(r));
      results.push(r);
      try { await page.close(); } catch { /* gone */ }
      page = undefined;
      for (let tryN = 0; tryN < 4 && !page; tryN++) { try { ({ page, env } = await boot()); } catch (e2) { console.log(JSON.stringify({ bootCrash: tryN })); } }
      if (!page) break;
      continue;
    }
    r.failedHosts = [...failed].slice(0, 4);
    results.push(r);
    console.log(JSON.stringify(r));
    // let the sim clock pass the 20 s tune cooldown before the next station
    await page.waitForTimeout(Number(arg('gap', 20)) * 1000);
  }
  const summary = { errors: [...new Set(errors)].slice(0, 8), blockedHosts: [...blocked].slice(0, 20), failedHosts: [...failed].slice(0, 10) };
  console.log(JSON.stringify({ summary }));
  writeFileSync(`${out}/radio-air-${stations.length}.json`, JSON.stringify({ env, fakeSpeech, results, summary }, null, 2));
} finally { clearTimeout(hard); await browser.close(); srv.kill(); }
