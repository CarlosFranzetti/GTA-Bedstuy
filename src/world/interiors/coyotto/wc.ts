/**
 * COYOTTOIN: the bathrooms at the back of Coyotto. The large one (`coyotto:wc`) always has three or four people in it, talking,
 * fixing their hair at the mirror, laughing: adults, dressed, and nothing else is shown. The single one (`coyotto:wc1`) is the tiny
 * room behind either small door, when it happens to be free. Both are reached from the bar and left back into it (`go` spots).
 */
import * as THREE from 'three';
import type { RoomCamSpec } from '@/core/RoomCamera';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from '../shops/kit';
import { bakeLight, rod, sheet, skin, type Foot, type Lamp } from '../shops/retailParts';
import { COYOTTO_ATLAS } from './art';
import { COYOTTO_ID, WC, WC1, WC1_BACK, WC1_ID, WC_BACK, WC_ID } from './config';
import { lastSingle, type BarPeople } from './room';

type P = [number, number, number];

function shell(k: ShopKit, w: number, d: number, h: number, wall: string): void {
  const x = w / 2, z = d / 2;
  k.col.walls(w, d);
  skin(k, COYOTTO_ATLAS, 'floor', [-x, 0, z], [w, 0, 0], [0, 0, -d], 1.2, 2, 0.9);
  sheet(k, [-x, h, -z], [w, 0, 0], [0, 0, d], '#1d1917', 0.8);
  for (const [o, u] of [[[-x, 0, -z], [w, 0, 0]], [[x, 0, z], [-w, 0, 0]], [[-x, 0, z], [0, 0, -d]], [[x, 0, -z], [0, 0, d]]] as Array<[P, P]>) {
    sheet(k, [o[0], 1.3, o[2]], u, [0, h - 1.3, 0], wall, 0.6);
    skin(k, COYOTTO_ATLAS, 'tile', o, u, [0, 1.3, 0], 0.65, 2, 0.95);
  }
}
function fixtures(k: ShopKit, x: number, z: number, wallX: number): void { // a toilet against the wall at `wallX` side
  const s = Math.sign(wallX - x) || 1;
  k.box(x, 0, z, 0.42, 0.4, 0.36, '#dedcd2'); k.box(x, 0.4, z, 0.46, 0.04, 0.4, '#2a2622'); k.box(x + s * 0.24, 0.4, z, 0.16, 0.36, 0.4, '#d3d1c6');
}

/** where the people of the large bathroom stand: two at the mirror, two talking by the stalls (room coordinates) */
export const WC_PLACES: ReadonlyArray<{ x: number; z: number; heading: number; role: 'hair' | 'mirror' | 'talk' | 'laugh' }> = [
  { x: WC.w / 2 - 0.78, z: -0.75, heading: Math.PI / 2, role: 'hair' },
  { x: WC.w / 2 - 0.8, z: 0.15, heading: Math.PI / 2, role: 'mirror' },
  { x: -0.3, z: 0.9, heading: -1.16, role: 'talk' },
  { x: -1.1, z: 0.55, heading: 1.98, role: 'laugh' },
];

