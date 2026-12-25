// WEAR2: share of real-map lots whose street front shows bare brick / red brick, from the same placement and colourway code the game uses.
// Usage: npx vite-node scripts/dev/brick-share.ts   (BY=family|state for a breakdown)
import { readFileSync } from 'node:fs';
import { RoadNet } from '@/world/roadnet/RoadNet';
import { deriveGeometry } from '@/world/roadnet/derive';
import { blockFaces } from '@/world/roadnet/faces';
import { placeLotsDetailed, type RealLot } from '@/world/roadnet/lotsReal';
import { decodeLotTile } from '@/world/roadnet/lotTiles';
import { specForBuild } from '@/world/roadnet/buildingsReal';
import { observedLook, observedFacade } from '@/world/data/facadeObserved';
import { lotColourway, WallKind } from '@/world/buildings/colourway';

const root = new URL('../..', import.meta.url).pathname;
const j = (p: string): any => JSON.parse(readFileSync(root + p, 'utf8'));
const net = RoadNet.fromJson(j('src/world/data/roadnet-r4.json'));
const derived = deriveGeometry(net);
const faces = blockFaces(net, derived);
const lots: RealLot[] = [];
for (const key of Object.keys(j('public/data/real/lots-index.json').tiles)) {
  const tile = decodeLotTile(j(`public/data/real/lots-${key}.json`));
  lots.push(...placeLotsDetailed(net, derived, faces, tile.lots ? tile : (tile as never)).lots.filter((l) => !lots.length || true));
}
const seen = new Set<string>();
let tex = 0, n = 0, surfaced = 0, red = 0, obs = 0, obsBrick = 0, obsRed = 0;
const ids = new Map<string, number>();
for (const lot of lots) {
  if (seen.has(lot.id) || lot.type === 'vacant' || lot.wedge) continue;
  seen.add(lot.id);
  const spec = specForBuild(lot, observedLook);
  if (spec.use === 'vacant') continue;
  const cw = lotColourway({ id: lot.id, type: lot.type, spec });
  n++;
  // bare brick on the front: a brick-textured family drawn as brick (or glazed tile), not under a flat coat (paint >= 0.9 = painted over)
  const brickTex = spec.family === 'brick' || spec.family === 'tanBrick' || spec.family === 'paintedBrick';
  const [r, g, bl] = cw.front;
  const isBrick = brickTex && cw.kind === WallKind.brick && cw.paint < 0.8;
  const isRed = isBrick && r > g * 1.25 && r > bl * 1.3;
  if (brickTex && cw.kind === WallKind.brick) tex++;
  if (isBrick) surfaced++;
  if (isRed) red++;
  if (observedFacade(spec.bbl)) { obs++; if (isBrick) obsBrick++; if (isRed) obsRed++; }
  else if (isBrick) { const k = cw.id.split(':')[0]; ids.set(k, (ids.get(k) ?? 0) + 1); }
}
const pc = (x: number): string => `${((100 * x) / n).toFixed(1)}%`;
console.log(`any brick texture ${tex} (${pc(tex)})`);
console.log(`lots ${n}  bare brick ${surfaced} (${pc(surfaced)})  red brick ${red} (${pc(red)})  observed ${obs} (bare brick ${obsBrick}, red ${obsRed})`);
console.log([...ids].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
