// Drives the radio page with the network OPEN and reports, station by station, what really happens: status, title, whether media
// advances, failed requests and console errors. Use on a local preview or the live site:
//   node scripts/dev/radiopage-live.mjs <url> [--phone] [--secs 12] [--only id,id]
//   RADIOMOVE: --times  tune each station once and report the seconds until its position moves (up to --secs, default 25)
//              --block <id> --hosts <regex>  abort requests whose host matches while <id> is tuned, then report when the page moves on
// Nobody hears anything here; "advancing" means the media clock moved. This Chromium may lack some codecs (AAC): a stream that
// fails here with a decode error can still play in a real browser. Say so when reporting.
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), url = a[0], phone = a.includes('--phone');
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const secs = Number(arg('secs', 12)), only = arg('only', '').split(',').filter(Boolean);
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ proxy: proxy ? { server: proxy, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--mute-audio'] });
const ctx = await browser.newContext({ ...(phone ? devices['iPhone 13'] : { viewport: { width: 1280, height: 800 } }), ignoreHTTPSErrors: true });
const page = await ctx.newPage();
const errs = [], failed = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
page.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 200)));
page.on('requestfailed', (r) => failed.push(new URL(r.url()).host + ' ' + (r.failure()?.errorText ?? '')));
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => !!window.__radioPage, null, { timeout: 60000 });
const ids = await page.evaluate(() => { const p = window.__radioPage; const out = []; const d = p.director ?? p['director']; for (const s of (d.stations ?? d.catalog ?? [])) out.push(s.id); return out; });
// one real gesture so audio may start
if (phone) await page.touchscreen.tap(195, 300); else await page.mouse.click(640, 300);
await page.evaluate(() => window.__radioPage.unlockAudio());
// RADIOMOVE: what is tuned and whether its media position moved since the last look
const look = () => page.evaluate(() => { const d = window.__radioPage.director; const st = d.currentSc ?? d.currentLive; const c = st?.musicClock; const v = window.__radioPage.view(); return { id: d.current.id, pos: c ? c.pos : null, key: c ? c.key : '', toast: v.toast, level: v.status.level, text: v.status.text }; });
const watch = async (limit) => {
  const t0 = Date.now(), steps = []; let last = null, seenId = '', seenToast = '';
  while (Date.now() - t0 < limit * 1000) {
    const s = await look(); const t = +((Date.now() - t0) / 1000).toFixed(1);
    if (s.id !== seenId || s.toast !== seenToast) { steps.push({ t, id: s.id, toast: s.toast }); seenId = s.id; seenToast = s.toast; }
    if (last && last.id === s.id && last.key === s.key && s.pos != null && last.pos != null && s.pos !== last.pos) return { movedAt: t, id: s.id, steps };
    last = s; await page.waitForTimeout(250);
  }
  return { movedAt: null, id: last.id, status: last.level + ' ' + last.text, steps };
};
const tune = async (id) => { await page.evaluate((id) => window.__radioPage.tune(id), id); await page.mouse.click(5, 5); };
if (a.includes('--times')) {
  for (const id of ids) {
    if (only.length && !only.includes(id)) continue;
    if (id === 'talk') continue;
    await tune(id);
    console.log(JSON.stringify({ tuned: id, ...(await watch(Number(arg('secs', 25)))) }));
  }
  await browser.close(); process.exit(0);
}
if (arg('block', '')) {
  const id = arg('block', ''), re = new RegExp(arg('hosts', ''));
  let on = true, blocked = 0;
  await ctx.route((u) => re.test(u.host), (r) => { if (on) { blocked++; return r.abort(); } return r.continue(); });
  await tune(id);
  const t0 = Date.now(), steps = []; let seen = '';
  while (Date.now() - t0 < 75000) {
    const s = await look(); const t = +((Date.now() - t0) / 1000).toFixed(1);
    if (s.id !== seen) { steps.push({ t, id: s.id, toast: s.toast }); seen = s.id; if (s.id !== id) break; }
    await page.waitForTimeout(250);
  }
  on = false;
  console.log(JSON.stringify({ blockedStation: id, hosts: arg('hosts', ''), blockedRequests: blocked, steps }));
  if (seen !== id) console.log(JSON.stringify({ afterTheMove: seen, ...(await watch(30)) }));
  await browser.close(); process.exit(0);
}
const out = [];
for (const id of ids) {
  if (only.length && !only.includes(id)) continue;
  errs.length = 0; failed.length = 0;
  await page.evaluate((id) => window.__radioPage.tune(id), id);
  const snap = () => page.evaluate(() => { const v = window.__radioPage.view(); const au = [...document.querySelectorAll('audio')].map((x) => ({ t: +x.currentTime.toFixed(1), paused: x.paused, err: x.error ? x.error.code + ' ' + (x.error.message || '').slice(0, 80) : '', src: (x.currentSrc || '').slice(0, 60) })); return { on: v.on, status: v.status, title: v.title, dj: v.dj, pos: v.pos, frames: document.querySelectorAll('iframe').length, au }; });
  await page.waitForTimeout(secs * 500); const s1 = await snap();
  await page.waitForTimeout(secs * 500); const s2 = await snap();
  const adv = (s2.pos != null && s1.pos != null && s2.pos > s1.pos) || s2.au.some((x, i) => s1.au[i] && x.t > s1.au[i].t);
  out.push({ id, level: s2.status.level, text: s2.status.text, reason: s2.status.reason, title: (s2.title || '').slice(0, 50), pos: [s1.pos, s2.pos], advancing: adv, audio: s2.au.filter((x) => x.src), errors: [...new Set(errs)].slice(0, 3), failed: [...new Set(failed)].slice(0, 4) });
  console.log(JSON.stringify(out[out.length - 1]));
}
await browser.close();
