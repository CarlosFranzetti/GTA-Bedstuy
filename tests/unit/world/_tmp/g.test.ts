import { it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { fileLotSource } from '../helpers/lotSource';
it('g', async () => {
  const mk = (n: string) => { const m = new THREE.MeshBasicMaterial(); m.name = n; return m; };
  const lib = { get: (k: string) => mk(k), awning: () => mk('a'), sign: () => mk('s'), carPaint: () => mk('p'), setNight: () => undefined } as never;
  const { buildRealWorld } = await import('@/world/roadnet/realWorld');
  const rw = await buildRealWorld({ materials: lib, rng: new Rng(7), tier: 'low', warmMs: 0, lotSource: fileLotSource() });
  for (const c of rw.streamer!.chunks.values()) for (const l of c.lots as any[]) {
    const s = JSON.stringify(l);
    const p = l.pos ?? l.center ?? l.footprint?.[0] ?? l.corners?.[0];
    const pts = l.footprint ?? l.poly ?? l.corners ?? l.ring;
    if (pts) { const xs = pts.map((q:any)=>q.x), zs = pts.map((q:any)=>q.z); if (Math.max(...xs) > -36 && Math.min(...xs) < -12 && Math.max(...zs) > -73 && Math.min(...zs) < -60) console.log('HIT', l.bbl, Math.min(...xs).toFixed(1), Math.max(...xs).toFixed(1), Math.min(...zs).toFixed(1), Math.max(...zs).toFixed(1), l.spec?.floors, l.spec?.use); }
    else if (p === undefined && l.bbl === 'x') console.log(s.slice(0,500));
  }
  const any = [...rw.streamer!.chunks.values()][0].lots[0] as any; console.log(Object.keys(any).join());
}, 900000);
