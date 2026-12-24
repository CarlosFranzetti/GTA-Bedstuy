// RADIOLAB: the /radio/ Voice Lab in a headless browser (vite dev server, hosted flag, outside hosts blocked). Checks that
// recorded clips decode and "play", that WBSY Talk never calls the browser voice, control sizes at 390 px, and takes pictures.
//   SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/radiolab-shoot.mjs [outDir] [port]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(import.meta.dirname, '../..');
const out = resolve(process.argv[2] ?? 'docs/swarm/teams/sheets');
const port = Number(process.argv[3] ?? 4481);
mkdirSync(out, { recursive: true });
const srv = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort'], { cwd: ROOT, env: { ...process.env, VITE_HOSTED: '1' }, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 200; i++) { try { if ((await fetch(`http://localhost:${port}/radio/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const report = { errors: [] };
try {
  for (const mode of ['desktop', 'phone']) {
    const ctx = await browser.newContext(mode === 'phone' ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { window.__spoken = []; if (window.speechSynthesis) speechSynthesis.speak = (u) => { window.__spoken.push(u.text); setTimeout(() => u.onend?.(new Event('end')), 50); }; });
    await page.route('**/*', (r) => (['localhost', '127.0.0.1'].includes(new URL(r.request().url()).hostname) ? r.continue() : r.abort()));
    page.on('pageerror', (e) => report.errors.push(`${mode}: ${String(e).slice(0, 200)}`));
    await page.goto(`http://localhost:${port}/radio/`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('button.labtile', { timeout: 120_000 });
    const r = {};
    await page.click('button.preset[data-id="talk"]');
    await page.waitForFunction(() => window.__radioPage.talk.lineText !== '', null, { timeout: 60_000 }).catch(() => undefined);
    await page.waitForTimeout(1500);
    r.talk = await page.evaluate(() => ({ status: window.__radioPage.status().text, show: window.__radioPage.talk.schedule.current?.show.id, lines: window.__radioPage.talk.schedule.current?.lines.length, line: window.__radioPage.talk.lineText.slice(0, 80), browserVoice: window.__spoken.length, rate: document.querySelector('.c-rate .rate:not([hidden]) .rate-title')?.textContent }));
    await page.evaluate(() => window.scrollTo(0, 0));
    if (mode === 'desktop') await page.locator('.c-rate').scrollIntoViewIfNeeded();
    await page.screenshot({ path: resolve(out, `radiolab-${mode}-radio.png`) });
    await page.click('button.labtile');
    await page.waitForFunction(() => document.querySelector('.lab-title').textContent !== '', null, { timeout: 120_000 });
    await page.click('.lab-play');
    await page.waitForFunction(() => document.querySelector('.lab-state').textContent !== 'Loading the clips...', null, { timeout: 60_000 });
    r.lab = await page.evaluate(() => ({ title: document.querySelector('.lab-title').textContent, state: document.querySelector('.lab-state').textContent, count: document.querySelector('.lab-count').textContent, totals: document.querySelector('.lab-totals').textContent, tabs: [...document.querySelectorAll('.lab-tab')].map((b) => b.textContent) }));
    await page.click('.lab .thumb.up');
    await page.fill('.lab .rate-note', 'Good voice. A bit slow.');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.screenshot({ path: resolve(out, `radiolab-${mode}-voice.png`) });
    await page.click('.lab-tab[data-group="skits"]');
    await page.click('.lab-next');
    await page.click('.lab-play');
    await page.waitForFunction(() => document.querySelector('.lab-state').textContent !== 'Loading the clips...', null, { timeout: 60_000 });
    r.skit = await page.evaluate(() => ({ title: document.querySelector('.lab-title').textContent, state: document.querySelector('.lab-state').textContent, browserVoice: window.__spoken.length }));
    await page.click('.n-copy');
    r.notes = await page.evaluate(() => document.querySelector('.n-state').textContent);
    r.overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    r.small = await page.evaluate(() => [...document.querySelectorAll('.lab button, .lab textarea, .notesbar button')].map((e) => { const b = e.getBoundingClientRect(); return { t: e.textContent.slice(0, 20), w: Math.round(b.width), h: Math.round(b.height) }; }).filter((x) => x.h > 0 && (x.h < 44 || x.w < 44)));
    report[mode] = r;
    await ctx.close();
  }
} finally { await browser.close(); srv.kill(); }
console.log(JSON.stringify(report, null, 1));
process.exit(report.errors.length ? 1 : 0);
