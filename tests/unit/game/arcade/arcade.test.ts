import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Interiors, FADE_SECONDS } from '@/world/interiors/Interiors';
import { INTERIORS, INTERIOR_IDS, doorTrigger } from '@/world/interiors/defs';
import { ARCADE_DOOR, installArcade } from '@/world/interiors/arcade/install';
import { CABINETS } from '@/world/interiors/arcade/layout';
import { QUARTER_ITEM, arcadeOpenAt, payQuarter, type Purse } from '@/game/arcade/config';
import { Inventory } from '@/game/Inventory';
import { PROCEDURAL_RECORDS } from '@/game/records';
import { World2D } from '@/physics/World2D';
import { buildArcadeFront } from '@/world/interiors/arcade/front';

const mat = new THREE.MeshBasicMaterial();
const materials = { get: () => mat, awning: () => mat, sign: () => mat, carPaint: () => mat, setNight: () => undefined } as never;

describe('arcade hours and money', () => {
  it('opens at noon and shuts at two', () => {
    for (const [h, open] of [[11.99, false], [12, true], [23, true], [0, true], [1.99, true], [2, false], [6, false], [25, true]] as const) expect(arcadeOpenAt(h)).toBe(open);
  });
  it('a dollar makes four quarters, a play takes one; with nothing, nothing happens', () => {
    const inv = new Inventory(PROCEDURAL_RECORDS, null), said: string[] = [];
    const purse: Purse = { spend: (n) => inv.spend(n), give: (i, n) => inv.giveItem(i, n), take: (i) => inv.takeItem(i), say: (t) => said.push(t) };
    const cash = inv.cash;
    for (let i = 0; i < 4; i++) expect(payQuarter(purse)).toBe(true);
    expect(inv.cash).toBe(cash - 1);
    expect(inv.items()[QUARTER_ITEM] ?? 0).toBe(0);
    inv.spend(inv.cash);
    expect(payQuarter(purse)).toBe(false);
    expect(said.at(-1)).toContain('not a dollar');
  });
});

describe('arcade front', () => {
  const drawn = (g: THREE.Object3D): number => g.children.filter((c) => c.visible).length;
  it('is at most four draws, open at night or shut with the shutter down (ARCADE3)', () => {
    const f = buildArcadeFront({ ...ARCADE_DOOR });
    f.setOpen(true, 21);
    expect(drawn(f.group)).toBe(4);
    f.setOpen(false, 8);
    expect(drawn(f.group)).toBe(4);
  });
});

describe('arcade in the door list', () => {
  installArcade();
  const make = (hour: number) => {
    const ref = { v: hour }, msgs: string[] = [], tele: Array<[number, number]> = [];
    const inventory = new Inventory(PROCEDURAL_RECORDS, null);
    const it_ = new Interiors({ scene: new THREE.Group(), world: new World2D(), materials, inventory, getHour: () => ref.v, teleport: (x, z) => tele.push([x, z]), onMessage: (m) => msgs.push(m) });
    const run = (sec: number) => { for (let t = 0; t < sec; t += 0.02) it_.update(0.02); };
    return { it: it_, ref, msgs, tele, inventory, run };
  };
  const door = () => doorTrigger(INTERIORS.arcade);

  it('stands on Throop by the Coyotto corner, once', () => {
    installArcade();
    expect(INTERIOR_IDS.filter((i) => i === 'arcade')).toHaveLength(1);
    expect(INTERIORS.arcade.door).toMatchObject({ x: ARCADE_DOOR.x, z: ARCADE_DOOR.z, outX: 1 });
  });
  it('shuts its door outside the hours', () => {
    const t = make(8);
    expect(t.it.prompt(door())).toBe('Closed. LOST QUARTER opens 12 noon to 2 AM');
    expect(t.it.tryEnter(door())).toBe(false);
    t.ref.v = 13;
    expect(t.it.prompt(door())).toBe('F  Enter LOST QUARTER');
  });
  it('in the room: a machine costs a quarter and holds the player until the screen is shut', () => {
    const t = make(13);
    expect(t.it.tryEnter(door())).toBe(true);
    t.run(FADE_SECONDS * 3);
    expect(t.it.inside).toBe(true);
    const c = CABINETS[0], o = INTERIORS.arcade.origin;
    const stand = { x: o.x + c.x + Math.sin(c.yaw) * 1.33, z: o.z + c.z + Math.cos(c.yaw) * 1.33 };
    expect(t.it.prompt(stand)).toBe('F  Play PHONYIX (25c)');
    const cash = t.inventory.cash;
    expect(t.it.interact(stand)).toBe(true);
    expect(t.inventory.cash).toBe(cash - 1);
    expect(t.inventory.items()[QUARTER_ITEM]).toBe(3);
    expect(t.it.locked).toBe(true); // the coin is on its way
    t.run(1); // no DOM here: nothing to show, so the player gets his hands back
    expect(t.it.locked).toBe(false);
  });
});
