/**
 * NPCLIFE: a small dog on a walk, built from boxes in one merged geometry (one draw call, about 130 triangles), hung on the
 * walker's own group so it travels, is culled and is removed with them. Six coats. It trots beside the walker, bobs when they
 * move and puts its nose down when they stand.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const COATS = ['#8a6a46', '#2d2926', '#d2c3a0', '#a9a29a', '#6b4a30', '#c4894a'];
let shared: THREE.MeshStandardMaterial | null = null;

function box(w: number, h: number, d: number, x: number, y: number, z: number, color: THREE.Color): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.translate(x, y, z);
  const n = g.getAttribute('position').count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = color.r; c[i * 3 + 1] = color.g; c[i * 3 + 2] = color.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

export class Dog {
  readonly object3D: THREE.Mesh;
  private t = 0;
  private readonly geo: THREE.BufferGeometry;

  constructor(seed: number) {
    const coat = new THREE.Color(COATS[seed % COATS.length]), dark = coat.clone().multiplyScalar(0.55);
    const parts = [
      box(0.2, 0.2, 0.46, 0, 0.3, 0, coat), box(0.14, 0.15, 0.17, 0, 0.42, -0.3, coat), box(0.07, 0.06, 0.1, 0, 0.4, -0.42, dark),
      box(0.04, 0.07, 0.04, 0.05, 0.52, -0.3, dark), box(0.04, 0.07, 0.04, -0.05, 0.52, -0.3, dark), box(0.04, 0.04, 0.2, 0, 0.4, 0.3, dark),
      box(0.05, 0.2, 0.05, 0.07, 0.1, -0.17, dark), box(0.05, 0.2, 0.05, -0.07, 0.1, -0.17, dark), box(0.05, 0.2, 0.05, 0.07, 0.1, 0.17, dark), box(0.05, 0.2, 0.05, -0.07, 0.1, 0.17, dark),
    ];
    this.geo = mergeGeometries(parts, false)!;
    for (const p of parts) p.dispose();
    shared ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
    this.object3D = new THREE.Mesh(this.geo, shared);
    this.object3D.name = 'npcDog';
    this.object3D.castShadow = false;
    this.object3D.position.set(0.55, 0, -0.35);
    this.object3D.scale.setScalar(0.9 + (seed % 5) * 0.08);
  }

  /** Trot while the walker moves, nose down while they stand. */
  update(dt: number, moving: boolean): void {
    this.t += dt * (moving ? 9 : 2);
    this.object3D.position.y = moving ? Math.abs(Math.sin(this.t)) * 0.03 : 0;
    this.object3D.rotation.x = moving ? Math.sin(this.t) * 0.04 : 0.18 + Math.sin(this.t) * 0.03;
  }

  dispose(): void { this.object3D.removeFromParent(); this.geo.dispose(); }
}
