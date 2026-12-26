/** WAXSHOP: The Wax Museum's room and front. Faults these catch: a bin that says HOUSE with something else in it, a record on sale
 *  that is shown nowhere, a sleeve painted off the atlas, a bin nobody can walk up to, a door blocked, a front that sticks out
 *  into the pavement or reaches the Afterloft door. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { INTERIORS } from '@/world/interiors/defs';
import { buildRoom } from '@/world/interiors/rooms';
import { DELI_ATLAS } from '@/world/interiors/shops/deli';
import { ATLAS_H, ATLAS_W, layoutOf } from '@/world/interiors/shops/atlas';
import { canLetter } from '@/world/interiors/shops/handLetters';
import { BIN_DEPTH, GENRE_CARD, NEW_CARD, ODD_CARD, ODD_SLEEVES, shelfPlan, shopStock, wallPlan, type Bin } from '@/world/interiors/shops/waxStock';
import { buildWaxFront, FRONT_LEFT, FRONT_RIGHT, VINYL_D } from '@/world/interiors/shops/waxFront';
import { DOOR_ALONG } from '@/game/npc/mcbibbims';
import { World2D } from '@/physics/World2D';

const mat = new THREE.MeshBasicMaterial();
const materials = { get: () => mat, awning: () => mat, sign: () => mat, carPaint: () => mat, setNight: () => undefined } as never;
const def = INTERIORS.deli;

function build() {
  const world = new World2D();
  const room = buildRoom('deli', { world, materials, getHour: () => 14 });
  for (let i = 0; i < 4; i++) room.update(i * 0.1, { phase: 0, bpm: 124, level: 0, index: 0 });
  return { world, room };
}

/** every place (20 cm grid) a person of radius 0.3 can walk to from the door */
function walkable(world: World2D, from: { x: number; z: number }): Array<[number, number]> {
  const seen = new Set<string>(), q: Array<[number, number]> = [[from.x, from.z]], out: Array<[number, number]> = [];
  while (q.length) {
    const [x, z] = q.pop()!;
    const key = `${Math.round((x - from.x) * 5)},${Math.round((z - from.z) * 5)}`; // counted from the start: halves would round two places into one
    if (seen.has(key) || Math.abs(x) > def.w / 2 || Math.abs(z) > def.d / 2 || world.overlapsSolid({ x: def.origin.x + x, z: def.origin.z + z }, 0.3)) continue;
    seen.add(key); out.push([x, z]);
    q.push([x + 0.2, z], [x - 0.2, z], [x, z + 0.2], [x, z - 0.2]);
  }
  return out;
}

/** a point 0.55 m out on the customer's side of a section */
function before(b: Bin, i: number): [number, number] {
  const u = -b.len / 2 + (b.len / b.sections.length) * (i + 0.5), out = BIN_DEPTH / 2 + 0.45;
  return b.face === 's' ? [b.x + u, b.z + out] : b.face === 'n' ? [b.x - u, b.z - out] : [b.x + out, b.z - u];
}

