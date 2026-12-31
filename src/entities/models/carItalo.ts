/**
 * ITALOCAR (docs/swarm/tasks/ITALOCAR.md): the owner's own car as Los Fiesta's: a late-1980s compact four-door saloon in warm metallic
 * grey, three boxes, a black panel between wide tail lamps (amber over red, a clear strip inboard), dark plastic bumpers, steel wheels,
 * and the plate ITALO. The maker's word on the boot is invented; no logo. Importing this file registers the body in carModel.ts, and
 * only the friends' chunk imports it (game/npc/friendsCar.ts): with `VITE_FRIENDS=0` or in the single file there is no car at all.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { IMaterialLibrary, VehicleSpec } from '@/world/types';
import { createCanvas } from '@/textures/canvas';
import { packSize } from '@/entities/carSize';
import { Acc, bx, buildPassengerParts, cylZ, PLATE_H, PLATE_W, TRIM_CHROME, TRIM_DARK, TRIM_GREY, type CarParts, type Style } from './carBodies';
import { colored } from './carExtras';
import { customCars } from './carModel';
import type { CabinKit } from './carCabin';
import type { CarLook } from './carLook';

/** Real size of its class (m), then the same pack factors and street fit every other car gets (carSize.ts). */
export const ITALO_REAL = { L: 4.2, W: 1.66, H: 1.36 } as const;
export const ITALO_DIMS = packSize('italo', ITALO_REAL);
export const ITALO_PAINT = '#716c64';
export const ITALO_PLATE = 'ITALO';
export const ITALO_MAKER = 'VELLORA';

const STYLE: Style = {
  Lref: 4.2, Href: 1.36,
  sill: 0.2, wheelR: 0.3, wheelW: 0.185,
  axle: 1.24, axleShift: 0.03,
  // [u, roof / deck height, belt, roof half-width share]: boot deck level, an upright rear screen, a flat roof, a long flat bonnet
  secs: [
    [-2.1, 0.94, 0.91, 0.94],
    [-1.75, 0.975, 0.945, 0.93],
    [-1.33, 0.985, 0.955, 0.91],
    [-0.93, 1.33, 0.955, 0.8],
    [-0.35, 1.36, 0.955, 0.79],
    [0.22, 1.345, 0.955, 0.8],
    [0.8, 0.965, 0.935, 0.91],
    [1.45, 0.91, 0.875, 0.93],
    [2.1, 0.82, 0.78, 0.93],
  ],
  windshield: [0.8, 0.22],
  doorGlass: [[0.62, -0.15], [-0.25, -0.98]],
  bPillar: [-0.15, -0.25],
  rearGlass: [-0.93, -1.33],
  seams: [0.72, -0.2, -1.0],
  handles: [-0.02, -0.84],
  hoodBack: 0.86,
  clad: 11,
  rails: false, spoiler: true, wing: 'lip', maxGap: 0.24, archN: 6,
  endW: [0.86, 0.92], endF: 0.22, endR: 0.14, tuck: 0.06, noseLift: 0.1, tailLift: 0.08,
  headLamp: 'box', grille: 'slats', grilleW: 0.55,
  bumperY: 0.45, bumperH: 0.2, bumperBeam: [0.2, 0.11],
  plan: [[-2.1, 0.975], [-1.5, 1], [1.5, 1], [2.1, 0.955]],
  dims: ITALO_DIMS,
  seamRibbons: true,
};

const AMBER = 0xd98a1f, CLEAR = 0xcfd3d6, BLACK = 0x0b0c0e, DECK = 0x222327, TAPE = 0xd9d2bb;

