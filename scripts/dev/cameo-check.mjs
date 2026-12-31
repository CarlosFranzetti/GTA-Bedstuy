// Proves the cameos' switches on real builds: nothing of McBibbims (files, rows, names, flyer) with VITE_MCBIBBIMS=0 or in the single file, nothing
// of the two friends (FRIENDS1) with VITE_FRIENDS=0 or in the single file, and all of it in a plain hosted build (so the search is known to find
// them). Exit 1 when any of that is not so.   node scripts/dev/cameo-check.mjs
import { execSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const files = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : [p]; });
// no space in either: the credits' own "Los Fiesta" is not the cameo
const WHO = { him: /mcbibbims|afterloft/i, friends: /losfiesta|berserker|vellora/i }; // vellora: the maker's word on ITALO's lid, only in the car's own file
let bad = 0;
for (const [name, env, want] of [
  ['hosted', { VITE_HOSTED: '1' }, { him: true, friends: true }],
  ['hosted, VITE_MCBIBBIMS=0', { VITE_HOSTED: '1', VITE_MCBIBBIMS: '0' }, { him: false, friends: true }],
  ['hosted, VITE_FRIENDS=0', { VITE_HOSTED: '1', VITE_FRIENDS: '0' }, { him: true, friends: false }],
  ['single file', { VITE_HOSTED: '', VITE_MCBIBBIMS: '1', VITE_FRIENDS: '1' }, { him: false, friends: false }],
]) {
  const out = mkdtempSync(join(tmpdir(), 'cameo-check-'));
  const base = { ...process.env }; delete base.VITE_MCBIBBIMS; delete base.VITE_HOSTED; delete base.VITE_FRIENDS;
  execSync(`npx vite build --outDir ${out} --emptyOutDir`, { cwd: ROOT, env: { ...base, ...env }, stdio: 'ignore' });
  // text is searched with inlined data: URIs cut out (megabytes of base64 spell any four letters by chance); binaries by their file names
  const texts = files(out).map((f) => [f.slice(out.length + 1), /\.(js|json|html|css|txt|webmanifest)$/.test(f) ? readFileSync(f, 'utf8').replace(/data:[a-z/+-]+;base64,[A-Za-z0-9+/=]+/g, '') : '']);
  for (const [who, words] of Object.entries(WHO)) {
    const hits = texts.filter(([f, t]) => words.test(f) || words.test(t)).map(([f]) => f);
    const ok = want[who] ? hits.length > 0 : hits.length === 0;
    if (!ok) bad = 1;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}, ${who}: ${texts.length} files, ${hits.length} with ${who}`, hits.join(' '));
  }
  rmSync(out, { recursive: true, force: true });
}
process.exit(bad);
