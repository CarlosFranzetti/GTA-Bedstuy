/** The real loading screen of a hosted build, photographed: node shot-loading.mjs <dist> <outDir> [port] */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, existsSync } from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const [dist, out, port = '4391'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const ROOT = existsSync('node_modules/vite') ? '.' : '/home/user/GTA-Bedstuy';
const srv = spawn('node', [`${ROOT}/node_modules/vite/bin/vite.js`, 'preview', '--bypass-lock', '--outDir', dist, '--port', port, '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 4000));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const iph = devices['iPhone 13'];
const SHAPES = { desktop: { viewport: { width: 1920, height: 1080 } }, phone: { ...iph, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, wide: { ...iph, viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 } };
try {
  for (const [shape, opts] of Object.entries(SHAPES)) {
    const IDS = (process.env.IDS ?? 'pedro,lana,redcar,margo,los,berserker,mcbibbims').split(',');
    for (const id of IDS.filter((i) => !existsSync(`${out}/loading-${shape}-${i}.jpg`))) {
      const skip = IDS.slice(0, IDS.indexOf(id));
      const ctx = await browser.newContext(opts);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.route('**/*', (r) => {
        const u = new URL(r.request().url());
        if (u.hostname !== 'localhost') return r.abort();
        if (skip.some((k) => u.pathname.includes(`/art/painted/${k}.`) || u.pathname.includes(`/art/painted/${k}-`))) return r.abort();
        return r.continue();
      });
      await page.goto(`http://localhost:${port}/?perf=0&q=low`, { waitUntil: 'commit' });
      await page.waitForSelector(`#loading[data-picture="${id}"]`, { timeout: 420000 });
      await page.screenshot({ path: `${out}/loading-${shape}-${id}.jpg`, type: 'jpeg', quality: 86, timeout: 420000 });
      console.log(shape, id, 'ok', errors.slice(0, 3));
      await ctx.close();
    }
  }
} finally { await browser.close(); srv.kill(); }
