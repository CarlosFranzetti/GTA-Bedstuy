// New game must start clean (REVIEW5): boots the hosted build as Pedro, marks two jobs done and saves, presses New game through the save system, waits for the
// reload and reads what is left. Exit 1 when a finished job survives or the page does not reload.
//   scripts/swarm-render.sh node scripts/dev/newgame-check.mjs --dist <dist>
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const port = Number(arg('port', 4741));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', arg('dist', 'dist'), '--port', String(port), '--strictPort'], { stdio: 'ignore' });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let code = 1;
try {
  const page = await (await browser.newContext({ viewport: { width: 480, height: 270 } })).newPage();
  await page.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)));
  const ready = async () => {
    await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 600000 });
    await page.evaluate(() => { const d = window.__gtaDebug; d.renderer.domElement.style.visibility = 'hidden'; d.stopLoop(); window.__old = 1; });
  };
  const state = () => page.evaluate(() => { const d = window.__gtaDebug, m = d.missions.serialize(); return { completed: m.completed, cash: m.cash, look: d.saves.playerLook ?? null, fresh: window.__old !== 2 }; });
  await page.goto(`http://localhost:${port}/?perf=0&q=low&map=real&rocket=0&npclife=0`, { waitUntil: 'load', timeout: 180000 });
  await ready();
  const before = await page.evaluate(() => {
    const d = window.__gtaDebug, m = d.missions, ids = m.defs.slice(0, 2).map((x) => x.id);
    m.restore({ v: 1, completed: ids, cash: 77 }); d.saves.autosave(Date.now(), true, true); return m.serialize();
  });
  console.log('before', JSON.stringify(before));
  const nav = page.waitForEvent('framenavigated', { timeout: 60000 }).then(() => true, () => false);
  await page.evaluate(() => { setTimeout(() => window.__gtaDebug.saves.newGame(), 0); });
  const reloaded = await nav; if (reloaded) await ready();
  const s = await state();
  console.log('after', JSON.stringify(s), 'reloaded', reloaded);
  code = reloaded && s.completed.length === 0 && before.completed.length === 2 ? 0 : 1;
} catch (e) { console.log('fatal', String(e).slice(0, 300)); }
console.log(code ? 'FAIL' : 'ok'); await browser.close(); srv.kill(); process.exit(code);
