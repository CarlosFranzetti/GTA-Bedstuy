import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import * as THREE from 'three';
import { makeOpenCarBuilder, parseOpenCar, zMap, openCarTris } from '@/entities/models/openCarBuild';

const file = fs.readFileSync('public/opencar/fairheaven80.bin');
const data = parseOpenCar(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);

describe('OPENCAR: the open sedan mesh', () => {
  it('stays inside its budgets and carries no texture coordinates of its source', () => {
    expect(file.byteLength).toBeLessThan(300_000);
    expect(openCarTris(data, 'close')).toBeLessThan(13_000);
    expect(openCarTris(data, 'mid')).toBeLessThan(4_500);
    expect(Object.keys(data.header.parts).some((k) => /plate|badge/i.test(k))).toBe(false);
  });
  it('is fitted to the length, width and axles it is given, with four wheels that turn and two that steer', () => {
    const group = new THREE.Group();
    const m = new THREE.MeshBasicMaterial();
    const b = makeOpenCarBuilder(data)({ group, length: 5.1, width: 1.96, axleFront: -1.5, axleRear: 1.4, paint: m, glass: m, headMat: m, tailMat: m });
    expect(b.wheels.length).toBe(4);
    expect(b.steerPivots.length).toBe(2);
    for (const s of b.steerPivots) expect(s.position.z).toBeCloseTo(-1.5, 5);
    const box = new THREE.Box3().setFromObject(b.paintMeshes[0].parent!); // paint, glass, bumpers and lamps of the close level
    expect(box.max.z - box.min.z).toBeGreaterThan(5.0);
    expect(box.max.z - box.min.z).toBeLessThanOrEqual(5.1 + 1e-3);
    expect(box.max.x - box.min.x).toBeLessThanOrEqual(1.96 + 1e-3);
    expect(new THREE.Box3().setFromObject(b.paintMeshes[0]).min.y).toBeGreaterThan(0.05); // the painted body clears the road
    expect(b.wheelRadius).toBeGreaterThan(0.27);
    expect(b.wheelRadius).toBeLessThan(0.36);
    const z = zMap(data.header, 5.1, -1.5, 1.4);
    expect(z(-data.header.dims.L / 2)).toBeCloseTo(-2.55, 5);
    expect(z(data.header.dims.L / 2)).toBeCloseTo(2.55, 5);
    for (const g of b.paintMeshes) for (const v of g.geometry.getAttribute('position').array as Float32Array) expect(Number.isFinite(v)).toBe(true);
  });
});
