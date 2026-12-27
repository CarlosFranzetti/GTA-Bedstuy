/**
 * SLOWDOWN: walk the real map round a 1.2 km square twice and count what is held. Before the fix the storefront sheets went 5 -> 19
 * and never came back (an 8 MB canvas and a GPU texture each); streamed geometry must also be the same on lap 2 as on lap 1.
 * SOAK_OUT=<file> writes every sample as a JSON line.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { appendFileSync } from 'node:fs';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import { buildRealWorld } from '@/world/roadnet/realWorld';
import { getStorefrontKit, setStorefrontCanvasFactory } from '@/world/buildings/mixeduse';
import { shadowOnlyMeshes } from '@/render/ShadowOnly';
import { fileLotSource } from './helpers/lotSource';

function fakeCanvas(width: number, height: number): HTMLCanvasElement {
  const state: Record<string, unknown> = { font: '10px sans-serif', globalAlpha: 1, textAlign: 'start' };
  const ctx = new Proxy({}, {
    get(_t, prop: string) {
      if (prop === 'measureText') return (text: string) => ({ width: text.length * (parseFloat(/(\d+(?:\.\d+)?)px/.exec(String(state.font))?.[1] ?? '10')) * 0.6 });
      if (prop in state) return state[prop];
      return () => undefined;
    },
    set(_t, prop: string, v) { state[prop] = v; return true; },
  });
  return { width, height, getContext: () => ctx } as unknown as HTMLCanvasElement;
}
function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const mk = (): THREE.Material => new THREE.MeshStandardMaterial();
  return {
    get(key, variant = 0) { const k = `${key}:${variant}`; let m = cache.get(k); if (!m) { m = mk(); m.name = k; cache.set(k, m); } return m; },
    awning: mk, sign: mk, carPaint: mk, setNight: () => undefined,
  } as IMaterialLibrary;
}

describe('a long walk on the real map', () => {
  it('does not pile up storefront sheets, and holds the same world on the second lap', async () => {
    setStorefrontCanvasFactory(fakeCanvas);
    const lib = stubLib();
    const cols = new Set<string>();
    const tier = (process.env.SOAK_TIER ?? 'high') as 'high';
    const rw = await buildRealWorld({ materials: lib, rng: new Rng(7), tier, lotSource: fileLotSource(), colliderHost: { add: (cs: { id?: string }[]) => { for (const c of cs) cols.add(c.id as string); }, remove: (ids: string[]) => { for (const i of ids) cols.delete(i); } } } as never);
    const kit = getStorefrontKit(lib) as unknown as Record<string, { sheets?: unknown[]; size?: number } | null> & { tiles: unknown[] };
    const disposed = new WeakSet<object>();
    const watched = new WeakSet<object>();
    const dead = (): number => { let n = 0; rw.group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; for (const x of Array.isArray(m.material) ? m.material : [m.material]) { if (disposed.has(x)) n++; if (!watched.has(x)) { watched.add(x); x.addEventListener('dispose', () => disposed.add(x)); } } }); return n; };
    const sample = (label: string): Record<string, unknown> => {
      let meshes = 0, objs = 0;
      const geos = new Set<unknown>(), mats = new Set<unknown>(), tex = new Set<unknown>();
      rw.group.traverse((o) => { objs++; const m = o as THREE.Mesh; if (m.isMesh) { meshes++; geos.add(m.geometry); for (const x of Array.isArray(m.material) ? m.material : [m.material]) { mats.add(x); const t = (x as THREE.MeshStandardMaterial).map; if (t) tex.add(t); } } });
      const st = rw.streamer!.stats();
      const out = {
        label, objs, meshes, geos: geos.size, mats: mats.size, tex: tex.size, lots: rw.lots.length, chunks: st.chunks, near: st.near, far: st.far, sGeo: st.geometries, sCol: st.colliders, hostCols: cols.size,
        built: st.builtChunks, lm: rw.landmarks?.stats(), ringTiles: rw.ringProps?.groups().length, shadowOnly: shadowOnlyMeshes.size,
        live: (kit as unknown as { sheetStats: { live: number; freed: number; pinned: number } }).sheetStats, deadInScene: dead(), sheetsAwn: kit.awnings?.sheets?.length, sheetsLit: kit.lit?.sheets?.length, sheetsBoard: kit.boards?.sheets?.length, tiles: kit.tiles.length,
        awnCache: kit.awningCache?.size, signCache: kit.signCache?.size, plainCache: kit.plainCache?.size, flats: kit.flats?.size, gateDecals: kit.gateDecals?.size, gates: kit.gates?.size,
        heapMB: Math.round(process.memoryUsage().heapUsed / 1048576), abMB: Math.round((process.memoryUsage() as unknown as { arrayBuffers: number }).arrayBuffers / 1048576),
      };
      console.log('[soak]', JSON.stringify(out)); if (process.env.SOAK_OUT) appendFileSync(process.env.SOAK_OUT, JSON.stringify(out) + '\n');
      return out;
    };
    const cam = { x: 0, y: 4, z: 0 };
    const go = async (x: number, z: number): Promise<void> => {
      cam.x = x; cam.z = z - 5;
      for (let i = 0; i < 4; i++) { rw.update(1 / 60, x, z, cam, false); }
      rw.streamer!.settle(x, z, cam.y); rw.landmarks?.settle(x, z, cam.y);
      rw.ringProps?.settle(x, z); // the outer rings' furniture is built over several frames: counted half built, it differed from lap to lap on a busy box
      await new Promise((r) => setTimeout(r, 0));
    };
    const s = rw.spawn;
    await go(s.x, s.z);
    const a = sample('start');
    const all: Record<string, unknown>[] = [a];
    const laps: Record<string, unknown>[][] = [[], []];
    const legs = Number(process.env.SOAK_LEGS ?? 12), stepM = 120;
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    let x = s.x, z = s.z;
    for (let loop = 0; loop < 2; loop++) {
      for (const [dx, dz] of dirs) { for (let i = 0; i < legs; i++) { x += dx * stepM; z += dz * stepM; await go(x, z); } { const r = sample(`loop${loop} ${dx},${dz} at ${Math.round(x - s.x)},${Math.round(z - s.z)}`); all.push(r); laps[loop].push(r); } }
    }
    await go(s.x, s.z);
    const b = sample('back at start');
    all.push(b);
    expect(b.lots).toBeGreaterThanOrEqual(a.lots as number);
    for (const r of all) {
      expect((r.live as { live: number }).live, `${String(r.label)}: live storefront sheets`).toBeLessThanOrEqual(12);
      expect(r.deadInScene, `${String(r.label)}: meshes drawn with a freed sheet`).toBe(0);
    }
    expect((b.live as { freed: number }).freed).toBeGreaterThan(0);
    // the second lap holds what the first held at the same places (lot tiles finish loading during lap 1, so compare lap 2 with the end of lap 1)
    // (mesh and geometry counts move a little with which sheet a tile lands on: one mesh per sheet material and block)
    expect(Math.abs((laps[1][3].meshes as number) - (laps[0][3].meshes as number))).toBeLessThan(0.02 * (laps[0][3].meshes as number));
    expect(Math.abs((laps[1][3].sGeo as number) - (laps[0][3].sGeo as number))).toBeLessThan(0.05 * (laps[0][3].sGeo as number));
    expect(laps[1][3].sCol).toBe(laps[0][3].sCol);
    expect(laps[1][3].shadowOnly).toBe(laps[0][3].shadowOnly);
  }, 3600000);
});
