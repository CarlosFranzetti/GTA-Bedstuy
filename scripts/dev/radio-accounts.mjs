// RADIO5: list the sets of SoundCloud accounts (or check single set URLs) through the official widget. Network needed.
//   SWARM_LIGHT=1 scripts/swarm-render.sh node scripts/dev/radio-accounts.mjs out.json <url> [<url> ...]
// An account URL (.../tracks) is paged by skipping to the last item (about 20 more each time).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, ...urls] = process.argv.slice(2);
const PAGES = Number(process.env.PAGES || 4);
const proxy = process.env.HTTPS_PROXY;
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'], proxy: proxy ? { server: proxy } : undefined });
const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
await ctx.route('http://radio.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body><script src="https://w.soundcloud.com/player/api.js"></script></body>' }));
const res = {};
for (const url of urls) {
  const page = await ctx.newPage();
  try {
    await page.goto('http://radio.test/', { waitUntil: 'load', timeout: 45000 });
    res[url] = await page.evaluate(async ([url, pages]) => {
      const f = document.createElement('iframe'); f.allow = 'autoplay';
      f.src = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(url) + '&auto_play=false';
      document.body.appendChild(f);
      const w = window.SC.Widget(f);
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await new Promise((ok, no) => { w.bind('ready', ok); w.bind('error', () => no(new Error('widget error'))); setTimeout(() => no(new Error('timeout')), 30000); });
      w.setVolume(0);
      const sounds = () => new Promise((r) => w.getSounds(r));
      const full = async () => { for (let i = 0; i < 20; i++) { const s = await sounds(); if (s.every((x) => x.title)) return s; await wait(300); } return sounds(); };
      let list = await full();
      for (let p = 1; p < pages && list.length > 1; p++) {
        const n = list.length; w.skip(n - 1);
        for (let i = 0; i < 12; i++) { await wait(400); if ((await sounds()).length > n) break; }
        list = await full();
        if (list.length <= n) break;
      }
      return list.filter((s) => s.title).map((s) => ({ title: s.title, url: (s.permalink_url || '').split('?')[0], min: Math.round((s.duration || 0) / 60000), date: (s.created_at || '').slice(0, 10), user: s.user?.username || '' }));
    }, [url, PAGES]);
  } catch (e) { res[url] = { error: String(e.message || e).split('\n')[0] }; }
  console.log(url, Array.isArray(res[url]) ? `${res[url].length} sounds, ${res[url].filter((s) => s.min >= 30).length} of 30 min+` : res[url].error);
  await page.close();
}
writeFileSync(out, JSON.stringify(res, null, 1));
await browser.close();
