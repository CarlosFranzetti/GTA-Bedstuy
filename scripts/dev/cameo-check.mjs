// Proves the cameo's switch on real builds: nothing of him (files, rows, names, flyer) with VITE_MCBIBBIMS=0 or in the single file, and all of it
// in a plain hosted build (so the search is known to find him). Exit 1 when any of that is not so.   node scripts/dev/cameo-check.mjs
import { execSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const files = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : [p]; });
const WORDS = /mcbibbims|afterloft|mcbibbims/i;
let bad = 0;
for (const [name, env, want] of [['hosted', { VITE_HOSTED: '1' }, true], ['hosted, VITE_MCBIBBIMS=0', { VITE_HOSTED: '1', VITE_MCBIBBIMS: '0' }, false], ['single file', { VITE_HOSTED: '', VITE_MCBIBBIMS: '1' }, false]]) {
  const out = mkdtempSync(join(tmpdir(), 'cameo-check-'));
  const base = { ...process.env }; delete base.VITE_MCBIBBIMS; delete base.VITE_HOSTED;
  execSync(`npx vite build --outDir ${out} --emptyOutDir`, { cwd: ROOT, env: { ...base, ...env }, stdio: 'ignore' });
  // text is searched with inlined data: URIs cut out (megabytes of base64 spell any four letters by chance); binaries by their file names
  const hits = files(out).filter((f) => WORDS.test(f.slice(out.length)) || (/\.(js|json|html|css|txt|webmanifest)$/.test(f) && WORDS.test(readFileSync(f, 'utf8').replace(/data:[a-z/+-]+;base64,[A-Za-z0-9+/=]+/g, ''))));
  const ok = want ? hits.length > 0 : hits.length === 0;
  if (!ok) bad = 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${files(out).length} files, ${hits.length} with him`, hits.map((f) => f.slice(out.length + 1)).join(' '));
  rmSync(out, { recursive: true, force: true });
}
process.exit(bad);
