// CARS6: boot a hosted build at medium on the real map, count cars in the open bodies, report triangles and draws, photograph two.
// scripts/swarm-render.sh node scripts/dev/cars6-street.mjs <dist> <out-prefix> [port]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [dist, out, port = '4534'] = process.argv.slice(2);
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', port, '--strictPort'], { stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route('**/*', (r) => (/^https?:\/\/(localhost|127\.0\.0\.1)/.test(r.request().url()) ? r.continue() : r.abort()));
  const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(`http://localhost:${port}/?perf=0&q=medium&map=real`, { timeout: 180000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 900000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); d.step(150); d.settle(30);
    const info = d.renderOnce();
    const cars = []; d.scene.traverse((o) => { if (o.userData.carStyle && o.visible) cars.push(o); });
    const me = d.player.body.pos;
    const open = cars.filter((o) => o.userData.openSet);
    const dist = (o) => { const e = o.matrixWorld.elements; return Math.hypot(e[12] - me.x, e[14] - me.z); };
    const shots = [];
    for (const car of [...open].sort((a, b) => dist(a) - dist(b)).slice(0, 3)) {
      const e = car.matrixWorld.elements, x = e[12], y = e[13], z = e[14];
      // beside and ahead of the car, from its right
      const fx = -e[8], fz = -e[10], rx = e[0], rz = e[2];
      d.setFreeCam(x + rx * 5 + fx * 4, y + 2.2, z + rz * 5 + fz * 4, x, y + 0.7, z);
      d.step(1); d.renderOnce();
      shots.push({ style: car.userData.carStyle, url: d.renderer.domElement.toDataURL('image/jpeg', 0.85) });
      d.clearFreeCam();
    }
    return { triangles: info.triangles, draws: info.total, cars: cars.length, open: open.length, styles: cars.map((c) => c.userData.carStyle + (c.userData.openSet ? '*' : '')).sort().join(' '), shots };
  });
  r.shots.forEach((s, i) => writeFileSync(`${out}-${i}-${s.style}.jpg`, Buffer.from(s.url.split(',')[1], 'base64')));
  delete r.shots;
  console.log(JSON.stringify({ ...r, errors }));
} finally { await browser.close(); srv.kill(); }
