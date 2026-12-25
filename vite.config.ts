import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { STORY_POSTERS } from './src/ui/posterList.ts';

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
 * The first story poster, in the page itself (SCREENS, 24 Dec): it is on screen while the script is still loading, and the loading
 * screen (src/render/Loading.ts) takes it over without a jump. Same markup and classes as src/ui/posters.ts. Hosted build only.
 */
function bootPosterTags() {
    const p = STORY_POSTERS[0];
    if (!p) return [];
    const u = (layer: string): string => `./art/posters/${p.id}-${layer}.webp`;
    return [
      { tag: 'link', attrs: { rel: 'preload', as: 'image', href: u('bg'), media: '(min-aspect-ratio: 1/1)', fetchpriority: 'high' }, injectTo: 'head-prepend' as const },
      { tag: 'link', attrs: { rel: 'preload', as: 'image', href: u('bg-p'), media: '(max-aspect-ratio: 1/1)', fetchpriority: 'high' }, injectTo: 'head-prepend' as const },
      { tag: 'link', attrs: { rel: 'preload', as: 'image', href: u('fig'), fetchpriority: 'high' }, injectTo: 'head-prepend' as const },
      {
        tag: 'div', attrs: { id: 'ld-boot', 'aria-hidden': 'true' }, injectTo: 'body-prepend' as const,
        children: `<div class="po-stage"><div class="po on first" style="--x:${p.x};--h:${p.h};--xp:${p.xp};--hp:${p.hp}"><div class="po-frame"><picture><source media="(max-aspect-ratio: 1/1)" srcset="${u('bg-p')}"><img class="po-bg" alt="" src="${u('bg')}"></picture></div><div class="po-clip"><img class="po-fig" alt="" src="${u('fig')}"></div></div></div>`,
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

export default defineConfig({
  // ra-nyc DJ-set API: same-origin proxy in dev and `vite preview` (the hosted build has the same rewrite in vercel.json)
  server: { proxy: { '/ra-api': { target: 'https://ra-nyc.vercel.app', changeOrigin: true, rewrite: (p: string) => p.replace(/^\/ra-api/, '/api') } } },
  preview: { proxy: { '/ra-api': { target: 'https://ra-nyc.vercel.app', changeOrigin: true, rewrite: (p: string) => p.replace(/^\/ra-api/, '/api') } } },
  base: './',
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  plugins: hosted ? [webAppTags] : [liteArtifactTextures, viteSingleFile()],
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
