// REFILL: people out in twos and threes, as the game deals them.  scripts/swarm-render.sh node scripts/dev/company-ingame.mjs <outDir> [--q low] [--port 4561]
// Nobody is placed or posed: the script stands on a street, lets time pass, and photographs companies where they are.
// Canvas hidden, stepped by hand, software drawing: never read frames per second from this.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4561)), q = arg('q', 'low');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
const save = (n, url) => writeFileSync(`${out}/${n}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real&rocket=1`, { waitUntil: 'commit', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(18); d.step(60); try { d.tutorial?.skip?.(); } catch { /* none */ } });
  const companies = () => page.evaluate(() => {
    const d = window.__gtaDebug, P = d.traffic.peds, b = d.player.body.pos;
    return { peds: P.length, target: d.traffic.pedTarget, inCompany: P.filter((p) => p.groupLeader || p.followerCount > 0).length,
      list: P.filter((l) => !l.groupLeader && l.followerCount > 0).map((l) => { const m = [l, ...P.filter((q) => q.groupLeader === l)]; return { id: l.id, at: [Math.round(l.body.pos.x), Math.round(l.body.pos.z)], d: Math.round(Math.hypot(l.body.pos.x - b.x, l.body.pos.z - b.z)), who: m.map((p) => p.person?.id), gap: +Math.hypot(m[1].body.pos.x - l.body.pos.x, m[1].body.pos.z - l.body.pos.z).toFixed(2), state: l.state }; }).sort((x, y) => x.d - y.d) };
  });
  const stepOn = async (n) => { for (let i = 0; i < n; i++) { await page.evaluate(() => { window.__gtaDebug.step(150); window.__gtaDebug.settle(20); window.__gtaRocketDress?.(50); }); await page.waitForTimeout(1200); } };
  console.log('at boot', JSON.stringify(await companies()));
  const taken = new Set(); let shots = 0, hjShots = 0;
  const spots = [[-33, -915], [-150, -819], [-33, -915], [-200, -700]];
  for (let round = 0; round < 30 && (shots < 6 || !hjShots) && shots < 8; round++) {
    if (round % 3 === 0) await page.evaluate(([x, z]) => { const d = window.__gtaDebug; d.teleport(x, z); d.settle(60); }, spots[(round / 3) % spots.length]);
    await stepOn(3);
    const c = await companies();
    console.log('round', round, 'peds', c.peds, '/', c.target, 'in company', c.inCompany, JSON.stringify(c.list.filter((x) => x.d < 130).map((x) => x.who.join('+') + '@' + x.d + 'm gap' + x.gap)));
    // the neighbours first, then anybody not yet seen
    const near = c.list.filter((x) => x.d < 130 && x.gap < 1.6 && !taken.has(x.id));
    near.sort((x, y) => (y.who[0].startsWith('hj') ? 1 : 0) - (x.who[0].startsWith('hj') ? 1 : 0) || x.d - y.d);
    for (const g of near.slice(0, 2)) {
      if (shots >= 8 || (!g.who[0].startsWith('hj') && shots >= 3)) continue;
      const r = await page.evaluate((id) => {
        const d = window.__gtaDebug, P = d.traffic.peds, l = P.find((p) => p.id === id);
        if (!l) return null;
        // walk up to them: the near models and the near surroundings are drawn for the player's place
        d.teleport(l.body.pos.x + 14, l.body.pos.z + 14); d.settle(40); d.step(90); window.__gtaRocketDress?.(80);
        const m = [l, ...P.filter((q) => q.groupLeader === l)];
        if (m.length < 2) return null;
        d.player.object3D.visible = false;
        const cx = m.reduce((s, p) => s + p.body.pos.x, 0) / m.length, cz = m.reduce((s, p) => s + p.body.pos.z, 0) / m.length, y = l.object3D.position.y;
        const h = l.body.heading, f = [Math.sin(h), -Math.cos(h)], side = [-f[1], f[0]];
        // ahead of them and a little to a side; the first side with nothing solid in the way
        for (const s of [0.55, -0.55, 0, 1.3, -1.3]) {
          const v = [f[0] + side[0] * s, f[1] + side[1] * s], n = Math.hypot(...v), cam = { x: cx + (v[0] / n) * 4.6, z: cz + (v[1] / n) * 4.6 };
          if (!d.physics.overlapsSolid(cam, 0.3) || s === -1.3) { d.setFreeCam(cam.x, y + 1.6, cam.z, cx, y + 0.95, cz); break; }
        }
        return { who: m.map((p) => p.person?.id), dressed: m.map((p) => String(p.object3D.userData.rocket ?? 'ours')), state: l.state, gap: +Math.hypot(m[1].body.pos.x - l.body.pos.x, m[1].body.pos.z - l.body.pos.z).toFixed(2) };
      }, g.id);
      if (!r) continue;
      await page.evaluate(() => window.__gtaDebug.renderOnce());
      await page.waitForTimeout(1500);
      const url = await page.evaluate(() => { const d = window.__gtaDebug; d.renderOnce(); return d.renderer.domElement.toDataURL('image/jpeg', 0.9); });
      if (r.who[0].startsWith('hj')) hjShots++;
      taken.add(g.id); save(`company${++shots}`, url); console.log('shot', shots, JSON.stringify(r));
      await page.evaluate(() => { window.__gtaDebug.clearFreeCam(); window.__gtaDebug.player.object3D.visible = true; });
    }
  }
  console.log('shots', shots);
} catch (e) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
