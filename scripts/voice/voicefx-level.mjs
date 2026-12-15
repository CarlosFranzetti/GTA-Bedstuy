// VOICEPICK: loudness and peak of the game's radio chain against the old studio chain, in Chromium's OfflineAudioContext.
//   NODE_PATH=/opt/node-tools/node_modules:$PWD/node_modules SWARM_LIGHT=1 scripts/swarm-render.sh node scripts/voice/voicefx-level.mjs '<json array of RADIO_LEVEL overrides>' <clip.mp3>...
// Prints, per config, the mean LUFS difference radio minus legacy, the loudest sample peak (dBFS) and the clip that has it. Sample peak, not true peak.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { integratedLufs, peakDb } from './loudness.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [cfgs, ...clips] = process.argv.slice(2);
const js = execFileSync('npx', ['--no-install', 'esbuild', 'scripts/voice/voicefx-entry.ts', '--bundle', '--format=iife', '--target=es2022', `--alias:@=${resolve('src')}`, '--define:import.meta.env.VITE_HOSTED="1"', '--log-level=error'], { maxBuffer: 1 << 28 }).toString();
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<html><body></body></html>');
await page.addScriptTag({ content: js });
const f32 = (t) => new Float32Array(Buffer.from(t, 'base64').buffer.slice(0));
const pcm = clips.map((c) => execFileSync('ffmpeg', ['-v', 'error', '-i', c, '-f', 'f32le', '-ar', '24000', '-ac', '1', 'pipe:1'], { maxBuffer: 1 << 26 }).toString('base64'));
const run = async (mode) => { const out = []; for (const s of pcm) out.push(f32(await page.evaluate(([x, m]) => window.vfx.render(x, 24000, m), [s, mode]))); return out; };
const legacy = (await run('legacy')).map((x) => integratedLufs(x, 48000));
const dry = (await run('dry')).map((x) => integratedLufs(x, 48000));
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
console.log('dry LUFS mean', mean(dry).toFixed(2), ' legacy LUFS mean', mean(legacy).toFixed(2));
for (const cfg of JSON.parse(cfgs)) {
  await page.evaluate((o) => window.vfx.set(o), cfg);
  const r = await run('radio');
  const l = r.map((x) => integratedLufs(x, 48000)); const p = r.map((x) => peakDb(x));
  const d = l.map((v, i) => v - legacy[i]); const worst = p.indexOf(Math.max(...p));
  console.log(JSON.stringify(cfg), 'radio LUFS mean', mean(l).toFixed(2), 'minus legacy mean', mean(d).toFixed(2), 'range', Math.min(...d).toFixed(2), Math.max(...d).toFixed(2), 'peak max', Math.max(...p).toFixed(2), clips[worst].split('/').pop());
}
await browser.close();