describe('WAXSHOP stock on the shelves', () => {
  for (const hosted of [true, false]) {
    const stock = shopStock(hosted), bins = shelfPlan(stock);
    it(`${hosted ? 'hosted' : 'single file'}: a genre card stands only over records of that genre that are on sale`, () => {
      const forSale = new Map(stock.map((r) => [r.id, r]));
      for (const b of bins) for (const s of b.sections) for (const r of [s.front, s.back]) {
        if (s.card === ODD_CARD) expect(ODD_SLEEVES, `${b.id} ${r.id}`).toContain(r);
        else {
          expect(forSale.has(r.id), `${b.id} ${s.card} ${r.id}`).toBe(true);
          if (s.card !== NEW_CARD) expect(GENRE_CARD[r.genre], `${b.id} ${r.id}`).toBe(s.card);
        }
      }
    });
    it(`${hosted ? 'hosted' : 'single file'}: every record on sale hangs on the wall`, () => {
      const wall = new Set(wallPlan(stock, 52).map((r) => r.id));
      expect(stock.filter((r) => !wall.has(r.id)).map((r) => r.id)).toEqual([]);
    });
  }
  it('has at least 40 different sleeves in the hosted shop', () => {
    expect(new Set([...shopStock(true), ...ODD_SLEEVES].map((r) => `${r.title}|${r.artist}`)).size).toBeGreaterThanOrEqual(40);
  });
  it('paints every panel inside the atlas, a sleeve for every record this build shows', () => {
    const rects = layoutOf(DELI_ATLAS);
    for (const [key, [x, y, w, h]] of rects) { expect(x + w, key).toBeLessThanOrEqual(ATLAS_W); expect(y + h, key).toBeLessThanOrEqual(ATLAS_H); }
    for (const r of [...shopStock(), ...ODD_SLEEVES]) expect(rects.has(`s:${r.id}`), r.id).toBe(true);
  });
  it('has a drawing for every letter on its cards', () => {
    for (const t of [...Object.values(GENRE_CARD), ODD_CARD, NEW_CARD, 'THE WAX MUSEUM', 'NO FIGURES INSIDE', 'USED + NEW WAX', 'CARDS $8 MIN.', "HAM, NOT THAT ONE  $6", 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789']) expect(canLetter(t), t).toBe(true);
  });
});

describe('WAXSHOP room', () => {
  it('lets the customer walk up to every section of every bin, and to the door', () => {
    const { world, room } = build(), free = walkable(world, room.spawn);
    const near = ([x, z]: [number, number]): boolean => free.some(([a, c]) => Math.hypot(a - x, c - z) <= 0.3);
    for (const b of shelfPlan(shopStock())) b.sections.forEach((_, i) => expect(near(before(b, i)), `${b.id} ${i}`).toBe(true));
    for (const s of room.spots) expect(free.some(([x, z]) => Math.hypot(x - s.x, z - s.z) <= s.r - 0.1), s.id).toBe(true);
  });
  it('keeps a clear lane from the door into the room', () => {
    const { world } = build();
    for (let z = def.d / 2 - 0.4; z >= 1.4; z -= 0.2) for (const x of [-0.6, 0, 0.6]) expect(world.overlapsSolid({ x: def.origin.x + x, z: def.origin.z + z }, 0.3), `${x},${z.toFixed(1)}`).toBe(false);
  });
  it('is a few merged meshes within the low budget, with nothing left outside its walls', () => {
    const { room } = build();
    let tris = 0, meshes = 0;
    for (const m of room.group.children as THREE.Mesh[]) {
      if (!['solid', 'art', 'glass'].includes(m.name)) continue;
      meshes++; tris += m.geometry.getAttribute('position').count / 3;
      const box = new THREE.Box3().setFromBufferAttribute(m.geometry.getAttribute('position') as THREE.BufferAttribute);
      expect(box.min.x, m.name).toBeGreaterThanOrEqual(-def.w / 2 - 0.01); expect(box.max.x, m.name).toBeLessThanOrEqual(def.w / 2 + 0.01);
      expect(box.min.z, m.name).toBeGreaterThanOrEqual(-def.d / 2 - 0.01); expect(box.max.z, m.name).toBeLessThanOrEqual(def.d / 2 + 0.01);
      expect(box.max.y, m.name).toBeLessThanOrEqual(def.h + 0.01);
    }
    expect(meshes).toBe(3);
    expect(tris).toBeLessThan(40_000);
  });
});

describe('WAXSHOP front', () => {
  const front = () => buildWaxFront({ x: 0, z: 0, outX: 0, outZ: 1, radius: 2 }); // local frame is the world's
  it('stays close to the wall at head height, clear of the Afterloft door', () => {
    const f = front();
    f.group.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    f.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.name === 'wax-lamps') return;
      const p = m.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
        expect(v.x).toBeGreaterThan(FRONT_LEFT); expect(v.x).toBeLessThan(FRONT_RIGHT);
        if (v.y < 2.4) expect(v.z, `${m.name} at ${v.x.toFixed(2)},${v.y.toFixed(2)}`).toBeLessThanOrEqual(0.34);
      }
    });
    expect(FRONT_LEFT).toBeGreaterThan(-(DOOR_ALONG - 1.5));
  });
  it('hangs a record about 1.1 m across that turns, and lights up after dark', () => {
    const f = front(), vinyl = f.group.getObjectByName('wax-vinyl')!;
    expect(VINYL_D).toBeCloseTo(1.1, 1);
    const neon = (vinyl.getObjectByName('wax-neon') as THREE.Mesh).material as THREE.MeshBasicMaterial;
    f.update(0.1, 13);
    const a = vinyl.rotation.z, day = neon.color.r;
    f.update(1, 22);
    expect(vinyl.rotation.z).not.toBeCloseTo(a, 2);
    // its face can be read from across the street and from both ends of the pavement at every moment
    for (let i = 0; i < 200; i++) { f.update(0.1, 13); expect(Math.min(Math.abs(Math.cos(vinyl.rotation.y)), Math.abs(Math.sin(vinyl.rotation.y)))).toBeGreaterThan(0.45); }
    expect(neon.color.r).toBeGreaterThan(day * 2);
  });
});
