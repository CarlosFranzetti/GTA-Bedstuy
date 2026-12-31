import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { DEE_COMEBACKS, DEE_LEAVE, DEE_LINES, Regulars } from '@/world/interiors/arcade/dee';
import { ORIGIN } from '@/world/interiors/arcade/layout';
import type { Spot, SpotApi } from '@/world/interiors/rooms';
import { World2D } from '@/physics/World2D';

const mat = new THREE.MeshBasicMaterial();
const materials = { get: () => mat, awning: () => mat, sign: () => mat, carPaint: () => mat, setNight: () => undefined } as never;

const make = (hour = 20) => {
  const world = new World2D(), said: string[] = [], spots: Spot[] = [], group = new THREE.Group(), clock = { hour };
  const player = { id: 'player', kind: 'player' as const, shape: { kind: 'circle' as const, r: 0.3 }, pos: { x: ORIGIN.x + 0.5, z: ORIGIN.z + 0.5 }, vel: { x: 0, z: 0 }, heading: 0, mass: 80 };
  world.addBody(player);
  const dee = new Regulars({ world, materials, getHour: () => clock.hour, fx: { fade: () => undefined, wait: () => undefined, say: (t) => said.push(t) } }, group, spots);
  dee.enter();
  let t = 0;
  const run = (sec: number, busy = false): void => { for (const end = t + sec; t < end; t += 0.05) dee.update(t, 0.05, busy); };
  return { dee, said, spots, group, player, run, clock };
};

describe('Lil Dee', () => {
  it('has a pool of his own lines and four comebacks', () => {
    expect(new Set(DEE_LINES).size).toBe(DEE_LINES.length);
    expect(DEE_LINES.length).toBeGreaterThanOrEqual(24);
    expect(DEE_COMEBACKS.length).toBeGreaterThanOrEqual(3);
  });

  it('walks up to somebody standing about and says something, and can be answered', () => {
    const t = make();
    t.run(2);
    expect(t.said).toHaveLength(0);
    t.run(12);
    expect(t.said.length).toBeGreaterThan(0);
    expect(Math.hypot(t.dee.at.x - 0.5, t.dee.at.z - 0.5)).toBeLessThan(1.6);
    const spot = t.spots.find((s) => s.id === 'dee')!;
    expect(spot.r).toBeGreaterThan(0);
    spot.use!({ say: (x: string) => t.said.push(x) } as unknown as SpotApi);
    expect(t.said.at(-1)).toContain(DEE_COMEBACKS[0]);
  });

  it('says nothing while a machine is played, and one thing when it is left', () => {
    vi.useFakeTimers();
    const t = make();
    t.run(10);
    const n = t.said.length;
    t.run(30, true);
    expect(t.said).toHaveLength(n);
    vi.advanceTimersByTime(20_000);
    t.run(0.2);
    expect(t.said.at(-1)).toContain(DEE_LEAVE);
    vi.useRealTimers();
  });

  it('keeps quiet once the room is shut', () => {
    const t = make(3);
    t.run(30);
    expect(t.said).toHaveLength(0);
  });

  it('takes both people away with the room', () => {
    const t = make();
    t.run(1);
    expect(t.group.children.length).toBe(2);
    t.dee.leave();
    expect(t.group.children.length).toBe(0);
  });
});
