// ARCADE3: a throwaway hosted build whose __gtaDebug also carries `interiors` (rooms and fronts only move in the frame loop, which
// the shot script stops). main.ts itself is not touched.  node scripts/dev/arcade3-build.mjs <outDir>
import { build } from 'vite';
import { resolve } from 'node:path';
process.env.VITE_HOSTED = '1';
await build({
  root: resolve(import.meta.dirname, '../..'),
  build: { outDir: resolve(process.argv[2]), emptyOutDir: true },
  logLevel: 'warn',
  plugins: [{ name: 'arcade3-debug', enforce: 'pre', transform(code, id) { if (id.endsWith('/src/main.ts')) { const a = 'cam, saves, map, audio, transit: world.transit,'; if (!code.includes(a)) throw new Error('no debug hook'); return code.replace(a, `${a} interiors,`); } } }],
});
