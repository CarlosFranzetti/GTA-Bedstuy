/**
 * AMBULANCE (docs/swarm/tasks/AMBULANCE.md): the volunteer corps's station at the north-east corner of Marcus Garvey and Greene, built
 * from the owner's words: a low white metal-sided building behind a red iron fence, a long white board sign for a first-aid school, two
 * flag poles; the ambulance stands at the kerb in front (game/npc/ambulance.ts). Every name is invented. Real map only.
 * The three lots are the game's empty ones at that corner (NYC Open Data MapPLUTO). Site frame: local x runs north from the corner
 * along Marcus Garvey, local z into the lots (east).
 */
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import type { Kit, V3 } from './kit';
import type { BuildCtx } from './buildPark';
import type { LandmarkRow } from './types';

export const AMBULANCE_HALL_ON: boolean = import.meta.env.VITE_AMBULANCE !== '0';

export const HALL_NAME = 'Stuy Heights Ambulance Crew';
export const HALL_SIGN = 'STOOP SIDE FIRST AID SCHOOL';
export const HALL_SMALL = 'CPR AND FIRST AID · SATURDAYS · STUY HEIGHTS VOLUNTEER AMBULANCE CREW';

export const AMBULANCE_SITES: LandmarkRow[] = !AMBULANCE_HALL_ON ? [] : [{
  id: 'ambulance-hall', name: HALL_NAME, kind: 'corps', district: HALL_NAME,
  blurb: 'A volunteer ambulance station on the avenue: white sheds, a red fence, two flags.',
  lots: ['3016140001', '3016140079', '3016140080'],
  site: { ax: 252.5, az: 237.8, fx: 0, fz: -1, nx: 1, nz: 0, w: 24, d: 14, block: -1 },
  look: {},
  sources: [{ what: 'MapPLUTO tax lot facts (the corner lots)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' }],
}];

const WHITE = 0xe4e6e3, RIB = 0xc6cac8, IRON = 0x8e1d18, TRIM = 0x565b60, PAVE = 0x8f8d88, DARK = 0x23272b, GLASS = 0x394a58, BLUE = 0x1d4fa8;

let signMat: THREE.Material | null = null;
/** the long board and the little plate by the door on one canvas: one draw */
function boards(lib: IMaterialLibrary): THREE.Material {
  if (typeof document === 'undefined') return lib.sign(HALL_SIGN, '#f4f4ef', '#c41f24');
  if (signMat) return signMat;
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = '#f4f4ef'; x.fillRect(0, 0, 1024, 256);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.strokeStyle = '#1d4fa8'; x.lineWidth = 8; x.strokeRect(10, 10, 1004, 148);
  x.fillStyle = '#c41f24'; x.font = '700 82px "Anton", Impact, sans-serif';
  x.fillText(HALL_SIGN, 512, 68, 940);
  x.fillStyle = '#1d4fa8'; x.font = '700 34px "Barlow Condensed", "Arial Narrow", sans-serif';
  x.fillText(HALL_SMALL, 512, 130, 940);
  x.fillStyle = '#c41f24'; x.fillRect(0, 176, 1024, 80);
  x.fillStyle = '#ffffff'; x.font = '700 58px "Barlow Condensed", "Arial Narrow", sans-serif';
  x.fillText('AMBULANCE PARKING ONLY', 512, 218, 980);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
  m.name = 'lm:ambulanceSign';
  return (signMat = m);
}

/** the building: x0..x1 along the avenue, z0..z1 back from it */
export const SHED = { x0: 1.2, x1: 17.4, z0: 3.6, z1: 13.4, h: 3.5 } as const;
const GATE = { x0: 18.4, x1: 22.2 } as const;
const FENCE_Z = 0.2, FENCE_H = 1.55;

