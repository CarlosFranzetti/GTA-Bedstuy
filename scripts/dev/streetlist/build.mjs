// STREETLIST: the checklist of block faces for the owner's street pictures, from the game's own real map.
// Usage (repo root): node scripts/dev/streetlist/build.mjs   -> docs/swarm/STREETS.md and scripts/dev/streetlist/page.html
// Reads only repository data (NYC Open Data as the game ships it). Writes no house numbers and no tax-lot ids.
import { createServer } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../..', import.meta.url));
const json = (p) => JSON.parse(readFileSync(root + p, 'utf8'));
const server = await createServer({
  root, configFile: false, logLevel: 'error', appType: 'custom', resolve: { alias: { '@': root + 'src' } },
  server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const load = (p) => server.ssrLoadModule('/src/world/' + p);
const { RoadNet } = await load('roadnet/RoadNet.ts');
const { deriveGeometry } = await load('roadnet/derive.ts');
const { blockFaces } = await load('roadnet/faces.ts');
const { makeProjection } = await load('data/geo.ts');
const { placeLotsDetailed } = await load('roadnet/lotsReal.ts');
const { decodeLotTile } = await load('roadnet/lotTiles.ts');
const { LANDMARKS } = await load('landmarks/landmarks.ts');

const raw = RoadNet.fromJson(json('src/world/data/roadnet-r4.json'));
// the data spells it "Dekalb"
const net = new RoadNet({ ...raw.data, edges: raw.data.edges.map((e) => ({ ...e, name: e.name.replace('Dekalb', 'DeKalb') })) });
const derived = deriveGeometry(net);
const faces = blockFaces(net, derived);
const lots = [];
for (const k of Object.keys(json('public/data/real/lots-index.json').tiles))
  lots.push(...placeLotsDetailed(net, derived, faces, decodeLotTile(json(`public/data/real/lots-${k}.json`))).lots);
await server.close();

// where a new game starts (the home lot of the places table); distances only order the list, they are not written out
const homeBbl = json('src/world/data/places-real-r4.json').interiors.home.bbl;
const start = lots.find((l) => l.bbl === homeBbl).frontA;

const onFace = new Map(); // "block:face" -> lots
const faceOfBbl = new Map();
for (const l of lots) {
  const k = l.block + ':' + l.face;
  if (!onFace.has(k)) onFace.set(k, []);
  onFace.get(k).push(l);
  faceOfBbl.set(l.bbl, k);
}
const places = new Map(); // "block:face" -> invented landmark names already in the game there
for (const m of LANDMARKS) for (const bbl of m.lots) {
  const k = faceOfBbl.get(bbl);
  if (!k) continue;
  if (!places.has(k)) places.set(k, new Set());
  places.get(k).add(m.name);
}

const groups = new Map();
faces.forEach((list, b) => list.forEach((f, i) => {
  const e = net.edges[f.edge];
  if (!e.name || e.level !== 0 || ['highway', 'ramp', 'ped'].includes(e.cls)) return;
  const key = `${b}|${e.name}|${f.side}`;
  if (!groups.has(key)) groups.set(key, { name: e.name, cls: e.cls, out: f.side, parts: [] });
  groups.get(key).parts.push({ f, k: b + ':' + i });
}));

const OPP = { N: 'south', S: 'north', E: 'west', W: 'east' }; // the block looks OUT that way, so it is the other side of the street
const distSeg = (p, a, b) => {
  const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
};
// Where to stand for each picture, for links that OPEN Street View (Google Maps URLs, no key). Links only: Google's Geo Guidelines
// do not allow screenshots or saved copies, so nothing here fetches or keeps an image.
const proj = makeProjection({ lat: net.data.frame.lat0, lon: net.data.frame.lon0 }, -net.data.frame.rotDeg);
const spot = (eye, target) => {
  const e = proj.toLatLon(eye), t = proj.toLatLon(target);
  const h = (Math.atan2((t.lon - e.lon) * Math.cos(e.lat * Math.PI / 180), t.lat - e.lat) * 180 / Math.PI + 360) % 360;
  return [+e.lat.toFixed(6), +e.lon.toFixed(6), Math.round(h) % 360];
};
const onLine = (p, a, b) => {
  const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return { x: a.x + dx * t, z: a.z + dz * t };
};
const out = [];
for (const g of groups.values()) {
  const alongX = g.out === 'N' || g.out === 'S';
  const pos = (v) => (alongX ? net.nodes[v].p.x : net.nodes[v].p.z);
  const nodes = [...new Set(g.parts.flatMap(({ f }) => [net.edges[f.edge].a, net.edges[f.edge].b]))].sort((a, b) => pos(a) - pos(b));
  const cross = (v) => [...new Set(net.incident[v].map((i) => net.edges[i].name))].filter((n) => n && n !== g.name)[0] ?? null;
  const from = cross(nodes[0]), to = cross(nodes[nodes.length - 1]);
  const ls = g.parts.flatMap(({ k }) => onFace.get(k) ?? []);
  const built = ls.filter((l) => l.type !== 'vacant');
  const shops = built.filter((l) => l.type === 'mixeduse' || /^0?[45]$/.test(l.pluto?.lu ?? '')).length;
  const length = g.parts.reduce((s, { f }) => s + Math.hypot(f.b.x - f.a.x, f.b.z - f.a.z), 0);
  const names = [...new Set(g.parts.flatMap(({ k }) => [...(places.get(k) ?? [])]))];
  if (!built.length && !names.length && length < 40) continue; // slivers, traffic islands
  const dist = Math.min(...g.parts.map(({ f }) => distSeg(start, f.a, f.b)));
  const straight = Math.max(1, Math.ceil(Math.max(built.length / 2.5, length / 40)));
  // the pieces of this face in walking order, each with the centre line of its own stretch of street
  const run = g.parts.map(({ f }) => {
    const p = alongX ? 'x' : 'z', [a, b] = f.a[p] <= f.b[p] ? [f.a, f.b] : [f.b, f.a];
    return { a, b, len: Math.hypot(b.x - a.x, b.z - a.z), e: net.edges[f.edge] };
  }).sort((m, n) => (alongX ? m.a.x - n.a.x : m.a.z - n.a.z));
  const walk = (d) => {
    let r = run[0];
    for (r of run) { if (d <= r.len || r === run[run.length - 1]) break; d -= r.len; }
    const t = Math.max(0, Math.min(1, d / (r.len || 1)));
    return { r, p: { x: r.a.x + (r.b.x - r.a.x) * t, z: r.a.z + (r.b.z - r.a.z) * t } };
  };
  const across = (r, p) => spot(onLine(p, net.nodes[r.e.a].p, net.nodes[r.e.b].p), p);
  const look = [[], [], []];
  for (let i = 0; i < straight; i++) { const { r, p } = walk(length * (i + 0.5) / straight); look[0].push(across(r, p)); }
  if (from) look[1].push(spot(net.nodes[nodes[0]].p, walk(Math.min(14, length / 2)).p));
  if (to) look[1].push(spot(net.nodes[nodes[nodes.length - 1]].p, walk(Math.max(length - 14, length / 2)).p));
  const shopLots = built.filter((l) => l.type === 'mixeduse' || /^0?[45]$/.test(l.pluto?.lu ?? ''))
    .map((l) => ({ x: (l.frontA.x + l.frontB.x) / 2, z: (l.frontA.z + l.frontB.z) / 2 })).sort((a, b) => (alongX ? a.x - b.x : a.z - b.z));
  for (const p of shopLots) {
    const r = run.reduce((m, n) => (distSeg(p, n.a, n.b) < distSeg(p, m.a, m.b) ? n : m));
    look[2].push(across(r, p));
  }
  out.push({
    look, name: g.name, cls: g.cls, side: OPP[g.out], from: from ?? 'the street end', to: to ?? 'the street end',
    lots: built.length, shops, names, dist, n: [straight, (from ? 1 : 0) + (to ? 1 : 0), shops], status: 'todo', note: '',
  });
}

// Already covered by the December pictures (docs/swarm/teams/KOSCIUSZKO-TEAM.md and tasks HERO, SCHOOLSIDE, DEKALB)
const near = (f) => f.dist < 320;
const is = (f, name, side, a, b) => near(f) && f.name === name && f.side === side && [f.from, f.to].includes(a) && [f.from, f.to].includes(b);
const MARKS = [
  ['Kosciuszko St', 'south', 'Throop Ave', 'Marcus Garvey Blvd', 'done', 'Built from the December pictures.'],
  ['Kosciuszko St', 'north', 'Throop Ave', 'Marcus Garvey Blvd', 'part', 'Built from the December pictures from the Throop end to the big residence. The row houses further east still need pictures.'],
  ['Throop Ave', 'east', 'Kosciuszko St', 'Lafayette Ave', 'done', 'Built from the December pictures (church and corner houses).'],
  ['Throop Ave', 'east', 'DeKalb Ave', 'Kosciuszko St', 'part', 'The Kosciuszko corner building is built from the December pictures. The DeKalb end still needs pictures.'],
  ['Throop Ave', 'west', 'DeKalb Ave', 'Kosciuszko St', 'part', 'The modern corner building was built from the December pictures. The rest still needs pictures.'],
];
for (const [name, side, a, b, status, note] of MARKS) {
  const hit = out.filter((f) => is(f, name, side, a, b));
  if (!hit.length) console.warn('NO FACE for mark', name, side, a, b);
  for (const f of hit) { f.status = status; f.note = note; }
}
for (const f of out) if (!f.note && f.name === 'DeKalb Ave' && f.dist < 320) f.note = 'Shop fronts in this stretch were built from public records, with no pictures: close-ups wanted.';

const MAIN = ['Kosciuszko St', 'DeKalb Ave', 'Throop Ave'];
for (const f of out) f.p = MAIN.includes(f.name) || f.dist <= 300 ? 1
  : f.dist <= 1000 && (f.cls === 'avenue' || f.cls === 'arterial' || /(Ave|Blvd|Broadway)\b/.test(f.name)) ? 2 : 3;
out.sort((a, b) => a.p - b.p || a.dist - b.dist);

const seen = new Map();
for (const f of out) {
  let id = `${f.name}_${f.side}_${f.from}_${f.to}`.replace(/[^A-Za-z0-9]+/g, '_');
  const k = (seen.get(id) ?? 0) + 1;
  seen.set(id, k);
  f.id = k > 1 ? `${id}_${k}` : id;
}

const sum = (l) => l.reduce((s, f) => s + f.n[0] + f.n[1] + f.n[2], 0);
const listed = out.filter((f) => f.p < 3);
const rest = new Map();
for (const f of out) if (f.p === 3) {
  if (!rest.has(f.name)) rest.set(f.name, []);
  rest.get(f.name).push(f);
}
const summary = [...rest].map(([name, l]) => [name, l.length, l.reduce((s, f) => s + f.lots, 0), sum(l)]).sort((a, b) => a[0].localeCompare(b[0]));

// ---- the page
const data = {
  faces: listed.map((f) => [f.id, f.p, f.name, f.side, f.from, f.to, f.lots, f.n, f.status === 'done' ? 2 : f.status === 'part' ? 1 : 0, f.note, f.names.join(', '), f.look]),
  rest: summary,
};
const page = readFileSync(root + 'scripts/dev/streetlist/template.html', 'utf8').replace('__DATA__', () => JSON.stringify(data).replace(/</g, '\\u003c'));
writeFileSync(root + 'scripts/dev/streetlist/page.html', page);

// ---- the checklist
const streets = (p) => {
  const m = new Map();
  for (const f of listed) if (f.p === p) { if (!m.has(f.name)) m.set(f.name, []); m.get(f.name).push(f); }
  return m;
};
const count = (p) => { const l = out.filter((f) => f.p === p); return `${new Set(l.map((f) => f.name)).size} streets, ${l.length} block faces, ${sum(l)} pictures`; };
let md = `# Street pictures: the checklist

Made by \`node scripts/dev/streetlist/build.mjs\` from the game's real map. Do not edit by hand: run it again. Ticks made on the web page are not copied here.

## How to shoot a block face (one side of one street, between two cross streets)
- Straight on: stand across the street, one shot every 2 or 3 buildings, roof to sidewalk in frame.
- Corners: both ends, at an angle, so the side wall shows.
- Shops: a close shot of each shopfront.

The counts are estimates from lot data: a shop means a lot recorded as commercial or mixed use. Lot counts are what the game places, not a survey.
Boxes: [x] covered and built, [ ] still wanted. "Part" faces have a note.

## Totals
| Priority | What | Size |
|---|---|---|
| 1 | Kosciuszko St, DeKalb Ave, Throop Ave, and everything near where the game starts (about 300 m) | ${count(1)} |
| 2 | Main avenues within about 1 km | ${count(2)} |
| 3 | The rest (summary only) | ${count(3)} |
`;
for (const p of [1, 2]) {
  md += `\n## Priority ${p} (nearest first)\n`;
  for (const [name, l] of streets(p)) {
    md += `\n### ${name} (${l.length} faces, ${sum(l)} pictures)\n`;
    for (const f of l) {
      const box = f.status === 'done' ? 'x' : ' ';
      md += `- [${box}] ${f.side} side, ${f.from} to ${f.to}: about ${f.lots} ${f.lots === 1 ? 'lot' : 'lots'}; ${f.n[0]} straight, ${f.n[1]} corner, ${f.n[2]} shop`
        + (f.status === 'part' ? ' **(part)**' : '') + (f.names.length ? `. In the game: ${f.names.join(', ')}` : '') + (f.note ? `. ${f.note.replace(/\.$/, '')}` : '') + '\n';
    }
  }
}
md += `\n## Priority 3: the rest, per street\n| Street | Faces | Lots (about) | Pictures |\n|---|---|---|---|\n` + summary.map((r) => `| ${r.join(' | ')} |`).join('\n') + '\n';
writeFileSync(root + 'docs/swarm/STREETS.md', md);

for (const p of [1, 2, 3]) console.log(`priority ${p}: ${count(p)}`);
console.log('done', out.filter((f) => f.status === 'done').length, 'part', out.filter((f) => f.status === 'part').length);
console.log(`page ${Buffer.byteLength(page)} bytes, STREETS.md ${Buffer.byteLength(md)} bytes`);
for (const f of out.filter((f) => f.status !== 'todo' || f.dist < 60)) console.log(f.status, f.name, f.side, f.from, '->', f.to, f.lots, f.n.join('/'), f.names.join(','));
