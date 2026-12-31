/** CLUB3: the speakers' three steps and the fall, the room's new furniture, and the sheet the walls are painted from. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DAZE, SPEAKER_FRONT, SPEAKER_X, SpeakerDaze, speakerDistance, speakerSound, startSpeakerDaze } from '@/world/interiors/speakerDaze';
import { CLUB_ATLAS, CLUB_SEATS, TABLES } from '@/world/interiors/clubDress';
import { ATLAS_H, ATLAS_W, layoutOf } from '@/world/interiors/shops/atlas';
import { INTERIORS } from '@/world/interiors/defs';
import { buildRoom } from '@/world/interiors/rooms';
import { AT, ASIDE } from '@/game/npc/friendsInside';
import { playerDaze } from '@/core/playerDaze';
import { playerSeat } from '@/core/PlayerSeat';
import { PlayerVitals } from '@/game/combat/vitals';
import { World2D } from '@/physics/World2D';

const DT = 1 / 60;
const run = (d: SpeakerDaze, seconds: number, distance: number, loud = true): number => {
  let woke = 0;
  for (let i = 0; i < Math.round(seconds / DT); i++) if (d.step(DT, distance, loud) === 'wake') woke++;
  return woke;
};

describe('the speakers', () => {
  it('is dizzy after a few seconds near, wobbly after longer, and never falls from 2 m', () => {
    const d = new SpeakerDaze();
    run(d, 2.5, 2.2); expect(d.stage).toBe('clear');
    run(d, 1, 2.2); expect(d.stage).toBe('dizzy'); expect(d.speed).toBe(1);
    run(d, 4, 2.2); expect(d.stage).toBe('wobbly'); expect(d.speed).toBe(0.5);
    run(d, 30, 2.2); expect(d.stage).toBe('wobbly');
  });
  it('comes on faster close in', () => {
    const d = new SpeakerDaze();
    run(d, 1.7, 1.4); expect(d.stage).toBe('dizzy');
    run(d, 2, 1.4); expect(d.stage).toBe('wobbly');
  });
  it('falls after six more seconds at the cone, wakes once, and is clear', () => {
    const d = new SpeakerDaze();
    run(d, 3.6, 0.5); expect(d.stage).toBe('wobbly');
    run(d, 5.7, 0.5); expect(d.stage).toBe('wobbly');
    run(d, 0.5, 0.5); expect(d.stage).toBe('down');
    expect(d.black).toBe(0);
    expect(run(d, DAZE.lie + DAZE.fade + 0.2, 0.5)).toBe(1);
    expect(d.stage).toBe('clear'); expect(d.black).toBeGreaterThan(0);
    run(d, 1, 8); expect(d.black).toBe(0);
  });
  it('lets go in a few seconds when you step away, or when the power is cut', () => {
    const d = new SpeakerDaze();
    run(d, 8, 2); run(d, 4, 4);
    expect(d.stage).toBe('clear');
    run(d, 8, 0.5, false); expect(d.stage).toBe('clear');
  });
  it('rolls the camera only for those who have not asked for less motion', () => {
    const d = new SpeakerDaze();
    run(d, 8, 2);
    expect(d.sway(false)).not.toBe(0); expect(d.sway(true)).toBe(0); expect(d.weave).not.toBe(0);
  });
  it('are far enough from the booth, the way in, and where Los is talked to', () => {
    const bz = -INTERIORS.club.d / 2 + 2.4;
    for (const [x, z] of [[0, bz], [0, 5.5], [AT.club.talk.x, AT.club.talk.z], [ASIDE.x, ASIDE.z], [CLUB_SEATS.wake.body.x, CLUB_SEATS.wake.body.z]]) expect(speakerDistance(x, z)).toBeGreaterThan(DAZE.near);
    expect(speakerDistance(SPEAKER_X[1], SPEAKER_FRONT + 0.35)).toBeLessThan(DAZE.cone);
  });
});

describe('the player in their hands', () => {
  it('falls, is moved to the sofa a minute later with a little less health, and everything is put back', () => {
    speakerSound.host = () => null;
    const said: string[] = [], fades: number[] = [], waits: number[] = [];
    const h = startSpeakerDaze({ x: 3000, z: 3120 }, CLUB_SEATS.wake, { say: (t) => said.push(t), fade: (a) => fades.push(a), wait: (w) => waits.push(w) }, () => true);
    const body = { pos: { x: 3000 + SPEAKER_X[0], z: 3120 + SPEAKER_FRONT + 0.35 }, vel: { x: 0, z: 0 }, heading: 0 };
    let downSeen = false;
    for (let i = 0; i < 60 * 15 && !waits.length; i++) { playerDaze.tick!(DT, body); downSeen ||= playerDaze.down; }
    expect(downSeen).toBe(true); expect(playerDaze.down).toBe(false);
    expect(body.pos.x).toBeCloseTo(3000 + CLUB_SEATS.wake.body.x);
    expect(playerSeat.current?.x).toBeCloseTo(3000 + CLUB_SEATS.wake.seat.x);
    expect(waits).toEqual([1 / 60]); expect(said.length).toBe(3); expect(Math.max(...fades)).toBe(1);
    const v = new PlayerVitals(); v.update(DT);
    expect(v.health).toBe(100 - DAZE.bruise);
    v.health = 3; playerDaze.bruise = 8; v.update(DT); expect(v.health).toBe(1); expect(v.out).toBe(false);
    h.stop(); playerSeat.current = null;
    expect(playerDaze).toMatchObject({ tick: null, speed: 1, weave: 0, sway: 0, down: false });
    expect(fades[fades.length - 1]).toBe(0);
  });
});

describe('the dressed room', () => {
  const m = new THREE.MeshBasicMaterial();
  const mat = { get: () => m, awning: () => m, sign: () => m, carPaint: () => m, setNight: () => undefined } as never;
  it('paints everything on one sheet', () => {
    for (const [key, [x, y, w, h]] of layoutOf(CLUB_ATLAS)) { expect(x + w, key).toBeLessThanOrEqual(ATLAS_W); expect(y + h, key).toBeLessThanOrEqual(ATLAS_H); }
  });
  it('has solid tall tables and takes the player in hand only while he is in', () => {
    const solids: string[] = [], world = new World2D();
    const room = buildRoom('club', { world, materials: mat });
    for (const [x, z] of TABLES) if (world.overlapsSolid({ x: 3000 + x, z: 3120 + z }, 0.1)) solids.push(`${x}`);
    expect(solids.length).toBe(TABLES.length);
    expect(playerDaze.tick).toBeNull();
    room.enter!(); expect(playerDaze.tick).not.toBeNull(); expect(room.busy!()).toBe(false);
    room.leave!(); expect(playerDaze.tick).toBeNull();
  });
});
