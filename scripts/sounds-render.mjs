// SOUNDS (1 Dec): bed loudness table, and horn renders.
//   NODE_PATH=/opt/node-tools/node_modules:$PWD/node_modules SWARM_LIGHT=1 scripts/swarm-render.sh node scripts/sounds-render.mjs beds [--src dir] [--tag name]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const a = process.argv.slice(2);
const mode = a[0] ?? 'beds';
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const out = resolve(arg('out', '/tmp/claude-0/-home-user-GTA-Bedstuy/b724b335-0535-5878-9045-0474ae836c7e/scratchpad/sounds'));
const tag = arg('tag', 'after');
mkdirSync(out, { recursive: true });
const entry = mode === 'beds' ? 'scripts/sounds-beds.ts' : 'scripts/sounds-horns.ts';
const js = execFileSync('npx', ['--no-install', 'esbuild', entry, '--bundle', '--format=iife', '--target=es2022', `--alias:@=${resolve(arg('src', 'src'))}`, '--log-level=error'], { maxBuffer: 1 << 28 }).toString();
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERR', e.message.slice(0, 400)));
await page.setContent('<html><body></body></html>');
await page.addScriptTag({ content: js });
if (mode === 'beds') {
  const r = await page.evaluate(() => window.sounds.beds());
  writeFileSync(`${out}/beds_${tag}.json`, JSON.stringify(r, null, 1));
  console.log('bus', JSON.stringify(r.busInfo));
  for (const b of r.beds) console.log(b.name.padEnd(26), b.lufs);
}
if (mode === 'horns') {
  const r = await page.evaluate(() => window.sounds.horns());
  const dir = resolve(arg('wavdir', out + '/horns_' + tag)); mkdirSync(dir, { recursive: true });
  for (const h of r.horns) { writeFileSync(`${dir}/${h.name}.wav`, Buffer.from(h.wav, 'base64')); delete h.wav; }
  writeFileSync(`${out}/horns_${tag}.json`, JSON.stringify(r, null, 1));
  for (const h of r.horns) console.log(h.name.padEnd(24), JSON.stringify(h));
}
await browser.close();
