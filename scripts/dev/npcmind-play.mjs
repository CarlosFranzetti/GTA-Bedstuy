// NPCMIND: ten game minutes of play by script on the real map with street life on: walking about, cars, talk, doors, street jobs (done, failed, ignored), a save during one.
//   scripts/swarm-render.sh node scripts/dev/npcmind-play.mjs --dist <hosted dist> [--query "&rocket=1"] [--minutes 10]
// The game is stepped by hand with nothing drawn; keys are real window events. Prints one JSON report.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const port = Number(arg('port', 4481)), dist = resolve(arg('dist', 'dist')), minutes = Number(arg('minutes', 10));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--bypass-lock', '--outDir', dist, '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const report = { checks: {} }, errors = [];
const say = (k, v) => { report.checks[k] = v; console.log(k + ': ' + JSON.stringify(v)); };
try {
  const page = await (await browser.newContext({ viewport: { width: 800, height: 500 } })).newPage();
  await page.route('**/*', (r) => { const h = new URL(r.request().url()).hostname; return h === 'localhost' || h === '127.0.0.1' ? r.continue() : r.abort(); });
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errors.push('console: ' + m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e).slice(0, 400)));
  await page.goto(`http://localhost:${port}/?perf=0&q=low&map=real&npclife=1${arg('query', '')}`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => window.__gtaReady === true, null, { timeout: 15 * 60_000 });
  await page.evaluate(() => { window.__gtaDebug.renderer.domElement.style.visibility = 'hidden'; });
  await page.waitForTimeout(2500);
  await page.keyboard.press('Space'); await page.waitForTimeout(1500);
  await page.waitForFunction(() => !!window.__gtaDebug.traffic.npc, null, { timeout: 240_000 });
  await page.evaluate(() => {
    const d = window.__gtaDebug, n = d.traffic.npc; d.stopLoop(); d.tutorial.skip(); d.setHour(13);
    const W = window.__w = { steps: 0, atDoor: 0, doorSamples: 0, captions: 0, stuck: new Set(), seen: new Map() };
    const on = n.onLine; n.onLine = (who, text, p) => { W.captions++; on(who, text, p); };
    W.step = (k = 1) => {
      for (let i = 0; i < k; i++) {
        d.peopleForge.enable(true); if (W.steps % 4 === 0) d.peopleForge.step(1.5);
        d.step(1); W.steps++;
        if (W.steps % 120 === 0) {
          const doors = n.o.keepClear ?? [];
          for (const q of doors) {
            W.doorSamples++;
            if (d.traffic.peds.some((p) => p.npcStanding && !p.npcInside && Math.hypot(p.body.pos.x - q.x, p.body.pos.z - q.z) < 1.2) || n.props.list.some((p) => p.at && p.kind === 'table' && Math.hypot(p.at.x - q.x, p.at.z - q.z) < 1.6)) W.atDoor++;
          }
          // somebody who should be walking and has not moved half a metre in 40 seconds
          for (const p of d.traffic.peds) {
            const s = W.seen.get(p.id), moving = p.state === 'walking' && !p.npcStanding && !p.npcInside && !p.isTalking;
            if (!s || !moving || Math.hypot(p.body.pos.x - s.x, p.body.pos.z - s.z) > 0.5) W.seen.set(p.id, { x: p.body.pos.x, z: p.body.pos.z, at: W.steps });
            else if (W.steps - s.at > 2400) W.stuck.add(p.id);
          }
        }
      }
    };
    W.press = () => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true })); W.step(3); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', key: 'f', bubbles: true })); W.step(3); };
    W.toward = (t, v) => { const p = d.player.body.pos, dx = t.x - p.x, dz = t.z - p.z, len = Math.hypot(dx, dz), k = Math.min(1, v / 60 / (len || 1)); p.x += dx * k; p.z += dz * k; return len; };
    W.car = () => {
      const p = d.player.body.pos, v = d.traffic.vehicles.filter((v) => !v.driver).sort((x, y) => Math.hypot(x.body.pos.x - p.x, x.body.pos.z - p.z) - Math.hypot(y.body.pos.x - p.x, y.body.pos.z - p.z))[0];
      if (!v) return { found: false };
      const h = v.body.heading; let entered = false, side = 0;
      for (const s of [-1, 1]) { d.teleport(v.body.pos.x + Math.cos(h) * 1.7 * s, v.body.pos.z + Math.sin(h) * 1.7 * s, h); d.settle(30); W.step(60); W.press(); W.step(180); if (d.player.inVehicle) { entered = true; side = s; break; } }
      if (!entered) return { found: true, entered };
      W.step(60); W.press(); W.step(240);
      return { found: true, entered, side, left: !d.player.inVehicle };
    };
    W.talk = () => {
      const p = d.player.body.pos;
      const m = [...n.npcs.values()].filter((m) => m.phase === 'idle' && !m.job && !m.ped.isMinor && n.free(m.ped) && Math.hypot(m.ped.body.pos.x - p.x, m.ped.body.pos.z - p.z) < 60)[0];
      if (!m) return { found: false };
      const q = m.ped.body, h = q.heading, fx = Math.sin(h), fz = -Math.cos(h);
      d.teleport(q.pos.x + fx * 1.3, q.pos.z + fz * 1.3, h + Math.PI); d.settle(5);
      const before = W.captions; let answered = null; const talk = n.talk.bind(n); n.talk = (x, y) => (answered = talk(x, y));
      W.press(); n.talk = talk;
      const from = { x: q.pos.x, z: q.pos.z }; W.step(900);
      return { found: true, answered, captions: W.captions - before, walkedOnM: +Math.hypot(q.pos.x - from.x, q.pos.z - from.z).toFixed(1) };
    };
    /** mode: 'done' plays it through, 'failed' takes it and lets the clock run out, 'ignored' never takes it, 'save' saves and loads in the middle */
    W.job = (kind, mode) => {
      const jobs = n.jobs, out = { kind, mode };
      let k = 0;
      for (; !(jobs.current?.kind === kind && jobs.current.phase === 'offered') && k < 60 * 300; k++) { if (jobs.current?.kind !== kind && k % 180 === 0 && !d.missions.isActive) { if (d.missions.isFailed) d.missions.abandon(); jobs.force(kind); } W.step(); }
      out.offeredAfterS = Math.round(k / 60);
      if (!(jobs.current?.kind === kind && jobs.current.phase === 'offered')) return { ...out, offered: false };
      const t0 = { ...jobs.tally }, cash = d.missions.serialize().cash;
      if (mode === 'ignored') {
        const at = jobs.current.giver, id = jobs.current.id; d.teleport(at.x + 30, at.z + 30); d.settle(10);
        for (let i = 0; i < 60 * 200 && jobs.current?.id === id; i++) W.step();
        return { ...out, withdrawn: jobs.tally.withdrawn - t0.withdrawn, markersLeft: d.missions.markers.filter((m) => m.id.startsWith('street:')).length };
      }
      const giver = jobs.current.giver;
      d.teleport(giver.x + 6, giver.z + 6); d.settle(10);
      for (let i = 0; i < 3600 && !d.missions.hud.prompt; i++) { W.toward(giver, 3); W.step(); }
      out.prompt = d.missions.hud.prompt; W.press(); if (!d.missions.isActive && d.missions.hud.prompt) W.press();
      out.taken = d.missions.isActive; if (!out.taken) return out;
      if (mode === 'save') {
        W.step(120);
        d.saves.autosave(Date.now(), true, true);
        const texts = Object.keys(localStorage).filter((x) => /save/i.test(x)).map((x) => localStorage.getItem(x));
        out.savesWritten = texts.length; out.streetInSave = texts.some((x) => x.includes('street:'));
        const slot = d.saves.slots().find((s) => s.id === 'auto' || s.id === 'autosave')?.id ?? d.saves.slots()[0].id;
        out.loaded = d.saves.load(slot); W.step(600);
        return { ...out, activeAfterLoad: d.missions.isActive, streetMarkersAfterLoad: d.missions.markers.filter((m) => m.id.startsWith('street:')).length, currentAfterLoad: jobs.current && jobs.current.phase };
      }
      if (mode === 'failed') {
        for (let i = 0; i < 60 * 200 && d.missions.isActive; i++) W.step();
        out.failReason = d.missions.failReason; W.step(600);
      } else {
        let secs = 0, press = 0;
        while (d.missions.isActive && secs < 170) {
          const ms = d.missions.markers, goal = kind === 'table' ? ms.find((m) => m.id.endsWith(':cust')) ?? ms[0] : ms[0];
          const len = goal ? W.toward(goal, kind === 'eggs' ? 3 : 5) : 0; W.step(); secs += 1 / 60; press -= 1 / 60;
          if (d.missions.hud.prompt && press <= 0 && len < 1.2) { W.press(); press = 1; }
        }
        out.failReason = d.missions.isFailed ? d.missions.failReason : null; W.step(600);
      }
      return { ...out, done: jobs.tally.done - t0.done, failed: jobs.tally.failed - t0.failed, paid: d.missions.serialize().cash - cash, markersLeft: d.missions.markers.filter((m) => m.id.startsWith('street:')).length };
    };
    /** walk the pavement for a while: from stoop to shop, on foot, at a brisk pace */
    W.stroll = (secs) => { const p = d.player.body.pos; let t = null; for (let i = 0; i < secs * 60; i++) { if (i % 600 === 0) { const c = n.places.near(p, 25, 60, ['shop', 'stoop']); const q = c[(i / 600 * 7 + W.steps) % (c.length || 1) | 0]; t = q ? n.places.spotOf(q, 1) : null; } if (t) W.toward(t, 3); W.step(); } };
  });
  const run = async (name, fn, x) => { const t = Date.now(); const v = await page.evaluate(fn, x); say(name, { ...v, wallS: Math.round((Date.now() - t) / 1000), gameMin: await page.evaluate(() => +(window.__w.steps / 3600).toFixed(1)) }); return v; };
  await run('stroll', () => { window.__w.stroll(60); return { people: window.__gtaDebug.traffic.peds.length }; });
  await run('car', () => window.__w.car());
  await run('talk', () => window.__w.talk());
  await run('jobDone', () => window.__w.job('eggs', 'done'));
  await run('jobDone2', () => window.__w.job('hat', 'done'));
  await run('jobFailed', () => window.__w.job('eggs', 'failed'));
  await run('jobIgnored', () => window.__w.job('court', 'ignored'));
  await run('jobSave', () => window.__w.job('hat', 'save'));
  await run('carAgain', () => window.__w.car());
  await run('talkAgain', () => window.__w.talk());
  await run('rest', (m) => { const W = window.__w, left = m * 60 - W.steps / 60; for (let i = 0; i < left / 30; i++) { W.stroll(30); if (i % 3 === 2) { window.__gtaDebug.wanted.stars = i % 2 ? 0 : 2; window.__gtaDebug.setWeather(i % 2 ? 'dry' : 'rain', true); } } window.__gtaDebug.wanted.stars = 0; return {}; }, minutes);
  await run('door', () => { const d = window.__gtaDebug, W = window.__w, q = d.traffic.npc.o.keepClear; const p = d.player.body.pos; const doors = [...q].sort((x, y) => Math.hypot(x.x - p.x, x.z - p.z) - Math.hypot(y.x - p.x, y.z - p.z)); const at = doors[0]; d.teleport(at.x, at.z); d.settle(20); W.step(120); W.press(); W.step(240); const inside = d.interiors.inside, where = d.interiors.current; if (inside) { d.interiors.exit(); W.step(240); } return { inside, where, outAgain: !d.interiors.inside }; });
  report.end = await page.evaluate(() => { const d = window.__gtaDebug, W = window.__w, n = d.traffic.npc; return { gameMin: +(W.steps / 3600).toFixed(1), captions: W.captions, doorSamples: W.doorSamples, atDoor: W.atDoor, stuck: W.stuck.size, people: d.traffic.peds.length, tally: n.jobs.tally, did: n.did }; });
} catch (e) { report.fatal = String(e.stack ?? e).slice(0, 600); }
report.errors = errors.slice(0, 20); report.errorCount = errors.length;
console.log(JSON.stringify(report));
await browser.close(); srv.kill();
