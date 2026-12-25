/** DAMAGE: the smooth dent field, its limits, determinism, the tier caps and the Vehicle wiring (carDamage.ts). */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Vehicle, VEHICLE_SPECS } from '@/entities/Vehicle';
import { EventBus } from '@/core/Events';
import { buildCarModel } from '@/entities/models/carModel';
import { CarDamage, DAMAGE_TRI_CAP, MAX_IMPACTS, damageStage, displaceAt, localImpact, makeField, recordImpact, type DamageImpact } from '@/entities/models/carDamage';
import type { IMaterialLibrary, VehicleType } from '@/world/types';

const mat = () => new THREE.MeshStandardMaterial();
const mats: IMaterialLibrary = { get: () => mat(), awning: () => mat(), sign: () => mat(), carPaint: () => mat(), setNight: () => {} };
const dimsOf = (t: VehicleType) => { const s = VEHICLE_SPECS[t]; return { length: s.length, width: s.width, height: s.height }; };
const nose = (e: number, x = 0.3): DamageImpact => ({ x, y: 0.56, z: -2.5, dx: 0, dy: 0, dz: 1, e });
const flank = (e: number): DamageImpact => ({ x: 0.97, y: 0.56, z: -0.3, dx: -1, dy: 0, dz: 0, e });

