/**
 * ARCADEIN: LOST QUARTER inside. The room, its spots and walls are here; the dressing (the arcade page's own room, cabinets and
 * painted art) and the machines' screens load on the first visit (content.ts, game/arcade/screen.ts). No DOM: an empty room that works.
 */
import * as THREE from 'three';
import { RoomColliders } from '../parts';
import type { Room, RoomDeps, Spot, SpotApi } from '../rooms';
import { payQuarter } from '@/game/arcade/config';
import { DESKTOP_DISC_LINE, isDisc } from '@/game/arcade/laserdisc';
import { isNativeApp } from '@/native/NativeBridge';
import type { MachineId } from '@/game/arcade/screen';
import { DRESS_SOLIDS } from './booth';
import { CABINETS, CABINET_DEPTH, ORIGIN, PROPS, ROOM_D, ROOM_H, ROOM_W, cabinetBoxes, cabinetPoint, type Slot } from './layout';

const COIN_SECONDS = 0.6;

export function buildArcadeRoom(deps: RoomDeps): Room {
  const group = new THREE.Group();
  group.name = 'arcade';
  const col = new RoomColliders(deps.world, ORIGIN.x, ORIGIN.z, 'arcade');
  col.walls(ROOM_W, ROOM_D);
  const blockers: Array<{ x: number; z: number; w: number; d: number; top: number }> = [];
  for (const c of CABINETS) {
    const pts = [[-c.w / 2, 0], [c.w / 2, 0], [-c.w / 2, CABINET_DEPTH], [c.w / 2, CABINET_DEPTH]].map(([px, pz]) => cabinetPoint(c, px, pz));
    const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x)), z0 = Math.min(...pts.map((p) => p.z)), z1 = Math.max(...pts.map((p) => p.z));
    const b = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, top: 2.05 };
    blockers.push(b);
    for (const [x, z, w, d] of cabinetBoxes(c)) col.solid(x, z, w, d);
  }
  for (const [x, z, w, d] of [...PROPS, ...DRESS_SOLIDS]) col.solid(x, z, w, d);

  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 20).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#eef0e8' }));
  coin.visible = false;
  group.add(coin);
  let paying: { c: Slot; id: MachineId; t: number } | null = null, busy = false, last = -1, visit = 0;
  let content: { update(t: number, dt: number): void } | null = null, asked = false;
  // ARCADE3: the booth, the smoke and the rest; Lil Dee and the attendant (dee.ts)
  let dressing: { update(t: number): void } | null = null, folk: import('./dee').Regulars | null = null, here = false;
  const load = (): void => {
    if (typeof document !== 'undefined') { here = true; folk?.enter(); }
    if (asked || typeof document === 'undefined') return;
    asked = true;
    void import('./dressing').then((m) => { const d = m.buildDressing(); group.add(d.group); dressing = d; }).catch((e) => console.warn('arcade: the dressing did not load', e));
    void import('./dee').then((m) => { folk = new m.Regulars(deps, group, spots); if (here) folk.enter(); }).catch((e) => console.warn('arcade: nobody came', e));
    void import('./content').then(async (m) => { content = await m.dressArcade(group); }).catch((e) => { asked = false; console.warn('arcade: the room did not load', e); });
  };
  const show = (id: MachineId): void => {
    if (typeof document === 'undefined') { busy = false; return; }
    const at = visit;
    const back = (): void => { busy = false; deps.onPlay?.(false); };
    void import('@/game/arcade/screen').then((m) => { if (at !== visit) { busy = false; return; } deps.onPlay?.(true); return m.arcadeScreen.play(id, back); })
      .catch((e) => { void import('@/game/arcade/screen').then((m) => m.arcadeScreen.close()).catch(() => {}).finally(back); console.warn('arcade: the game did not load', e); });
  };
  const spots: Spot[] = [{ id: 'exit', kind: 'exit', x: 3.9, z: ROOM_D / 2 - 0.55, r: 1.1, label: 'Leave' }];
  for (const c of CABINETS) {
    const at = cabinetPoint(c, 0, CABINET_DEPTH + (Math.abs(Math.sin(2 * c.yaw)) > 0.3 ? 0.46 : 0.36)); // askew: its boxes stand a little proud
    if (c.id === 'phonyix' || c.id === 'aass' || c.id === 'tadpole' || c.id === 'terry') {
      const id = c.id;
      spots.push({ id: c.id, kind: 'use', x: at.x, z: at.z, r: 0.85, label: `Play ${c.name} (25c)`, use: (api: SpotApi) => { if (payQuarter(api)) { busy = true; paying = { c, id, t: 0 }; } } });
    } else if (c.id === 'stab') {
      spots.push({ id: c.id, kind: 'use', x: at.x, z: at.z, r: 0.85, label: 'Read the card on STAB', use: () => { busy = true; show('stab'); } });
    } else if (isDisc(c.id)) {
      // free: a film is all it is, and nothing is asked of YouTube until this press
      const id = c.id;
      spots.push({ id, kind: 'use', x: at.x, z: at.z, r: 0.75, label: `Watch ${c.name}`, use: (api) => { if (isNativeApp()) { api.say(DESKTOP_DISC_LINE); return; } busy = true; show(id); } });
    }
  }
  spots.push({ id: 'change', kind: 'use', x: ROOM_W / 2 - 0.95, z: 1.6, r: 0.8, label: 'Change a dollar', use: (api) => { if (api.spend(1)) { api.give('quarter', 4); api.say('$1 in, 4 quarters out. It is having a good day.'); } else api.say('The machine wants a dollar.'); } });

  return {
    id: 'arcade', group, dancers: 0,
    spawn: { x: 3.9, z: ROOM_D / 2 - 1.3, heading: 0 },
    spots,
    camera: { minX: -ROOM_W / 2, maxX: ROOM_W / 2, minZ: -ROOM_D / 2, maxZ: ROOM_D / 2, ceil: ROOM_H, dist: 2.5, height: 1.95, look: 1.15, fov: 62, blockers },
    busy: () => busy,
    enter: load,
    leave: () => { here = false; folk?.leave(); visit++; busy = false; paying = null; coin.visible = false; if (typeof document !== 'undefined') void import('@/game/arcade/screen').then((m) => m.arcadeScreen.close()).catch(() => {}); },
    update(t) {
      const dt = last < 0 ? 0 : Math.min(0.1, t - last); last = t;
      content?.update(t, dt);
      dressing?.update(t);
      folk?.update(t, dt, busy);
      if (!paying) return;
      // the quarter: from his hand up into the slot, then the machine wakes
      paying.t += dt;
      const k = Math.min(1, paying.t / COIN_SECONDS), slot = cabinetPoint(paying.c, 0.071, 0.81), from = cabinetPoint(paying.c, 0.1, CABINET_DEPTH + 0.2);
      coin.visible = k < 1;
      coin.position.set(from.x + (slot.x - from.x) * k, 0.95 + (0.63 - 0.95) * k + Math.sin(k * Math.PI) * 0.12, from.z + (slot.z - from.z) * k);
      coin.rotation.set(k * 9, paying.c.yaw, 0);
      if (paying.t >= COIN_SECONDS + 0.15) { const id = paying.id; paying = null; coin.visible = false; show(id); }
    },
  };
}
