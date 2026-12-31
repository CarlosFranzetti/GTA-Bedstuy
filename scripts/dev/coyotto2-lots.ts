// COYOTTO2: print the placed lots round Coyotto (run: npx vite-node scripts/dev/coyotto2-lots.ts)
import { net, derived } from '../../tests/unit/sim/realtraffic-run';
import { fileLotSource } from '../../tests/unit/world/helpers/lotSource';
import { blockFaces } from '@/world/roadnet/faces';
import { RealLotTiles } from '@/world/roadnet/lotStreamReal';
const faces = blockFaces(net as never, derived as never);
const t = new RealLotTiles({ net: net as never, derived: derived as never, faces, bad: new Set(), source: fileLotSource(), concurrency: 2, onLots: () => undefined });
await t.init();
const lots = await t.loadWhere((b) => b[0] <= 60 && b[2] >= -40 && b[1] <= 260 && b[3] >= 40);
for (const l of lots) { const xs = l.poly.map((p) => p.x), zs = l.poly.map((p) => p.z); const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  if (x0 < 50 && x1 > -30 && z0 < 250 && z1 > 90) console.log(l.bbl, l.pluto?.cls, 'fl', l.pluto?.fl, 'rf', l.pluto?.rf, 'blk', l.block, 'face', l.face, l.cornerEnd ?? '', `x ${x0.toFixed(1)}..${x1.toFixed(1)} z ${z0.toFixed(1)}..${z1.toFixed(1)}`, 'front', (l as any).frontA ? '' : ''); }
