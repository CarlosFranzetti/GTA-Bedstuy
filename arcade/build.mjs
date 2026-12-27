// node arcade/build.mjs <out dir>: one index.html with everything in it (the game's own vite config is not used; nothing in src/ changes).
import { build } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const here = import.meta.dirname, root = resolve(here, '..'), out = resolve(process.argv[2]); await mkdir(out, { recursive: true });
const plugin = { name: 'arcade', enforce: 'pre', resolveId: (id) => (id === 'virtual:pedro' ? '\0pedro' : id === 'virtual:los' ? '\0los' : id === 'virtual:berserker' ? '\0berserker' : id === 'virtual:promoter' ? '\0promoter' : null),
  async load(id) {
    if (id === '\0pedro') { const row = JSON.parse(await readFile(`${root}/public/rocket/index.json`, 'utf8')).find((e) => e.name === 'Male_Adult_04'); return `export default ${JSON.stringify({ entry: row, glb: (await readFile(`${root}/public/rocket/${row.file}`)).toString('base64') })}`; }
    if (['\0los', '\0berserker', '\0promoter'].includes(id)) { const dir = `${root}/cameo/${{ '\0los': 'losfiesta', '\0berserker': 'berserker', '\0promoter': 'rocket' }[id]}`, row = JSON.parse(await readFile(`${dir}/index.json`, 'utf8'))[0]; return `export default ${JSON.stringify({ entry: row, glb: (await readFile(`${dir}/${row.file}`)).toString('base64') })}`; }
    if (/assets[\\/].+\.(glb|jpe?g|png|webp|mp3|bin)(\?.*)?$/.test(id)) return 'export default "";';        // the game's other people, walls and sounds are not in this room
    return null; } };
const r = await build({ configFile: false, root: here, logLevel: 'warn', resolve: { alias: { '@': resolve(root, 'src') } }, plugins: [plugin], define: { 'process.env.NODE_ENV': '"production"' },
  build: { write: false, target: 'es2022', copyPublicDir: false, assetsInlineLimit: 1e8, lib: { entry: resolve(here, 'src/main.ts'), formats: ['es'], fileName: () => 'app.js' }, minify: true, modulePreload: false, rolldownOptions: { output: { codeSplitting: false } } } });
const app = [r].flat()[0].output.find((o) => o.type === 'chunk').code;
const safe = (s) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const fonts = await Promise.all([['Press Start 2P', 'press-start-2p'], ['Bungee', 'bungee'], ['Lilita One', 'lilita-one'], ['Permanent Marker', 'permanent-marker'], ['Barlow Condensed', 'barlow-condensed-800i', 'font-style:italic;font-weight:800;']].map(async ([n, f, more = '']) => `@font-face{${more}font-family:"${n}";src:url(data:font/woff2;base64,${(await readFile(`${here}/fonts/${f}.woff2`)).toString('base64')}) format("woff2")}`));
const games = (await Promise.all(['sprites', 'sfx', 'levels', 'render', 'game'].map((f) => readFile(`${here}/games/aassmaster/${f}.js`, 'utf8')))).map((s) => `<script>\n${safe(s)}\n</script>`).join('\n');
const html = (await readFile(`${here}/index.html`, 'utf8')).replace('/*FONTS*/', () => fonts.join('\n')).replace('<!--GAMES-->', () => games).replace('<!--APP-->', () => `<script type="module">\n${safe(app)}\n</script>`);
await writeFile(`${out}/index.html`, html); console.log(out, Buffer.byteLength(html), 'bytes, app', app.length);
