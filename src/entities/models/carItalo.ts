/**
 * ITALOCAR (docs/swarm/tasks/ITALOCAR.md): the owner's own car as Los Fiesta's: a late-1980s three-box four-door in warm metallic grey,
 * a black panel between wide tail lamps (amber over red, a clear strip inboard), dark plastic bumpers, steel wheels, and the plate ITALO.
 *
 * The body is the open model the owner voted up as "Eighties sedan": "80s Generic midsize sedan - Low poly model" by Daniel Zhabotinsky,
 * CC BY 4.0 (docs/CREDITS.md), read from the same baked file as `?opencars=1` (`public/opencar/fairheaven80.bin`), fitted to this car's
 * size, its bumpers recoloured, its tail lamps replaced by ours, our plate, our paint, our wheels. The maker's word on the boot is
 * invented; no logo. Importing this file registers the body in carModel.ts, and only the friends' chunk imports it
 * (game/npc/friendsCar.ts): with `VITE_FRIENDS=0` or in the single file there is no car at all.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { IMaterialLibrary, VehicleSpec } from '@/world/types';
import { createCanvas } from '@/textures/canvas';
import { packSize } from '@/entities/carSize';
import { Acc, bx, cylZ, PLATE_H, PLATE_W, TRIM_CHROME, TRIM_DARK, TRIM_GREY, type CarParts } from './carBodies';
import { colored } from './carExtras';
import { customCars } from './carModel';
import { openCarGeometry, parseOpenCar, type OpenCarData } from './openCarBuild';
import type { CarLook } from './carLook';

/** Real size of its class (m), then the same pack factors and street fit every other car gets (carSize.ts). */
export const ITALO_REAL = { L: 4.2, W: 1.66, H: 1.36 } as const;
export const ITALO_DIMS = packSize('italo', ITALO_REAL);
export const ITALO_PAINT = '#534e47';
export const ITALO_PLATE = 'ITALO';
export const ITALO_MAKER = 'VELLORA';
/** the baked open model, under the site's base */
export const ITALO_MESH = 'opencar/fairheaven80.bin';

const AMBER = 0xd98a1f, CLEAR = 0xcfd3d6, BLACK = 0x0b0c0e, DECK = 0x222327, TAPE = 0xd9d2bb;
/** roof height of the source mesh, wheels on the ground (m) */
const SRC_ROOF = 1.351;

let mesh: OpenCarData | null = null;
let loading: Promise<void> | null = null;
export const italoReady = (): boolean => mesh !== null;
/** tests and tools: the mesh from bytes read some other way */
export function setItaloMesh(buf: ArrayBuffer): void { mesh = parseOpenCar(buf); }
export function loadItaloMesh(): Promise<void> {
  loading ??= fetch(`${import.meta.env.BASE_URL}${ITALO_MESH}`)
    .then((r) => { if (!r.ok) throw new Error(`italo: ${r.status}`); return r.arrayBuffer(); })
    .then(setItaloMesh)
    .catch((e) => { console.warn(e); }); // no file, no car; asked once
  return loading;
}

