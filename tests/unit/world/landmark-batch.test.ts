/** SPEED: the landmark layer merges what it shows into one mesh per material and ground cell, and lets go of it again. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import { LandmarkLayer } from '@/world/landmarks/layer';
import { LANDMARKS5 } from '@/world/landmarks/landmarks5';
import { shadowOnlyMeshes } from '@/render/ShadowOnly';

function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const mk = (k: string): THREE.Material => { let m = cache.get(k); if (!m) { m = new THREE.MeshBasicMaterial(); m.name = k; cache.set(k, m); } return m; };
  return {
    get: (key: string, variant = 0) => mk(`${key}:${variant}`), awning: (c: string, t: string) => mk(`aw:${c}|${t}`),
    sign: (t: string, b?: string, f?: string) => mk(`sign:${t}|${b}|${f}`), carPaint: () => mk('paint'), setNight: () => undefined,
  } as unknown as IMaterialLibrary;
}

/** triangles and draws on screen (visibility followed down the tree) */
function shown(root: THREE.Object3D): { draws: number; triangles: number } {
  let draws = 0, triangles = 0;
  root.traverseVisible((o) => { const m = o as THREE.Mesh; if (m.isMesh) { draws++; triangles += m.geometry.getAttribute('position').count / 3; } });
  return { draws, triangles };
}

describe('landmark draw batching', () => {
  const make = (batch: boolean): LandmarkLayer => new LandmarkLayer({ materials: stubLib(), tier: 'low', rows: LANDMARKS5, ranges: { near: 300, far: 600 }, batch });

  it('draws the same triangles in fewer meshes, casts through merged meshes, and drops everything on leaving', () => {
    const before = shadowOnlyMeshes.size;
    const plain = make(false), batched = make(true);
    const s = LANDMARKS5[1].site;
    plain.settle(s.ax, s.az); batched.settle(s.ax, s.az);
    const a = shown(plain.root), b = shown(batched.root);
    expect(b.triangles).toBe(a.triangles);
    expect(b.draws).toBeLessThan(a.draws);
    expect(shadowOnlyMeshes.size).toBeGreaterThan(before);
    // the sites keep their own groups (colliders, tools and tests read them)
    for (const row of LANDMARKS5) expect(batched.nearOf(row.id)!.children.length).toBeGreaterThan(0);
    batched.update(s.ax + 5000, s.az);
    expect(shown(batched.root)).toEqual({ draws: 0, triangles: 0 });
    expect(shadowOnlyMeshes.size).toBe(before);
    plain.dispose(); batched.dispose();
  });
});
