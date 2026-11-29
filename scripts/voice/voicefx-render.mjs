// VOICEBAKE: renders clips through the game's real voice chain (src/audio/voice/fx.ts) in Chromium's OfflineAudioContext.
//   NODE_PATH=/opt/node-tools/node_modules:$PWD/node_modules SWARM_LIGHT=1 scripts/swarm-render.sh node scripts/voice/voicefx-render.mjs <outDir> <clip.mp3>...
// Writes <outDir>/<name>.<mode>.wav for modes radio, legacy and dry (24 kHz-sourced clips, 48 kHz out), and prints the compressor makeup check.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [outDir, ...clips] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const js = execFileSync('npx', ['--no-install', 'esbuild', 'scripts/voice/voicefx-entry.ts', '--bundle', '--format=iife', '--target=es2022', `--alias:@=${resolve('src')}`, '--define:import.meta.env.VITE_HOSTED="1"', '--log-level=error'], { maxBuffer: 1 << 28 }).toString();
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERR', e.message.slice(0, 300)));
await page.setContent('<html><body></body></html>');
await page.addScriptTag({ content: js });
const mk = await page.evaluate(() => Promise.all([[-32, 6], [-24, 3], [-24, 3.5]].map(([t, r]) => window.vfx.makeup(t, r))));
console.log('compressor makeup measured (linear) for -32/6, -24/3, -24/3.5:', mk.map((v) => v.toFixed(3)).join(' '));
const wav = (f32, sr) => { const h = Buffer.alloc(44); const n = f32.length; h.write('RIFF', 0); h.writeUInt32LE(36 + n * 2, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(n * 2, 40); const d = Buffer.alloc(n * 2); for (let i = 0; i < n; i++) d.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(f32[i] * 32767))), i * 2); return Buffer.concat([h, d]); };
for (const c of clips) {
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', c, '-f', 'f32le', '-ar', '24000', '-ac', '1', 'pipe:1'], { maxBuffer: 1 << 26 });
  for (const mode of ['dry', 'radio', 'legacy']) {
    const b = await page.evaluate(([s, m]) => window.vfx.render(s, 24000, m), [pcm.toString('base64'), mode]);
    const f = new Float32Array(Buffer.from(b, 'base64').buffer.slice(0));
    writeFileSync(`${outDir}/${basename(c).replace(/\.mp3$/, '')}.${mode}.wav`, wav(f, 48000));
  }
}
await browser.close();
