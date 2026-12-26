// node scripts/dev/review/viewer/build.mjs <out dir>: writes viewer.js (builders, textures and fonts inside) and viewer-people.bin.
// A small build of its own: the game's vite config is not used and nothing in src/ changes.
import { build } from 'vite';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '../../../..'), out = resolve(process.argv[2]);
const sharp = (await import('sharp').catch(() => null))?.default;

/** textures: re-encoded smaller, 512 pixels at most: the page is opened on a phone; the people shapes travel in their own file, so their urls are left empty */
const assets = {
  name: 'viewer-assets', enforce: 'pre',
  async load(id) {
    const file = id.split('?')[0];
    if (/assets[\\/]models[\\/].+\.glb$/.test(file)) return 'export default "";';
    if (/src[\\/]assets[\\/].+\.jpe?g$/.test(file)) {
      let buf = await readFile(file);
      if (sharp) { const small = await sharp(buf).resize(512, 512, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 60, mozjpeg: true }).toBuffer(); if (small.length < buf.length) buf = small; }
      return `export default "data:image/jpeg;base64,${buf.toString('base64')}";`;
    }
    return null;
  },
};
await build({
  configFile: false, root, logLevel: 'warn', base: './', resolve: { alias: { '@': resolve(root, 'src') } }, plugins: [assets],
  build: {
    outDir: out, emptyOutDir: false, copyPublicDir: false, target: 'es2022', assetsInlineLimit: 100_000_000, reportCompressedSize: false, chunkSizeWarningLimit: 9000, modulePreload: false,
    lib: { entry: resolve(import.meta.dirname, 'viewer.ts'), formats: ['es'], fileName: () => 'viewer.js' },
    minify: true,
    rolldownOptions: { output: { codeSplitting: false } },
  },
  define: { 'process.env.NODE_ENV': '"production"' },
});

const dir = resolve(root, 'src/assets/models/people');
const files = (await readdir(dir)).filter((f) => f.endsWith('.glb')).sort();
const data = await Promise.all(files.map((f) => readFile(resolve(dir, f))));
let index = Buffer.from(JSON.stringify(files.map((f, i) => [f, data[i].length])));
const head = Buffer.alloc(4); head.writeUInt32LE(index.length);
await writeFile(resolve(out, 'viewer-people.bin'), Buffer.concat([head, index, ...data]));
