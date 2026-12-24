// PICFIX: new looks are made ahead of time, one per call, with a rest after each, until the wardrobe is full.
import { describe, expect, it } from 'vitest';
import { PeoplePrewarm, PREWARM_MIN_REST_MS } from '@/entities/models/pedPrewarm';

function rig(room0: number, costMs: number, newLookEvery = 1) {
  let t = 0, room = room0, calls = 0;
  const p = new PeoplePrewarm(null, { now: () => t, ready: () => true, room: () => room, build: () => { calls++; t += costMs; if (calls % newLookEvery === 0) room--; } });
  return { p, tick: (ms: number) => { t += ms; }, calls: () => calls, room: () => room };
}

describe('people made ahead of time', () => {
  it('one build per call, then a rest as long as the build took', () => {
    const r = rig(3, 120);
    expect(r.p.step()).toBe(true);
    expect(r.calls()).toBe(1);
    r.tick(16); expect(r.p.step()).toBe(false);          // resting
    r.tick(100); expect(r.p.step()).toBe(false);         // 116 ms of 120
    r.tick(8); expect(r.p.step()).toBe(true);
    expect(r.calls()).toBe(2);
  });

  it('a quick build still rests the minimum', () => {
    const r = rig(5, 2);
    r.p.step();
    r.tick(PREWARM_MIN_REST_MS - 5); expect(r.p.step()).toBe(false);
    r.tick(6); expect(r.p.step()).toBe(true);
  });

  it('stops when the wardrobe is full and never builds again', () => {
    const r = rig(2, 50);
    for (let i = 0; i < 50; i++) { r.p.step(); r.tick(200); }
    expect(r.calls()).toBe(2);
    expect(r.p.built).toBe(2);
    expect(r.p.done).toBe(true);
    expect(r.p.step()).toBe(false);
  });

  it('picks that make no new look are counted apart, and it gives up if nothing new ever comes', () => {
    const a = rig(2, 10, 3);                             // every third pick is a new look
    for (let i = 0; i < 40; i++) { a.p.step(); a.tick(100); }
    expect(a.p.built).toBe(2);
    expect(a.calls()).toBe(6);
    const b = rig(4, 10, 1e9);                           // never a new look
    for (let i = 0; i < 200; i++) { b.p.step(); b.tick(100); }
    expect(b.p.done).toBe(true);
    expect(b.calls()).toBe(41);
  });

  it('does nothing before the people pack is there, and a build that throws ends it quietly', () => {
    let ready = false, n = 0;
    const p = new PeoplePrewarm(null, { now: () => n * 1000, ready: () => ready, room: () => 3, build: () => { n++; throw new Error('bake'); } });
    expect(p.step()).toBe(false);
    expect(n).toBe(0);
    ready = true;
    expect(p.step()).toBe(false);
    expect(p.done).toBe(true);
  });
});
