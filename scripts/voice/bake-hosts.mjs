#!/usr/bin/env node
// VOICEBAKE: the three recorded talk hosts (src/audio/voice/bakedHosts.ts). Three steps, all local:
//   node scripts/voice/bake-hosts.mjs plan --work <dir>     writes <dir>/jobs.json (one job per sentence) and prints counts
//   (render)  <venv-chatterbox>/bin/python scripts/voice/render-hosts.py <dir> buck                 Chatterbox, resumable (skips clips that exist)
//             <venv-kokoro>/bin/python scripts/voice/render-hosts.py <dir> abernathy candace        Kokoro blend / preset
//   node scripts/voice/bake-hosts.mjs post --work <dir> --out public/voice
//             trims, normalises to -16 LUFS (peak <= -3 dBFS before encoding, as bake-pack.mjs does), encodes mono 24 kHz MP3 48 kbit/s,
//             writes banks/talk-<host>.mp3 and manifest-talk.json (same entry shape as manifest.json). Clips not rendered yet are left out,
//             so the pack is always valid; run `post` again after more clips exist.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { integratedLufs, normalise, peakDb, trimSilence } from './loudness.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const args = process.argv.slice(2);
const cmd = args[0];
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const WORK = resolve(opt('work', 'cache/voicebake'));
const OUT = resolve(root, opt('out', 'public/voice'));
const SR = 24000;
mkdirSync(WORK, { recursive: true });

async function plan() {
  const { build } = await import(pathToFileURL(join(root, 'node_modules/vite/dist/node/index.js')).href);
  const outDir = join(WORK, 'plan-bundle');
  await build({ root, configFile: false, define: { 'import.meta.env.VITE_HOSTED': '"1"' }, logLevel: 'error', resolve: { alias: { '@': join(root, 'src') } },
    build: { ssr: join(here, 'hosts-entry.ts'), outDir, emptyOutDir: true, target: 'node20', minify: false, rolldownOptions: { output: { format: 'es', entryFileNames: 'plan.mjs' } } },
    ssr: { noExternal: true } });
  const mod = await import(pathToFileURL(join(outDir, 'plan.mjs')).href + `?t=${Date.now()}`);
  return mod.buildHostPlan(root);
}
const safe = (key) => key.replace(/[^a-zA-Z0-9_.-]/g, '_');
const rawPath = (key) => join(WORK, 'raw', safe(key) + '.wav');

function ffmpeg(argv, input) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...argv], { input, maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error('ffmpeg: ' + String(r.stderr).slice(0, 300));
  return r.stdout;
}
const f32 = (b) => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const readWav = (p) => f32(ffmpeg(['-i', p, '-f', 'f32le', '-ar', String(SR), '-ac', '1', 'pipe:1']));
const enc = (x) => ffmpeg(['-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '48k', '-ar', String(SR), '-ac', '1', '-f', 'mp3', 'pipe:1'], Buffer.from(x.buffer, x.byteOffset, x.byteLength));

if (cmd === 'plan') {
  const p = await plan();
  writeFileSync(join(WORK, 'jobs.json'), JSON.stringify(p.clips, null, 1));
  writeFileSync(join(WORK, 'hosts.json'), JSON.stringify(p.hosts, null, 1));
  writeFileSync(join(WORK, 'unbaked.json'), JSON.stringify(p.unbakedText, null, 1));
  console.log(JSON.stringify({ lines: p.lines, unbakedLines: p.unbakedLines, clips: p.clips.length, per: p.per }, null, 1));
} else if (cmd === 'post') {
  const jobs = JSON.parse(readFileSync(join(WORK, 'jobs.json'), 'utf8'));
  const entries = {}; const banks = new Map(); const stats = {};
  mkdirSync(join(OUT, 'banks'), { recursive: true });
  mkdirSync(join(WORK, 'mp3'), { recursive: true });
  for (const j of jobs) {
    const st = (stats[j.who] ??= { done: 0, missing: 0, sec: 0 });
    const wav = rawPath(j.key);
    if (!existsSync(wav)) { st.missing++; continue; }
    const cached = join(WORK, 'mp3', safe(j.key) + '.json');
    let rec;
    if (existsSync(cached)) rec = JSON.parse(readFileSync(cached, 'utf8'));
    else {
      const trimmed = trimSilence(readWav(wav), SR, 0.03);
      let target = -16, ceil = -3.0, mp3, back, lufs, peak;
      for (let a = 0; a < 6; a++) {
        const norm = normalise(trimmed, SR, target, ceil);
        mp3 = enc(norm.samples);
        back = f32(ffmpeg(['-f', 'mp3', '-i', 'pipe:0', '-f', 'f32le', '-ar', String(SR), '-ac', '1', 'pipe:1'], mp3));
        lufs = integratedLufs(back, SR); peak = peakDb(back);
        if (!Number.isFinite(lufs) || (Math.abs(lufs + 16) <= 0.4 && peak <= -1.6)) break;
        if (peak > -1.6) { ceil -= peak + 1.6 + 0.2; target = Math.min(target, -16 - Math.max(0, peak + 1.6) * 0.5); } else target += -16 - lufs;
      }
      rec = { mp3: mp3.toString('base64'), dur: +(back.length / SR).toFixed(3), lufs: +lufs.toFixed(2), peak: +peak.toFixed(2) };
      writeFileSync(cached, JSON.stringify(rec));
    }
    const buf = Buffer.from(rec.mp3, 'base64');
    const b = banks.get(j.bank) ?? { chunks: [], off: 0 }; banks.set(j.bank, b);
    entries[j.key] = { file: `banks/${j.bank}.mp3`, off: b.off, len: buf.length, dur: rec.dur, lufs: rec.lufs, peak: rec.peak, who: j.who, text: j.text };
    b.chunks.push(buf); b.off += buf.length;
    st.done++; st.sec += rec.dur;
  }
  let total = 0;
  for (const [bank, b] of banks) { const f = join(OUT, 'banks', `${bank}.mp3`); writeFileSync(f + '.tmp', Buffer.concat(b.chunks)); renameSync(f + '.tmp', f); total += b.off; }
  const lufs = Object.values(entries).map((e) => e.lufs);
  const manifest = { version: 1, engine: 'talk-hosts (VOICEPICK 15 Dec): kokoro-82m blends and presets; phoneme-rule accents for boards, marisol, rico', sampleRate: SR, format: 'mp3-mono', created: new Date().toISOString(),
    clips: Object.keys(entries).length, bytes: total, lufs: lufs.length ? { min: Math.min(...lufs), max: Math.max(...lufs) } : null, peakMax: lufs.length ? Math.max(...Object.values(entries).map((e) => e.peak)) : null, entries };
  const mf = join(OUT, 'manifest-talk.json'); writeFileSync(mf + '.tmp', JSON.stringify(manifest)); renameSync(mf + '.tmp', mf);
  console.log(JSON.stringify({ clips: manifest.clips, bytes: total, lufs: manifest.lufs, peakMax: manifest.peakMax, stats }, null, 1));
} else { console.error('usage: bake-hosts.mjs plan|post --work <dir> [--out public/voice]'); process.exit(2); }
