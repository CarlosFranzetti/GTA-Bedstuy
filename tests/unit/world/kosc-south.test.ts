/**
 * SCHOOLSIDE: the school yard is a place to walk through (both gates open, everything reachable, no pocket to get stuck in), the five
 * places stand where the lot data puts the real ones, and nothing solid reaches past the building line onto the sidewalk.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import { Kit } from '@/world/landmarks/kit';
import { LANDMARKS } from '@/world/landmarks/landmarks';
import { LANDMARKS6 } from '@/world/landmarks/landmarks6';
import { buildFoldedChurch, buildModernCorner, buildPodiumTower, buildThroopCorner, buildYardSchool } from '@/world/landmarks/buildKoscSouth';
import type { BuildCtx } from '@/world/landmarks/buildPark';
import { decodeLotTile } from '@/world/roadnet/lotTiles';
import { fileLotSource } from './helpers/lotSource';

const cache = new Map<string, THREE.Material>();
const get = (k: string): THREE.Material => { let m = cache.get(k); if (!m) { m = new THREE.MeshBasicMaterial(); cache.set(k, m); } return m; };
const lib = { get: (key: string, v = 0) => get(`${key}:${v}`), awning: (a: string, b: string) => get(a + b), sign: (a: string) => get(a), carPaint: () => get('p'), setNight: () => undefined } as unknown as IMaterialLibrary;

const rows = [LANDMARKS.find((l) => l.id === 'sparrowhawk-school')!, ...LANDMARKS6];
const BUILD: Record<string, (c: BuildCtx) => Generator<void>> = { yard: buildYardSchool, podium: buildPodiumTower, corner: buildThroopCorner, folded: buildFoldedChurch, modern: buildModernCorner };
function build(id: string, detail = 1): Kit {
  const row = rows.find((r) => r.id === id)!, s = row.site;
  const k = new Kit(lib, { ox: s.ax, oz: s.az, fx: s.fx, fz: s.fz, nx: s.nx, nz: s.nz }, id);
  for (const _ of BUILD[String(row.look.plan)]({ k, row, rng: new Rng(7), detail })) { /* run to the end */ }
  return k;
}
/** clearance from a world point to the nearest solid thing (0 inside) */
function clearance(k: Kit, x: number, z: number): number {
  let best = Infinity;
  const seg = (ax: number, az: number, bx: number, bz: number): number => { const L2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2)); return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)); };
  for (const c of k.colliders) {
    if (c.shape.kind === 'circle') best = Math.min(best, Math.hypot(x - c.pos.x, z - c.pos.z) - c.shape.r);
    else if (c.shape.kind === 'segment') best = Math.min(best, seg(c.shape.a.x, c.shape.a.z, c.shape.b.x, c.shape.b.z));
    else if (c.shape.kind === 'polygon') {
      const p = c.shape.points; let inside = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) { best = Math.min(best, seg(p[j].x, p[j].z, p[i].x, p[i].z)); if (p[i].z > z !== p[j].z > z && x < ((p[j].x - p[i].x) * (z - p[i].z)) / (p[j].z - p[i].z) + p[i].x) inside = !inside; }
      if (inside) return 0;
    }
  }
  return best;
}

describe('the school yard', () => {
  for (const detail of [0, 1, 2]) it(`can be walked from street to avenue through two open gates (detail ${detail})`, () => {
    const k = build('sparrowhawk-school', detail), R = 0.45, S = 0.25; // a body of 0.45 m radius on a 0.25 m grid
    const s = rows[0].site, nx = Math.ceil(50 / S), nz = Math.ceil((s.d + 4) / S);
    const free = new Uint8Array(nx * nz), seen = new Uint8Array(nx * nz);
    const at = (i: number, j: number): [number, number] => [s.ax - 1 + i * S, s.az - 2 + j * S];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) free[j * nx + i] = clearance(k, ...at(i, j)) >= R ? 1 : 0;
    const start = Math.round(42 / S); // on the sidewalk in front of the street gate
    const stack = [start]; seen[start] = 1;
    expect(free[start]).toBe(1);
    while (stack.length) { const c = stack.pop()!, i = c % nx, j = (c - i) / nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const n = b * nx + a; if (free[n] && !seen[n]) { seen[n] = 1; stack.push(n); } } }
    let open = 0, reached = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = i * S - 1, z = j * S - 2; if (x < 1 || x > 33 || z < 1 || z > s.d - 1) continue; const n = j * nx + i; open += free[n]; reached += seen[n] & free[n]; }
    expect(open * S * S).toBeGreaterThan(1500); // square metres of yard to walk on
    expect(reached).toBe(open); // no pocket that a body could be standing in and not leave
    // the avenue sidewalk is reached without going round the block (the grid ends at the lot's sides)
    expect(seen[(nz - 1) * nx + Math.round(16 / S)]).toBe(1);
    // and the pickets do hold elsewhere
    expect(clearance(k, s.ax + 20, s.az + 0.3)).toBeLessThan(0.05);
  });
});

describe('the south side', () => {
  it('stands on the real lots', async () => {
    const src = fileLotSource(), idx = await src.index();
    const lots = new Map<string, { x: number; z: number }>();
    for (const key of Object.keys(idx.tiles)) for (const l of decodeLotTile(await src.tile(key)).lots) lots.set(l.bbl, l);
    for (const r of rows) for (const b of r.lots) {
      const l = lots.get(b)!, s = r.site, dx = l.x - s.ax, dz = l.z - s.az, u = dx * s.fx + dz * s.fz, v = dx * s.nx + dz * s.nz;
      expect(u > 0 && u < s.w && v > 0 && v < s.d, `${b} inside ${r.id}`).toBe(true);
    }
  });
  it('nothing solid passes the building line, and the sites do not overlap', () => {
    for (const r of rows) {
      const s = r.site, k = build(r.id);
      const pts = k.colliders.flatMap((c) => (c.shape.kind === 'polygon' ? c.shape.points : c.shape.kind === 'segment' ? [c.shape.a, c.shape.b] : [{ x: c.pos.x, z: c.pos.z }]));
      expect(pts.length).toBeGreaterThan(3);
      for (const p of pts) { const dx = p.x - s.ax, dz = p.z - s.az, u = dx * s.fx + dz * s.fz, v = dx * s.nx + dz * s.nz; expect(u > -0.05 && u < s.w + 0.05 && v > -0.05 && v < s.d + 0.05, `${r.id} ${u.toFixed(2)},${v.toFixed(2)}`).toBe(true); }
    }
    const box = rows.map((r) => { const s = r.site, x = [s.ax, s.ax + s.fx * s.w + s.nx * s.d], z = [s.az, s.az + s.fz * s.w + s.nz * s.d]; return { id: r.id, x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) }; });
    for (const a of box) for (const b of box) if (a.id < b.id) expect(Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.2 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.2, `${a.id} over ${b.id}`).toBe(false);
  });
});
