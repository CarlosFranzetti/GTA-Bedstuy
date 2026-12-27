/** COMPANY2: the game hands `update` the player's own live position object; the crowd has to keep a copy to see them move at all. */
import { describe, expect, it } from 'vitest';
import { spawnAllowed } from '@/entities/PedestrianSpawn';
import { DT } from '../sim/harness';
import { realStreet } from './npc/realstreet';
import type { TrafficSystem } from '@/game/TrafficSystem';
import type { Vec2 } from '@/core/Math2';

interface Inside { facing: Vec2 | null; playerAt: Vec2; hiddenAt(p: Vec2): boolean }
const inside = (t: TrafficSystem): Inside => t as unknown as Inside;

describe('which way the player is going (COMPANY2)', () => {
  const st = realStreet({ seed: 21, life: false });
  const live = { x: st.player.x, z: st.player.z }, t = st.traffic;
  const walk = (s: number, step: number, view?: Vec2): void => { for (let i = 0; i < s / DT; i++) { live.x += step; t.update(DT, live, view); } };

  it('sees movement although the same object is handed in every time, also in steps of a centimetre', () => {
    walk(4, 0.01);
    expect(inside(t).facing!.x).toBeCloseTo(1, 2);
    expect(inside(t).playerAt).not.toBe(live);
  });

  it('nearer than the ring only behind BOTH the camera and the way walked; without a camera, only behind a building', () => {
    const at = (dx: number): Vec2 => ({ x: live.x + dx, z: live.z });
    const east = { x: 1, z: 0 }, west = { x: -1, z: 0 };
    walk(1, 0.03, east);
    expect(inside(t).hiddenAt(at(-40))).toBe(true);
    expect(inside(t).hiddenAt(at(40))).toBe(false);
    walk(1, 0.03, west); // looking back while walking on
    expect(inside(t).hiddenAt(at(-40))).toBe(false);
    expect(inside(t).hiddenAt(at(40))).toBe(false);
    walk(1, 0.03);
    expect(inside(t).hiddenAt(at(-40))).toBe(false);
    expect(spawnAllowed(live, null, at(-80), () => false)).toBe(true);
    t.dispose();
  });
});