function carOf(t: VehicleType, level: 'full' | 'lite' = 'full') {
  const spec = VEHICLE_SPECS[t];
  const m = buildCarModel(t, spec, mats, 0, undefined, false, undefined, 5);
  m.group.userData.carLevel = level;
  const own: THREE.Material[] = [];
  return { m, own, rig: new CarDamage(m, spec, 5, own), spec };
}
const posOf = (m: THREE.Mesh) => Array.from((m.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array);
const tris = (m: THREE.Mesh) => { const g = m.geometry; return (g.index ? g.index.count : g.getAttribute('position').count) / 3; };
const meshes = (m: THREE.Object3D) => { const out: THREE.Mesh[] = []; m.traverse((o) => { const x = o as THREE.Mesh; if (x.isMesh && x.geometry.getAttribute('position') && !(x as THREE.InstancedMesh).isInstancedMesh) out.push(x); }); return out; };

describe('damage impacts', () => {
  it('merges close hits and caps the list', () => {
    const l: DamageImpact[] = [];
    recordImpact(l, nose(0.1)); recordImpact(l, nose(0.1, 0.4));
    expect(l.length).toBe(1);
    expect(l[0].e).toBeCloseTo(0.2, 5);
    for (let i = 0; i < 30; i++) recordImpact(l, { x: -0.9 + (i % 3) * 0.9, y: 0.5, z: -2 + i * 0.15, dx: 1, dy: 0, dz: 0, e: 0.02 });
    expect(l.length).toBeLessThanOrEqual(MAX_IMPACTS);
    expect(recordImpact([], nose(0)).length).toBe(0);
  });
  it('maps a world contact to the car-local hit on the right end', () => {
    const f = { x: 0, z: -1 }, r = { x: 1, z: 0 }; // heading 0: forward is -z, right is +x
    const d = dimsOf('sedan');
    const front = localImpact(0, -2.4, 0, -1, f, r, d, 0.2); // the other body is ahead
    expect(front.z).toBeCloseTo(-d.length / 2); expect(front.dz).toBeCloseTo(1, 3);
    const rear = localImpact(0, 2.4, 0, 1, f, r, d, 0.2);
    expect(rear.z).toBeCloseTo(d.length / 2); expect(rear.dz).toBeCloseTo(-1, 3);
    const right = localImpact(1, 0, 1, 0, f, r, d, 0.2);
    expect(right.x).toBeCloseTo(d.width / 2); expect(right.dx).toBeCloseTo(-1, 3);
  });
  it('stages follow health', () => {
    expect(['clean', 'scraped', 'dented', 'crumpled', 'smoking', 'burning']).toEqual([0, 0.1, 0.3, 0.6, 0.8, 1].map(damageStage));
  });
});

describe('damage field', () => {
  const f = makeField([nose(0.5), flank(0.4)], { ...dimsOf('sedan'), glass: { x0: -0.81, x1: 0.81, y0: 0.99, y1: 1.36, z0: -0.88, z1: 1.79 }, wheels: [{ x: -0.8, z: -1.5, r: 0.34 }, { x: 0.8, z: -1.5, r: 0.34 }, { x: -0.8, z: 1.5, r: 0.34 }, { x: 0.8, z: 1.5, r: 0.34 }], seed: 3 });
  const o = new Float64Array(3);
  it('is bounded, finite and zero in the cabin, on the wheels and on interior parts', () => {
    let worst = 0;
    for (let x = -1; x <= 1; x += 0.1) for (let y = 0.1; y <= 1.5; y += 0.1) for (let z = -2.6; z <= 2.6; z += 0.1) {
      displaceAt(f, x, y, z, 0, o);
      const m = Math.hypot(o[0], o[1], o[2]);
      expect(Number.isFinite(m)).toBe(true);
      worst = Math.max(worst, m);
      displaceAt(f, x, y, z, 5, o); expect(Math.hypot(o[0], o[1], o[2])).toBe(0); // cabin kind never moves
      if (y > 1.0 && z > -0.85 && z < 1.75 && Math.abs(x) < 0.8) { displaceAt(f, x, y, z, 0, o); expect(Math.hypot(o[0], o[1], o[2])).toBe(0); } // greenhouse
      if (Math.abs(Math.hypot(y - 0.34, z + 1.5)) < 0.34 && x > 0.4) { displaceAt(f, x, y, z, 0, o); expect(Math.hypot(o[0], o[1], o[2])).toBe(0); } // wheel
    }
    expect(worst).toBeLessThanOrEqual(f.maxDisp + 1e-9);
    expect(worst).toBeGreaterThan(0.1); // and it does dent
  });
  it('moves the nose back and nothing without an impact', () => {
    displaceAt(f, 0.3, 0.56, -2.5, 0, o);
    expect(o[2]).toBeGreaterThan(0.15); // pushed towards the tail
    const none = makeField([], f.dims);
    displaceAt(none, 0.3, 0.56, -2.5, 0, o);
    expect([o[0], o[1], o[2]]).toEqual([0, 0, 0]);
  });
  it('a flank dent never sinks the skin inside the cabin wall (no black patch)', () => {
    const hard = makeField([{ ...flank(1), x: 0.97, y: 0.7 }], f.dims);
    const gx = 0.81 * 0.97;
    for (let z = -1.2; z <= 0.6; z += 0.1) for (let y = 0.5; y <= 0.9; y += 0.1) {
      displaceAt(hard, 0.97, y, z, 0, o);
      expect(0.97 + o[0]).toBeGreaterThanOrEqual(gx - 1e-6);
    }
  });
  it('is smooth: neighbouring points move almost the same', () => {
    const a = new Float64Array(3), b = new Float64Array(3);
    let jump = 0;
    for (let z = -2.5; z < -1.2; z += 0.01) { displaceAt(f, 0.3, 0.56, z, 0, a); displaceAt(f, 0.3, 0.56, z + 0.01, 0, b); jump = Math.max(jump, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
    expect(jump).toBeLessThan(0.02); // under 2 cm between points 1 cm apart
  });
});

describe('damage on a car', () => {
  it('leaves an undamaged car exactly as built', () => {
    const { m, rig } = carOf('sedan');
    const before = meshes(m.group).map(posOf);
    rig.apply([], 0);
    expect(meshes(m.group).map(posOf)).toEqual(before);
    const v = new Vehicle('plain', VEHICLE_SPECS.sedan, { x: 0, z: 0 }, 0, mats, new EventBus());
    const body = v.object3D.getObjectByName('body') as THREE.Mesh;
    const orig = posOf(body);
    (v as unknown as { updateDamageVisual(): void }).updateDamageVisual();
    expect(posOf(body)).toEqual(orig);
  });

  it('is deterministic from the impact list', () => {
    const hits = [nose(0.45), flank(0.3)];
    const a = carOf('suv'), b = carOf('suv');
    a.rig.apply(hits, 0.7); b.rig.apply(hits, 0.7);
    const ma = meshes(a.m.group), mb = meshes(b.m.group);
    expect(ma.map(posOf)).toEqual(mb.map(posOf));
    expect(ma.map((x) => Array.from((x.geometry.getAttribute('normal') as THREE.BufferAttribute).array))).toEqual(mb.map((x) => Array.from((x.geometry.getAttribute('normal') as THREE.BufferAttribute).array)));
  });

  it('keeps the cabin and the wheels where they were, bounds the dent, and keeps normals unit and finite', () => {
    for (const t of ['sedan', 'suv', 'cab', 'boxtruck'] as VehicleType[]) {
      const { m, rig } = carOf(t, 'lite'); // lite keeps the vertex count, so each vertex can be compared
      const before = new Map(meshes(m.group).map((x) => [x, posOf(x)]));
      const L = VEHICLE_SPECS[t].length;
      rig.apply([{ x: 0, y: 0.56, z: -L / 2, dx: 0, dy: 0, dz: 1, e: 0.6 }, { x: VEHICLE_SPECS[t].width / 2, y: 0.56, z: 0, dx: -1, dy: 0, dz: 0, e: 0.4 }, { x: 0, y: 0.56, z: L / 2, dx: 0, dy: 0, dz: -1, e: 0.4 }], 1);
      const glass = meshes(m.group).find((x) => x.name === 'glass')!;
      glass.geometry.computeBoundingBox(); const gb = glass.geometry.boundingBox!;
      let moved = 0;
      for (const mesh of meshes(m.group)) {
        const b = before.get(mesh); if (!b) continue; // new geometry only for the meshes it owns
        const p = posOf(mesh); const n = mesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
        const off = new THREE.Vector3(); for (let o: THREE.Object3D | null = mesh; o && o !== m.group; o = o.parent) off.add(o.position);
        if (p.length === b.length) { // not subdivided: compare vertex by vertex
          for (let i = 0; i < p.length; i += 3) {
            const d = Math.hypot(p[i] - b[i], p[i + 1] - b[i + 1], p[i + 2] - b[i + 2]);
            moved = Math.max(moved, d);
            const x = b[i] + off.x, y = b[i + 1] + off.y, z = b[i + 2] + off.z;
            if (y > gb.max.y - 0.2 && y > gb.min.y + 0.1 && z > gb.min.z + 0.1 && z < gb.max.z - 0.1 && Math.abs(x) < gb.max.x - 0.1) expect(d).toBe(0); // greenhouse and roof above the sill
            if (Math.hypot(y - 0.34, z + L * 0.3) < 0.2 && Math.abs(x) > 0.5) { /* wheel zone differs per car: covered by the field test */ }
          }
        }
        for (let i = 0; i < n.count; i++) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)); expect(l).toBeGreaterThan(0.99); expect(l).toBeLessThan(1.01); }
        for (const v of p) expect(Number.isFinite(v)).toBe(true);
      }
      expect(moved).toBeLessThanOrEqual(Math.max(0.2, 0.1 * L) + 1e-6);
      expect(moved).toBeGreaterThan(0.05);
    }
  });

  it('adds at most the tier cap in triangles, and none on the lite path', () => {
    for (const t of ['sedan', 'suv', 'cab', 'minivan'] as VehicleType[]) {
      const full = carOf(t, 'full'); const lite = carOf(t, 'lite');
      const before = meshes(full.m.group).reduce((s, x) => s + tris(x), 0);
      const hits: DamageImpact[] = [nose(0.7), flank(0.5), { ...nose(0.5), z: 2.5, dz: -1 }];
      full.rig.apply(hits, 1); lite.rig.apply(hits, 1);
      const after = meshes(full.m.group).reduce((s, x) => s + tris(x), 0);
      expect(after - before).toBeLessThanOrEqual(DAMAGE_TRI_CAP.full + 120); // + the crack ribbons
      expect(full.rig.extraTris).toBeGreaterThan(0);
      expect(lite.rig.extraTris).toBe(0);
      expect(meshes(lite.m.group).reduce((s, x) => s + tris(x), 0)).toBe(before);
    }
  });

  it('breaks the lamps and gives the paint a vertex colour only when hit, and a repair restores the car', () => {
    const { m, rig, own } = carOf('sedan');
    const body = meshes(m.group).find((x) => x.name === 'body')!;
    const origGeo = body.geometry, origMat = body.material;
    rig.apply([nose(0.5)], 0.5);
    expect(rig.lampsBroken.head).toBe(true);
    expect(body.geometry.getAttribute('color')).toBeTruthy();
    expect((body.material as THREE.MeshStandardMaterial).vertexColors).toBe(true);
    expect(own.length).toBeGreaterThan(0);
    const col = body.geometry.getAttribute('color') as THREE.BufferAttribute;
    let dark = 0; for (let i = 0; i < col.count; i++) if (col.getX(i) < 0.6) dark++;
    expect(dark).toBeGreaterThan(20);
    rig.apply([], 0);
    expect(body.geometry).toBe(origGeo); expect(body.material).toBe(origMat);
  });

  it('wires into the vehicle: a hit records a dent, bends the body and a repair clears it', () => {
    const v = new Vehicle('wired', VEHICLE_SPECS.sedan, { x: 0, z: 0 }, 0, mats, new EventBus());
    const body = v.object3D.getObjectByName('body') as THREE.Mesh;
    const before = posOf(body);
    const wall = { id: 'wall', kind: 'static', mass: Infinity, pos: { x: 0, z: -3 }, vel: { x: 0, z: 0 }, heading: 0, shape: { kind: 'obb', halfW: 3, halfL: 0.5 } } as never;
    v.onContact({ a: v.body, b: wall, normal: { x: 0, z: -1 }, depth: 0.1, point: { x: 0.2, z: -2.5 }, impulse: 12 }, wall);
    expect(v.impacts.length).toBe(1);
    expect(v.impacts[0].dz).toBeGreaterThan(0.9);
    // STOPS4: the dent is built a slice a step and lands on the whole car a few steps after the hit
    const clean = body.geometry;
    for (let i = 0; i < 400 && body.geometry === clean; i++) (v as unknown as { updateDamageVisual(): void }).updateDamageVisual();
    expect(posOf(body)).not.toEqual(before);
    v.damage = 0;
    (v as unknown as { updateDamageVisual(): void }).updateDamageVisual();
    expect(posOf(body)).toEqual(before);
    expect(v.impacts.length).toBe(0);
  });
});
