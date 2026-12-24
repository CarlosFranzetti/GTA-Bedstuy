/** HERO: the hand-built side of the Kosciuszko block: what is drawn open is open to walk through, what is drawn solid is solid. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { IMaterialLibrary, StaticCollider } from '@/world/types';
import { LandmarkLayer } from '@/world/landmarks/layer';
import { LANDMARKS5 } from '@/world/landmarks/landmarks5';
import { ATLAS, RECTS } from '@/world/landmarks/koscArt';

const lib = (): IMaterialLibrary => {
  const c = new Map<string, THREE.Material>(), get = (k: string, v = 0): THREE.Material => { const id = `${k}:${v}`; let m = c.get(id); if (!m) { m = new THREE.MeshBasicMaterial(); m.name = id; c.set(id, m); } return m; };
  return { get, awning: (a: string) => get(a), sign: (a: string) => get(a), carPaint: () => get('paint'), setNight: () => undefined } as unknown as IMaterialLibrary;
};
type P = { x: number; z: number };
const build = (tier: 'low' | 'medium'): { cs: StaticCollider[]; layer: LandmarkLayer } => {
  const cs: StaticCollider[] = [];
  const layer = new LandmarkLayer({ materials: lib(), tier, rows: LANDMARKS5, ranges: { near: 1e5, far: 1e5 }, colliders: { add: (a) => { cs.push(...a); }, remove: () => undefined } });
  layer.settle(0, 0, 0);
  return { cs, layer };
};
const segD = (p: P, a: P, b: P): number => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t); };
/** distance from a point to the nearest collider (0 inside) */
function clear(cs: StaticCollider[], p: P): number {
  let best = Infinity;
  for (const c of cs) {
    const s = c.shape as { kind: string; r?: number; a?: P; b?: P; points?: P[] };
    if (s.kind === 'circle') best = Math.min(best, Math.max(0, Math.hypot(p.x - c.pos.x, p.z - c.pos.z) - s.r!));
    else if (s.kind === 'segment') best = Math.min(best, segD(p, s.a!, s.b!));
    else if (s.points) {
      const q = s.points; let inside = false;
      for (let i = 0, j = q.length - 1; i < q.length; j = i++) { if ((q[i].z > p.z) !== (q[j].z > p.z) && p.x < ((q[j].x - q[i].x) * (p.z - q[i].z)) / (q[j].z - q[i].z) + q[i].x) inside = !inside; best = Math.min(best, segD(p, q[j], q[i])); }
      if (inside) return 0;
    }
  }
  return best;
}
const LINE = -8.9, R = 0.35; // the building line, a walker's radius
const at = (x: number, back: number): P => ({ x, z: LINE - back });

describe('the hand-built Kosciuszko row', () => {
  const { cs, layer } = build('low');
  it('covers the block side from the avenue to the residence without gaps, each lot once', () => {
    const s = [...LANDMARKS5].map((l) => [l.site.ax - l.site.w, l.site.ax]).sort((a, b) => a[0] - b[0]);
    expect(s[0][0]).toBeCloseTo(10.7, 1); expect(s[s.length - 1][1]).toBeCloseTo(139.39, 1);
    for (let i = 1; i < s.length; i++) expect(s[i][0]).toBeCloseTo(s[i - 1][1], 1);
    const lots = LANDMARKS5.flatMap((l) => l.lots); expect(new Set(lots).size).toBe(lots.length);
  });
  it('keeps the sidewalk walkable along the whole row', () => {
    // 1.45 m in front of the building line: past the dock, the platform posts and the area railing
    for (let x = 11; x < 139; x += 0.25) expect(clear(cs, at(x, -1.45)), `x ${x}`).toBeGreaterThan(R);
  });
  it('lets a walker into the open garage bay and under the platform', () => {
    for (let b = -1.4; b < 5.6; b += 0.2) expect(clear(cs, at(40.32 + 6.75, b)), `bay ${b}`).toBeGreaterThan(R);
    for (let x = 55.0; x < 56.1; x += 0.2) expect(clear(cs, at(x, 0.4)), `platform ${x}`).toBeGreaterThan(R);
    expect(clear(cs, at(47.07, 7.5))).toBe(0); // the back wall of the bay
  });
  it('leaves the apartments forecourt open and the houses solid', () => {
    for (let x = 71; x < 90; x += 0.5) expect(clear(cs, at(x, 2.6)), `forecourt ${x}`).toBeGreaterThan(R);
    for (const [x, b] of [[80, 8], [66, 5], [25, 8], [43, 8], [58, 8], [100, 8], [130, 8]]) expect(clear(cs, at(x, b)), `solid ${x}`).toBe(0);
  });
  it('fits its picture sheet, and shares its materials: at most five draws a building', () => {
    for (const [id, r] of Object.entries(RECTS)) { expect(r.x + r.w, id).toBeLessThanOrEqual(ATLAS); expect(r.y + r.h, id).toBeLessThanOrEqual(ATLAS); }
    const full = build('medium').layer;
    for (const l of LANDMARKS5) for (const q of [layer, full]) { let d = 0, t = 0; q.nearOf(l.id)!.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { d++; t += m.geometry.getAttribute('position').count / 3; } }); expect(d, l.id).toBeLessThanOrEqual(5); expect(t, l.id).toBeLessThanOrEqual(24000); }
  });
});
