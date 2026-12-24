// STOPS3: `inOneCell` says "one cell" exactly when `splitGeometryByCell` would give at most one part, so skipping the split there
// leaves the mesh as it was left before (whole, untouched).
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { inOneCell, splitGeometryByCell, splitMeshesIntoCells } from '@/render/Culling';

function soup(rng: Rng, tris: number, x0: number, x1: number, z0: number, z1: number, indexed: boolean): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), n = indexed ? tris + 2 : tris * 3, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = rng.range(x0, x1); p[i * 3 + 1] = rng.range(0, 20); p[i * 3 + 2] = rng.range(z0, z1); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (indexed) { const ix = new Uint32Array(tris * 3); for (let t = 0; t < tris; t++) { ix[t * 3] = t; ix[t * 3 + 1] = t + 1; ix[t * 3 + 2] = t + 2; } g.setIndex(new THREE.BufferAttribute(ix, 1)); }
  return g;
}

describe('one cell or many', () => {
  it('agrees with the split on 600 geometries, inside a cell, across cells and on a cell edge', () => {
    const rng = new Rng(3); let one = 0, many = 0;
    for (let k = 0; k < 600; k++) {
      const cell = [24, 96, 1e6][k % 3], ox = rng.range(-500, 500), oz = rng.range(-500, 500), w = [2, 10, 30, 200][k % 4];
      const cx = k % 5 === 0 ? ox + cell * Math.round(rng.range(-3, 3)) : rng.range(-800, 800), cz = k % 7 === 0 ? oz + cell * Math.round(rng.range(-3, 3)) : rng.range(-800, 800);
      const g = soup(rng, 1 + Math.floor(rng.range(0, 60)), cx - w / 2, cx + w / 2, cz - w / 2, cz + w / 2, k % 2 === 0);
      const parts = splitGeometryByCell(g, cell, cell, ox, oz)!;
      expect(inOneCell(g, cell, cell, ox, oz), `geometry ${k}`).toBe(parts.size <= 1);
      if (parts.size <= 1) one++; else many++;
    }
    expect(one).toBeGreaterThan(100); expect(many).toBeGreaterThan(100);
    expect(inOneCell(new THREE.BufferGeometry(), 10, 10)).toBe(false);      // no positions: the split says null, the mesh stays whole either way
  });

  it('a mesh in one cell stays the same object with the same geometry; a mesh over two cells is split as before', () => {
    const rng = new Rng(9), group = new THREE.Group();
    const a = new THREE.Mesh(soup(rng, 40, 1, 9, 1, 9, true), new THREE.MeshBasicMaterial()), b = new THREE.Mesh(soup(rng, 40, 1, 19, 1, 9, true), new THREE.MeshBasicMaterial());
    const ga = a.geometry; group.add(a, b);
    const out = splitMeshesIntoCells(group, 10, 10);
    expect(out[0]).toBe(a); expect(a.geometry).toBe(ga); expect(a.userData.cell).toBeUndefined();
    expect(out.length).toBe(3); expect(out[1].userData.cell).toBeDefined(); expect(group.children.includes(b)).toBe(false);
  });
});
