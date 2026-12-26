// HAZEBAND: what the depth passes see near the camera, in the running real map.
//   scripts/swarm-render.sh node scripts/dev/haze-shoot.mjs <outDir> [--q medium] [--view wax|throop|kosc|dekalb] [--shot]
//   --coverage (use --q low): for every landmark site and the streamed blocks, how much of it the boot proxies hold (the old depth)
// One picture per page (--view v --shot); without --shot every view is measured (draws, triangles). Never read frames per second.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4561)), q = arg('q', 'medium'), hour = Number(arg('hour', 18.4)), shot = a.includes('--shot'), switching = a.includes('--switch'), coverage = a.includes('--coverage');
const views = arg('view', 'wax,throop,kosc,dekalb').split(',');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (/GL_|WebGL|[Ff]eedback/.test(m.text())) errors.push(m.text().slice(0, 300)); if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errors.push(m.text().slice(0, 300)); if (/render proxies|PROGRESS/.test(m.text())) console.log(m.text()); });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real&warm=0${coverage ? '&keepcpu=all' : ''}`, { waitUntil: 'commit', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(async (hour) => {
    const d = window.__gtaDebug; d.stopLoop(); d.setHour(hour);
    const { INTERIORS } = await import('/src/world/interiors/defs.ts');
    const rows = window.__gtaRealWorld().landmarks.rows;
    // a view across the pavement at a site: the camera `back` m out from its front, looking along it
    const at = (row, back, along) => {
      const s = row.site, mx = s.ax + s.fx * s.w * 0.5, mz = s.az + s.fz * s.w * 0.5;
      return { px: mx - s.nx * 3, pz: mz - s.nz * 3, cam: [mx - s.nx * back - s.fx * along, 1.85, mz - s.nz * back - s.fz * along], look: [mx, 1.6, mz] };
    };
    const find = (...f) => { for (const fn of f) { const r = rows.find(fn); if (r) return r; } return null; };
    const door = INTERIORS.deli.door, o = { x: door.outX, z: door.outZ }, side = { x: -o.z, z: o.x };
    const p = { x: door.x + o.x * 2.2 + side.x * 1.3, z: door.z + o.z * 2.2 + side.z * 1.3 }, yaw = Math.atan2(-o.x, -o.z) - 0.25, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    window.__views = {
      wax: { px: door.x + o.x * 7 + side.x * 5, pz: door.z + o.z * 7 + side.z * 5, cam: [p.x + fx * 1.25 - fz * 0.42, 1.83, p.z + fz * 1.25 + fx * 0.42], look: [p.x, 1.67, p.z] },
      throop: at(find((r) => r.kind === 'facade' && /throop/i.test(r.id + r.district + r.name), (r) => /throop/i.test(r.id + r.district + r.name)), 7, 5),
      kosc: at(find((r) => r.kind === 'kosc'), 9, 7),
      dekalb: at(find((r) => r.kind === 'avenue' && r.look.style === 'dekalb'), 8, 8),
    };
  }, hour);
  if (coverage) {
    const rep = await page.evaluate(async () => {
      const d = window.__gtaDebug, rw = window.__gtaRealWorld(), K = (x, y, z) => ((Math.round(x * 4) + 40000) * 80000 + (Math.round(z * 4) + 40000)) * 64 + Math.round(y * 4) + 8;
      const held = new Set();
      for (const m of d.proxies.ao.children) { const p = m.isMesh && !m.isInstancedMesh && m.geometry.getAttribute('position'); if (!p) continue; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.3 && y < 7) held.add(K(p.getX(i), y, p.getZ(i))); } }
      const share = (root) => {
        let n = 0, hit = 0; root.updateWorldMatrix(true, true);
        root.traverse((o) => {
          const p = o.isMesh && !o.userData.shadowOnly && o.geometry.getAttribute('position'); if (!p) return;
          const e = o.matrixWorld.elements;
          for (let i = 0; i < p.count; i += 5) {
            const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), x = e[0] * X + e[4] * Y + e[8] * Z + e[12], y = e[1] * X + e[5] * Y + e[9] * Z + e[13], z = e[2] * X + e[6] * Y + e[10] * Z + e[14];
            if (y < 0.5 || y > 6) continue;
            n++; if (held.has(K(x, y, z))) hit++;
          }
        });
        return n ? hit / n : null;
      };
      const sites = [], blocks = { total: 0, held: 0, part: 0, missing: 0 };
      for (const row of rw.landmarks.rows) {
        const s = row.site, x = s.ax + s.fx * s.w / 2 - s.nx * 4, z = s.az + s.fz * s.w / 2 - s.nz * 4;
        rw.landmarks.settle(x, z);
        const g = rw.landmarks.nearOf(row.id);
        sites.push({ id: row.id, kind: row.kind, share: g ? share(g) : null });
        if (sites.length % 20 === 0) console.log('PROGRESS sites ' + sites.length + '/' + rw.landmarks.rows.length);
        await new Promise((r) => setTimeout(r, 0));
      }
      // ordinary blocks: walk the streamer over its chunks
      const chunks = [...rw.streamer.chunks.values()];
      console.log('PROGRESS SITES ' + JSON.stringify(sites.map((s) => `${s.id}:${s.kind}:${s.share === null ? '-' : Math.round(s.share * 100)}`)));
      let done = 0;
      for (const c of chunks.filter((_, i) => i % 12 === 0)) {
        if (++done % 10 === 0) console.log('PROGRESS blocks ' + done);
        rw.streamer.settle((c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2, 1);
        if (!c.near) continue;
        const s = share(c.near.group ?? c.near);
        if (s === null) continue;
        blocks.total++; if (s > 0.9) blocks.held++; else if (s > 0.1) blocks.part++; else blocks.missing++;
        await new Promise((r) => setTimeout(r, 0));
      }
      return { proxyKeys: held.size, sites, blocks, chunks: chunks.length, nearKeys: chunks[0] ? Object.keys(chunks[0]) : [] };
    });
    writeFileSync(`${out}/coverage.json`, JSON.stringify(rep, null, 1));
    const miss = rep.sites.filter((s) => s.share !== null && s.share < 0.9);
    console.log('sites', rep.sites.length, 'held', rep.sites.filter((s) => s.share !== null && s.share >= 0.9).length, 'missing or part', miss.length, 'not built', rep.sites.filter((s) => s.share === null).length);
    console.log(miss.map((s) => `${s.id}(${s.kind} ${Math.round(s.share * 100)}%)`).join(' '));
    console.log('blocks', JSON.stringify(rep.blocks), 'of chunks', rep.chunks, rep.proxyKeys);
  } else if (switching) {
    // tier changes, a resize and rain with the depth textures in place: any GL complaint lands in `errors`
    const step = (fn) => page.evaluate(async (fn) => { const d = window.__gtaDebug; if (fn === 'wet') d.setWeather('rain', true); else d.setQuality(fn); for (let i = 0; i < 3; i++) { d.step(1); d.renderOnce(); await new Promise((r) => setTimeout(r, 200)); } const r = d.renderOnce(); return { total: r.total, tris: r.triangles }; }, fn);
    for (const fn of ['medium', 'wet', 'low', 'high', 'medium']) console.log('switch', fn, JSON.stringify(await step(fn)));
    await page.setViewportSize({ width: 800, height: 600 }); await page.waitForTimeout(800);
    console.log('resized', JSON.stringify(await step('medium')));
    writeFileSync(`${out}/wet-medium.jpg`, Buffer.from((await page.evaluate(() => { const d = window.__gtaDebug; d.renderOnce(); return d.renderer.domElement.toDataURL('image/jpeg', 0.9); })).split(',')[1], 'base64'));
  } else {
    for (const name of views) {
      const r = await page.evaluate(async ([name, shot]) => {
        const d = window.__gtaDebug, v = window.__views[name], rw = window.__gtaRealWorld();
        d.teleport(v.px, v.pz, 0);
        for (let i = 0; i < 6; i++) { d.step(30); await new Promise((r) => setTimeout(r, 200)); }
        for (const l of [rw.streamer, rw.landmarks]) l?.settle(v.px, v.pz, 3);
        d.step(30);
        d.player.object3D.visible = false;
        for (const p of d.traffic.peds) if (Math.hypot(p.body.pos.x - v.look[0], p.body.pos.z - v.look[2]) < 7) p.object3D.visible = false;
        d.setFreeCam(...v.cam, ...v.look);
        let q;
        for (let i = 0; i < 12; i++) { d.step(1); q = d.renderOnce(); await new Promise((done) => setTimeout(done, 250)); }
        q = d.renderOnce();
        // anything see-through that writes depth with no cut-out would now shade and haze as a solid
        const odd = new Set();
        d.scene.traverseVisible((o) => { if (!o.isMesh && !o.isSprite && !o.isPoints) return; for (const m of [o.material].flat()) if (m && m.visible && m.transparent && m.depthWrite && !m.alphaTest) odd.add(`${o.name || o.type}:${m.name || m.type}:${m.opacity}`); });
        return { total: q.total, tris: q.triangles, gbuffer: q.gbuffer, gbufferTris: q.gbufferTris, shadow: q.shadow, scene: q.scene, post: q.post, odd: [...odd].slice(0, 30), url: shot ? d.renderer.domElement.toDataURL('image/jpeg', 0.92) : null };
      }, [name, shot]);
      const { url, odd, ...n } = r;
      console.log('view', name, JSON.stringify(n)); if (odd.length) console.log('see-through writing depth:', odd.join(' | '));
      if (url) writeFileSync(`${out}/${name}-${q}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    }
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 500)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
