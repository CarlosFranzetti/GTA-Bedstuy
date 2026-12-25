import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { RenderProxies, buildStaticProxies } from '@/render/AoProxy';
import { setKeepCpu } from '@/textures/cpuCopies';

afterEach(() => setKeepCpu(null));

const world = (): { scene: THREE.Scene; root: THREE.Group; a: THREE.Mesh; b: THREE.Mesh } => {
  const scene = new THREE.Scene(), root = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial();
  const a = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 4), mat); a.position.set(10, 3, 10); a.rotation.y = 0.4; a.castShadow = true;
  const b = new THREE.Mesh(new THREE.SphereGeometry(3, 12, 8), mat); b.position.set(30, 3, -20); b.castShadow = true;
  root.add(a, b); scene.add(root); scene.updateMatrixWorld(true);
  return { scene, root, a, b };
};

describe('ARRAYS: the cell proxies', () => {
  it('16-bit normals point where the Float32 ones did (to 1 part in 32,767) and positions, indices and bounds are the same', () => {
    const w1 = world(), w2 = world();
    const f = buildStaticProxies([w1.root], 100, 100), p = buildStaticProxies([w2.root], 100, 100, true);
    expect(p.proxies.length).toBe(f.proxies.length); expect(p.vertices).toBe(f.vertices); expect(p.triangles).toBe(f.triangles);
    f.proxies.forEach((pf, i) => {
      const gf = pf.geometry, gp = p.proxies[i].geometry;
      expect([...(gp.getAttribute('position').array as Float32Array)]).toEqual([...(gf.getAttribute('position').array as Float32Array)]);
      expect([...(gp.index!.array as Uint16Array)]).toEqual([...(gf.index!.array as Uint16Array)]);
      expect(gp.boundingBox!.equals(gf.boundingBox!)).toBe(true);
      const nf = gf.getAttribute('normal') as THREE.BufferAttribute, np = gp.getAttribute('normal') as THREE.BufferAttribute;
      expect(np.array).toBeInstanceOf(Int16Array); expect(np.normalized).toBe(true); expect(nf.array).toBeInstanceOf(Float32Array);
      expect(np.array.byteLength * 2).toBe(nf.array.byteLength);
      let worst = 0;
      for (let k = 0; k < nf.count; k++) worst = Math.max(worst, Math.abs(np.getX(k) - nf.getX(k)), Math.abs(np.getY(k) - nf.getY(k)), Math.abs(np.getZ(k) - nf.getZ(k)));
      expect(worst).toBeLessThanOrEqual(0.5 / 32767 + 1e-7);
    });
  });

  it('a covered mesh leaves the list when its geometry is disposed and it has left the scene; one that stays in the scene stays covered', async () => {
    setKeepCpu([]);
    const w = world();
    const px = new RenderProxies();
    px.addStatic([w.root], 100, 100);
    expect(px.covered).toContain(w.a); expect(px.covered).toContain(w.b);
    w.a.geometry.dispose(); w.root.remove(w.a); // streamed out
    w.b.geometry.dispose(); // disposed but still drawn: three.js sends it again
    await Promise.resolve(); await Promise.resolve();
    expect(px.covered).not.toContain(w.a);
    expect(px.covered).toContain(w.b);
  });

  it('?keepcpu=covered keeps the list as it was', async () => {
    setKeepCpu(['covered']);
    const w = world();
    const px = new RenderProxies();
    px.addStatic([w.root], 100, 100);
    w.a.geometry.dispose(); w.root.remove(w.a);
    await Promise.resolve(); await Promise.resolve();
    expect(px.covered).toContain(w.a);
  });
});