export function buildCoyottoWc(deps: RoomDeps): Room {
  const k = new ShopKit('coyotto-wc', deps, WC.origin, COYOTTO_ATLAS);
  const W = WC.w, D = WC.d, H = WC.h, hx = W / 2, hz = D / 2, feet: Foot[] = [], lamps: Lamp[] = [];
  shell(k, W, D, H, '#3f5a52');
  // two stalls in the north-west corner, doors shut
  const front = -hz + 1.5;
  for (const x of [-hx + 0.55, -hx + 1.65]) {
    k.box(x, 0.15, front, 0.82, 1.8, 0.04, '#6a4a3a'); k.box(x + 0.3, 0.95, front + 0.03, 0.04, 0.1, 0.03, '#c9ccd0'); k.box(x + 0.55, 0, (front - hz) / 2, 0.04, 1.95, hz + front, '#52443a');
    k.label('stick', x, 1.35, front + 0.024, 0.4, 0.4, 's', 1.2);
  }
  k.col.solid(-hx + 1.1, (front - hz) / 2, 2.2, front + hz + 0.06); feet.push({ x: -hx + 1.1, z: (front - hz) / 2, w: 2.2, d: front + hz });
  k.blockers.push({ x: -hx + 1.1, z: (front - hz) / 2, w: 2.2, d: front + hz, top: 1.95 });
  // the long sink on the east wall, two taps, the long mirror with lipstick on it
  const sx = hx - 0.25, sz = -0.3;
  k.box(sx, 0.74, sz, 0.5, 0.14, 2.2, '#d6d2c6'); k.flat(sx, 0.882, sz, 0.36, 2.0, '#8b9694');
  for (const z of [sz - 0.5, sz + 0.5]) { rod(k, [hx - 0.04, 1.02, z], [hx - 0.24, 1.04, z], 0.03, '#d7dade'); k.cyl(hx - 0.08, z + 0.16, 0.035, 0.88, 1.0, '#c2407a', 7); }
  rod(k, [sx, 0.74, sz], [sx, 0.3, sz], 0.07, '#8d9294');
  k.label('mirror', hx - 0.02, 1.6, sz, 2.1, 1.0, 'w', 1.5);
  k.col.solid(sx, sz, 0.52, 2.2); feet.push({ x: sx, z: sz, w: 0.5, d: 2.2 });
  // a bench by the door, a plant that is doing its best, the door back
  k.box(-hx + 0.3, 0, hz - 0.9, 0.42, 0.44, 1.1, '#6e2420'); k.col.solid(-hx + 0.3, hz - 0.9, 0.44, 1.1);
  k.cyl(hx - 0.35, hz - 0.4, 0.16, 0, 0.34, '#8a5a34', 8); for (let i = 0; i < 6; i++) k.ball(hx - 0.35 + Math.sin(i * 2.1) * 0.12, 0.5 + (i % 3) * 0.13, hz - 0.4 + Math.cos(i * 2.1) * 0.12, 0.1, '#3d6a34');
  k.box(0.9, 0, hz - 0.03, 1.06, 2.1, 0.05, '#2a211a'); k.box(0.9, 0, hz - 0.06, 0.92, 2.02, 0.03, '#3f5a52');
  k.label('stick', -1.0, 1.5, hz - 0.012, 0.5, 0.5, 'n', 1.2); k.label('stick', -0.6, 1.7, -hz + 0.012, 0.44, 0.44, 's', 1.2);
  k.box(-0.2, H - 0.07, 0, 0.2, 0.065, 1.3, '#c9c6bc'); k.box(-0.2, H - 0.1, 0, 0.09, 0.028, 1.2, '#fff0dc', true);
  lamps.push({ x: -0.2, y: H - 0.3, z: 0, r: 1.8, power: 0.9, color: [1, 0.86, 0.8] }, { x: hx - 0.5, y: 2.0, z: sz, r: 1.2, power: 0.7, color: [1, 0.7, 0.85] });
  bakeLight(k, { w: W, d: D, h: H, ambient: [0.24, 0.22, 0.22], lamps, feet });
  const group = k.finish(deps.materials); group.name = 'coyotto-wc';
  const a = new THREE.PointLight(0xffe2d0, 8, 7, 2); a.position.set(-0.2, 2.3, 0);
  const b = new THREE.PointLight(0xff9ac0, 2.2, 5, 2); b.position.set(hx - 1.3, 2.45, sz);
  group.add(a, b);
  if (!k.phone) { const c = new THREE.PointLight(0xffd9a8, 3, 5, 2); c.position.set(0.6, 2.2, 1.2); group.add(c); }

  const spots: Spot[] = [
    { id: 'wc-exit', kind: 'go', x: 0.9, z: hz - 0.45, r: 0.7, label: 'Back to the bar', to: COYOTTO_ID, at: { ...WC_BACK } },
    { id: 'mirror', kind: 'mark', x: hx - 0.85, z: 0.95, r: 0.5, label: 'Check the mirror', say: 'Somebody wrote YOU LOOK GREAT on the glass in lipstick. You decide to believe it.' },
    { id: 'stall', kind: 'mark', x: -hx + 1.1, z: front + 0.55, r: 0.6, label: 'Try a stall', say: 'Both taken. From one of them: "Tell her I said the red one."' },
  ];
  let folk: BarPeople | null = null, asked = false, here = false, last = -1;
  const camera: RoomCamSpec = { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: H - 0.1, dist: 2.2, height: 2.1, look: 1.15, fov: 72, blockers: k.blockers };
  const playerAt = (): { x: number; z: number } | null => { for (const p of deps.world.bodies()) if (p.kind === 'player') return { x: p.pos.x - WC.origin.x, z: p.pos.z - WC.origin.z }; return null; };
  return {
    id: WC_ID, group, dancers: 0, spawn: { x: 0.9, z: 1.25, heading: 0 }, spots, camera,
    enter() {
      here = true; folk?.enter();
      if (asked || typeof document === 'undefined') return;
      asked = true;
      void import('@/game/npc/coyottoInFolk').then((m) => { folk = new m.WcFolk(deps, group, spots); if (here) folk.enter(); }).catch((e) => console.warn('coyotto: the bathroom is empty', e));
    },
    leave() { here = false; folk?.leave(); },
    update(t) { const dt = last < 0 ? 0 : Math.min(0.1, t - last); last = t; folk?.update(t, dt, playerAt()); },
  };
}

