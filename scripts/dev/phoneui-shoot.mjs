// PHONEUI: pictures of the phone's screens on the standalone page, desktop and emulated phone.
//   SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/phoneui-shoot.mjs <outDir> [--port 4512]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), out = resolve(a[0] ?? 'phoneui-out'); mkdirSync(out, { recursive: true });
const pi = a.indexOf('--port'), port = pi >= 0 ? Number(a[pi + 1]) : 4512;
process.env.VITE_HOSTED = '1';
const { createServer } = await import('vite');
const dev = await createServer({ root: ROOT, server: { port, strictPort: true, hmr: false, watch: null }, logLevel: 'error' });
await dev.listen();
const browser = await chromium.launch();
const errors = [];
try {
  const views = [['d', { viewport: { width: 1280, height: 720 } }, ''], ['p', devices['iPhone 13'], 'touch=1'], ['l', devices['iPhone 13 landscape'], 'touch=1']];
  for (const [v, opts, query] of views) {
    const page = await (await browser.newContext(opts)).newPage();
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
    await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await page.goto(`http://localhost:${port}/scripts/dev/phoneui-sheet.html?${query}`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => window.__ready, null, { timeout: 180000 });
    for (const app of ['home', 'messages', 'goals', 'save']) {
      await page.evaluate((app) => {
        const h = window.__h.phoneHud; if (h.isOpen) h.toggle(); h.toggle();
        if (app !== 'home') document.querySelector(`[data-app="${app}"]`)?.click();
      }, app);
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${out}/${v}-${app}.png` });
    }
    await page.context().close();
  }
} finally { await browser.close(); await dev.close(); }
if (errors.length) { console.error('errors', errors.slice(0, 8)); process.exit(1); }
console.log('ok', out);
