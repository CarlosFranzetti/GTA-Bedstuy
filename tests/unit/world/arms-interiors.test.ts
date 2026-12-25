/** INSIDE2: Pistachio Arms, lobby to roof: the doors, the walk up and back, and that nothing can strand anyone up there. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { IMaterialLibrary, StaticCollider } from '@/world/types';
import { Interiors, FADE_SECONDS, type InteriorsDeps } from '@/world/interiors/Interiors';
import { INTERIORS, INTERIOR_IDS, doorTrigger, type ArmsInteriorId, type InteriorId } from '@/world/interiors/defs';
import { installArms } from '@/world/interiors/arms/install';
import { ARMS, BASE_Y } from '@/world/interiors/arms/geometry';
import { LANDMARKS5 } from '@/world/landmarks/landmarks5';
import { LandmarkLayer } from '@/world/landmarks/layer';
import { setGround, groundAt } from '@/world/Ground';
import { roomCam } from '@/core/RoomCamera';
import { Inventory } from '@/game/Inventory';
import { World2D } from '@/physics/World2D';
import { PROCEDURAL_RECORDS } from '@/game/records';

installArms();
installArms(); // twice is once
const ROOMS: ArmsInteriorId[] = ['arms:lobby', 'arms:stair', 'arms:roof', 'arms:yard'];

const lib = (): IMaterialLibrary => {
  const m = new THREE.MeshBasicMaterial();
  return { get: () => m, awning: () => m, sign: () => m, carPaint: () => m, setNight: () => undefined } as unknown as IMaterialLibrary;
};

function harness(hour = 15) {
  const scene = new THREE.Group(), world = new World2D(), cs: StaticCollider[] = [];
  const layer = new LandmarkLayer({ materials: lib(), tier: 'medium', rows: LANDMARKS5, ranges: { near: 1e5, far: 1e5 }, colliders: { add: (a) => { cs.push(...a); for (const c of a) world.addStatic(c.shape, c.pos, c.id); }, remove: () => undefined } });
  layer.settle(0, 0, 0);
  const pos = { x: 0, z: 0 }; const said: string[] = []; const waited: number[] = [];
  let h = hour;
  const deps: InteriorsDeps = {
    scene, world, materials: lib(), inventory: new Inventory(PROCEDURAL_RECORDS, null), getHour: () => h,
    teleport: (x, z) => { pos.x = x; pos.z = z; }, onMessage: (m) => said.push(m), onWait: (n) => { waited.push(n); h += n; },
  };
  const it_ = new Interiors(deps);
  const run = (): void => { for (let i = 0; i < 40; i++) it_.update(FADE_SECONDS / 10); };
  const statics = (): string[] => [...world.bodies()].filter((b) => b.kind === 'static').map((b) => b.id).sort();
  /** walk to the named spot of the room in use and press F */
  const use = (spot: string): void => {
    const room = (it_ as unknown as { rooms: Map<InteriorId, { spots: Array<{ id: string; x: number; z: number }> }> }).rooms.get(it_.current!)!;
    const s = room.spots.find((q) => q.id === spot)!, o = INTERIORS[it_.current!].origin;
    pos.x = o.x + s.x; pos.z = o.z + s.z;
    expect(it_.prompt(pos), spot).toMatch(/^F {2}/);
    expect(it_.interact(pos)).toBe(true); run();
  };
  const enter = (): void => { Object.assign(pos, doorTrigger(INTERIORS['arms:lobby'])); expect(it_.prompt(pos)).toBe('F  Enter Pistachio Arms'); expect(it_.interact(pos)).toBe(true); run(); };
  /** walls hold: push a body from here toward there with the real physics and see where it ends */
  const walk = (dx: number, dz: number): { x: number; z: number } => {
    const body = { id: 'p', kind: 'player' as const, shape: { kind: 'circle' as const, r: 0.32 }, pos: { x: pos.x, z: pos.z }, vel: { x: 0, z: 0 }, heading: 0, mass: 80 };
    world.addBody(body);
    for (let i = 0; i < 900; i++) { body.vel.x = dx * 3; body.vel.z = dz * 3; body.pos.x += body.vel.x / 60; body.pos.z += body.vel.z / 60; world.step(1 / 60); }
    world.removeBody('p');
    return body.pos;
  };
  return { it: it_, world, layer, cs, pos, said, waited, run, use, enter, walk, statics };
}

