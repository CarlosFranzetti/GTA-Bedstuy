/** SIGNS2: the lots exactly as the game places them (block repair and all), and what each is built from. */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import { buildRealWorld } from '@/world/roadnet/realWorld';
import { specForBuild } from '@/world/roadnet/buildingsReal';
import { OWNED_BBLS } from '@/world/landmarks/landmarks';
import { observedLook } from '@/world/data/facadeObserved';
import type { RealLot } from '@/world/roadnet/lotsReal';
import { fileLotSource } from './lotSource';

function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const mk = (): THREE.Material => new THREE.MeshStandardMaterial();
  return {
    get(key, variant = 0) { const k = `${key}:${variant}`; let m = cache.get(k); if (!m) { m = mk(); m.name = k; cache.set(k, m); } return m; },
    awning: mk, sign: mk, carPaint: mk, setNight: () => undefined,
  } as IMaterialLibrary;
}

export async function gameRealLots(): Promise<{ lots: RealLot[]; specOf: (l: RealLot) => ReturnType<typeof specForBuild>; owned: ReadonlySet<string> }> {
  const rw = await buildRealWorld({ materials: stubLib(), rng: new Rng(7), tier: 'low', lotSource: fileLotSource(), colliderHost: { add: () => undefined, remove: () => undefined } } as never);
  return { lots: rw.lots as RealLot[], specOf: (l) => specForBuild(l, observedLook as never), owned: OWNED_BBLS };
}
