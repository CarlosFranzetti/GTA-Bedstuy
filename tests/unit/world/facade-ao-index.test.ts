/** STOPS2: the indexed AO bake gives the bytes of the plain one, on every lot of a block and on random boxes, and does far fewer tests. */
import { describe, it, expect, afterEach } from 'vitest';
import { bakeVertexAo, bakeVertexAoSlow, setAoBakeTap, AoIndex, type AoOpening, type AoOverhang } from '@/world/buildings/facade';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { Vec2 } from '@/core/Math2';
import type {
  Block, BlockFace, GridModel, IMaterialLibrary, Lot, MaterialKey, PoiDef, Polygon, Segment, Side, StaticCollider,
} from '@/world/types';
import { subdivideLots } from '@/world/LotSubdivider';
import { buildBuildings } from '@/world/BuildingGen';
import { buildGrid, loadBedstuyData } from '@/world/Grid';

function fakeBlock(id = 'r0c0'): Block {
  const NW = { x: -240, z: -95 }, NE = { x: -10, z: -95 }, SE = { x: -10, z: -5 }, SW = { x: -240, z: -5 };
  const cNW = { x: -244, z: -99 }, cNE = { x: -6, z: -99 }, cSE = { x: -6, z: -1 }, cSW = { x: -244, z: -1 };
  const face = (side: Side, a: Vec2, b: Vec2, ca: Vec2, cb: Vec2, outward: Vec2, streetId: string): BlockFace =>
    ({ blockId: id, side, streetId, a, b, curbA: ca, curbB: cb, outward });
  return {
    id, row: 0, col: 0,
    curb: [cNW, cNE, cSE, cSW],
    buildingLine: [NW, NE, SE, SW],
    faces: [
      face('N', NE, NW, cNE, cNW, { x: 0, z: -1 }, 'hart'),
      face('S', SW, SE, cSW, cSE, { x: 0, z: 1 }, 'pulaski'),
      face('E', SE, NE, cSE, cNE, { x: 1, z: 0 }, 'throop'),
      face('W', NW, SW, cNW, cSW, { x: -1, z: 0 }, 'tompkins'),
    ],
  };
}
const block = fakeBlock();
const grid = { blocks: [block], blockById: () => block } as unknown as GridModel;

const POIS: PoiDef[] = [
  { id: 'bodega', block: 'r0c0', face: 'W', t: 0.08, archetype: 'bodega', sign: 'TROOP DELI', awningColor: '#d62828' },
  { id: 'church', block: 'r0c0', face: 'S', t: 0.5, archetype: 'church', sign: 'TABERNACLE', awningColor: '#5a2d82' },
  { id: 'condo', block: 'r0c0', face: 'W', t: 0.5, archetype: 'condo', sign: 'CONDOS', awningColor: '#e8e2d6' },
  { id: 'rx', block: 'r0c0', face: 'E', t: 0.1, archetype: 'pharmacy', sign: 'RX', awningColor: '#0a7f5a' },
];

class StubMaterials implements IMaterialLibrary {
  readonly keys = new Set<string>();
  private cache = new Map<string, THREE.Material>();
  private mk(k: string): THREE.Material {
    let m = this.cache.get(k);
    if (!m) { m = new THREE.MeshBasicMaterial(); m.name = k; this.cache.set(k, m); }
    return m;
  }
  get(key: MaterialKey, variant = 0): THREE.Material { this.keys.add(key); return this.mk(`${key}:${variant}`); }
  awning(color: string, text: string): THREE.Material { this.keys.add('awning'); return this.mk(`awning:${color}:${text}`); }
  sign(text: string, bg = '', fg = ''): THREE.Material { this.keys.add('sign'); return this.mk(`sign:${text}:${bg}:${fg}`); }
  carPaint(color: string): THREE.Material { return this.mk(`car:${color}`); }
  setNight(): void { /* noop */ }
}


afterEach(() => setAoBakeTap(null));

