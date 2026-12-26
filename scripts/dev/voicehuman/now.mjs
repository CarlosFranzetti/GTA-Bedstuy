// node scripts/dev/voicehuman/now.mjs <workdir>: writes <workdir>/now.json (the game's own schedule for the two shows).
import { build } from 'vite'; import { resolve } from 'node:path'; import { readFileSync, writeFileSync } from 'node:fs';
const W = resolve(process.argv[2]), R = process.cwd();
await build({ configFile: false, root: R, logLevel: 'error', resolve: { alias: { '@': resolve(R, 'src') } }, define: { 'import.meta.env.VITE_HOSTED': '"1"' },
  build: { ssr: resolve(R, 'scripts/dev/voicehuman/now-entry.ts'), outDir: W + '/ssr', emptyOutDir: true, copyPublicDir: false, rollupOptions: { output: { entryFileNames: 'now.mjs' } } } });
const j = (f) => JSON.parse(readFileSync(resolve(R, f), 'utf8'));
const d = await (await import(W + '/ssr/now.mjs')).samples({ ...j('public/voice/manifest.json').entries, ...j('public/voice/manifest-talk.json').entries }, j('public/voice/themes/index.json'));
writeFileSync(W + '/now.json', JSON.stringify(d.out)); process.exit(0);
