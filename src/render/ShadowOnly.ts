/**
 * SPEED (24 Dec): meshes that exist only to cast into the sun's shadow map (one merged position-only mesh standing for many
 * per-material ones). They are invisible to every other pass, so they cost no draw on screen: BlobShadows.wrapShadowRender shows
 * them for the length of the shadow render only.
 */
import * as THREE from 'three';

export const shadowOnlyMeshes = new Set<THREE.Mesh>();
const materials: Record<number, THREE.MeshBasicMaterial> = {};

/** STOPS5: the merge of a block's casters, cut into runs of corners (`step`), then `finish` in the call that swaps the casters */
export interface ShadowOnlyJob {
  /** copies and measures at most `maxCorners` corners; true when nothing is left to do */
  step(maxCorners: number): boolean;
  /** the mesh (finishes what is left first): add it beside the parts and switch their castShadow off in the same call */
  finish(): THREE.Mesh;
}

// The bounds are three.js' own arithmetic (Box3.setFromBufferAttribute, BufferGeometry.computeBoundingSphere) written over the plain
// array: the same folds in the same order, so the same numbers (tested bit for bit), in two passes for three and with no accessor
// call a corner. In code that is not compiled yet those accessors make a boxed number a coordinate: measured in node with the
// compilers off, the old merge of the largest block took about 125 ms and 78 small collections (docs/swarm/tasks/STOPS5.md).
function boxRun(pos: Float32Array, from: number, to: number, mm: Float64Array): void {
  let x0 = mm[0], y0 = mm[1], z0 = mm[2], x1 = mm[3], y1 = mm[4], z1 = mm[5];
  for (let i = from; i < to; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z);
    x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z);
  }
  mm[0] = x0; mm[1] = y0; mm[2] = z0; mm[3] = x1; mm[4] = y1; mm[5] = z1;
}
function farRun(pos: Float32Array, from: number, to: number, cx: number, cy: number, cz: number, far: number): number {
  for (let i = from; i < to; i += 3) {
    const dx = cx - pos[i], dy = cy - pos[i + 1], dz = cz - pos[i + 2];
    far = Math.max(far, dx * dx + dy * dy + dz * dz);
  }
  return far;
}
/** a run of corners of one part into `pos` (index expanded) */
function copyRun(g: THREE.BufferGeometry, from: number, n: number, pos: Float32Array, at: number): void {
  const p = g.getAttribute('position'), idx = g.index;
  if (!idx && p.array instanceof Float32Array && p.itemSize === 3 && !(p as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) { pos.set(p.array.subarray(from * 3, (from + n) * 3), at); return; }
  for (let i = from, e = from + n; i < e; i++) { const v = idx ? idx.getX(i) : i; pos[at++] = p.getX(v); pos[at++] = p.getY(v); pos[at++] = p.getZ(v); }
}

class MergeJob implements ShadowOnlyJob {
  private readonly pos: Float32Array;
  private readonly mm = new Float64Array([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
  private part = 0;   // the part being copied
  private off = 0;    // corners of it already copied
  private at = 0;     // numbers written
  private seen = -1;  // numbers measured for the sphere (-1: the copy is not done)
  private far = 0;
  private cx = 0; private cy = 0; private cz = 0;
  private mesh: THREE.Mesh | null = null;
  constructor(private readonly parts: readonly THREE.BufferGeometry[], private readonly side: THREE.Side) {
    let n = 0;
    for (const g of parts) n += g.index ? g.index.count : g.getAttribute('position').count;
    this.pos = new Float32Array(n * 3);
  }
  step(maxCorners: number): boolean {
    let left = maxCorners;
    const pos = this.pos;
    while (left > 0 && this.part < this.parts.length) {
      const g = this.parts[this.part], c = g.index ? g.index.count : g.getAttribute('position').count;
      const n = Math.min(c - this.off, left);
      copyRun(g, this.off, n, pos, this.at);
      boxRun(pos, this.at, this.at + n * 3, this.mm);
      this.at += n * 3; this.off += n; left -= n;
      if (this.off >= c) { this.part++; this.off = 0; }
    }
    if (this.part < this.parts.length) return false;
    if (this.seen < 0) { // the centre of the box, as Box3.getCenter gives it
      const m = this.mm, empty = m[3] < m[0] || m[4] < m[1] || m[5] < m[2];
      this.cx = empty ? 0 : (m[0] + m[3]) * 0.5; this.cy = empty ? 0 : (m[1] + m[4]) * 0.5; this.cz = empty ? 0 : (m[2] + m[5]) * 0.5;
      this.seen = 0;
    }
    if (left > 0 && this.seen < pos.length) {
      const to = left === Infinity ? pos.length : Math.min(pos.length, this.seen + left * 3);
      this.far = farRun(pos, this.seen, to, this.cx, this.cy, this.cz, this.far);
      this.seen = to;
    }
    return this.seen >= pos.length;
  }
  finish(): THREE.Mesh {
    if (this.mesh) return this.mesh;
    while (!this.step(Infinity)) { /* what is left, at once */ }
    const m = this.mm, side = this.side;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(this.cx, this.cy, this.cz), Math.sqrt(this.far));
    geo.boundingBox = new THREE.Box3(new THREE.Vector3(m[0], m[1], m[2]), new THREE.Vector3(m[3], m[4], m[5]));
    const mesh = new THREE.Mesh(geo, (materials[side] ??= new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, name: `shadow-only-${side}` })));
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.visible = false;
    mesh.matrixAutoUpdate = false;
    mesh.userData.shadowOnly = true;
    shadowOnlyMeshes.add(mesh); // only now: a job that is dropped half way leaves nothing behind
    return (this.mesh = mesh);
  }
}

/** the merge of `parts` in runs: `step` until it says true (or not at all), then `finish` */
export function shadowOnlyJob(parts: readonly THREE.BufferGeometry[], side: THREE.Side): ShadowOnlyJob {
  return new MergeJob(parts, side);
}

/** one mesh casting all of `parts` (their positions, merged); add it beside them and switch their castShadow off */
export function shadowOnlyMesh(parts: readonly THREE.BufferGeometry[], side: THREE.Side): THREE.Mesh {
  return new MergeJob(parts, side).finish();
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