/** Tail face of the body, plate, lettering, screen heater lines, boot lock, pipe, scuffs and the tape deck: added to the lofted saloon. */
export function italoParts(spec: VehicleSpec, refine: 1 | 2): CarParts {
  const parts = buildPassengerParts('sedan', spec, refine, STYLE);
  const { L, W, H } = ITALO_DIMS;
  const ky = H / STYLE.Href, kx = L / STYLE.Lref;
  const zT = L / 2 - 0.04;                       // the flat tail face
  const halfTail = (W / 2 - 0.05) * 0.92 * 0.975; // body half-width at the tail
  const add: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number): void => { add.push(colored(bx(w, h, d, x, y, z), hex)); };

  // ---- the tail: lamps (amber over red, a clear strip inboard), the black panel between them
  const y0 = 0.6 * ky, y1 = 0.86 * ky, mid = y0 + (y1 - y0) * 0.56, outer = halfTail - 0.025, lampW = 0.34, strip = 0.075;
  const inner = outer - lampW - strip;
  const red = new Acc();
  for (const s of [-1, 1]) {
    box(lampW + strip + 0.016, y1 - y0 + 0.016, 0.02, s * (inner + (lampW + strip) / 2), (y0 + y1) / 2, zT + 0.002, BLACK); // housing
    red.add(bx(lampW, mid - y0 - 0.004, 0.02, s * (outer - lampW / 2), (y0 + mid) / 2, zT + 0.012));
    box(lampW, y1 - mid - 0.004, 0.02, s * (outer - lampW / 2), (mid + y1) / 2, zT + 0.012, AMBER);
    box(strip - 0.008, y1 - y0, 0.02, s * (inner + strip / 2), (y0 + y1) / 2, zT + 0.012, CLEAR);
    for (const k of [1, 2]) box(0.005, y1 - y0 - 0.02, 0.004, s * (inner + strip + (lampW * k) / 3), (y0 + y1) / 2, zT + 0.023, BLACK); // lens ribs
  }
  box(2 * inner, y1 - y0 + 0.016, 0.018, 0, (y0 + y1) / 2, zT + 0.004, BLACK);
  box(2 * inner - 0.02, 0.008, 0.006, 0, y1 - 0.012, zT + 0.014, TRIM_CHROME);
  parts.lampTail.dispose();
  parts.lampTail = red.merge();

  // ---- rear screen heater lines, on the glass plane from its top edge to its foot
  const gz0 = 0.93 * kx, gz1 = 1.33 * kx, gy0 = 1.33 * ky, gy1 = 0.985 * ky;
  const rake = Math.atan2(gy0 - gy1, gz1 - gz0);
  for (let k = 1; k <= 7; k++) {
    const t = 0.14 + k * 0.095;
    const half = (W / 2 - 0.05) * THREE.MathUtils.lerp(0.76, 0.86, t) * 0.88;
    const g = new THREE.BoxGeometry(2 * half, 0.0035, 0.006).rotateX(rake)
      .translate(0, THREE.MathUtils.lerp(gy0, gy1, t) + Math.cos(rake) * 0.006, THREE.MathUtils.lerp(gz0, gz1, t) + Math.sin(rake) * 0.006);
    add.push(colored(g, 0x5a3b2a));
  }

  // ---- boot lock, one tailpipe at the right, age on the rear bumper, a chrome sill round the boot edge
  const acc = new Acc();
  acc.add(cylZ(0.019, 0.012, 0, y1 + 0.028 * ky, zT + 0.006, 8));
  add.push(colored(acc.merge(), TRIM_CHROME));
  const pipe = new Acc().add(cylZ(0.032, 0.14, W / 2 - 0.42, STYLE.sill + 0.06, L / 2 - 0.09, 8));
  add.push(colored(pipe.merge(), TRIM_CHROME));
  const bz = L / 2 + 0.0, by = STYLE.bumperY;
  box(0.2, 0.012, 0.004, -(W / 2 - 0.3), by - 0.03, bz - 0.003, TRIM_GREY);
  box(0.09, 0.007, 0.004, -(W / 2 - 0.34), by - 0.055, bz - 0.003, 0x8a8d90);
  box(0.06, 0.02, 0.004, W / 2 - 0.27, by + 0.01, bz - 0.003, TRIM_GREY);

  // ---- the tape deck in the dash, a cassette half out of it
  const c = parts.cabin!;
  box(0.21, 0.065, 0.06, 0, c.dashY - 0.13, c.dashZ + 0.1, TRIM_DARK);
  box(0.11, 0.004, 0.004, 0, c.dashY - 0.116, c.dashZ + 0.132, BLACK);
  box(0.1, 0.014, 0.055, 0, c.dashY - 0.14, c.dashZ + 0.155, DECK);
  box(0.075, 0.003, 0.035, 0, c.dashY - 0.132, c.dashZ + 0.163, TAPE);

  // one trim geometry again: the loft's own dark, chrome and grey plus the pieces above, each with its colour
  const all = [parts.trim.index ? parts.trim.toNonIndexed() : parts.trim, ...add];
  const merged = mergeGeometries(all, false);
  if (!merged) throw new Error('carItalo: trim merge failed');
  for (const g of all) g.dispose();
  parts.trim = merged;

  // ---- plates (front on the bumper, rear on the black panel) and the maker's word on the lid, one mesh and one texture
  const quad = (w: number, h: number, v0: number, v1: number): THREE.PlaneGeometry => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * (v1 - v0));
    return g;
  };
  const plates = new Acc();
  plates.add(quad(PLATE_W, PLATE_H, 1 / 3, 1).rotateY(Math.PI).translate(0, by, -(L / 2 + 0.006)));
  plates.add(quad(PLATE_W, PLATE_H, 1 / 3, 1).translate(0, (y0 + y1) / 2 - 0.004, zT + 0.02));
  plates.add(quad(0.24, 0.048, 0, 1 / 3).translate(-(halfTail - 0.19), y1 + 0.034 * ky, zT + 0.008));
  parts.plate.dispose();
  parts.plate = plates.merge();
  return parts;
}

/** The warm metallic grey, its clear coat gone a bit dull. A paint hex nothing else uses, so only this car's material is touched. */
export function italoPaint(materials: IMaterialLibrary): THREE.Material {
  const m = materials.carPaint(ITALO_PAINT) as THREE.MeshPhysicalMaterial;
  if (m.isMeshPhysicalMaterial) { m.metalness = 0.55; m.roughness = 0.42; m.clearcoat = 0.45; m.clearcoatRoughness = 0.3; }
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
  x.font = "bold 36px Arial, Helvetica, sans-serif";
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

/** Grey cloth, a flat slab dash, thin two-spoke wheel. */
const KIT: CabinKit = {
  family: 'car', dash: 'slab', spokes: 2, rim: 'thin', seat: 'buckets', seatCol: 0x74767a, seatAlt: 0x55575c, dashCol: 0x222327, trimCol: 0x3d3f44,
  shift: 'floor', props: [], key: 'italo',
};

/** Steel wheels with plain caps, never a sticker, a roof rack or a ride-share card. */
const LOOK: CarLook = {
  wheel: 'steel', lowered: 0, tint: 0, roof: 'none', stickers: [], rideshare: -1, dirt: 0.25, rust: 0, dents: 0, primer: 0,
  livery: 0, unmarked: false, key: 'italo', condKey: 'italo',
};

customCars.italo = { parts: italoParts, paint: italoPaint, plate: italoPlateMaterial, kit: KIT, look: LOOK };
