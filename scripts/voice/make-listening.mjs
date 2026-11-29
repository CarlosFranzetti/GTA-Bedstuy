#!/usr/bin/env node
// VOICEBAKE: builds the owner's listening folder from the baked talk-host clips, as they sound in the game (through the real radio chain).
//   NODE_PATH=/opt/node-tools/node_modules:$PWD/node_modules node scripts/voice/make-listening.mjs <workDir> <outDir> [perHost=10]
// 1. picks `perHost` clips per host from public/voice/manifest-talk.json (evenly through the show lines, 1.5 to 9 s long)
// 2. slices them out of the banks, renders them through fx.ts' radioChain in Chromium (scripts/voice/voicefx-render.mjs)
// 3. encodes mono 24 kHz MP3 64 kbit/s and writes index.html (plain audio players, no external requests) and clips.json
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [work, out, per = '10', extraArg = ''] = process.argv.slice(2);
// extraArg: `who=file.mp3|text;who=file.mp3|text` extra clips (the 27 Nov samples, recorded with the same settings) to top up a host that has fewer than `per` baked clips
const root = resolve(new URL('../..', import.meta.url).pathname);
const man = JSON.parse(readFileSync(join(root, 'public/voice/manifest-talk.json'), 'utf8'));
const names = { buck: 'Buck Mercer', abernathy: 'Mr. Abernathy', candace: 'Candace Prowse' };
const voice = { buck: 'Chatterbox, built-in voice', abernathy: 'Kokoro blend (60 percent bm_fable, 40 percent bm_lewis)', candace: 'Kokoro af_alloy' };
const src = join(work, 'listen-src'); const dst = resolve(out);
rmSync(src, { recursive: true, force: true }); mkdirSync(src, { recursive: true }); mkdirSync(dst, { recursive: true });
const picked = [];
for (const who of Object.keys(names)) {
  const all = Object.values(man.entries).filter((e) => e.who === who && e.dur >= 1.5 && e.dur <= 9);
  const n = Math.min(+per, all.length);
  for (let i = 0; i < n; i++) { const e = all[Math.floor((i * all.length) / n)]; picked.push({ who, e }); }
}
const files = [];
picked.forEach(({ who, e }, i) => {
  const name = `${who}-${String((picked.filter((p, j) => j < i && p.who === who).length) + 1).padStart(2, '0')}`;
  const bytes = readFileSync(join(root, 'public/voice', e.file)).subarray(e.off, e.off + e.len);
  writeFileSync(join(src, `${name}.mp3`), bytes);
  files.push({ name, who, text: e.text, dur: e.dur });
});
for (const spec of extraArg.split(';').filter(Boolean)) {
  const [head, text] = spec.split('|'); const [who, file] = head.split('=');
  const n = files.filter((f) => f.who === who).length;
  const name = `${who}-${String(n + 1).padStart(2, '0')}-sample`;
  writeFileSync(join(src, `${name}.mp3`), readFileSync(file));
  const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString();
  files.push({ name, who, text: `${text} (27 Nov sample, same settings, not yet in the game)`, dur });
}
const env = { ...process.env, SWARM_LIGHT: '1' };
const r = spawnSync(join(root, 'scripts/swarm-render.sh'), ['node', join(root, 'scripts/voice/voicefx-render.mjs'), join(work, 'listen-fx'), ...files.map((f) => join(src, `${f.name}.mp3`))], { stdio: 'inherit', env, cwd: root });
if (r.status !== 0) process.exit(r.status ?? 1);
let bytes = 0;
for (const f of files) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(work, 'listen-fx', `${f.name}.radio.wav`), '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '64k', join(dst, `${f.name}.mp3`)]);
  bytes += readFileSync(join(dst, `${f.name}.mp3`)).length;
}
writeFileSync(join(dst, 'clips.json'), JSON.stringify(files, null, 1));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sections = Object.keys(names).map((who) => {
  const list = files.filter((f) => f.who === who);
  return `<section><h2>${names[who]} <small>${esc(voice[who])}; ${list.length} clips</small></h2>${list.map((f) => `<div class="c"><audio controls preload="none" src="${f.name}.mp3"></audio><p><b>${f.name}</b> (${f.dur.toFixed(1)} s) ${esc(f.text)}</p></div>`).join('')}</section>`;
}).join('\n');
writeFileSync(join(dst, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Three hosts: how they sound in the game</title>
<style>:root{color-scheme:light dark}body{font:16px/1.45 system-ui,sans-serif;max-width:46rem;margin:0 auto;padding:1rem 16px 3rem}h1{font-size:1.4rem}h2{font-size:1.1rem;margin-top:2rem}small{font-weight:400;opacity:.7}.c{margin:.6rem 0}.c p{margin:.2rem 0;font-size:.9rem}audio{width:100%;max-width:100%}</style></head><body>
<h1>Three hosts, as they will sound in the game</h1><p>Each clip is a finished game clip (the baked MP3 from the voice pack) played through the game's radio polish chain, rendered offline. Press play. Nothing loads until you do.</p>
${sections}
</body></html>`);
console.log(JSON.stringify({ clips: files.length, bytes }));
