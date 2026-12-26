/** PHOTOTEX test scene: 8 x 6 m walls (and ground patches) put into the RUNNING game by shoot.mjs, with the game's own materials, shader, sky and light. Dev server only. */
import * as THREE from 'three';
import { setTextureTier } from '@/textures/texTier';
import { PHOTO_BASE, PHOTO_TILES, photoGround, photoSlot, type PhotoKey } from '@/textures/photoTiles';
import { SHEET_LAYER_OF } from '@/textures/facadeSheet';
import type { MaterialLibrary } from '@/textures/MaterialLibrary';

function plane(w: number, h: number, extra: (g: THREE.PlaneGeometry, n: number) => void): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 3, (uv.getY(i) * h) / 3); // the facade convention: 3 m a unit
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 4).fill(1), 4));
  extra(g, uv.count);
  return g;
}

function sheetWall(lib: MaterialLibrary, layer: number, tone: number[], kind: number): THREE.Mesh {
  const g = plane(8, 6, (geo, n) => {
    const t = new Uint8Array(n * 4), s = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { t.set(tone, i * 4); s.set([kind * 32 + 21, 128, 90, 60], i * 4); }
    geo.setAttribute('aTone', new THREE.BufferAttribute(t, 4, true));
    geo.setAttribute('aStyle', new THREE.BufferAttribute(s, 4, true));
    geo.setAttribute('aLayer', new THREE.Float32BufferAttribute(new Float32Array(n).fill(layer), 1));
  });
  return new THREE.Mesh(g, lib.facadeSheetMaterial());
}

export function warm(keys: PhotoKey[]): void {
  setTextureTier('medium'); // the photo pictures at 512 px as on medium and high, whatever tier the page runs on (low keeps this box alive)
  for (const k of keys) if (PHOTO_TILES[k].ground) photoGround(k); else photoSlot(k); }

let group: THREE.Group | null = null;
/** Left: the photo tile. Right: what the game draws today for that colour. Returns the camera and target, or null. */
export function show(scene: THREE.Scene, lib: MaterialLibrary, key: PhotoKey, at: [number, number, number], yaw: number, night = false): { cam: number[]; look: number[] } {
  if (group) { scene.remove(group); group.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }
  group = new THREE.Group();
  const t = PHOTO_TILES[key], m = t.mean;
  let a: THREE.Mesh, b: THREE.Mesh;
  if (!t.ground) {
    const flat = /stucco|render|paint/i.test(key);
    a = sheetWall(lib, PHOTO_BASE + photoSlot(key), [0, 0, 0, 0], 0);
    b = sheetWall(lib, SHEET_LAYER_OF[flat ? 'brickRed:2' : 'brickRed:0'], [m[0], m[1], m[2], 235], 0);
  } else {
    const g = photoGround(key)!;
    for (const tex of [g.map, g.normalMap, g.roughnessMap]) tex?.repeat.set(3 / g.w, 3 / g.h);
    const mat = new THREE.MeshStandardMaterial({ map: g.map, normalMap: g.normalMap, roughnessMap: g.roughnessMap, roughness: 1, envMapIntensity: 0.15 });
    a = new THREE.Mesh(plane(8, 6, () => {}), mat);
    b = new THREE.Mesh(plane(8, 6, () => {}), lib.get(/walk/.test(key) ? 'concrete' : 'asphalt', 0));
    a.rotation.x = b.rotation.x = -Math.PI / 2;
  }
  a.position.x = -4.15; b.position.x = 4.15;
  group.add(a, b);
  // at night: a sodium lamp of our own, since the real street lamps do not reach this high
  const lamp = new THREE.PointLight(0xffa54a, night ? 140 : 0, 40, 1.6);
  lamp.position.set(-1.5, t.ground ? 4 : 2.6, t.ground ? 0.5 : 4.5);
  group.add(lamp);
  group.position.set(...at);
  group.rotation.y = yaw;
  scene.add(group);
  group.updateMatrixWorld(true);
  const cam = group.localToWorld(t.ground ? new THREE.Vector3(0, 7, 6.2) : new THREE.Vector3(0.0, 0.2, 8.4));
  const look = group.localToWorld(new THREE.Vector3(0, 0, t.ground ? 0.3 : 0));
  return { cam: cam.toArray(), look: look.toArray() };
}
