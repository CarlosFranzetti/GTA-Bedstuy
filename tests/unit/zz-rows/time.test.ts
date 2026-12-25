import { it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { RoadNet } from '@/world/roadnet/RoadNet';
import { deriveGeometry } from '@/world/roadnet/derive';
import { blockFaces } from '@/world/roadnet/faces';
import { placeLotsDetailed, type RealLot } from '@/world/roadnet/lotsReal';
import { buildRealBuildings } from '@/world/roadnet/buildingsReal';
import { chunkLayoutFromBounds } from '@/world/roadnet/chunksReal';
import { observedLook } from '@/world/data/facadeObserved';
import { OWNED_BBLS } from '@/world/landmarks/layer';

// one lot per buildRealBuildings call, as the streamer does; best of 5 per lot (noise), then the worst lots
it('time', async () => {
  const core = (await import('@/world/data/roadnet-core.json')).default as any;
  const lotsJson = (await import('@/world/data/raw/lots-real-r1r2a.json')).default as any;
  const net = RoadNet.fromJson(core); const d = deriveGeometry(net);
  const lots = (placeLotsDetailed(net, d, blockFaces(net, d), lotsJson).lots as RealLot[]).filter((l) => !OWNED_BBLS.has(l.bbl));
  const layout = chunkLayoutFromBounds(net.bounds);
  const cache = new Map<string, THREE.Material>();
  const mk = (k: string) => { let m = cache.get(k); if (!m) { m = new THREE.MeshBasicMaterial(); m.name = k; cache.set(k, m); } return m; };
  const mats: any = { get: (k: string, v = 0) => mk(`${k}:${v}`), awning: (c: string, t: string) => mk(`awning:${c}:${t}`), sign: (t: string) => mk(`sign:${t}`), carPaint: (c: string) => mk(c), setNight() {} };
  const best = new Array(lots.length).fill(Infinity), tri = new Array(lots.length).fill(0);
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < lots.length; i++) {
      const t0 = performance.now();
      const r = buildRealBuildings([lots[i]], mats, new Rng(7), { layout, looks: observedLook as any });
      const t = performance.now() - t0;
      if (pass) best[i] = Math.min(best[i], t);
      tri[i] = r.stats.triangles;
      r.group.traverse((o: any) => o.geometry?.dispose());
    }
  }
  const s = [...best].sort((a, b) => a - b);
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2);
  const by: Record<string, number> = {};
  lots.forEach((l, i) => { by[l.type] = (by[l.type] ?? 0) + tri[i]; });
  console.log('TIME', JSON.stringify({ lots: lots.length, p50: q(0.5), p95: q(0.95), p99: q(0.99), max: q(1), sum: s.reduce((a, b) => a + b, 0).toFixed(0), tris: tri.reduce((a, b) => a + b, 0), by }));
}, 600000);
