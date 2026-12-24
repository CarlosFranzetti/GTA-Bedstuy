#!/usr/bin/env node
/**
 * Where the street trees really stand, for the real map (REAL PATH ONLY: hosted and native builds, never the single file).
 *   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node scripts/fetch-tree-points.mjs
 * Source: NYC Parks "Forestry Tree Points" (data.cityofnewyork.us hn5i-inap, NYC Open Data), the Parks Department's live tree
 * inventory and the successor of the 2015 Street Tree Census for where a tree is today. Kept: standing trees (tpstructure 'Full',
 * not dead) within a sidewalk's reach of a street of the R4 net. Writes public/data/real/trees.bin:
 *   'TRE1', uint32 count, then per tree int16 x, int16 z (quarter metres, REAL_FRAME), uint8 (round(dbh / 3) << 4 | species class)
 * Species classes: 0 other, 1 plane, 2 honey locust, 3 pear, 4 oak, 5 maple, 6 ginkgo, 7 linden, 8 small ornamental,
 * 9 deciduous conifer (dawn redwood, bald cypress, larch).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/data/real/trees.bin');
const UA = { 'User-Agent': 'open-data-client/1.0' };

const vite = await createServer({ configFile: false, root: ROOT, appType: 'custom', logLevel: 'silent', resolve: { alias: { '@': path.join(ROOT, 'src') } }, server: { middlewareMode: true, ws: false }, optimizeDeps: { noDiscovery: true } });
const geom = await vite.ssrLoadModule('/src/world/roadnet/geom.ts');
const { RoadNet } = await vite.ssrLoadModule('/src/world/roadnet/RoadNet.ts');
await vite.close();
const proj = geom.makeFrameProjection(geom.REAL_FRAME);
const net = RoadNet.fromJson(JSON.parse(fs.readFileSync(path.join(ROOT, 'src/world/data/roadnet-r4.json'), 'utf8')));

// spatial hash of the street segments, each with how far from the centreline a street tree may stand
const CELL = 64;
const hash = new Map();
net.edges.forEach((E, e) => {
  if (E.level !== 0 || E.cls === 'highway' || E.cls === 'ramp' || E.cls === 'ped') return;
  const L = net.lengths[e];
  let a = net.pointAt(e, 0).p;
  for (let s = 8; s < L + 8; s += 8) {
    const b = net.pointAt(e, Math.min(L, s)).p;
    const seg = { a, b, reach: E.width / 2 + Math.max(E.sidewalk, 3) + 2.5 };
    for (let i = Math.floor((Math.min(a.x, b.x) - 16) / CELL); i <= Math.floor((Math.max(a.x, b.x) + 16) / CELL); i++) {
      for (let j = Math.floor((Math.min(a.z, b.z) - 16) / CELL); j <= Math.floor((Math.max(a.z, b.z) + 16) / CELL); j++) {
        const k = `${i},${j}`;
        (hash.get(k) ?? hash.set(k, []).get(k)).push(seg);
      }
    }
    a = b;
  }
});
const nearStreet = (p) => (hash.get(`${Math.floor(p.x / CELL)},${Math.floor(p.z / CELL)}`) ?? []).some(({ a, b, reach }) => {
  const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)) : 0;
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t) <= reach;
});

const b = net.bounds;
const corners = [[b.minX - 50, b.minZ - 50], [b.maxX + 50, b.minZ - 50], [b.maxX + 50, b.maxZ + 50], [b.minX - 50, b.maxZ + 50]].map(([x, z]) => proj.toLonLat({ x, z }));
const lats = corners.map((c) => c[1]), lons = corners.map((c) => c[0]);
const where = `within_box(location,${Math.max(...lats)},${Math.min(...lons)},${Math.min(...lats)},${Math.max(...lons)}) AND tpstructure='Full' AND tpcondition!='Dead'`;
const rows = [];
for (let off = 0; ; off += 10000) {
  const q = new URLSearchParams({ $select: 'dbh,genusspecies,geometry', $where: where, $limit: '10000', $offset: String(off), $order: 'objectid' });
  const res = await fetch(`https://data.cityofnewyork.us/resource/hn5i-inap.json?${q}`, { headers: UA });
  const page = await res.json();
  if (!Array.isArray(page)) throw new Error(JSON.stringify(page).slice(0, 200));
  rows.push(...page);
  if (page.length < 10000) break;
}

const CLASSES = [[/platanus/i, 1], [/gleditsia/i, 2], [/pyrus/i, 3], [/quercus/i, 4], [/acer/i, 5], [/ginkgo/i, 6], [/tilia/i, 7], [/malus|prunus|cercis|lagerstroemia|syringa|crataegus|cornus|amelanchier/i, 8], [/metasequoia|taxodium|larix/i, 9]];
const cls = (s) => { for (const [re, c] of CLASSES) if (re.test(s ?? '')) return c; return 0; };
const trees = [];
for (const r of rows) {
  const m = /POINT\s*\(([-\d.]+) ([-\d.]+)\)/.exec(typeof r.geometry === 'string' ? r.geometry : '');
  if (!m) continue;
  const p = proj.toGrid(Number(m[1]), Number(m[2]));
  if (!nearStreet(p)) continue;
  trees.push([Math.round(p.x * 4), Math.round(p.z * 4), (Math.min(15, Math.max(1, Math.round((Number(r.dbh) || 3) / 3))) << 4) | cls(r.genusspecies)]);
}
const buf = Buffer.alloc(8 + trees.length * 5);
buf.write('TRE1', 0, 'ascii');
buf.writeUInt32LE(trees.length, 4);
trees.forEach(([x, z, s], i) => { buf.writeInt16LE(x, 8 + i * 5); buf.writeInt16LE(z, 10 + i * 5); buf.writeUInt8(s, 12 + i * 5); });
fs.writeFileSync(OUT, buf);
console.log(`fetched ${rows.length}, kept ${trees.length}, ${(buf.length / 1024).toFixed(1)} kB`);
