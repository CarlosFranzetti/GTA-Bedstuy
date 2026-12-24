/**
 * SPEED2 (24 Dec): make things ready for the GPU before they are first drawn, a little per frame.
 *
 * A streamed block or landmark used to be shown the frame it was built: every texture it brought was uploaded (with mipmaps) and
 * every shader variant it needed was built inside that one frame. Now its owner asks here first and keeps it hidden until `done`:
 * one call of `stepGpuWarm` (made by `Pipeline.render`) uploads textures up to a pixel budget, or starts one shader compile.
 * `compileAsync` does not block where the browser can build shaders in parallel; where it cannot, the build still happens here, in a
 * frame of its own.
 *
 * Without a renderer (tests, tools) `gpuWarmActive` stays false and owners show what they build at once.
 */
import * as THREE from 'three';

export interface WarmJob {
  /** meshes whose materials and textures are wanted; need not be visible */
  object?: THREE.Object3D;
  /** textures to upload that hang on no mesh yet */
  textures?: readonly (THREE.Texture | null | undefined)[];
  /** called once everything is on the GPU */
  done?: () => void;
}

/** texture pixels uploaded per frame at most (one texture always goes, however large) */
export const WARM_PIXELS = 1.2e6;
const MAPS = ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap'] as const;

interface Pending { job: WarmJob; textures: THREE.Texture[]; compiling: boolean; age: number }
/** frames a shader build is waited for (a lost graphics context never answers) */
const GIVE_UP = 600;

const queue: Pending[] = [];
/** material + vertex layout pairs that were compiled once: most streamed blocks bring nothing new */
const seen = new Set<string>();
let target: THREE.WebGLRenderTarget | null = null;
let owner: THREE.WebGLRenderer | null = null;

/** `?warm=0` turns the whole thing off, to compare on a real computer */
export const gpuWarmOff = typeof location !== 'undefined' && /[?&]warm=0\b/.test(location.search);

/** true once a renderer has stepped the queue: only then may an owner wait for `done` */
export let gpuWarmActive = false;

export function requestWarm(job: WarmJob): void {
  if (gpuWarmOff) return;
  const textures = new Set<THREE.Texture>();
  for (const t of job.textures ?? []) if (t) textures.add(t);
  job.object?.traverse((o) => {
    const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    for (const m of mat ? (Array.isArray(mat) ? mat : [mat]) : []) {
      for (const k of MAPS) { const t = (m as THREE.MeshStandardMaterial)[k]; if (t?.image) textures.add(t); }
    }
  });
  queue.push({ job, textures: [...textures], compiling: false, age: 0 });
}

/**
 * SLOWDOWN: the owner dropped `object` before its turn came (a block left behind on a fast drive). Its job is taken out, `done` is
 * not called, and the queue no longer keeps the dropped meshes and their buffers alive. A job whose shaders are already being built
 * finishes by itself.
 */
export function cancelWarm(object: THREE.Object3D): void {
  for (let i = queue.length - 1; i >= 0; i--) if (queue[i].job.object === object && !queue[i].compiling) queue.splice(i, 1);
}

/** the meshes of `object` whose material and vertex layout have not been compiled yet, as keys */
function newKeys(object: THREE.Object3D): string[] {
  const keys: string[] = [];
  object.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || Array.isArray(m.material)) return;
    let k = m.material.uuid;
    for (const [n, a] of Object.entries(m.geometry.attributes)) k += `,${n}${a.itemSize}`;
    if (!seen.has(k)) keys.push(k);
  });
  return keys;
}

const finish = (p: Pending): void => {
  const i = queue.indexOf(p);
  if (i < 0) return;
  queue.splice(i, 1);
  p.job.done?.();
};

/** call once per drawn frame, before drawing */
export function stepGpuWarm(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void {
  if (gpuWarmOff) return;
  if (owner !== renderer) { owner = renderer; seen.clear(); }
  gpuWarmActive = true;
  for (const q of [...queue]) if (q.compiling && ++q.age > GIVE_UP) finish(q);
  const p = queue.find((q) => !q.compiling);
  if (!p) return;
  if (p.textures.length) {
    let px = 0;
    while (p.textures.length && (px === 0 || px < WARM_PIXELS)) {
      const t = p.textures.shift()!;
      const img = t.image as { width?: number; height?: number; depth?: number } | undefined;
      px += Math.max(1, (img?.width ?? 1) * (img?.height ?? 1) * (img?.depth ?? 1));
      renderer.initTexture(t); // nothing to do when the GPU copy is current
    }
    return;
  }
  const keys = p.job.object ? newKeys(p.job.object) : [];
  if (!keys.length) { finish(p); return; }
  for (const k of keys) seen.add(k);
  // Shader variants depend on the target: the scene is drawn into the composer's float buffer (linear, not tone mapped)
  target ??= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const was = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(target);
    if (renderer.extensions.has('KHR_parallel_shader_compile')) {
      p.compiling = true;
      void renderer.compileAsync(p.job.object!, camera, scene).then(() => finish(p), () => finish(p));
    } else {
      renderer.compile(p.job.object!, camera, scene);
      finish(p);
    }
  } catch (e) {
    console.warn('gpu warm-up failed', e);
    finish(p);
  } finally {
    renderer.setRenderTarget(was);
  }
}

/** jobs still waiting (probes) */
export const gpuWarmPending = (): number => queue.length;
