// PARKED: compares two pictures of the same view (parked-shoot.mjs, builder on and off).
//   node scripts/dev/parked-diff.mjs <a.jpg> <b.jpg> [<diff.png>]
// Prints the share of pixels whose largest channel difference is over 12 and over 40 of 255, and the mean difference; writes the
// difference (times 4) as a picture when asked. Two JPEGs of the same frame differ by nothing; of two runs, by what moved.
import sharp from 'sharp';
const [pa, pb, out] = process.argv.slice(2);
const A = await sharp(pa).raw().toBuffer({ resolveWithObject: true }), B = await sharp(pb).raw().toBuffer({ resolveWithObject: true });
if (A.info.width !== B.info.width || A.info.height !== B.info.height) { console.log(JSON.stringify({ fatal: 'sizes differ' })); process.exit(1); }
const ch = A.info.channels, n = A.info.width * A.info.height, d = Buffer.alloc(n * 3);
let over12 = 0, over40 = 0, sum = 0, box = [Infinity, Infinity, -1, -1];
for (let i = 0; i < n; i++) {
  let m = 0;
  for (let c = 0; c < 3; c++) { const v = Math.abs(A.data[i * ch + c] - B.data[i * ch + c]); if (v > m) m = v; d[i * 3 + c] = Math.min(255, v * 4); }
  sum += m; if (m > 12) over12++;
  if (m > 40) { over40++; const x = i % A.info.width, y = (i / A.info.width) | 0; box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; }
}
if (out) await sharp(d, { raw: { width: A.info.width, height: A.info.height, channels: 3 } }).png().toFile(out);
console.log(JSON.stringify({ pixels: n, over12Pct: +(over12 / n * 100).toFixed(3), over40Pct: +(over40 / n * 100).toFixed(3), mean: +(sum / n).toFixed(3), over40Box: over40 ? box : null }));