/** The fitted body with the tail, plate, lettering and the rest added. `refine` 1 takes the model's middle level (far cars, phones). */
export function italoParts(_spec: VehicleSpec, refine: 1 | 2): CarParts {
  const d = mesh!;
  const { L, W, H } = ITALO_DIMS;
  const sx = W / d.header.dims.W, sy = H / SRC_ROOF, kz = L / d.header.dims.L;
  const lv = refine === 2 ? '' : '_mid';
  const read = (name: string, colour = false): THREE.BufferGeometry =>
    openCarGeometry(d, name + lv, (x, y, z, o, i) => { o[i] = x * sx; o[i + 1] = y * sy; o[i + 2] = z * kz; }, colour);

  // paint: a flat projection for the flake and dirt maps (v = 0 at the sill)
  const paint = read('paint');
  const pp = paint.getAttribute('position'), puv = paint.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < pp.count; i++) puv.setXY(i, pp.getZ(i) * 0.5, (pp.getY(i) - 0.2) / 1.15);

  // the model's chrome bumpers become thick dark plastic (its slim window trim stays bright)
  const details = read('details', true);
  const dp = details.getAttribute('position'), dc = details.getAttribute('color') as THREE.BufferAttribute;
  const plastic = new THREE.Color(0x202226);
  for (let i = 0; i < dp.count; i++) {
    if (Math.abs(dp.getZ(i)) > 2.2 * kz && dp.getY(i) < 0.54 * sy) dc.setXYZ(i, plastic.r, plastic.g, plastic.b);
  }

  const add: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, dd: number, x: number, y: number, z: number, hex: number): void => { add.push(colored(bx(w, h, dd, x, y, z), hex)); };

  // ---- the tail: lamps (amber over red, a clear strip inboard), the black panel between them (the model's own lamps are left off)
  const zT = 2.364 * kz;
  const y0 = 0.56 * sy, y1 = 0.768 * sy, mid = y0 + (y1 - y0) * 0.55, outer = 0.72 * sx, lampW = 0.29, strip = 0.065;
  const inner = outer - lampW - strip;
  const red = new Acc();
  for (const s of [-1, 1]) {
    box(lampW + strip + 0.016, y1 - y0 + 0.016, 0.02, s * (inner + (lampW + strip) / 2), (y0 + y1) / 2, zT - 0.004, BLACK); // housing
    red.add(bx(lampW, mid - y0 - 0.004, 0.02, s * (outer - lampW / 2), (y0 + mid) / 2, zT + 0.006));
    box(lampW, y1 - mid - 0.004, 0.02, s * (outer - lampW / 2), (mid + y1) / 2, zT + 0.006, AMBER);
    box(strip - 0.008, y1 - y0, 0.02, s * (inner + strip / 2), (y0 + y1) / 2, zT + 0.006, CLEAR);
    for (const k of [1, 2]) box(0.005, y1 - y0 - 0.02, 0.004, s * (inner + strip + (lampW * k) / 3), (y0 + y1) / 2, zT + 0.017, BLACK); // lens ribs
  }
  box(2 * inner, y1 - y0 + 0.016, 0.018, 0, (y0 + y1) / 2, zT - 0.001, BLACK);
  box(2 * inner - 0.02, 0.008, 0.006, 0, y1 - 0.012, zT + 0.01, TRIM_CHROME);

  // ---- rear screen heater lines, on the glass from its top edge to its foot
  const gy0 = 1.3 * sy, gy1 = 0.99 * sy, gz0 = 1.088 * kz, gz1 = 1.438 * kz;
  const rake = Math.atan2(gy0 - gy1, gz1 - gz0);
  for (let k = 1; k <= 7; k++) {
    const t = 0.08 + k * 0.11;
    const g = new THREE.BoxGeometry(2 * THREE.MathUtils.lerp(0.46, 0.6, t) * sx, 0.0035, 0.006).rotateX(rake)
      .translate(0, THREE.MathUtils.lerp(gy0, gy1, t) + Math.cos(rake) * 0.009, THREE.MathUtils.lerp(gz0, gz1, t) + Math.sin(rake) * 0.009);
    add.push(colored(g, 0x5a3b2a));
  }

  // ---- boot lock, one tailpipe at the right, age on the rear bumper
  add.push(colored(new Acc().add(cylZ(0.019, 0.012, 0, y1 + 0.045, zT, 8)).merge(), TRIM_CHROME));
  add.push(colored(new Acc().add(cylZ(0.032, 0.16, 0.44, 0.27, L / 2 - 0.11, 8)).merge(), TRIM_CHROME));
  const bz = L / 2 + 0.001, by = 0.44 * sy;
  box(0.2, 0.012, 0.004, -(W / 2 - 0.34), by - 0.02, bz, TRIM_GREY);
  box(0.09, 0.007, 0.004, -(W / 2 - 0.38), by - 0.045, bz, 0x8a8d90);
  box(0.06, 0.02, 0.004, W / 2 - 0.31, by + 0.02, bz, TRIM_GREY);

  // ---- the tape deck in the dash, a cassette half out of it
  const dashY = 0.86, dashZ = -0.66 * kz;
  box(0.21, 0.065, 0.06, 0, dashY - 0.08, dashZ, TRIM_DARK);
  box(0.11, 0.004, 0.004, 0, dashY - 0.066, dashZ + 0.032, BLACK);
  box(0.1, 0.014, 0.055, 0, dashY - 0.09, dashZ + 0.055, DECK);
  box(0.075, 0.003, 0.035, 0, dashY - 0.082, dashZ + 0.063, TAPE);

  const all = [details.toNonIndexed(), ...add];
  for (const g of all) for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') g.deleteAttribute(k);
  const trim = mergeGeometries(all, false);
  if (!trim) throw new Error('carItalo: trim merge failed');
  for (const g of all) g.dispose();
  details.dispose();

  // ---- plates (front on the bumper, rear on the black panel) and the maker's word on the lid, one mesh and one texture
  const quad = (w: number, h: number, v0: number, v1: number): THREE.PlaneGeometry => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * (v1 - v0));
    return g;
  };
  const plates = new Acc();
  plates.add(quad(PLATE_W, PLATE_H, 1 / 3, 1).rotateY(Math.PI).translate(0, by, -(L / 2 + 0.008)));
  plates.add(quad(PLATE_W, PLATE_H, 1 / 3, 1).translate(0, (y0 + y1) / 2 - 0.004, zT + 0.014));
  plates.add(quad(0.22, 0.044, 0, 1 / 3).translate(-(inner + lampW / 2), y1 + 0.038, zT + 0.003));

  return {
    paint, glass: read('glass'), trim, lampHead: read('lampHead'), lampTail: red.merge(), plate: plates.merge(),
    wheels: d.header.wheels.map((w) => ({ x: w.x * sx, z: w.z * kz, front: w.front })), wheelR: d.header.wheelR * sy, wheelW: 0.19, sections: 2,
    cabin: {
      hw: (W / 2 - 0.05) * 0.78, dashY, dashZ, wheelX: -0.37, wheelY: dashY - 0.06, wheelZ: dashZ + 0.12, wheelTilt: 0.9,
      seatY: 0.6, seatZ: 0.16, seatX: 0.35, seatW: 0.46, seatD: 0.5, seatBackH: 0.5,
    },
    doors: ([-1, 1] as const).map((side) => ({ side, zF: -0.88 * kz, zR: 0.17 * kz })),
  };
}

