/**
 * ARCADEIN: the page builds its room out of some hundreds of small meshes (rubbish, gumballs, vents, buttons), which the page can
 * afford and the city cannot. This bakes them together: one mesh for each picture, and one for all the plain colours of a kind,
 * the colour kept in the vertices. Nothing that moves or changes may be given to it (`keep`).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Mat = THREE.MeshStandardMaterial;

export function mergeStill(root: THREE.Group, keep: ReadonlySet<THREE.Material>): void {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const bins = new Map<string, { mat: THREE.Material; parts: THREE.BufferGeometry[] }>();
  const done: THREE.Mesh[] = [];
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible) return;
    mesh.castShadow = false;
    const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as Mat[];
    if (mats.some((m) => keep.has(m) || m.transparent || !(m.type === 'MeshStandardMaterial' || m.type === 'MeshBasicMaterial'))) return;
    const whole = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    whole.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
    const n = whole.getAttribute('position').count;
    const groups = Array.isArray(mesh.material) ? whole.groups : [{ start: 0, count: n, materialIndex: 0 }];
    for (const g of groups) {
      const m = mats[g.materialIndex ?? 0];
      const plain = !m.map && !m.emissiveMap;
      const glow = m.emissive ? m.emissive.clone().multiplyScalar(m.emissiveIntensity) : new THREE.Color(0, 0, 0);
      const look = `${m.type}|${m.side}|${(m.roughness ?? 1) > 0.45}|${(m.metalness ?? 0) > 0.4}`;
      const key = plain ? `${look}|${glow.getHexString()}` : `${look}|${m.uuid}`;
      const part = new THREE.BufferGeometry();
      for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
        const a = whole.getAttribute(name);
        part.setAttribute(name, new THREE.Float32BufferAttribute(a ? (a.array as Float32Array).slice(g.start * size, (g.start + g.count) * size) : new Float32Array(g.count * size), size));
      }
      let bin = bins.get(key);
      if (!bin) {
        let mat: THREE.Material = m;
        if (plain) { const c = m.clone() as Mat; c.color.set('#ffffff'); c.vertexColors = true; mat = c; }
        bins.set(key, (bin = { mat, parts: [] }));
      }
      if (plain) {
        const col = new Float32Array(g.count * 3);
        for (let i = 0; i < g.count; i++) col.set([m.color.r, m.color.g, m.color.b], i * 3);
        part.setAttribute('color', new THREE.BufferAttribute(col, 3));
      }
      bin.parts.push(part);
    }
    done.push(mesh);
  });
  for (const m of done) m.removeFromParent();
  for (const { mat, parts } of bins.values()) {
    const g = mergeGeometries(parts);
    if (!g) continue;
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.name = 'arcade-merged';
    root.add(mesh);
  }
}
