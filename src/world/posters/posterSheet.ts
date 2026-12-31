/**
 * POSTERS: one sheet with the five posters side by side, one material, and planes cut from it (a crooked sheet of paper each).
 * The sheet is painted at once and again when the brush face arrives.
 */
import * as THREE from 'three';
import { loadSignFonts } from '@/textures/painters/signFonts';
import { paintPoster, POSTER_IDS, PH, PW, type PosterId } from '@/textures/painters/ownerPosters';

export const POSTERS_ON: boolean = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_POSTERS !== '0';

const SW = 2048, SH = 640;
let mat: THREE.MeshLambertMaterial | null = null;

export function posterMaterial(): THREE.MeshLambertMaterial {
  if (mat) return mat;
  let map: THREE.CanvasTexture | null = null;
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  const g = canvas ? (canvas.width = SW, canvas.height = SH, canvas.getContext('2d')) : null;
  if (canvas && g) {
    map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const t = map;
    const paint = (): void => { POSTER_IDS.forEach((id, i) => paintPoster(g, id, i * PW + 1, 1, PW - 2, PH - 2)); t.needsUpdate = true; };
    paint();
    void loadSignFonts().then(() => (document.fonts?.ready ?? Promise.resolve())).then(paint);
  }
  // a little light of its own, so the words are still there under a sodium lamp
  mat = new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.16, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return mat;
}

/** a poster `w` metres wide facing +z, hung `tilt` radians out of true */
export function posterGeometry(id: PosterId, w: number, tilt: number): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, (w * PH) / PW);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute, x = POSTER_IDS.indexOf(id) * PW;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (PW - 2)) / SW, 1 - (1 + (1 - uv.getY(i)) * (PH - 2)) / SH);
  g.rotateZ(tilt);
  return g;
}

export function posterMesh(id: PosterId, w: number, tilt: number): THREE.Mesh {
  const m = new THREE.Mesh(posterGeometry(id, w, tilt), posterMaterial());
  m.name = `poster-${id}`;
  return m;
}
