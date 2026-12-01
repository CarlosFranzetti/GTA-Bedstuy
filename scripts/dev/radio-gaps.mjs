// RADIOLOOK: the gaps the owner cares about, on the built /radio page (same RadioDirector and ScStation as the game), network open, 3 fresh pages, medians.
//   node scripts/dev/radio-gaps.mjs <baseUrl e.g. http://localhost:4489/radio/> [--runs 3] [--a bkhouse --b flashback]
// first tune | a station never tuned | a station tuned before | next set on the same station: seconds from the call to the first SoundCloud
// playProgress message (and to playState "playing"). Muted; nothing is heard. Allowed hosts: localhost and SoundCloud.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), url = a[0];
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const runs = Number(arg('runs', 3)), A = arg('a', 'bkhouse'), B = arg('b', 'flashback');
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ proxy: proxy ? { server: proxy, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--mute-audio'] });
const med = (x) => { const v = x.filter((n) => n != null).sort((p, q) => p - q); return v.length ? v[Math.floor(v.length / 2)] : null; };
const res = { first: [], never: [], again: [], next: [], firstPlay: [], neverPlay: [], againPlay: [], nextPlay: [] };
for (let r = 0; r < runs; r++) { try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ignoreHTTPSErrors: true });
  await ctx.route('**/*', (q) => { const h = new URL(q.request().url()).hostname; return /^(localhost|127\.0\.0\.1)$|(^|\.)(soundcloud\.com|sndcdn\.com)$/.test(h) ? q.continue() : q.abort(); });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.__m = []; window.addEventListener('message', (e) => { try { if (!/soundcloud\.com$/.test(new URL(e.origin).hostname)) return; const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; if (d && d.method === 'playProgress') window.__m.push(performance.now()); } catch { /* */ } }); });
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => !!window.__radioPage, null, { timeout: 60000 });
  await page.mouse.click(640, 300);
  await page.evaluate(() => window.__radioPage.unlockAudio());
  const measure = (action, id) => page.evaluate(async ({ action, id }) => {
    const p = window.__radioPage, d = p.director, sc = d.scStations.find((s) => s.id === id), n0 = window.__m.length, t0 = performance.now();
    if (action === 'tune') p.tune(id); else sc.next();
    let prog = null, play = null;
    for (let i = 0; i < 400 && (prog === null || play === null); i++) {
      await new Promise((r2) => setTimeout(r2, 25));
      if (prog === null && window.__m.length > n0 && window.__m[n0] >= t0) prog = (window.__m[n0] - t0) / 1000;
      if (play === null && sc.playState === 'playing' && sc.status === 'ready') play = (performance.now() - t0) / 1000;
    }
    return { prog, play, title: sc.nowPlaying?.title ?? '' };
  }, { action, id });
  const s1 = await measure('tune', A); await page.waitForTimeout(8000);
  const s2 = await measure('tune', B); await page.waitForTimeout(8000);
  const s3 = await measure('tune', A); await page.waitForTimeout(6000);
  const s4 = await measure('next', A);
  res.first.push(s1.prog); res.never.push(s2.prog); res.again.push(s3.prog); res.next.push(s4.prog);
  res.firstPlay.push(s1.play); res.neverPlay.push(s2.play); res.againPlay.push(s3.play); res.nextPlay.push(s4.play);
  console.log(JSON.stringify({ run: r, s1, s2, s3, s4 }));
  await ctx.close();
 } catch (e) { console.log('run ' + r + ' failed: ' + String(e).slice(0, 120)); } }
const o = (k) => ({ all: res[k].map((n) => n == null ? null : +n.toFixed(2)), median: med(res[k]) == null ? null : +med(res[k]).toFixed(2) });
console.log(JSON.stringify({ firstTune: o('first'), neverTuned: o('never'), tunedBefore: o('again'), nextSet: o('next'), playState: { first: o('firstPlay'), never: o('neverPlay'), again: o('againPlay'), next: o('nextPlay') } }, null, 1));
await browser.close();
