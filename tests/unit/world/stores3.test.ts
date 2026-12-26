/**
 * STORES3: the clothes shops' rules (try, pay, leave, save) and the six rooms (what you stand on is free, prices are charged).
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Inventory } from '@/game/Inventory';
import { World2D } from '@/physics/World2D';
import { PROCEDURAL_RECORDS } from '@/game/records';
import { StyleDesk } from '@/game/style/desk';
import { STYLE_ITEMS, stock, styleItem } from '@/game/style/catalogue';
import { playerStyle } from '@/core/PlayerStyle';
import { styleVariant } from '@/entities/models/styleSpec';
import { PED_SPECS } from '@/textures/painters/ped';
import { RETAIL, buildRetail, type RetailId } from '@/world/interiors/shops/retail';
import type { RoomDeps, SpotApi } from '@/world/interiors/rooms';
import type { IMaterialLibrary } from '@/world/types';
import { shopDoor } from '@/world/interiors/shops/install';
import { ROOMS } from '@/world/interiors/shops/retailRooms';
import { layoutOf } from '@/world/interiors/shops/atlas';

const inv = (): Inventory => new Inventory(PROCEDURAL_RECORDS, null);
const mk = (n: string): THREE.Material => { const m = new THREE.MeshBasicMaterial(); m.name = n; return m; };
const materials = { get: mk, awning: mk, sign: mk, carPaint: mk, setNight: () => undefined } as unknown as IMaterialLibrary;
const deps = () => ({ materials, quality: 'medium', world: new World2D() }) as unknown as RoomDeps;

describe('style desk', () => {
  it('a trial costs nothing until paid and is dropped at the door', () => {
    const i = inv(), d = new StyleDesk(i), cash = i.cash;
    const item = d.cycle(stock('th-', 'top'))!;
    expect(playerStyle.worn.top).toBe(item.id);
    expect(i.cash).toBe(cash);
    d.dropTrial();
    expect(playerStyle.worn).toEqual({});
    expect(i.cash).toBe(cash);
  });
  it('paying charges once, keeps it, and another desk on the same inventory reads it back', () => {
    const i = inv(), d = new StyleDesk(i), cash = i.cash;
    const item = d.cycle(stock('th-', 'bottom'))!;
    const res = d.buy();
    expect(res).not.toBe('poor');
    expect(i.cash).toBe(cash - item.price);
    const flags = i.flags;
    const loaded = inv();
    for (const f of flags) loaded.setFlag(f, true);
    expect(new StyleDesk(loaded).saved()).toEqual({ bottom: item.id });
    d.ownClothes();
    expect(d.saved()).toEqual({});
    d.cycle(stock('th-', 'bottom'));
    d.buy();
    expect(i.cash).toBe(cash - item.price); // already owned
  });
  it('a shopper without the money gets nothing', () => {
    const i = inv(), d = new StyleDesk(i);
    i.spend(i.cash);
    d.cycle(stock('st-', 'top'));
    expect(d.buy()).toBe('poor');
    expect(d.saved()).toEqual({});
    d.dropTrial();
  });
  it('a haircut is paid for every time and is never owned', () => {
    const i = inv(), d = new StyleDesk(i), cash = i.cash;
    const cut = d.cycle(stock('', 'hair'))!;
    expect(playerStyle.worn.hat).toBeTruthy(); // the hat is off in the chair
    d.buy();
    expect(d.saved()).toEqual({ hair: cut.id });
    expect(playerStyle.worn.hat).toBeUndefined();
    expect(d.owns(cut.id)).toBe(false);
    expect(i.cash).toBe(cash - cut.price);
  });
});

describe('the look a purchase makes', () => {
  it('every item makes a player spec with that garment on', () => {
    expect(styleVariant({})).toBe('player');
    for (const item of STYLE_ITEMS) {
      const v = styleVariant({ [item.slot]: item.id });
      expect(typeof v, item.id).toBe('number');
      const spec = PED_SPECS[v as number];
      expect(spec.role, item.id).toBe('player');
      if (item.hair) expect(spec.hair).toBe(item.hair);
      if (item.hat) expect(spec.hat).toBe(item.hat);
    }
    expect(new Set(STYLE_ITEMS.map((i) => i.id)).size).toBe(STYLE_ITEMS.length);
    expect(styleItem('st-highs')!.price).toBeGreaterThan(0);
  });
});

describe('the six rooms', () => {
  for (const id of Object.keys(RETAIL) as RetailId[]) {
    it(`${id}: every spot can be stood on and the rails work`, () => {
      const r = RETAIL[id], room = buildRetail(deps(), id);
      expect(room.id).toBe(`shop:${id}`);
      expect(room.spots.some((s) => s.kind === 'exit')).toBe(true);
      for (const s of room.spots) {
        expect(Math.abs(s.x), s.id).toBeLessThan(r.w / 2);
        expect(Math.abs(s.z), s.id).toBeLessThan(r.d / 2);
      }
      // SHOPLOOK: every spot can be walked to from the door past the rails and furniture (the player is 0.4 round)
      const world = new World2D(), walk = buildRetail({ materials, quality: 'medium', world } as unknown as RoomDeps, id);
      const step = 0.1, key = (x: number, z: number): string => `${Math.round(x / step)},${Math.round(z / step)}`;
      const free = (x: number, z: number): boolean => Math.abs(x) < r.w / 2 - 0.4 && Math.abs(z) < r.d / 2 - 0.4 && !world.overlapsStatic({ x: r.origin.x + x, z: r.origin.z + z }, 0.4);
      const seen = new Map<string, [number, number]>([[key(walk.spawn.x, walk.spawn.z), [walk.spawn.x, walk.spawn.z]]]), todo = [...seen.values()];
      expect(free(walk.spawn.x, walk.spawn.z), 'spawn').toBe(true);
      while (todo.length) {
        const [x, z] = todo.pop()!;
        for (const [nx, nz] of [[x + step, z], [x - step, z], [x, z + step], [x, z - step]]) if (!seen.has(key(nx, nz)) && free(nx, nz)) { seen.set(key(nx, nz), [nx, nz]); todo.push([nx, nz]); }
      }
      for (const s of walk.spots) expect([...seen.values()].some(([x, z]) => Math.hypot(x - s.x, z - s.z) < s.r * 0.8), `${id} ${s.id}`).toBe(true);
      // and no spot is swallowed by its neighbour
      for (const a of walk.spots) for (const b of walk.spots) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id} ${b.id}`).toBeGreaterThan(0.45);
      // budgets: the room's own meshes, people aside
      let tris = 0, meshes = 0;
      walk.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { meshes++; tris += m.geometry.getAttribute('position').count / 3; } });
      console.log('SHOPLOOK room', id, meshes, 'meshes', tris, 'triangles');
      expect(meshes).toBeLessThanOrEqual(3);
      expect(tris).toBeLessThan(60_000);
      const layout = ROOMS[id];
      expect(layout, id).toBeTruthy();
      if (layout) for (const [x, y, w, h] of layoutOf({ name: `test-${id}`, panels: layout.panels }).values()) expect(x + w <= 1024 && y + h <= 1024).toBe(true);
      const i = inv(), d = new StyleDesk(i), said: string[] = [];
      const api = { style: d, say: (t: string) => said.push(t), spend: (n: number) => i.spend(n), give: (x: string) => i.giveItem(x), mirror: () => undefined } as unknown as SpotApi;
      for (const s of room.spots) if (s.kind === 'use') s.use!(api);
      expect(said.length).toBeGreaterThan(0);
      for (const rail of r.rails) expect(stock(r.prefix, rail.slot).length, rail.slot).toBeGreaterThan(0);
      d.dropTrial();
    });
  }
});

describe('the six doors', () => {
  it('each is on the avenue, by its own front', () => {
    const doors = ([['hype', 'dough-row', 'hype'], ['cardigan', 'rocko-corner', 'cardigan'], ['crease', 'hollar-row', 'crease'], ['screws', 'dough-row', 'screws'], ['fade', 'blaze-row', 'chopper'], ['battery', 'hollar-row', 'diaz']] as const)
      .map(([id, site, shop]) => ({ id, ...shopDoor(site, shop) }));
    console.log('STORES3 doors', JSON.stringify(doors));
    for (const d of doors) expect([-93.1, -71.8].some((z) => Math.abs(z - d.z) < 0.01), d.id).toBe(true);
    for (const a of doors) for (const b of doors) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id} ${b.id}`).toBeGreaterThan(3);
  });
});

describe('the shop mirrors (BUGS26)', () => {
  it('hang clear of the floor, so wall shows under them: from floor to head height they read as glass doors', async () => {
    const { mirrorOn, MIRROR_FOOT } = await import('@/world/interiors/shops/retailParts');
    const lows: number[] = [];
    const k = {
      face: (_x: number, y: number, _z: number, _w: number, h: number) => lows.push(y - h / 2),
      label: (_k: string, _x: number, y: number, _z: number, _w: number, h: number) => lows.push(y - h / 2),
      box: (_x: number, y: number) => lows.push(y),
    };
    mirrorOn(k as never, 2, 0, 0.85, '#000000');
    expect(MIRROR_FOOT).toBeGreaterThanOrEqual(0.35);
    expect(Math.min(...lows)).toBeGreaterThan(0.25);
  });
  it('stand in front of the wallpaper (0.02 off the wall), each layer in front of the last', async () => {
    const { mirrorOn } = await import('@/world/interiors/shops/retailParts');
    const xs: number[] = [];
    const k = { face: (x: number) => xs.push(x), label: (_k: string, x: number) => xs.push(x) };
    mirrorOn(k as never, 0, 0, 0.85, '#000000');
    expect(xs[0]).toBeLessThan(-0.03);
    for (let i = 1; i < xs.length; i++) expect(xs[i]).toBeLessThan(xs[i - 1] - 0.005);
  });
  it('is the one every shop uses', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['retailRooms.ts', 'retailRooms2.ts']) {
      const src = readFileSync(`src/world/interiors/shops/${f}`, 'utf8');
      expect(src, f).toContain('mirrorOn(k, ');
      expect(src, f).not.toMatch(/label\('mirror'/);
    }
  });
});
