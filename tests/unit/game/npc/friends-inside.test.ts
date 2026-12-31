/** FRIENDS2: Los indoors. His hours, one place at a time, the booth handed over, and nothing left behind in a room. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { INTERIORS } from '@/world/interiors/defs';
import { buildRoom } from '@/world/interiors/rooms';
import { roomGuests } from '@/world/interiors/guests';
import { clubNight, Friends, losWhere } from '@/game/npc/friends';
import { AT, ASIDE, DECK_TOP, INSIDE_LINES, type FriendsInside } from '@/game/npc/friendsInside';
import type { CameoHost } from '@/game/npc/mcbibbims';
import type { Body2D } from '@/world/types';
import { World2D } from '@/physics/World2D';

const mat = new THREE.MeshBasicMaterial();
const materials = { get: () => mat, awning: () => mat, sign: () => mat, carPaint: () => mat, setNight: () => undefined } as never;
const beat = { phase: 0.2, bpm: 124, level: 0.6, index: 0 };

function setup() {
  const bodies = new Set<Body2D>(), added: string[] = [];
  let looking = false;
  const host = {
    peds: () => [], add: (p: { x: number; z: number }, id: string) => { added.push(id); return { body: { pos: { ...p }, heading: 0 }, holdAt: () => undefined }; }, remove: () => undefined,
    solidAt: () => false, solid: (b: Body2D, on: boolean) => { if (on) bodies.add(b); else bodies.delete(b); }, seen: () => looking,
  } as unknown as CameoHost;
  const friends = new Friends({ host, record: INTERIORS.deli.door });
  const at = (hour: number, day: number, pos = { x: 3000, z: 3000 }): void => friends.update(0.3, { pos, hour, day });
  return { friends, inside: roomGuests.current as FriendsInside, bodies, added, at, look: (v: boolean) => { looking = v; } };
}
const room = (id: 'club' | 'deli') => { const r = buildRoom(id, { world: new World2D(), materials, getHour: () => 14 }); r.group.position.set(INTERIORS[id].origin.x, 0, INTERIORS[id].origin.z); return r; };
const people = (g: THREE.Object3D): number => g.children.filter((c) => c.name === 'human').length;

describe('his hours', () => {
  it('the decks on Monday, Friday and Saturday nights from ten to two, the record shop one to three every day', () => {
    expect([0, 1, 2, 3, 4, 5, 6].filter(clubNight)).toEqual([0, 4, 5]);
    for (const [h, day, w] of [[22, 0, 'club'], [1.9, 1, 'club'], [22, 4, 'club'], [0.5, 5, 'club'], [23, 5, 'club'], [1, 6, 'club'], [21.9, 4, 'coyotto'], [22, 1, 'coyotto'], [1, 0, 'coyotto'], [23, 6, 'coyotto'], [2, 1, null], [13, 3, 'shop'], [14.9, 0, 'shop'], [15, 0, 'arcade'], [16, 0, 'walk'], [12.9, 0, 'walk']] as const)
      expect(losWhere(h, day), `day ${day} hour ${h}`).toBe(w);
  });
  it('has five or six lines a place, short', () => {
    for (const lines of Object.values(INSIDE_LINES)) { expect(lines.length).toBeGreaterThanOrEqual(5); for (const l of lines) expect(l.length).toBeLessThanOrEqual(80); }
  });
});

describe('in the rooms', () => {
  it('is there when the player arrives in his hours, in that room only, and nobody is put on the street meanwhile', () => {
    const s = setup();
    const club = room('club'), deli = room('deli');
    s.at(14, 0);
    s.inside.enter('club', club, materials);
    expect(s.inside.model).toBeNull();
    s.inside.enter('deli', deli, materials);
    expect(s.inside.model).not.toBeNull();
    expect(deli.spots.some((x) => x.id === 'friend-los')).toBe(true);
    expect(s.bodies.size).toBe(1);
    for (let i = 0; i < 8; i++) s.at(14, 1, { x: 20, z: -20 });      // Tuesday, by the walking round: only his friend is put down
    expect(s.added.length).toBeGreaterThan(0);
    expect(s.added).not.toContain('cameo-losfiesta');
    s.inside.enter('club', club, materials);
    expect(s.inside.model).toBeNull();
    expect(deli.spots.some((x) => x.id === 'friend-los')).toBe(false);
    s.friends.dispose();
    expect(roomGuests.current).toBeNull();
  });

  it('is not taken away, or put down, while the player is looking', () => {
    const s = setup(), deli = room('deli');
    s.at(14, 0); s.inside.enter('deli', deli, materials);
    s.look(true); s.at(15.5, 0);
    for (let i = 0; i < 30; i++) s.inside.update(0.05, i * 0.05, beat);
    expect(s.inside.model).not.toBeNull();
    s.look(false); s.inside.update(0.05, 2, beat);
    expect(s.inside.model).toBeNull();
    s.look(true); s.at(13.5, 1); s.inside.update(0.05, 2.1, beat);
    expect(s.inside.model).toBeNull();
    s.look(false); s.inside.update(0.05, 2.2, beat);
    expect(s.inside.model).not.toBeNull();
    s.friends.dispose();
  });

  it('has a word through the room spot', () => {
    const s = setup(), deli = room('deli'), said: string[] = [];
    s.at(14, 0); s.inside.enter('deli', deli, materials);
    const spot = deli.spots.find((x) => x.id === 'friend-los')!;
    for (let i = 0; i < 3; i++) spot.use!({ say: (t: string) => said.push(t) } as never);
    expect(said).toEqual(INSIDE_LINES.shop.slice(0, 3).map((l) => `Los: "${l}"`));
    s.friends.dispose();
  });

  it('steps aside for the player at the booth and takes it back when they walk off', () => {
    const s = setup(), club = room('club'), o = INTERIORS.club.origin;
    const booth = { x: o.x, z: o.z - 4.6 };
    s.at(23, 4, booth); s.inside.enter('club', club, materials);
    const run = (sec: number): void => { for (let i = 0; i < sec * 20; i++) s.inside.update(0.05, i * 0.05, beat); };
    run(1);
    const g = s.inside.model!.group;
    expect(g.position.x).toBeCloseTo(AT.club.x, 3); expect(g.position.z).toBeCloseTo(AT.club.z, 3);
    s.inside.booth(); run(3);
    expect(g.position.x).toBeCloseTo(ASIDE.x, 2);
    s.at(23.1, 4, { x: o.x, z: o.z }); run(3);
    expect(g.position.x).toBeCloseTo(AT.club.x, 2);
    s.friends.dispose();
  });

  it('keeps his hands on the decks, not in them', () => {
    const s = setup(), club = room('club');
    s.at(23, 0); s.inside.enter('club', club, materials);
    const p = new THREE.Vector3(), lows: number[] = [];
    for (let i = 0; i < 400; i++) {
      s.inside.update(0.05, i * 0.05, { ...beat, phase: (i * 0.1) % 1 });
      const m = s.inside.model!, hands = (m.group.userData.hands ?? { holdL: new THREE.Vector3(0, -0.28, 0), holdR: new THREE.Vector3(0, -0.28, 0) }) as { holdL: THREE.Vector3; holdR: THREE.Vector3 };
      m.group.updateMatrixWorld(true);
      for (const [side, h] of [[0, hands.holdL], [1, hands.holdR]] as const) {
        m.elbows[side].localToWorld(p.copy(h));
        lows.push(p.y);
        if (p.y < 1.7) { expect(p.z - INTERIORS.club.origin.z).toBeGreaterThan(-5.8); expect(Math.abs(p.x - INTERIORS.club.origin.x)).toBeLessThan(0.6); }
      }
    }
    console.log('lowest hand', Math.min(...lows).toFixed(3), 'deck top', DECK_TOP);
    expect(Math.min(...lows)).toBeGreaterThan(DECK_TOP + 0.015);
    expect(Math.min(...lows)).toBeLessThan(DECK_TOP + 0.12);
    s.friends.dispose();
  });

  it('leaves nothing in a room after twenty visits', () => {
    const s = setup(), deli = room('deli'), club = room('club');
    const base = [deli, club].map((r) => ({ kids: r.group.children.length, spots: r.spots.length, people: people(r.group) }));
    for (let i = 0; i < 20; i++) {
      for (const [r, id, hour] of [[deli, 'deli', 14], [club, 'club', 23]] as const) {
        s.at(hour, 0); s.inside.enter(id, r, materials);
        expect(s.inside.model).not.toBeNull();
        for (let k = 0; k < 4; k++) s.inside.update(0.05, k * 0.05, beat);
        s.inside.leave();
      }
    }
    [deli, club].forEach((r, i) => expect({ kids: r.group.children.length, spots: r.spots.length, people: people(r.group) }).toEqual(base[i]));
    expect(s.bodies.size).toBe(0);
    s.friends.dispose();
  });
});
