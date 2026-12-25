import { it } from 'vitest';
import { RoadNet } from '@/world/roadnet/RoadNet';
import { deriveGeometry } from '@/world/roadnet/derive';
import { blockFaces } from '@/world/roadnet/faces';
import { placeLotsDetailed } from '@/world/roadnet/lotsReal';
import { rowStyle } from '@/world/buildings/rowStyle';
import { OWNED_BBLS } from '@/world/landmarks/layer';
it('bays', async () => {
  const core = (await import('@/world/data/roadnet-core.json')).default as any;
  const lj = (await import('@/world/data/raw/lots-real-r1r2a.json')).default as any;
  const net = RoadNet.fromJson(core); const d = deriveGeometry(net);
  const lots = (placeLotsDetailed(net, d, blockFaces(net, d), lj).lots as any[]).filter((l) => !OWNED_BBLS.has(l.bbl) && rowStyle(l.bbl, 'brick')?.bay && ['brownstone', 'rowhouse', 'apartment'].includes(l.type));
  console.log('LOT', lots.length, JSON.stringify(lots[0]).slice(0, 700));
  for (const l of []) console.log('LOT', l.bbl, l.type, JSON.stringify({ x: l.x, z: l.z, ox: l.ox, oz: l.oz, rect: l.rect, w: l.w, fl: l.floors, bays: l.spec?.bays, look: l.spec?.look }));
});
