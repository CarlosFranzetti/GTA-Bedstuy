import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { RoadNet } from '@/world/roadnet/RoadNet';
import { deriveGeometry } from '@/world/roadnet/derive';
import { blockFaces } from '@/world/roadnet/faces';
import { placeLotsDetailed, type RealLot } from '@/world/roadnet/lotsReal';
import { specForBuild } from '@/world/roadnet/buildingsReal';
import { lotColourway } from '@/world/buildings/colourway';
import { observedLook, observedFacade } from '@/world/data/facadeObserved';
import { OWNED_BBLS } from '@/world/landmarks/layer';
import floorsCheck from '@/world/data/floors-check.json';

it('survey', async () => {
  const core = (await import('@/world/data/roadnet-core.json')).default as any;
  const lotsJson = (await import('@/world/data/raw/lots-real-r1r2a.json')).default as any;
  const net = RoadNet.fromJson(core); const d = deriveGeometry(net);
  const lots = placeLotsDetailed(net, d, blockFaces(net, d), lotsJson).lots as RealLot[];
  const rows = lots.map((l) => {
    const spec = specForBuild(l, observedLook as any);
    const cw = lotColourway({ id: l.id, type: l.type, spec });
    return { id: l.id, bbl: l.bbl, type: l.type, x: +((l.frontA.x + l.frontB.x) / 2).toFixed(1), z: +((l.frontA.z + l.frontB.z) / 2).toFixed(1), ox: Math.round(l.outward.x), oz: Math.round(l.outward.z), block: l.blockId,
      w: +l.width.toFixed(1), yr: l.pluto?.yr, cls: l.pluto?.cls, fl: spec.floors, fam: spec.family, look: spec.look, use: spec.use, st: spec.stoop.present ? spec.stoop.heightM : 0, cor: spec.cornice, bays: spec.bays, arch: spec.arched, dl: spec.doorLeft,
      cw: cw.id, front: cw.front, corn: cw.cornice, door: cw.door, trim: cw.trim, seen: !!observedFacade(l.bbl), floorsSeen: (floorsCheck.floors as any)[l.bbl], owned: OWNED_BBLS.has(l.bbl), corner: l.corner };
  });
  writeFileSync('/tmp/claude-0/s/790617274491/scratchpad/lots.json', JSON.stringify(rows));
});
