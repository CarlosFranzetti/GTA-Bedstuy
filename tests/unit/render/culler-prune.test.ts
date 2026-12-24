/** SLOWDOWN: a car or person despawned while hidden for distance must not stay in the culler for ever. */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { DistanceCuller, PRUNE_EVERY } from '@/render/Culling';

describe('DistanceCuller dynamic objects', () => {
  it('forgets objects that left the scene while hidden, and keeps the ones still in it', () => {
    const scene = new THREE.Scene();
    const culler = new DistanceCuller(100);
    const stay = new THREE.Group();
    scene.add(stay);
    expect(culler.applyTo(stay, 500, 0, 0, 0)).toBe(true);
    // 200 cars spawn, drive out of range, are hidden and then despawned (removed from the scene)
    for (let i = 0; i < 200; i++) {
      const car = new THREE.Group();
      scene.add(car);
      expect(culler.applyTo(car, 400, 0, 0, 0)).toBe(true);
      scene.remove(car);
    }
    for (let f = 0; f < PRUNE_EVERY; f++) culler.update(0, 0);
    expect(culler.heldDynamic).toBe(1);
    expect(stay.visible).toBe(false);
    expect(culler.hiddenCount).toBe(1);
  });
  it('a pruned object is visible again and can be culled anew', () => {
    const scene = new THREE.Scene();
    const culler = new DistanceCuller(100);
    const car = new THREE.Group();
    scene.add(car);
    culler.applyTo(car, 400, 0, 0, 0);
    scene.remove(car);
    expect(culler.prune()).toBe(1);
    expect(car.visible).toBe(true);
    scene.add(car);
    expect(culler.applyTo(car, 400, 0, 0, 0)).toBe(true);
    expect(car.visible).toBe(false);
  });
});
