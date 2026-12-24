/**
 * SPEED (24 Dec): meshes that exist only to cast into the sun's shadow map (one merged position-only mesh standing for many
 * per-material ones). They are invisible to every other pass, so they cost no draw on screen: BlobShadows.wrapShadowRender shows
 * them for the length of the shadow render only.
 */
import * as THREE from 'three';

export const shadowOnlyMeshes = new Set<THREE.Mesh>();
const materials: Record<number, THREE.MeshBasicMaterial> = {};

/** one mesh casting all of `parts` (their positions, merged); add it beside them and switch their castShadow off */
export function shadowOnlyMesh(parts: readonly THREE.BufferGeometry[], side: THREE.Side): THREE.Mesh {
  let n = 0;
  for (const g of parts) n += g.index ? g.index.count : g.getAttribute('position').count;
  const pos = new Float32Array(n * 3);
  let at = 0;
  for (const g of parts) {
    const p = g.getAttribute('position'), idx = g.index, c = idx ? idx.count : p.count;
    if (!idx && p.array instanceof Float32Array && p.itemSize === 3 && !(p as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) { pos.set(p.array.subarray(0, c * 3), at); at += c * 3; continue; }
    for (let i = 0; i < c; i++) { const v = idx ? idx.getX(i) : i; pos[at++] = p.getX(v); pos[at++] = p.getY(v); pos[at++] = p.getZ(v); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  const mesh = new THREE.Mesh(geo, (materials[side] ??= new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, name: `shadow-only-${side}` })));
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  mesh.visible = false;
  mesh.matrixAutoUpdate = false;
  mesh.userData.shadowOnly = true;
  shadowOnlyMeshes.add(mesh);
  return mesh;
}

/**
 * Whether a caster draws in this shadow pass. `userData.reach` (m) limits it to the player's surroundings, as the boot chunks'
 * stand-ins are limited (AoProxy): beyond that the low building prisms carry the sun shadow. (x, z) is the camera.
 */
export function shadowOnlyInReach(mesh: THREE.Mesh, x: number, z: number): boolean {
  const reach = mesh.userData.reach as number | undefined, b = mesh.geometry.boundingBox;
  if (mesh.userData.retired) return false;
  if (!reach || !b) return true;
  const dx = Math.max(b.min.x - x, 0, x - b.max.x), dz = Math.max(b.min.z - z, 0, z - b.max.z);
  return dx * dx + dz * dz <= reach * reach;
}

export function disposeShadowOnly(mesh: THREE.Mesh): void {
  shadowOnlyMeshes.delete(mesh);
  mesh.geometry.dispose();
  mesh.removeFromParent();
}
