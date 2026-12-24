// node scripts/dev/review/plan.mjs <out.json>
import { build } from 'vite'; import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import { resolve } from 'node:path'; import { tmpdir } from 'node:os';
const out = resolve(process.argv[2]), root = resolve(import.meta.dirname, '../../..'), dir = mkdtempSync(tmpdir() + '/plan-');
await build({ configFile: false, root, logLevel: 'error', resolve: { alias: { '@': resolve(root, 'src') } }, define: { 'import.meta.env.VITE_HOSTED': '"1"' },
  build: { ssr: resolve(root, 'scripts/dev/review/plan-entry.ts'), outDir: dir, emptyOutDir: true, copyPublicDir: false, rollupOptions: { output: { entryFileNames: 'plan.mjs' } } } });
const j = (f) => JSON.parse(readFileSync(resolve(root, 'src/audio/voice/shows', f), 'utf8'));
writeFileSync(out, JSON.stringify((await import(dir + '/plan.mjs')).plan(j('extra-shows.json'), j('writers-shows.json'))));
