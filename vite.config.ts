import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import path from 'node:path';
import { readdir, readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { PAINTED } from './src/ui/paintedList.ts';

/**
 * Two builds from one codebase (docs/swarm/PRD.md section 2.3):
 *  - default (`npm run build`, `npm run artifact`): everything inlined into dist/index.html (single-file artifact).
 *  - hosted  (`VITE_HOSTED=1`, `npm run build:hosted`): normal multi-file output with hashed assets, three.js in its own
 *    chunk, textures emitted as files (served and cached by the host) instead of base64 data URIs.
 */
const hosted = process.env.VITE_HOSTED === '1';

/** Installable web app (Chrome "Install", Safari "Add to Dock"): manifest + meta tags, hosted build only. The single-file artifact page is rebuilt from its title / styles / body by scripts/make-artifact.mjs and cannot carry them. */
const webAppTags = {
  name: 'gta-bedstuy-webapp-tags',
  // The /radio/ page (RADIOPAGE) writes its own head: these relative hrefs are right for the root page only.
  transformIndexHtml: (_html: string, ctx: { path?: string }) => (ctx?.path ?? '').startsWith('/radio/') ? [] : [
    { tag: 'link', attrs: { rel: 'manifest', href: './manifest.webmanifest' }, injectTo: 'head' as const },
    { tag: 'meta', attrs: { name: 'theme-color', content: '#0b0b10' }, injectTo: 'head' as const },
    { tag: 'meta', attrs: { name: 'mobile-web-app-capable', content: 'yes' }, injectTo: 'head' as const },
    { tag: 'meta', attrs: { name: 'apple-mobile-web-app-capable', content: 'yes' }, injectTo: 'head' as const },
    { tag: 'meta', attrs: { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' }, injectTo: 'head' as const },
    { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: 'Bed-Stuy' }, injectTo: 'head' as const },
    { tag: 'link', attrs: { rel: 'apple-touch-icon', href: './icons/apple-touch-icon.png' }, injectTo: 'head' as const },
    { tag: 'link', attrs: { rel: 'icon', type: 'image/svg+xml', href: './icons/icon.svg' }, injectTo: 'head' as const },
    ...bootPosterTags(),
  ],
};

/**
 * The first painted loading picture, in the page itself (SCREENS 24 Dec, LOADART4 26 Dec): it is on screen while the script is still
 * loading, and the loading screen (src/render/Loading.ts) takes it over without a jump. Same markup and classes as src/ui/painted.ts.
 * Hosted build only.
 */
function bootPosterTags() {
    const p = PAINTED[0];
    if (!p) return [];
    const u = (shape: string): string => `./art/painted/${p.id}${shape}.webp`;
    const up = '(max-aspect-ratio: 1/1)', wide = '(min-aspect-ratio: 19/10)';
    const preload = (shape: string, media: string) => ({ tag: 'link', attrs: { rel: 'preload', as: 'image', href: u(shape), media, fetchpriority: 'high' }, injectTo: 'head-prepend' as const });
    return [
      preload('', '(min-aspect-ratio: 1001/1000) and (max-aspect-ratio: 1899/1000)'),
      preload('-p', up),
      preload('-w', wide),
      {
        tag: 'div', attrs: { id: 'ld-boot', 'aria-hidden': 'true' }, injectTo: 'body-prepend' as const,
        children: `<div class="pa-stage"><picture class="pa on first" style="--pos:${p.pos};--pos-up:${p.posUp}"><source media="${up}" srcset="${u('-p')}"><source media="${wide}" srcset="${u('-w')}"><img alt="" src="${u('')}"></picture></div>`,
      },
    ];
}

/**
 * Lite single-file artifact (ENGINE, 11 Nov; docs/swarm/plans/stage14.md Phase 0): the world normal maps
 * (src/assets/textures/*_normal.jpg, ~3.5 MB as base64) are replaced by a 1x1 flat normal (128,128,255) in the single-file
 * build only. Hosted and native builds keep every map. What the artifact loses: brick, asphalt and roof surface relief
 * (the phone tier already strips normal maps at runtime).
 */
const FLAT_NORMAL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoaPgPAAODAgAApfuJAAAAAElFTkSuQmCC';
const LITE_JPEG_QUALITY = Number(process.env.LITE_JPEG_QUALITY ?? 72);
const liteArtifactTextures = {
  name: 'gta-bedstuy-lite-artifact-textures',
  enforce: 'pre' as const,
  async load(id: string) {
    const file = id.split('?')[0];
    if (/[\\/]src[\\/]assets[\\/]textures[\\/][a-z_]+_normal\.jpg$/.test(file)) return `export default ${JSON.stringify(FLAT_NORMAL)};`;
    // FACES6: the single file carries the small copy of the faces' picture layer (128 px a face, not 256)
    if (/[\\/]src[\\/]assets[\\/]faces[\\/]faces\.jpg$/.test(file)) return `export default ${JSON.stringify('data:image/jpeg;base64,' + (await readFile(file.replace(/faces\.jpg$/, 'faces-lite.jpg'))).toString('base64'))};`;
    // Single file only (15 Dec): every other inlined JPEG is re-encoded at LITE_JPEG_QUALITY, same pixel size, to win back
    // room under the 12 MB budget. Hosted and native builds never run this plugin and keep the original files.
    if (/[\\/]src[\\/]assets[\\/].+\.jpe?g$/.test(file) && !id.includes('?')) {
      const src = await readFile(file);
      // sharp is loaded here, not at the top: the hosted build (Vercel) must not need it. Without it the file is inlined as is.
      const sharp = await import('sharp').then((m) => m.default, () => null);
      if (!sharp) return `export default ${JSON.stringify('data:image/jpeg;base64,' + src.toString('base64'))};`;
      const out = await sharp(src).jpeg({ quality: LITE_JPEG_QUALITY, mozjpeg: true }).toBuffer();
      const best = out.length < src.length ? out : src;
      return `export default ${JSON.stringify('data:image/jpeg;base64,' + best.toString('base64'))};`;
    }
    return null;
  },
};

/**
 * CAMEOS' FILES (docs/swarm/tasks/MCBIBBIMS4.md, FRIENDS1.md): they live under cameo/, not in public/, so a build without one holds nothing
 * of them. Each folder ships only with its switch on (hosted, and not `VITE_MCBIBBIMS=0` or `VITE_FRIENDS=0`: the rules the game's code
 * reads, src/entities/models/cameoOn.ts); then the dev server serves its files and the build copies them into `rocket/`, adding their rows
 * to the index.json files there. A folder's `painted/` holds that person's loading pictures: they go into `art/painted/` (src/ui/paintedCameos.ts).
 */
function cameoPeople(): Plugin {
  const pub = path.resolve(import.meta.dirname, 'public/rocket');
  let dirs: string[] = [], out = '';
  const rows = async (file: string): Promise<unknown[]> => JSON.parse(await readFile(file, 'utf8')) as unknown[];
  const merged = async (set: string, base: string): Promise<string> => {
    const all = await rows(base);
    for (const d of dirs) all.push(...await rows(`${d}/${set}index.json`));
    return `[\n${all.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`;
  };
  return {
    name: 'gta-bedstuy-cameo',
    configResolved(c) {
      const hosted = c.env.VITE_HOSTED === '1', at = (d: string): string => path.resolve(import.meta.dirname, 'cameo', d);
      dirs = [...(hosted && c.env.VITE_MCBIBBIMS !== '0' ? [at('rocket')] : []), ...(hosted && c.env.VITE_FRIENDS !== '0' ? [at('losfiesta'), at('berserker')] : [])];
      out = path.resolve(c.root, c.build.outDir, 'rocket');
    },
    configureServer(server) {
      if (!dirs.length) return;
      server.middlewares.use((req, res, next) => {
        const pic = /\/art\/painted\/([a-z-]+\.webp)$/.exec((req.url ?? '').split('?')[0]!), from = pic && dirs.find((d) => existsSync(`${d}/painted/${pic[1]}`));
        if (pic && from) { void readFile(`${from}/painted/${pic[1]}`).then((b) => { res.setHeader('Content-Type', 'image/webp'); res.end(b); }, next); return; }
        const m = /\/rocket\/((?:low\/)?)([a-z0-9_]+\.(?:glb|mask\.png|[a-z]+\.webp|json))$/.exec((req.url ?? '').split('?')[0]!);
        if (!m) return next();
        const [, set, file] = m as unknown as [string, string, string];
        const dir = dirs.find((d) => existsSync(`${d}/${set}${file}`));
        if (!dir) return next();
        const body = file === 'index.json' ? merged(set, `${pub}/${set}index.json`) : readFile(`${dir}/${set}${file}`);
        void body.then((b) => { res.setHeader('Content-Type', file.endsWith('json') ? 'application/json' : file.endsWith('png') ? 'image/png' : file.endsWith('webp') ? 'image/webp' : 'model/gltf-binary'); res.end(b); }, next);
      });
    },
    async closeBundle() {
      if (!dirs.length || !existsSync(`${out}/index.json`)) return;
      const art = path.resolve(out, '../art/painted'); await mkdir(art, { recursive: true });
      for (const dir of dirs) if (existsSync(`${dir}/painted`)) for (const f of await readdir(`${dir}/painted`)) await copyFile(`${dir}/painted/${f}`, `${art}/${f}`);
      for (const set of ['', 'low/']) {
        await mkdir(`${out}/${set}`, { recursive: true });
        // FRIENDS4: `looks` are a friend's other looks, pictures as `night` is
        for (const dir of dirs)
          for (const e of await rows(`${dir}/${set}index.json`) as { file: string; mask: string; night?: { file: string }; looks?: Record<string, { file: string }> }[])
            for (const f of [e.file, e.mask, ...(e.night ? [e.night.file] : []), ...Object.values(e.looks ?? {}).map((l) => l.file)]) await copyFile(`${dir}/${set}${f}`, `${out}/${set}${f}`);
        await writeFile(`${out}/${set}index.json`, await merged(set, `${out}/${set}index.json`));
      }
    },
  };
}

export default defineConfig({
  // ra-nyc DJ-set API: same-origin proxy in dev and `vite preview` (the hosted build has the same rewrite in vercel.json)
  server: { proxy: { '/ra-api': { target: 'https://ra-nyc.vercel.app', changeOrigin: true, rewrite: (p: string) => p.replace(/^\/ra-api/, '/api') } } },
  preview: { proxy: { '/ra-api': { target: 'https://ra-nyc.vercel.app', changeOrigin: true, rewrite: (p: string) => p.replace(/^\/ra-api/, '/api') } } },
  base: './',
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  plugins: hosted ? [webAppTags].concat(cameoPeople()) : [liteArtifactTextures, viteSingleFile()],
  build: hosted
    ? {
        target: 'es2022',
        assetsInlineLimit: 4096,
        cssCodeSplit: true,
        reportCompressedSize: false,
        chunkSizeWarningLimit: 1500,
        rolldownOptions: {
          // RADIOPAGE: the hosted build has a second page, /radio/ (radio/index.html), that runs the game's radio without the game.
          // The single-file build below has one input and never reads radio/.
          input: { main: path.resolve(import.meta.dirname, 'index.html'), radio: path.resolve(import.meta.dirname, 'radio/index.html') },
          output: {
            codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 10 }] },
            entryFileNames: 'assets/[name]-[hash].js',
            chunkFileNames: 'assets/[name]-[hash].js',
            assetFileNames: 'assets/[name]-[hash][extname]',
          },
        },
      }
    : { target: 'es2022', assetsInlineLimit: 100_000_000, cssCodeSplit: false, reportCompressedSize: false },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['tests/unit/setup-missions.ts'],
    testTimeout: 30_000,
  },
});