export function* buildAmbulanceHall(c: BuildCtx): Generator<void> {
  const k = c.k;
  const flat = k.far ? k.m('granite') : k.flatM;
  const box = (col: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void => k.box(flat, x0, y0, z0, x1, y1, z1, { color: col });
  // the yard
  k.floor(flat, [[0, 0], [24, 0], [24, 14], [0, 14]], 0.012, { color: PAVE });
  // the white metal shed: walls, standing ribs, a low roof with a dark edge
  const { x0, x1, z0, z1, h } = SHED;
  box(WHITE, x0, 0, z0, x1, h, z1);
  k.box(flat, x0 - 0.2, h, z0 - 0.25, x1 + 0.2, h + 0.14, z1 + 0.1, { color: TRIM });
  k.solidRect(x0, z0, x1, z1);
  if (!k.far) {
    for (let x = x0 + 0.45; x < x1; x += 0.45) box(RIB, x - 0.025, 0.12, z0 - 0.03, x + 0.025, h - 0.02, z0);
    for (let z = z0 + 0.45; z < z1; z += 0.45) box(RIB, x0 - 0.03, 0.12, z - 0.025, x0, h - 0.02, z + 0.025);
    yield;
    // door, two barred windows, a lamp over the door
    box(TRIM, 7.9, 0, z0 - 0.07, 9.3, 2.35, z0);
    box(DARK, 8.05, 0, z0 - 0.09, 9.15, 2.2, z0 - 0.06);
    box(0xffd9a0, 8.45, 2.45, z0 - 0.2, 8.75, 2.58, z0 - 0.02);
    for (const wx of [3.2, 12.4]) {
      box(TRIM, wx, 0.95, z0 - 0.06, wx + 2.0, 2.15, z0);
      box(GLASS, wx + 0.08, 1.03, z0 - 0.075, wx + 1.92, 2.07, z0 - 0.05);
      for (let i = 1; i < 6; i++) box(DARK, wx + i * 0.33 - 0.015, 0.95, z0 - 0.12, wx + i * 0.33 + 0.015, 2.15, z0 - 0.09);
    }
    // an air unit on the roof
    box(RIB, 4, h + 0.14, 8, 5.4, h + 0.85, 9.4);
  }
  // the long white board on the front, its top above the roof edge
  const board = boards(k.lib);
  const sign = (a: number, b: number, y0: number, y1: number, z: number, uv: [number, number, number, number]): void => {
    if (k.far) { box(WHITE, a, y0, z, b, y1, z + 0.05); return; }
    // seen from the avenue local x runs to the reader's LEFT, so the picture starts at b
    k.quad(board, [b, y0, z], [a, y0, z], [a, y1, z], [b, y1, z], { uv, hint: [0, 0, -1] });
  };
  sign(3.0, 15.6, 2.55, 3.95, z0 - 0.3, [0, 0.375, 1, 1]);
  box(TRIM, 3.0, 2.5, z0 - 0.29, 15.6, 2.55, z0 - 0.22);
  for (const px of [3.1, 9.3, 15.5]) box(TRIM, px - 0.04, 2.55, z0 - 0.28, px + 0.04, 3.95, z0);
  yield;
  // the red iron fence along the avenue (a gate left open) and along Greene Avenue
  const rail = (a: V3, b: V3): void => k.bar(flat, a, b, 0.05, { color: IRON });
  const run = (ax: number, az: number, bx: number, bz: number): void => {
    for (const y of [0.22, FENCE_H - 0.18]) rail([ax, y, az], [bx, y, bz]);
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / (k.far ? 2 : 0.16)));
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, post = i === 0 || i === n;
      const t = post ? 0.055 : 0.014, top = post ? FENCE_H + 0.12 : FENCE_H;
      box(IRON, x - t, 0, z - t, x + t, top, z + t);
    }
    k.solidSeg(ax, az, bx, bz);
  };
  run(0.15, FENCE_Z, GATE.x0, FENCE_Z);
  run(GATE.x1, FENCE_Z, 23.85, FENCE_Z);
  run(0.15, FENCE_Z, 0.15, 13.8);
  if (!k.far) {
    run(GATE.x0, FENCE_Z + 0.1, GATE.x0, FENCE_Z + 1.8);                  // the gate, swung in
    sign(4.0, 7.4, 0.75, 1.3, FENCE_Z - 0.07, [0, 0, 1, 0.3125]);
  }
  yield;
  // two flag poles by the gate, a flag of the corps and a plain red one
  for (const [i, px] of [[0, 1.0], [1, 2.6]] as const) {
    const x = px + 0.4, z = 1.5;
    k.cyl(flat, x, z, 0.05, 0, 6.4, k.far ? 4 : 8, { color: RIB });
    k.cyl(flat, x, z, 0.09, 6.4, 6.52, 6, { color: 0xc9a227 });
    k.solidCircle(x, z, 0.09);
    const col = i === 0 ? WHITE : IRON;
    box(col, x + 0.06, 5.35, z - 0.012, x + 1.35, 6.3, z + 0.012);
    if (i === 0) for (const s of [-0.03, 0.03]) {
      box(BLUE, x + 0.62, 5.55, z + s - 0.004, x + 0.8, 6.1, z + s + 0.004);
      box(BLUE, x + 0.44, 5.73, z + s - 0.004, x + 0.98, 5.92, z + s + 0.004);
    }
  }
}