/** The warm metallic grey, its clear coat gone a bit dull. A paint hex nothing else uses, so only this car's material is touched. */
export function italoPaint(materials: IMaterialLibrary): THREE.Material {
  const m = materials.carPaint(ITALO_PAINT) as THREE.MeshPhysicalMaterial;
  if (m.isMeshPhysicalMaterial) { m.metalness = 0.55; m.roughness = 0.45; m.clearcoat = 0.4; m.clearcoatRoughness = 0.3; }
  return m;
}

let plateMat: THREE.MeshStandardMaterial | null = null;
/** White plate, a blue band on top, a yellow band below, ITALO in dark blue; under it the lid's lettering on a clear ground. */
export function italoPlateMaterial(): THREE.Material {
  if (plateMat) return plateMat;
  plateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.2, alphaTest: 0.4, name: 'italoPlate' });
  if (typeof document === 'undefined') return plateMat;
  const c = createCanvas(256, 192);
  const x = c.getContext('2d');
  if (!x) return plateMat;
  x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#1f4f9c'; x.fillRect(0, 0, 256, 27);
  x.fillStyle = '#e8b522'; x.fillRect(0, 108, 256, 20);
  x.strokeStyle = '#14285c'; x.lineWidth = 3; x.strokeRect(3, 3, 250, 122);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#14285c'; x.font = "bold 74px 'Arial Black', Arial, Helvetica, sans-serif";
  x.fillText(ITALO_PLATE, 128, 69, 232);
  // the maker's word: spaced chrome capitals with a dark edge
  x.font = 'bold 36px Arial, Helvetica, sans-serif';
  const step = 240 / ITALO_MAKER.length;
  for (let i = 0; i < ITALO_MAKER.length; i++) {
    const px = 8 + step * (i + 0.5);
    x.lineWidth = 7; x.strokeStyle = '#26282c'; x.strokeText(ITALO_MAKER[i], px, 161);
    x.fillStyle = '#e6eaee'; x.fillText(ITALO_MAKER[i], px, 161);
  }
  plateMat.map = new THREE.CanvasTexture(c);
  plateMat.map.colorSpace = THREE.SRGBColorSpace;
  plateMat.map.anisotropy = 8;
  return plateMat;
}

/** Steel wheels with plain caps, never a sticker, a roof rack or a ride-share card. */
const LOOK: CarLook = {
  wheel: 'steel', lowered: 0, tint: 0, roof: 'none', stickers: [], rideshare: -1, dirt: 0.25, rust: 0, dents: 0, primer: 0,
  livery: 0, unmarked: false, key: 'italo', condKey: 'italo',
};

customCars.italo = { parts: italoParts, paint: italoPaint, plate: italoPlateMaterial, look: LOOK };
