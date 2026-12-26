// RP-FINAL: the street picture, DeKalb at Throop, sun, mission markers hidden, everybody exactly where the game put them.
//   scripts/swarm-render.sh node scripts/dev/rp-final-street.mjs <outDir> --dist <dist> [--q low] [--port 4553]
// Two boots: the realistic people first (the camera is chosen: many in view, one walking toward it), then the same camera with our old people.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4553)), q = arg('q', 'low'), dist = resolve(arg('dist', 'dist'));
const srv = spawn('node', [ROOT + '/node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const hard = setTimeout(() => { console.log('timed out'); srv.kill(); process.exit(2); }, 12 * 60_000);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// --cam '<the camera line a run printed>' draws only the old people, from that camera (a second page can be lost for memory)
let cam = arg('cam', '') ? JSON.parse(arg('cam')) : null;
for (const rocket of cam ? [0] : [1, 0]) {
  try {
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
    const page = await ctx.newPage();
    await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
    page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)));
    await page.goto(`http://localhost:${port}/?perf=0&map=real&q=${q}&rocket=${rocket}`, { waitUntil: 'load', timeout: 180_000 });
    await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 8 * 60_000 });
    await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
    await page.waitForTimeout(1500);
    await page.keyboard.press('Space');
    await page.waitForTimeout(1000);
    await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(14); d.setWeather('dry', true); d.teleport(9, -86); d.step(60); d.settle(30); });
    /** looks for the best camera among places near the corner: people from 3.5 to 28 m inside the lens, one walking at it */
    const find = () => page.evaluate(() => {
      const d = window.__gtaDebug, peds = d.traffic.peds.filter((p) => p.object3D.visible && !p.isSeatedOnStoop);
      let best = null;
      for (let cx = -28; cx <= 28; cx += 2) for (let cz = -114; cz <= -58; cz += 2) {
        if (d.physics.overlapsSolid({ x: cx, z: cz }, 0.6)) continue;
        for (let h = 0; h < 16; h++) {
          const fx = Math.sin((h * Math.PI) / 8), fz = -Math.cos((h * Math.PI) / 8);
          let n = 0, toward = 0, score = 0, close = false;
          for (const p of peds) {
            const dx = p.body.pos.x - cx, dz = p.body.pos.z - cz, dd = Math.hypot(dx, dz), c = (dx * fx + dz * fz) / (dd || 1);
            if (dd < 2.6 && c > 0.3) close = true;
            if (dd < 3.5 || dd > 28 || c < 0.82 || d.physics.overlapsSolid({ x: cx + dx / 2, z: cz + dz / 2 }, 0.25)) continue;
            n++; score += dd < 14 ? 1.6 : 1;
            const ph = p.body.heading, at = -(Math.sin(ph) * dx - Math.cos(ph) * dz) / dd;
            if (p.movingNow && at > 0.85 && dd < 14) toward++;
          }
          if (close) continue;
          const s = score + (toward ? 5 : 0);
          if (!best || s > best.s) best = { s, n, toward, x: cx, z: cz, fx, fz };
        }
      }
      return best;
    });
    if (rocket) {
      for (let i = 0; i < 40; i++) {
        await page.evaluate(() => { const d = window.__gtaDebug; d.step(90); for (let k = 0; k < 60; k++) window.__gtaRocketDress?.(5); });
        const c = await find();
        if (c && (!cam || c.s > cam.s)) cam = { ...c, at: i };
        // taken at once when it is good: the crowd moves on
        if (c && c.n >= 8 && c.toward) { cam = { ...c, at: i }; break; }
      }
      console.log('camera', JSON.stringify(cam));
    } else await page.evaluate((n) => { const d = window.__gtaDebug; for (let i = 0; i <= n; i++) d.step(90); }, cam.at);
    const url = await page.evaluate(({ c }) => {
      const d = window.__gtaDebug;
      for (let k = 0; k < 200; k++) window.__gtaRocketDress?.(5);
      d.scene.traverse((o) => { if (/marker|arrow|beacon/i.test(o.name)) o.visible = false; });
      // the player waits behind the lens
      d.teleport(c.x - c.fx * 4, c.z - c.fz * 4); d.player.object3D.visible = false;
      d.setFreeCam(c.x, 1.75, c.z, c.x + c.fx * 10, 1.0, c.z + c.fz * 10);
      d.renderOnce(); d.renderOnce();
      return d.renderer.domElement.toDataURL('image/jpeg', 0.92);
    }, { c: cam });
    writeFileSync(`${out}/street-${rocket ? 'new' : 'old'}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    console.log('saved', rocket ? 'new' : 'old', JSON.stringify(await page.evaluate(() => window.__gtaRocket?.() ?? null)));
    await ctx.close();
  } catch (e) { console.log('script', rocket, String(e).slice(0, 300)); if (rocket) break; }
}
clearTimeout(hard); await browser.close(); srv.kill(); process.exit(0);
