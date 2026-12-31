/**
 * MCBIBBIMS5: a cameo's second outfit (docs/swarm/tasks/MCBIBBIMS5.md). One mesh, one draw: the baked atlas is the first outfit, and a small
 * picture of only the texels that differ is laid over a copy of it for the second. The material's picture is swapped; no shader, no second model.
 */
import * as THREE from 'three';

/** `at`: x, y, width, height in the full 1024 x 1792 atlas */
export interface NightPicture { file: string; at: [number, number, number, number]; image?: CanvasImageSource }

/** read with the body, so the second outfit is there the moment he is */
export async function loadOutfit(entry: { night?: NightPicture; looks?: Record<string, NightPicture> }, base: string): Promise<void> {
  if (typeof document === 'undefined') return;
  // FRIENDS4: any number of such pictures, by name (`looks` in the index row)
  for (const pic of [entry.night, ...Object.values(entry.looks ?? {})]) {
    if (!pic || pic.image) continue;
    try { pic.image = await new THREE.ImageLoader().loadAsync(base + pic.file); } catch (err) { console.warn('cameo picture failed', err); }
  }
}

/**
 * FRIENDS4: somebody else dresses a named body as it is built (by the body's name). Empty unless such a module is loaded, so nothing of
 * anybody is in a build that leaves them out. `hands` are the body's hand shapes (each has copies of the geometry).
 */
export type CameoLook = (spec: { id: string }, entry: unknown, skinned: THREE.SkinnedMesh[], model: { group: THREE.Group; head: THREE.Object3D; torso: THREE.Object3D; hips: THREE.Object3D; legs: THREE.Object3D[]; ankles?: THREE.Object3D[] }, hands: unknown[]) => void;
export const cameoLooks: Record<string, CameoLook> = {};

/** the two pictures of a material that has been asked for its second outfit: the baked one, and the copy with the night laid over it */
const pair = new WeakMap<THREE.Texture, { day: THREE.Texture; night: THREE.Texture }>();

export function wearOutfit(night: NightPicture | undefined, materials: Iterable<THREE.MeshStandardMaterial>, dark: boolean): void {
  for (const m of materials) {
    if (!m.map) continue;
    let p = pair.get(m.map);
    if (!p) {
      const src = m.map.image as { width: number; height: number } | undefined;
      if (!dark || !night?.image || !src || typeof document === 'undefined') continue;
      const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
      const x = c.getContext('2d'); if (!x) continue;
      const k = c.width / 1024, [ax, ay, w, h] = night.at;
      x.drawImage(src as CanvasImageSource, 0, 0); x.drawImage(night.image, ax * k, ay * k, w * k, h * k);
      const t = new THREE.CanvasTexture(c), d = m.map;
      t.colorSpace = d.colorSpace; t.flipY = d.flipY; t.anisotropy = d.anisotropy; t.wrapS = d.wrapS; t.wrapT = d.wrapT; t.magFilter = d.magFilter; t.minFilter = d.minFilter;
      p = { day: d, night: t }; pair.set(d, p); pair.set(t, p);
    }
    m.map = dark ? p.night : p.day;
  }
}
