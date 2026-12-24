/**
 * DRAWWARM (24 Dec): draw one of everything once, behind the loading card.
 *
 * `compileAsync` builds the shader programs, but Chrome on a Mac (ANGLE's Metal backend) builds the final pipeline at the first DRAW
 * of a program with a given vertex layout and blend state (docs/reference/apple-silicon-webgl-dec24.md, item 2). What the start
 * camera cannot see, or what is hidden until it happens (flashes, blood, rain, doors, rooms), therefore paid for itself in play.
 *
 * One mesh per shader and blend state, vertex layout and kind is drawn, one triangle of it, whether or not it is hidden or behind the camera. The
 * others are kept out with a camera layer, not by hiding them, so that lights stay exactly as they are: another number of lights
 * would be another set of shaders. Everything is put back before the function returns.
 */
import * as THREE from 'three';

export const DRAW_WARM_LAYER = 31;

type Drawn = THREE.Object3D & { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[]; castShadow: boolean };

/** What a material asks of the pipeline: its shader programs when the renderer knows them (hundreds of materials share a hundred), and its blend and depth state. */
export type ProgramsOf = (m: THREE.Material) => string | undefined;
const stateOf = (m: THREE.Material, programs?: ProgramsOf): string =>
  `${programs?.(m) ?? m.uuid}/${m.transparent ? `${m.blending}.${m.blendSrc}.${m.blendDst}.${m.blendEquation}.${m.premultipliedAlpha ? 1 : 0}` : m.blending}/${m.colorWrite ? 1 : 0}`;

/** Reads the programs three.js has compiled for a material (after `compile`); undefined when there are none yet. */
export function compiledPrograms(renderer: THREE.WebGLRenderer): ProgramsOf {
  const props = renderer.properties as unknown as { has(m: THREE.Material): boolean; get(m: THREE.Material): { programs?: Map<string, { id: number }> } };
  return (m) => {
    const p = props.has(m) ? props.get(m).programs : undefined;
    return p?.size ? [...p.values()].map((q) => q.id).sort((a, b) => a - b).join('.') : undefined;
  };
}

function keyOf(o: Drawn, programs?: ProgramsOf): string {
  const mats = Array.isArray(o.material) ? o.material : [o.material];
  const t = o as unknown as { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
  let k = `${o.type}${t.isInstancedMesh ? 'I' : ''}${t.isSkinnedMesh ? 'S' : ''}|${mats.map((m) => (m ? stateOf(m, programs) : '')).join('+')}|${o.castShadow ? 1 : 0}|${o.geometry.index ? 1 : 0}`;
  for (const [n, a] of Object.entries(o.geometry.attributes)) k += `,${n}${a.itemSize}${(a.array ?? {}).constructor?.name ?? ''}`;
  if ((o as unknown as THREE.InstancedMesh).instanceColor) k += ',ic';
  return k;
}

/** One object per distinct pipeline the scene can ask for. */
export function pickRepresentatives(scene: THREE.Object3D, programs?: ProgramsOf): Drawn[] {
  const byKey = new Map<string, Drawn>();
  scene.traverse((o) => {
    const d = o as Drawn & { isMesh?: boolean; isPoints?: boolean; isLine?: boolean; isSprite?: boolean };
    if (!(d.isMesh || d.isPoints || d.isLine || d.isSprite) || !d.material || !d.geometry?.getAttribute('position')) return;
    if ((d as unknown as THREE.InstancedMesh).isInstancedMesh && (d as unknown as THREE.InstancedMesh).instanceMatrix.count === 0) return;
    const k = keyOf(d, programs);
    if (!byKey.has(k)) byKey.set(k, d);
  });
  return [...byKey.values()];
}

/** Shows one of everything to `camera`, calls `render` once and puts the scene back. Returns how many were drawn. */
export function drawOneOfEach(scene: THREE.Object3D, camera: THREE.Camera, render: () => void, programs?: ProgramsOf): number {
  const undo: (() => void)[] = [];
  const reps = pickRepresentatives(scene, programs);
  const ranges = new Set<THREE.BufferGeometry>();
  try {
    scene.traverseVisible((o) => {
      if (!(o as THREE.Light).isLight || !o.layers.test(camera.layers)) return;
      const mask = o.layers.mask;
      undo.push(() => { o.layers.mask = mask; });
      o.layers.enable(DRAW_WARM_LAYER);
    });
    for (const o of reps) {
      const mask = o.layers.mask, culled = o.frustumCulled;
      undo.push(() => { o.layers.mask = mask; o.frustumCulled = culled; });
      o.layers.enable(DRAW_WARM_LAYER); o.frustumCulled = false;
      const inst = o as unknown as THREE.InstancedMesh;
      if (inst.isInstancedMesh) { const n = inst.count; undo.push(() => { inst.count = n; }); inst.count = 1; }
      if (!Array.isArray(o.material) && !ranges.has(o.geometry)) {
        const g = o.geometry, start = g.drawRange.start, count = g.drawRange.count;
        ranges.add(g); undo.push(() => { g.setDrawRange(start, count); });
        g.setDrawRange(0, 3);
      }
      for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) { const h = p; undo.push(() => { h.visible = false; }); p.visible = true; }
    }
    const camMask = camera.layers.mask;
    undo.push(() => { camera.layers.mask = camMask; });
    camera.layers.set(DRAW_WARM_LAYER);
    render();
  } finally {
    for (let i = undo.length - 1; i >= 0; i--) undo[i]();
  }
  return reps.length;
}
