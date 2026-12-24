/** SCREENS: the real build, booted: page before the script runs, loading screen, title screen. node ingame.mjs <out> --dist <dist> [--mode desktop|phone] [--port 4497] */
import { spawn } from 'node:child_process'; import { mkdirSync } from 'node:fs'; import { resolve, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..'), arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const out = process.argv[2], mode = arg('--mode', 'desktop'), port = arg('--port', 4497), phone = mode === 'phone'; mkdirSync(out, { recursive: true });
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', arg('--dist'), '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] }), base = `http://localhost:${port}`;
for (let i = 0; i < 80; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' } : { viewport: { width: 1600, height: 900 } });
  const p = await ctx.newPage(), errs = [], miss = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); p.on('response', (r) => { if (r.status() >= 400 && r.url().includes('/art/')) miss.push(r.url()); });
  await p.addInitScript(() => { const hide = () => { for (const c of document.querySelectorAll('canvas')) c.style.visibility = 'hidden'; }; new MutationObserver(hide).observe(document, { childList: true, subtree: true });
    window.__t = {}; new MutationObserver(() => { const t = window.__t, l = document.getElementById('loading'); if (!t.boot && document.getElementById('ld-boot')) t.boot = performance.now(); if (!t.first && l?.dataset.poster) t.first = performance.now(); }).observe(document, { childList: true, subtree: true, attributes: true }); });
  let gate = true; await p.route('**/*', async (r) => { const u = new URL(r.request().url()); if (u.hostname !== 'localhost') return r.abort(); if (/assets\/main-.*\.js/.test(u.pathname)) while (gate) await new Promise((x) => setTimeout(x, 100)); return r.continue(); });
  void p.goto(`${base}/?perf=0&q=${phone ? 'phone' : 'low'}`).catch(() => {}); await p.waitForSelector('#ld-boot .po-fig'); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/${mode}-0-page.jpg`, type: 'jpeg', quality: 90 }); gate = false; // the script had not run yet: this is the page alone
  await p.waitForSelector('#loading[data-poster]', { timeout: 120000 }); await p.screenshot({ path: `${out}/${mode}-1-loading.jpg`, type: 'jpeg', quality: 90, timeout: 120000 });
  await p.waitForFunction(() => window.__gtaReady === true, null, { timeout: 420000 }); await p.evaluate(() => window.__gtaDebug?.stopLoop());
  await p.waitForSelector('.hud-art .po.on', { timeout: 60000 }); await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/${mode}-2-title.jpg`, type: 'jpeg', quality: 90, timeout: 120000 });
  console.log(mode, JSON.stringify(await p.evaluate(() => ({ t: window.__t, boot: !!document.getElementById('ld-boot'), loading: !!document.getElementById('loading'), shots: performance.getEntriesByType('resource').filter((r) => /\/art\//.test(r.name)).map((r) => r.name.split('/art/')[1]) }))), 'errors', errs, 'missing', miss);
} finally { await b.close(); srv.kill(); }
