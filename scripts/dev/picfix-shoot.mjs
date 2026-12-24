// PICFIX: the start view (or a free camera) drawn with passes and scene parts switched off one at a time, to find what makes a fault.
//   scripts/swarm-render.sh node scripts/dev/picfix-shoot.mjs <outDir> --dist <dist> [--q medium] [--variants all,noAo,...] [--cam x,y,z,lx,ly,lz] [--near 2.4 (camera that far behind the player)] [--pin 1 (hold the game camera still between pictures)] [--hour 15]
//        [--eval file.js]  (a function body run in the page with d = __gtaDebug before the pictures; its return value is printed)
// Canvas hidden, stepped by hand, software drawing: looks only. High tier: two or three variants a boot at most.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(a[0]); mkdirSync(out, { recursive: true });
const port = Number(arg('port', 4521)), dist = resolve(arg('dist', 'dist')), q = arg('q', 'medium'), hour = Number(arg('hour', 15));
const names = arg('variants', 'all,noAo').split(',');
const cam = arg('cam', '') ? arg('cam').split(',').map(Number) : null;
const W = Number(arg('w', 960)), H = Number(arg('h', 540));
// each variant: code run in the page with d = __gtaDebug; returns an undo function or nothing
const VAR = {
  // people's materials
  pedNoEnv: "const L = []; d.scene.traverse((o) => { const m = o.material; if (o.isSkinnedMesh && m && !L.some((x) => x[0] === m)) { L.push([m, m.envMapIntensity]); m.envMapIntensity = 0; } }); return () => { for (const [m, v] of L) m.envMapIntensity = v; };",
  pedNoMips: "const L = []; d.scene.traverse((o) => { const m = o.material; if (o.isSkinnedMesh && m && m.map && !L.some((x) => x[0] === m.map)) { L.push([m.map, m.map.minFilter]); m.map.minFilter = 1006; m.map.needsUpdate = true; } }); return () => { for (const [t, v] of L) { t.minFilter = v; t.needsUpdate = true; } };",
  pedFlat: "const L = []; d.scene.traverse((o) => { const m = o.material; if (o.isSkinnedMesh && m && m.map && !L.some((x) => x[0] === m)) { L.push([m, m.map]); m.map = null; m.needsUpdate = true; } }); return () => { for (const [m, t] of L) { m.map = t; m.needsUpdate = true; } };",
  pedDouble: "const L = []; d.scene.traverse((o) => { const m = o.material; if (o.isSkinnedMesh && m && !L.some((x) => x[0] === m)) { L.push([m, m.side]); m.side = 2; m.needsUpdate = true; } }); return () => { for (const [m, v] of L) { m.side = v; m.needsUpdate = true; } };",
  // PICFIX check before the src/main.ts lines are in: route addPed through addPerson for whoever stands at that spot
  realPeople: "const P = d.proxies, orig = P.addPed.bind(P); let inside = false; P.addPed = (x, z) => { if (inside) return orig(x, z); let best = null, bd = 0.3; for (const o of [d.player.object3D, ...d.traffic.peds.map((p) => p.object3D)]) { const dd = Math.hypot(o.position.x - x, o.position.z - z); if (dd < bd) { bd = dd; best = o; } } const c = d.pipeline.camera.position; inside = true; try { if (best) P.addPerson(best, x, z, c.x, c.z); else orig(x, z); } finally { inside = false; } }; return () => { P.addPed = orig; };",
  noGum: "return d.__gnd((f) => f.replace('if ( gdHash( gi + 41.0 ) >', 'if ( false && gdHash( gi + 41.0 ) >'));",
  noCrack: "return d.__gnd((f) => f.replace('if ( ch > 0.78 )', 'if ( false )'));",
  noStain: "return d.__gnd((f) => f.replace('vec3( 0.8, 0.77, 0.72 ), stainAmt', 'vec3( 0.8, 0.77, 0.72 ), 0.0 * stainAmt'));",
  noJoint: "return d.__gnd((f) => f.replace('float jd = min(', 'float jd = 9.0 + min('));",
  noSlab: "return d.__gnd((f) => f.replace('if ( sd > 0.9 )', 'if ( false )').replace('else if ( sd < 0.12 )', 'else if ( false )').replace('if ( sd2 > 0.94 )', 'if ( false )'));",
  noKerb: "return d.__gnd((f) => f.replace('float kerbG = 1.0 - smoothstep(', 'float kerbG = 0.0 * smoothstep(').replace('gdTone *= 1.0 - bldT *', 'gdTone *= 1.0 - 0.0 * bldT *'));",
  snapSeed: "return d.__gnd((f) => f.replace('gdRd = vColor; gdSeed = gdRd.y; gdSw = true;', 'gdRd = vColor; gdSeed = floor( gdRd.y * 1000.0 + 0.5 ) * 0.001; gdSw = true;'));",
  // ground materials (sidewalk, bluestone): shader text edits and map switches; each rebuilds the program
  noSand: "return d.__gnd((f) => f.replace('gdHash( floor( gw * 55.0 ) )', '0.5'));",
  noGdetail: "return d.__gnd((f) => f.replace('diffuseColor.rgb = gdCol * gdTone;', ''));",
  noNormalMap: "const L = []; d.scene.traverse((o) => { const m = o.material; if (o.isMesh && m && /^(concrete|bluestone)/.test(m.name) && m.normalMap) { L.push([m, m.normalMap]); m.normalMap = null; m.needsUpdate = true; } }); return () => { for (const [m, t] of L) { m.normalMap = t; m.needsUpdate = true; } };",
  noRoughMap: "const L = []; d.scene.traverse((o) => { const m = o.material; if (o.isMesh && m && /^(concrete|bluestone)/.test(m.name) && m.roughnessMap) { L.push([m, m.roughnessMap]); m.roughnessMap = null; m.needsUpdate = true; } }); return () => { for (const [m, t] of L) { m.roughnessMap = t; m.needsUpdate = true; } };",
  noMap: "const L = []; d.scene.traverse((o) => { const m = o.material; if (o.isMesh && m && /^(concrete|bluestone)/.test(m.name) && m.map) { L.push([m, m.map]); m.map = null; m.needsUpdate = true; } }); return () => { for (const [m, t] of L) { m.map = t; m.needsUpdate = true; } };",
  all: '',
  noAo: 'd.pipeline.setPostOptions({ao:false}); return () => d.pipeline.setPostOptions({ao:true});',
  noFx: 'const f = d.pipeline.fx; f.enabled = false; return () => { f.enabled = true; };',
  noGtao: 'const g = d.pipeline.gtao; const b = g.blendIntensity; g.blendIntensity = 0; return () => { g.blendIntensity = b; };',
  noDof: 'd.pipeline.setPostOptions({dof:false}); return () => d.pipeline.setPostOptions({dof:true});',
  noGrade: 'd.pipeline.setPostOptions({vignette:false,grain:false}); return () => d.pipeline.setPostOptions({vignette:true,grain:true});',
  noBloom: 'd.pipeline.setPostOptions({bloom:false}); return () => d.pipeline.setPostOptions({bloom:true});',
  aa: 'd.pipeline.setPostOptions({aa:true}); return () => d.pipeline.setPostOptions({aa:false});',
  noShadow: 'const L = []; d.scene.traverse((o) => { if (o.isLight && o.castShadow) { L.push(o); o.castShadow = false; } }); return () => { for (const o of L) o.castShadow = true; };',
  noBlob: 'const v = d.blobs.group ? d.blobs.group.visible : null; if (d.blobs.group) d.blobs.group.visible = false; return () => { if (d.blobs.group) d.blobs.group.visible = v; };',
  aoView: 'const g = d.pipeline.gtao; const o = g.output; g.output = 2; return () => { g.output = o; };',      // AO term only
  normalView: 'const g = d.pipeline.gtao; const o = g.output; g.output = 5; return () => { g.output = o; };',  // G-buffer normals
  depthView: 'const g = d.pipeline.gtao; const o = g.output; g.output = 4; return () => { g.output = o; };',
};
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = []; let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.text().startsWith('picfix')) console.log(m.text()); });
  await page.goto(`http://localhost:${port}/?perf=0&q=${q}&map=real${arg('extra', '')}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2000); await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.evaluate(({ hour, cam, near, pin }) => { const d = window.__gtaDebug; d.stopLoop(); d.setHour(hour); try { d.setWeather('dry', true); } catch { /* none */ } d.step(240); try { d.tutorial?.skip?.(); } catch { /* none */ } try { d.settle?.(30); } catch { /* none */ } d.pipeline.setPostOptions({ aa: false }); if (cam) d.setFreeCam(...cam); if (near) { const P = d.player.body.pos, h = d.player.body.heading, fx = Math.sin(h), fz = -Math.cos(h); d.setFreeCam(P.x - fx * near - fz * near * 0.3, 1.55, P.z - fz * near + fx * near * 0.3, P.x, 1.05, P.z); } d.renderOnce(); d.renderOnce(); if (pin) { const c = d.pipeline.camera.position, P = d.player.body.pos; d.setFreeCam(c.x, c.y, c.z, P.x, 1.0, P.z); d.renderOnce(); } }, { hour, cam, near: Number(arg('near', 0)), pin: !!arg('pin', '') });
  if (arg('eval', '')) { const src = (await import('node:fs')).readFileSync(resolve(arg('eval')), 'utf8'); const res = await page.evaluate((src) => new Function('d', 'THREE', src)(window.__gtaDebug, window.__gtaDebug.THREE), src); console.log('EVAL', JSON.stringify(res, null, 1)); }
    await page.evaluate(() => { const d = window.__gtaDebug; let n = 0; d.__gnd = (edit) => { const L = new Set(); d.scene.traverse((o) => { const m = o.material; if (o.isMesh && m && /^(concrete|bluestone)/.test(m.name)) L.add(m); }); const undo = []; for (const m of L) { const obc = m.onBeforeCompile, key = m.customProgramCacheKey, id = ++n; m.onBeforeCompile = (sh, r) => { obc.call(m, sh, r); const b = sh.fragmentShader; sh.fragmentShader = edit(b); if (b === sh.fragmentShader) console.error('picfix: edit matched nothing'); }; m.customProgramCacheKey = () => key.call(m) + '|picfix' + id; m.needsUpdate = true; undo.push(() => { m.onBeforeCompile = obc; m.customProgramCacheKey = key; m.needsUpdate = true; }); } return () => undo.forEach((f) => f()); }; });
  for (const n of names) {
    const r = await page.evaluate(({ code, png }) => { const d = window.__gtaDebug; const undo = code ? new Function('d', code)(d) : null; d.renderOnce(); const r = d.renderOnce(); const url = d.renderer.domElement.toDataURL(png ? 'image/png' : 'image/jpeg', 0.93); if (undo) undo(); return { url, total: r && r.total, tris: r && r.triangles }; }, { code: VAR[n] ?? '', png: !!arg('png', '') });
    writeFileSync(`${out}/${q}-${n}.${arg('png', '') ? 'png' : 'jpg'}`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(n, 'draws', r.total, 'triangles', r.tris);
  }
} catch (e) { errors.push('fatal ' + String(e).slice(0, 400)); code = 1; }
console.log(JSON.stringify({ errors })); await browser.close(); srv.kill(); process.exit(errors.length ? 1 : code);
