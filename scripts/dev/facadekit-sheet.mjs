// FACADEKIT: joins before/after frames (facade2-shoot.mjs output folders) into one sheet, top row before, bottom row after.
// Usage: node scripts/dev/facadekit-sheet.mjs <beforeDir> <afterDir> <out.jpg> [names=front,oblique,close]
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
const sharp = createRequire(import.meta.url)('sharp');
const [b, a, out, names = 'front,oblique,close'] = process.argv.slice(2);
const ns = names.split(','); const W = 640, H = 360;
const comp = [];
for (const [r, dir] of [[0, b], [1, a]]) for (let i = 0; i < ns.length; i++) {
  const f = `${dir}/${ns[i]}.jpg`; if (!existsSync(f)) continue;
  comp.push({ input: await sharp(f).resize(W, H).toBuffer(), left: i * W, top: r * H });
}
await sharp({ create: { width: W * ns.length, height: H * 2, channels: 3, background: '#111' } }).composite(comp).jpeg({ quality: 88 }).toFile(out);
console.log('wrote', out, comp.length, 'frames');
