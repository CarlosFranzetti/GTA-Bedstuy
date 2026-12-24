/** DRAWWARM: one of each kind is shown for one draw, lights stay the same, and the scene comes back exactly as it was. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { drawOneOfEach, pickRepresentatives } from '@/render/DrawWarm';

function world() {
  const scene = new THREE.Scene(), a = new THREE.MeshStandardMaterial(), b = new THREE.MeshBasicMaterial(), g = new THREE.BoxGeometry();
  const m1 = new THREE.Mesh(g, a), m2 = new THREE.Mesh(new THREE.BoxGeometry(), a);
  const room = new THREE.Group(); room.visible = false;
  const hidden = new THREE.Mesh(g, b), lamp = new THREE.PointLight(), sun = new THREE.DirectionalLight();
  room.add(hidden, lamp);
  const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(), b, 5); inst.count = 0; inst.visible = false;
  scene.add(m1, m2, room, inst, sun);
  return { scene, m1, m2, room, hidden, lamp, sun, inst, camera: new THREE.PerspectiveCamera() };
}
const state = (s: THREE.Scene) => { const out: unknown[] = []; s.traverse((o) => { const m = o as THREE.InstancedMesh; out.push([o.visible, o.layers.mask, o.frustumCulled, m.count, m.geometry?.drawRange.start, m.geometry?.drawRange.count]); }); return JSON.stringify(out); };

describe('drawOneOfEach', () => {
  it('takes one mesh per material, layout and kind, hidden ones too', () => {
    const w = world();
    expect(pickRepresentatives(w.scene)).toEqual([w.m1, w.hidden, w.inst]);
  });
  it('takes one mesh for all materials that share a shader, but not across blend states', () => {
    const w = world(), c = new THREE.MeshStandardMaterial(), d = new THREE.MeshStandardMaterial({ transparent: true });
    const m3 = new THREE.Mesh(w.m1.geometry, c), m4 = new THREE.Mesh(w.m1.geometry, d); w.scene.add(m3, m4);
    const programs = (m: THREE.Material) => ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial ? '1' : undefined);
    expect(pickRepresentatives(w.scene, programs)).toEqual([w.m1, w.hidden, w.inst, m4]);
  });
  it('shows exactly those and the lights that were on, then puts everything back', () => {
    const w = world(), before = state(w.scene), mask = w.camera.layers.mask;
    const drawn: THREE.Object3D[] = [];
    const n = drawOneOfEach(w.scene, w.camera, () => {
      w.scene.traverseVisible((o) => { if (o.layers.test(w.camera.layers)) drawn.push(o); });
      expect(w.inst.count).toBe(1); expect(w.m1.geometry.drawRange.count).toBe(3);
    });
    expect(n).toBe(3);
    expect(drawn).toEqual([w.m1, w.hidden, w.inst, w.sun]); // not the lamp of the hidden room
    expect(state(w.scene)).toBe(before); expect(w.camera.layers.mask).toBe(mask);
  });
  it('puts everything back when the draw fails', () => {
    const w = world(), before = state(w.scene);
    expect(() => drawOneOfEach(w.scene, w.camera, () => { throw new Error('lost'); })).toThrow('lost');
    expect(state(w.scene)).toBe(before);
  });
});