export function buildCoyottoWc1(deps: RoomDeps): Room {
  const k = new ShopKit('coyotto-wc1', deps, WC1.origin, COYOTTO_ATLAS);
  const W = WC1.w, D = WC1.d, H = WC1.h, hx = W / 2, hz = D / 2;
  shell(k, W, D, H, '#52443a');
  fixtures(k, -0.2, -hz + 0.3, -9); k.col.solid(-0.2, -hz + 0.3, 0.5, 0.5);
  k.box(hx - 0.2, 0.72, -0.1, 0.38, 0.12, 0.46, '#d6d2c6'); rod(k, [hx - 0.04, 1.0, -0.1], [hx - 0.2, 1.02, -0.1], 0.03, '#d7dade'); k.col.solid(hx - 0.2, -0.1, 0.4, 0.46);
  k.label('mirror', hx - 0.02, 1.55, -0.1, 0.6, 0.5, 'w', 1.5);
  k.label('stick', -hx + 0.012, 1.4, -0.2, 0.6, 0.6, 'e', 1.2); k.label('stick', 0.1, 1.6, -hz + 0.012, 0.5, 0.5, 's', 1.2); k.label('strip', -hx + 0.014, 1.5, 0.55, 0.12, 0.42, 'e', 1.2);
  k.box(0, 0, hz - 0.03, 0.9, 2.05, 0.05, '#2a211a');
  k.box(0, H - 0.2, 0, 0.1, 0.12, 0.1, '#ffe0b0', true); rod(k, [0, H, 0], [0, H - 0.08, 0], 0.012, '#1d1a17');
  bakeLight(k, { w: W, d: D, h: H, ambient: [0.24, 0.2, 0.18], lamps: [{ x: 0, y: H - 0.35, z: 0, r: 1.3, power: 0.95 }], feet: [] });
  const group = k.finish(deps.materials); group.name = 'coyotto-wc1';
  const a = new THREE.PointLight(0xffd9a8, 6, 5, 2); a.position.set(0, 2.1, 0.2); const b = new THREE.PointLight(0xffd9a8, 0, 5, 2); group.add(a, b);
  if (!k.phone) group.add(new THREE.PointLight(0xffd9a8, 0, 5, 2));
  const exit: Spot = { id: 'wc1-exit', kind: 'go', x: 0, z: hz - 0.4, r: 0.6, label: 'Back to the bar', to: COYOTTO_ID, at: WC1_BACK(lastSingle.x) };
  const spots: Spot[] = [
    exit,
    { id: 'mirror', kind: 'mark', x: hx - 0.6, z: -0.1, r: 0.45, label: 'Look in the mirror', say: 'Small mirror, kind light. Somebody knocks. "One minute," you say, in the tone of five.' },
  ];
  const camera: RoomCamSpec = { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: H - 0.1, dist: 1.3, height: 2.2, look: 1.2, fov: 80, blockers: k.blockers };
  return { id: WC1_ID, group, dancers: 0, spawn: { x: 0, z: 0.55, heading: 0 }, spots, camera, enter() { exit.at = WC1_BACK(lastSingle.x); }, update() { /* a quiet room */ } };
}