describe('indexed vertex AO bake (STOPS2)', () => {
  it('is byte for byte the plain bake on every lot of a built block', () => {
    let bakes = 0, verts = 0, work = 0, slowMs = 0, fastMs = 0;
    let inside = false;
    setAoBakeTap((p, n, openings, overhangs, out) => {
      if (inside) return;
      inside = true;
      bakes++; verts += p.length / 3; work += (p.length / 3) * (openings.length + overhangs.length);
      const t0 = performance.now();
      const ref = bakeVertexAoSlow(p, n, openings, overhangs);
      const t1 = performance.now();
      bakeVertexAo(p, n, openings, overhangs, new AoIndex(openings, overhangs));
      fastMs += performance.now() - t1; slowMs += t1 - t0;
      expect(out.length).toBe(ref.length);
      let diff = 0;
      for (let i = 0; i < ref.length; i++) if (ref[i] !== out[i]) diff++;
      expect(diff).toBe(0);
      inside = false;
    });
    for (const seed of [1988, 7, 4242]) {
      const lots = subdivideLots(grid, POIS, new Rng(seed));
      buildBuildings(lots, new StubMaterials(), new Rng(seed + 1));
    }
    setAoBakeTap(null);
    expect(bakes).toBeGreaterThan(100);
    expect(verts).toBeGreaterThan(100000);
    console.log(`[ao-index] ${bakes} bakes, ${verts} vertices, ${Math.round(work / 1e6)} M box tests plain; plain ${slowMs.toFixed(0)} ms, indexed ${fastMs.toFixed(0)} ms (index rebuilt per material here)`);
  }, 300000);

  it('matches on random boxes, vertices on box faces and outside the grid included', () => {
    const rng = new Rng('ao-index');
    for (let round = 0; round < 20; round++) {
      const openings: AoOpening[] = [], overhangs: AoOverhang[] = [];
      for (let i = 0; i < 40; i++) {
        const ax = rng.next() < 0.5 ? 0 : 2, sign = rng.next() < 0.5 ? 1 : -1;
        const lo: [number, number, number] = [rng.range(-10, 10), rng.range(0, 12), rng.range(-10, 10)];
        const hi: [number, number, number] = [lo[0] + rng.range(0.1, 2), lo[1] + rng.range(0.3, 2.4), lo[2] + rng.range(0.1, 2)];
        openings.push({ lo, hi, ax: ax as 0 | 2, sign: sign as 1 | -1, plane: sign > 0 ? hi[ax] : lo[ax], depth: rng.range(0.05, 0.5) });
      }
      for (let i = 0; i < 60; i++) {
        const x0 = rng.range(-10, 10), z0 = rng.range(-10, 10);
        overhangs.push({ x0, x1: x0 + rng.range(0.25, 6), z0, z1: z0 + rng.range(0.08, 1), y: rng.range(0.5, 13) });
      }
      const p: number[] = [], n: number[] = [];
      const normals = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0], [0.7, 0.2, 0.68]];
      const push = (x: number, y: number, z: number): void => { const nn = normals[Math.floor(rng.next() * normals.length)]; p.push(x, y, z); n.push(nn[0], nn[1], nn[2]); };
      for (let i = 0; i < 3000; i++) push(rng.range(-14, 14), rng.range(-1, 15), rng.range(-14, 14));
      // on and just beside the faces and the reach of each box, where an index is most likely to drop one
      for (const o of openings) for (const dy of [-0.36, -0.3599, 0, 0.3599, 0.36]) for (const dt of [-0.06, 0, 0.029, o.depth, o.depth + 0.06]) {
        const q = [0, o.hi[1] + dy, 0]; q[o.ax] = o.plane - o.sign * dt; q[o.ax === 0 ? 2 : 0] = o.lo[o.ax === 0 ? 2 : 0] - 0.01;
        push(q[0], q[1], q[2]);
      }
      for (const h of overhangs) for (const d of [-0.01, 0, 0.45, 0.9]) { push(h.x0 - 0.1, h.y - d, h.z0 - 0.1); push(h.x1 + 0.1, h.y - d, h.z1 + 0.1); push((h.x0 + h.x1) / 2, h.y - d, (h.z0 + h.z1) / 2); }
      const ref = bakeVertexAoSlow(p, n, openings, overhangs);
      const got = bakeVertexAo(p, n, openings, overhangs, new AoIndex(openings, overhangs));
      expect(Array.from(got)).toEqual(Array.from(ref));
      expect(new Set(ref).size).toBeGreaterThan(20); // the random scene does shade
    }
  });

  it('a lot with no openings and no overhangs still bakes the ground and underside terms', () => {
    const p = [0, 0, 0, 0, 0.45, 0, 0, 3, 0, 1, 2, 1], n = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, -1, 0];
    expect(Array.from(bakeVertexAo(p, n, [], [], new AoIndex([], [])))).toEqual(Array.from(bakeVertexAoSlow(p, n, [], [])));
  });
});
