// ROCKET: street pictures from the running game with the Rocketbox path on. Dev server (so the page can import the switch's modules without src/main.ts):
//   scripts/swarm-render.sh node scripts/dev/rocket-ingame.mjs <outDir> [--q low] [--port 4541]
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
const port = Number(arg('port', 4541)), q = arg('q', 'low'), map = arg('map', 'real');
const srv = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_HOSTED: '1' } });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
const save = (n, url) => writeFileSync(`${out}/${n}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
try {
  const page = await browser.newPage({ viewport: a.includes('--set') ? { width: 1600, height: 900 } : { width: 960, height: 540 } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=${map}${a.includes('--off') ? '' : '&rocket=1'}`, { waitUntil: 'commit', timeout: 180_000 });
  let n = 0;
  for (let attempt = 0; attempt < 8 && !n && !a.includes('--off'); attempt++) {     // the dev server may re-optimise its dependencies and reload the page once
    try { n = await page.evaluate(async () => { const m = await import('/src/entities/models/rocketPeople.ts'), P = await import('/src/entities/Pedestrian.ts'); return m.enableRocket(P.Pedestrian, '/rocket/'); }); }
    catch (e) { await page.waitForTimeout(2500); }
  }
  console.log('rocket people loaded', n);
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(15); try { d.peopleForge?.enable?.(true); } catch { /* none */ } d.step(300); try { d.tutorial?.skip?.(); } catch { /* none */ } });
  // colours, builds and hats go on a few per frame; src/main.ts does not call that yet, so it is called here until nobody waits
  console.log('dressed', await page.evaluate(async () => { try { const m = await import('/src/entities/rocketSwitch.ts'), r = await import('/src/entities/models/rocketDress.ts'); let n = 0; while (r.stepRocketLooks(50) && n++ < 2000); return 'ok'; } catch (e) { return String(e); } }));
  const cap = () => page.evaluate(() => { const d = window.__gtaDebug; const r = d.renderOnce(); return { url: d.renderer.domElement.toDataURL('image/jpeg', 0.9), total: r.total, tris: r.triangles }; });
  const people = await page.evaluate(() => { const d = window.__gtaDebug, P = d.player.object3D.position; return d.traffic.peds.map((p, i) => ({ i, rocket: p.object3D.userData.rocket ?? null, state: p.state, dist: Math.hypot(p.object3D.position.x - P.x, p.object3D.position.z - P.z), y: p.object3D.position.y })); });
  // RP-MOVE: where the opening crowd stands, seen from the player: how many within 10, 25, 60 and 240 m, and the tightest cluster (3 m)
  console.log('crowd', JSON.stringify(await page.evaluate(() => { const d = window.__gtaDebug, P = d.player.object3D.position, q = d.traffic.peds.map((p) => p.object3D.position);
    const within = [10, 25, 60, 240].map((r) => q.filter((v) => Math.hypot(v.x - P.x, v.z - P.z) <= r).length);
    let knot = { n: 0 }; for (const v of q) { const n = q.filter((w) => Math.hypot(w.x - v.x, w.z - v.z) <= 3).length; if (n > knot.n) knot = { n, dist: +Math.hypot(v.x - P.x, v.z - P.z).toFixed(1) }; }
    return { player: [+P.x.toFixed(1), +P.z.toFixed(1)], total: q.length, within, knot, near: q.map((v) => +Math.hypot(v.x - P.x, v.z - P.z).toFixed(1)).sort((a, b) => a - b).slice(0, 12) }; })));
  const rk = people.filter((p) => p.rocket).sort((a, b) => a.dist - b.dist);
  console.log('pedestrians', people.length, 'rocket', rk.length, 'states', JSON.stringify(rk.slice(0, 8).map((p) => [p.rocket, p.state, +p.dist.toFixed(0)])));
  // RP-MOVE: the mission beam and rings are not drawn in the pictures
  const unmark = () => page.evaluate(() => { let s = window.__gtaDebug.player.object3D; while (s.parent) s = s.parent; s.getObjectByName('mission-markers')?.traverse((o) => { o.visible = false; }); });
  if (a.includes('--set')) {
    // nobody is moved: the camera goes to where the game itself has the most people ahead of one walker, who comes towards it. `--cam` repeats a view (our own people)
    await unmark();
    await page.evaluate(() => { window.__gtaDebug.setHour(13); window.__gtaDebug.player.object3D.visible = false; });
    const view = arg('cam') ? { cam: arg('cam').split(',').map(Number) } : await page.evaluate(() => { const d = window.__gtaDebug; let best = null;
      for (let round = 0; round < 40; round++) { d.step(30);
        const all = d.traffic.peds.map((p) => p.object3D).filter((o) => o.visible);
        for (const p of d.traffic.peds.filter((q) => q.state === 'walking')) { const o = p.object3D, y = o.rotation.y, fx = Math.sin(y), fz = Math.cos(y), cx = o.position.x + fx * 4, cz = o.position.z + fz * 4;
          let n = 0, score = 0; for (const q of all) { const dx = q.position.x - cx, dz = q.position.z - cz, along = -(dx * fx + dz * fz), side = Math.abs(dx * fz - dz * fx); if (along > 1.5 && along < 45 && side < along * 0.45 + 0.6) { n++; score += 1 / (4 + along); } }
          if (!best || n + score * 8 > best.score) best = { score: n + score * 8, n, round, cam: [cx, o.position.y + 1.55, cz, o.position.x - fx * 6, o.position.y + 0.9, o.position.z - fz * 6] }; }
        if (best && best.n >= 8 && best.score > 10) break;
      }
      return best; });
    if (!arg('cam')) view.stepped = true;
    else await page.evaluate((r) => { const d = window.__gtaDebug; for (let i = 0; i <= r; i++) d.step(30); }, Number(arg('round', 0)));
    console.log('view', JSON.stringify(view));
    await page.evaluate((c) => window.__gtaDebug.setFreeCam(...c), view.cam);
    await page.evaluate(async () => { try { const r = await import('/src/entities/models/rocketDress.ts'); let n = 0; while (r.stepRocketLooks(50) && n++ < 2000); } catch { /* off */ } });
    const name = a.includes('--off') ? 'set-old' : 'set-new', c = await cap(); save(name, c.url); console.log(name, 'draws', c.total, 'tris', c.tris);
    throw new Error('done');
  }
  if (a.includes('--proof')) {
    // RP-MOVE: (1) no rocket person has a stretched or stray triangle at any level, in play; (2) a person at the lens gives the black shape
    await unmark();
    const worst = await page.evaluate(async () => { const d = window.__gtaDebug, T = await import('/node_modules/.vite/deps/three.js').catch(() => null), worst = {};
      const r = await import('/src/entities/models/rocketDress.ts');
      for (let round = 0; round < 12; round++) { d.step(25); let k = 0; while (r.stepRocketLooks(50) && k++ < 500);
        for (const p of d.traffic.peds) { const g = p.object3D; if (!g.userData.rocket || Math.hypot(g.position.x - d.player.object3D.position.x, g.position.z - d.player.object3D.position.z) > 60) continue;
          // every matrix by hand: the game stops updating those of people it is not drawing, and a stale bone would read as a stretched triangle
          g.traverse((o) => { if (o.matrixAutoUpdate) o.updateMatrix(); o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); if (o.isSkinnedMesh) o.bindMatrixInverse.copy(o.matrixWorld).invert(); });
          g.traverse((m) => { if (!m.isSkinnedMesh) return; m.skeleton.update(); const P = m.geometry.getAttribute('position'), ix = m.geometry.getIndex(), v = new Float32Array(P.count * 3), t = m.position.clone();
            for (let i = 0; i < P.count; i++) { t.fromBufferAttribute(P, i); m.applyBoneTransform(i, t); v[i * 3] = t.x; v[i * 3 + 1] = t.y; v[i * 3 + 2] = t.z; }
            let max = 0, info = null; for (let f = 0; f < ix.count; f += 3) for (let e = 0; e < 3; e++) { const i = ix.getX(f + e) * 3, j = ix.getX(f + (e + 1) % 3) * 3; const len = Math.hypot(v[i] - v[j], v[i + 1] - v[j + 1], v[i + 2] - v[j + 2]); if (len > max) { max = len; const at = (k) => [P.getX(k), P.getY(k), P.getZ(k)].map((x) => +x.toFixed(2)), a0 = at(i / 3), b0 = at(j / 3); const I = m.geometry.getAttribute('skinIndex'), W = m.geometry.getAttribute('skinWeight'), bw = (k) => [I.getX(k), W.getX(k).toFixed(2), I.getY(k), W.getY(k).toFixed(2), I.getZ(k), W.getZ(k).toFixed(2)].join(' '), rel = (k) => [v[k] - 0, v[k + 1], v[k + 2]].map((x) => +x.toFixed(2)); info = { pa: rel(i), pb: rel(j), ia: bw(i / 3), ib: bw(j / 3), dist: +Math.hypot(g.position.x - d.player.object3D.position.x, g.position.z - d.player.object3D.position.z).toFixed(0), state: p.state, bones: m.skeleton.bones.map((bb) => bb.name + ':' + new (g.position.constructor)().setFromMatrixPosition(bb.matrixWorld).sub(g.position).toArray().map((x) => x.toFixed(1)).join(',')).join(' '), a: a0, b: b0, bind: +Math.hypot(a0[0] - b0[0], a0[1] - b0[1], a0[2] - b0[2]).toFixed(3), level: m.parent?.name }; } }
            const n = g.userData.rocket; if (max > (worst[n]?.max ?? 0)) worst[n] = { max: +max.toFixed(3), ...info }; }); } }
      return worst; });
    const list = Object.entries(worst).sort((x, y) => y[1].max - x[1].max);
    console.log('stretch: bodies', list.length, 'longest triangle edge (m), worst five', JSON.stringify(list.slice(0, 5)));
    // the worst of them drawn from close by, at each of its levels: a real stretched triangle would show as a spike
    for (const level of [0, 1]) {
      await page.evaluate(([name, lv]) => { const d = window.__gtaDebug, P = d.player.object3D.position;
        const p = d.traffic.peds.filter((q) => q.object3D.userData.rocket === name).sort((a, b) => a.object3D.position.distanceTo(P) - b.object3D.position.distanceTo(P))[0], o = p.object3D, y = o.rotation.y, lod = o.getObjectByName('pedLod');
        o.visible = true; o.traverse((x) => { x.matrixWorldAutoUpdate = true; x.frustumCulled = false; }); lod.autoUpdate = false; lod.levels.forEach((l, k) => { l.object.visible = k === lv; });
        d.setFreeCam(o.position.x + Math.sin(y) * 2.6, o.position.y + 1.4, o.position.z + Math.cos(y) * 2.6, o.position.x, o.position.y + 0.95, o.position.z); }, [list[0][0], level]);
      const w = await cap(); save('proof-worst-' + level, w.url);
    }
    await page.evaluate(() => { const d = window.__gtaDebug, P = d.player.object3D.position, y = d.player.object3D.rotation.y + Math.PI, fx = Math.sin(y), fz = Math.cos(y);
      d.setHour(13); d.player.object3D.visible = false;
      const p = d.traffic.peds.find((q) => q.object3D.userData.rocket === 'Business_Male_05') ?? d.traffic.peds.find((q) => q.object3D.userData.rocket);
      for (const q of d.traffic.peds) q.object3D.visible = q === p;
      const cx = P.x - fx * 0.6, cz = P.z - fz * 0.6; p.object3D.position.set(cx + fx * 0.32 + fz * 0.3, P.y, cz + fz * 0.32 - fx * 0.3); p.object3D.rotation.y = y + 2.4;
      d.setFreeCam(cx, P.y + 1.5, cz, P.x + fx * 4, P.y + 0.85, P.z + fz * 4); });
    const c = await cap(); save('proof-at-lens', c.url);
    throw new Error('done');
  }
  if (a.includes('--group')) {
    // RP-MOVE: eight of the game's own people moved in front of the camera (PLACED for the picture; their bodies, clothes and movement are the game's), then a second of play
    for (const [name, hour, turn] of [['street-group', 13, 0], ['street-group-2', 13, Math.PI]].slice(Number(arg('from', 0)), Number(arg('shots', 2)))) {
      const info = await page.evaluate(([h, t]) => { const d = window.__gtaDebug, P = d.player.object3D.position, y = d.player.object3D.rotation.y + t, fx = Math.sin(y), fz = Math.cos(y);
        d.setHour(h);
        const rk = d.traffic.peds.filter((p) => p.object3D.userData.rocket && p.isFree).sort((a, b) => Math.hypot(a.body.pos.x - P.x, a.body.pos.z - P.z) - Math.hypot(b.body.pos.x - P.x, b.body.pos.z - P.z));
        const seen = new Set(), pick = []; for (const p of rk) if (!seen.has(p.object3D.userData.rocket)) { seen.add(p.object3D.userData.rocket); pick.push(p); if (pick.length === 6) break; }
        const at = [[2.2, -0.9], [2.6, 0.8], [3.8, 0], [4.6, -1.2], [5.2, 1.1], [6.8, -0.2]];
        pick.forEach((p, i) => { p.body.pos.x = P.x + fx * at[i][0] - fz * at[i][1]; p.body.pos.z = P.z + fz * at[i][0] + fx * at[i][1]; });
        d.player.object3D.visible = false; d.step(70);
        d.setFreeCam(P.x - fx * 0.6, P.y + 1.5, P.z - fz * 0.6, P.x + fx * 4, P.y + 0.85, P.z + fz * 4);
        return pick.map((p) => `${p.object3D.userData.rocket} ${p.state} ${Math.hypot(p.body.pos.x - P.x, p.body.pos.z - P.z).toFixed(1)}`); }, [hour, turn]);
      console.log(name, JSON.stringify(info));
      await page.evaluate(async () => { const r = await import('/src/entities/models/rocketDress.ts'); let n = 0; while (r.stepRocketLooks(50) && n++ < 2000); });
      const c = await cap(); save(name, c.url); console.log(name, 'draws', c.total, 'tris', c.tris);
      if (a.includes('--bare') && name === 'street-group-2') {     // the same spot and moment with every person switched off: what is still there is not a person
        await unmark(); await page.evaluate(() => window.__gtaDebug.traffic.peds.forEach((p) => { p.object3D.visible = false; }));
        const b = await cap(); save(name + '-bare', b.url); console.log(name + '-bare', 'draws', b.total, 'tris', b.tris);
      }
    }
    throw new Error('done');
  }
  if (a.includes('--close')) {
    // RP-MOVE: the people by the door from close by, both ways along the sidewalk and from the road; one reading back each (a medium page dies after a few)
    for (const [name, turn, back, up] of [['close-front', Math.PI, 4.2, 1.35], ['close-side', Math.PI / 2, 4.2, 1.35], ['close-back', 0, 4.2, 1.5]].slice(0, Number(arg('shots', 3)))) {
      await page.evaluate(([t, b, u]) => { const d = window.__gtaDebug, P = d.player.object3D.position;
        const near = d.traffic.peds.map((p) => p.object3D.position).filter((v) => Math.hypot(v.x - P.x, v.z - P.z) < 6), all = [P, ...near];
        const x = all.reduce((s, v) => s + v.x, 0) / all.length, z = all.reduce((s, v) => s + v.z, 0) / all.length, y = d.player.object3D.rotation.y + t;
        d.setFreeCam(x - Math.sin(y) * b, P.y + u, z - Math.cos(y) * b, x, P.y + 0.85, z); }, [turn, back, up]);
      const c = await cap(); save(name, c.url); console.log(name, 'draws', c.total, 'tris', c.tris);
    }
    throw new Error('done');
  }
  let c = await cap(); c = await cap(); save('start', c.url); console.log('start draws', c.total, 'tris', c.tris);
  const from = async (name, get, back, side, up, aim) => {
    await page.evaluate(([g, b, s, u, m]) => { const d = window.__gtaDebug, o = d.traffic.peds[g].object3D, y = o.rotation.y, P = o.position; d.setFreeCam(P.x - Math.sin(y) * b + Math.cos(y) * s, P.y + u, P.z - Math.cos(y) * b - Math.sin(y) * s, P.x, P.y + m, P.z); }, [get, back, side, up, aim]);
    c = await cap(); c = await cap(); save(name, c.url); console.log(name, 'draws', c.total, 'tris', c.tris);
  };
  let k = 0;
  for (const p of rk.filter((p) => p.state === 'walking').slice(0, 3)) { await from(`street-${++k}`, p.i, 3.4, 1.6, 1.5, 0.95); }
  if (rk[0]) await from('street-wide', rk[0].i, 7, 2.5, 2.2, 0.9);
} catch (e) { if (!String(e).endsWith('Error: done') && !String(e).includes(' done')) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; } }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