describe('Pistachio Arms', () => {
  it('has one street door, on the built middle house; the other rooms have none', () => {
    for (const id of ROOMS) expect(INTERIOR_IDS.filter((i) => i === id)).toHaveLength(1);
    const d = INTERIORS['arms:lobby'].door;
    expect(d.x).toBeCloseTo(83.59, 1); expect(d.z).toBeCloseTo(-14.1, 5); expect(d.outZ).toBe(1);
    const t = harness();
    expect(t.it.doorAt(doorTrigger(INTERIORS['arms:lobby']))).toBe('arms:lobby');
    for (const id of ROOMS.slice(1)) expect(INTERIORS[id].inner).toBe(true);
  });

  it('stands its numbers on the built landmark: a roof deck at 14 m with three bulkheads', () => {
    const t = harness(), meshes: THREE.Mesh[] = [];
    t.layer.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    const seen = (x: number, y: number, z: number): boolean => meshes.some((m) => { const p = m.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < 0.02 && Math.abs(p.getY(i) - y) < 0.02 && Math.abs(p.getZ(i) - z) < 0.02) return true; return false; });
    const R = ARMS.roof;
    expect(R.y).toBeCloseTo(14 + BASE_Y, 5); expect(t.layer.root.position.y).toBeCloseTo(BASE_Y, 5);
    for (const [x, z] of [[R.minX, R.minZ], [R.maxX, R.maxZ]]) expect(seen(x, 14, z), `deck ${x} ${z}`).toBe(true);
    for (const b of ARMS.bulkheads) expect(seen(b.minX, 16.5, b.maxZ), `bulkhead ${b.minX}`).toBe(true);
    expect(seen(ARMS.units[0].minX, 14, ARMS.units[0].maxZ)).toBe(true);
  });

  it('goes lobby, stair, roof and back to the street; the footprint and the ground come back', () => {
    setGround(() => BASE_Y);
    const t = harness(), before = t.statics().filter((id) => id.startsWith('lm:'));
    t.enter(); expect(t.it.current).toBe('arms:lobby');
    for (const s of ['buzz', 'notice', 'parcels', 'hello']) t.use(s);
    expect(t.said.length).toBeGreaterThanOrEqual(4);
    t.use('up'); expect(t.it.current).toBe('arms:stair');
    const o = INTERIORS['arms:stair'].origin;
    expect(groundAt(o.x, o.z + 2)).toBe(0); expect(groundAt(o.x - 0.6, o.z - 2.2)).toBeCloseTo(1.6, 5); expect(groundAt(o.x - 0.6, o.z - 0.2)).toBeCloseTo(0.8, 5);
    expect(t.walk(0, -1).z).toBeLessThan(o.z - 2.4); // the flight is open to the top
    t.use('music'); t.use('roof'); expect(t.it.current).toBe('arms:roof');
    const R = ARMS.roof;
    expect(roomCam.current?.floorAt?.(t.pos.x, t.pos.z)).toBeCloseTo(R.y, 5);
    expect(groundAt(t.pos.x, t.pos.z)).toBeCloseTo(R.y, 5);
    expect(groundAt(R.minX + 1, -10)).toBe(BASE_Y); // the sidewalk below is where it was
    // no walking off: hard at each edge, from where the door leaves you
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7]]) {
      const p = t.walk(dx, dz);
      expect(p.x, `${dx} ${dz}`).toBeGreaterThan(R.minX + 0.3); expect(p.x).toBeLessThan(R.maxX - 0.3);
      expect(p.z).toBeGreaterThan(R.minZ + 0.3); expect(p.z).toBeLessThan(R.maxZ - 0.3);
    }
    t.use('view'); t.use('sit'); expect(t.waited).toEqual([1]); expect(t.it.current).toBe('arms:roof'); expect(t.it.state).toBe('inside');
    t.use('inside'); expect(t.it.current).toBe('arms:stair');
    expect(t.statics().filter((id) => id.startsWith('lm:'))).toEqual(before);
    expect(t.statics().some((id) => id.startsWith('arms-outline'))).toBe(false);
    t.use('down'); expect(t.it.current).toBe('arms:lobby'); expect(groundAt(o.x - 0.6, o.z - 2.2)).toBe(BASE_Y);
    t.use('exit'); expect(t.it.current).toBeNull();
    expect(t.pos.z).toBeCloseTo(-14.1 + 1.9, 5); expect(roomCam.current).toBeNull();
    setGround(null);
  });

  it('a bust, a knock-out or a loaded save on the roof puts everything back at once', () => {
    const t = harness(), before = t.statics().filter((id) => id.startsWith('lm:'));
    t.enter(); t.use('up'); t.use('roof');
    expect(t.statics().filter((id) => id.startsWith('lm:pistachio'))).not.toEqual(before.filter((id) => id.startsWith('lm:pistachio')));
    t.it.abandon();
    expect(t.statics().filter((id) => id.startsWith('lm:'))).toEqual(before);
    expect(groundAt(ARMS.roof.minX + 1, ARMS.roof.minZ + 1)).toBe(0);
    expect(t.it.state).toBe('outside'); expect(roomCam.current).toBeNull();
    t.enter(); expect(t.it.current).toBe('arms:lobby'); // and in again
  });

  it('the back door leads to the fenced yard and back', () => {
    const t = harness(); t.enter(); t.use('yard'); expect(t.it.current).toBe('arms:yard');
    const Y = ARMS.yard;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) {
      const p = t.walk(dx, dz);
      expect(p.x).toBeGreaterThan(Y.minX); expect(p.x).toBeLessThan(Y.maxX); expect(p.z, `${dz}`).toBeGreaterThan(Y.minZ); expect(p.z).toBeLessThan(Y.maxZ);
    }
    t.use('inside'); expect(t.it.current).toBe('arms:lobby');
  });

  it('keeps each room small', () => {
    const t = harness(); t.enter(); t.use('up'); t.use('roof'); t.use('inside'); t.use('down');
    const rooms = (t.it as unknown as { rooms: Map<InteriorId, { group: THREE.Group }> }).rooms;
    for (const [id, r] of rooms) {
      let tris = 0, draws = 0;
      r.group.updateWorldMatrix(true, true);
      r.group.traverse((o) => { const m = o as THREE.InstancedMesh; if (!m.isMesh || /ped|person/i.test(m.parent?.name ?? '')) return; let skinned = false; for (let q: THREE.Object3D | null = o; q && q !== r.group; q = q.parent) if (q.type === 'LOD') skinned = true; if (skinned) return; draws++; const g = m.geometry, n = g.index ? g.index.count : g.getAttribute('position').count; tris += (n / 3) * (m.isInstancedMesh ? m.count : 1); });
      console.log(id, Math.round(tris), draws);
      expect(tris, id).toBeLessThan(12_000);
    }
  });
});
