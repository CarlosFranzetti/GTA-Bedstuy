/** SPEED2: streamed work is uploaded and compiled a slice per frame before its owner shows it. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { cancelWarm, gpuWarmActive, gpuWarmPending, requestWarm, stepGpuWarm, WARM_PIXELS } from '@/render/GpuWarm';

function stubRenderer(parallel: boolean): { r: THREE.WebGLRenderer; uploads: THREE.Texture[]; compiles: THREE.Object3D[] } {
  const uploads: THREE.Texture[] = [], compiles: THREE.Object3D[] = [];
  const r = {
    initTexture: (t: THREE.Texture) => uploads.push(t),
    compile: (o: THREE.Object3D) => compiles.push(o),
    compileAsync: (o: THREE.Object3D) => { compiles.push(o); return Promise.resolve(o); },
    extensions: { has: () => parallel },
    getRenderTarget: () => null, setRenderTarget: () => undefined,
  } as unknown as THREE.WebGLRenderer;
  return { r, uploads, compiles };
}
const big = (): THREE.Texture => { const t = new THREE.Texture(); t.image = { width: 2048, height: 1024 }; return t; };
const meshWith = (m: THREE.Material): THREE.Mesh => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); return new THREE.Mesh(g, m); };

describe('gpu warm-up queue', () => {
  it('uploads one large texture a frame, then compiles, then reports done; a known material is not compiled again', () => {
    const { r, uploads, compiles } = stubRenderer(false);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera();
    const mat = new THREE.MeshStandardMaterial({ map: big(), emissiveMap: big() });
    let done = 0;
    expect(gpuWarmActive).toBe(false);
    stepGpuWarm(r, scene, cam);
    expect(gpuWarmActive).toBe(true);
    requestWarm({ object: meshWith(mat), done: () => done++ });
    expect(2048 * 1024).toBeGreaterThan(WARM_PIXELS);
    stepGpuWarm(r, scene, cam);
    expect(uploads.length).toBe(1);
    stepGpuWarm(r, scene, cam);
    expect(uploads.length).toBe(2);
    expect(done).toBe(0);
    stepGpuWarm(r, scene, cam);
    expect(compiles.length).toBe(1);
    expect(done).toBe(1);
    requestWarm({ object: meshWith(mat), done: () => done++ });
    stepGpuWarm(r, scene, cam); stepGpuWarm(r, scene, cam); stepGpuWarm(r, scene, cam);
    expect(compiles.length).toBe(1);
    expect(done).toBe(2);
    expect(gpuWarmPending()).toBe(0);
  });

  it('waits for the browser to finish a parallel shader build', async () => {
    const { r, compiles } = stubRenderer(true);
    let done = false;
    requestWarm({ object: meshWith(new THREE.MeshBasicMaterial()), done: () => { done = true; } });
    stepGpuWarm(r, new THREE.Scene(), new THREE.PerspectiveCamera());
    expect(compiles.length).toBe(1);
    expect(done).toBe(false);
    await Promise.resolve();
    expect(done).toBe(true);
  });
  it('SLOWDOWN: a block dropped before its turn leaves the queue: nothing is uploaded or built for it, and its meshes are let go', () => {
    const { r, uploads, compiles } = stubRenderer(false);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera();
    stepGpuWarm(r, scene, cam);
    const before = gpuWarmPending();
    const dropped: THREE.Mesh[] = [];
    let done = 0;
    // a fast drive: 50 blocks are built and left behind before the queue reaches them
    for (let i = 0; i < 50; i++) { const m = meshWith(new THREE.MeshStandardMaterial({ map: big() })); dropped.push(m); requestWarm({ object: m, done: () => done++ }); }
    expect(gpuWarmPending()).toBe(before + 50);
    for (const m of dropped) cancelWarm(m);
    expect(gpuWarmPending()).toBe(before);
    for (let i = 0; i < 10; i++) stepGpuWarm(r, scene, cam);
    expect(uploads.length).toBe(0);
    expect(compiles.length).toBe(0);
    expect(done).toBe(0);
  });
});
