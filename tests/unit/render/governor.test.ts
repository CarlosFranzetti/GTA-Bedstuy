/** SLOWDOWN: the frame governor steps down fast, never bounces, comes back slowly, and ignores single long frames. */
import { describe, it, expect } from 'vitest';
import { FrameGovernor, GOVERNOR_LEVELS, HOLD_S, WARMUP_MS, type GovernorLevel } from '@/render/Governor';

/** a machine whose frame time depends on the level: `cost(level)` ms */
function run(gov: FrameGovernor, seconds: number, cost: (i: number) => number): void {
  let t = 0;
  while (t < seconds * 1000) { const ms = cost(gov.index); gov.frame(ms); t += ms; }
}
const make = (): { gov: FrameGovernor; applied: number[] } => {
  const applied: number[] = [];
  const gov = new FrameGovernor({ apply: (_l: GovernorLevel, i: number) => applied.push(i) });
  return { gov, applied };
};

describe('FrameGovernor', () => {
  it('the ladder lowers the pixel ratio first, then post passes, then shadows, then view distance and crowds, and never rises again', () => {
    const L = GOVERNOR_LEVELS;
    expect(L[0]).toEqual({ pixelScale: 1, ao: true, dof: true, bloom: true, shadowEvery: 1, view: 1, crowd: 1 });
    expect(L[1].pixelScale).toBeLessThan(1);
    expect(L[1].ao && L[1].shadowEvery === 1 && L[1].view === 1).toBe(true);
    const firstAoOff = L.findIndex((l) => !l.ao), firstShadow = L.findIndex((l) => l.shadowEvery > 1), firstView = L.findIndex((l) => l.view < 1), firstCrowd = L.findIndex((l) => l.crowd < 1);
    expect(firstAoOff).toBeGreaterThan(1);
    expect(firstShadow).toBeGreaterThan(firstAoOff);
    expect(firstView).toBeGreaterThanOrEqual(firstShadow);
    expect(firstCrowd).toBeGreaterThanOrEqual(firstView);
    for (let i = 1; i < L.length; i++) {
      expect(L[i].pixelScale).toBeLessThanOrEqual(L[i - 1].pixelScale);
      expect(L[i].view).toBeLessThanOrEqual(L[i - 1].view);
      expect(L[i].crowd).toBeLessThanOrEqual(L[i - 1].crowd);
      expect(L[i].shadowEvery).toBeGreaterThanOrEqual(L[i - 1].shadowEvery);
    }
  });

  it('does nothing on a machine that keeps up', () => {
    const { gov, applied } = make();
    run(gov, 300, () => 16.7);
    expect(applied).toEqual([]);
    expect(gov.index).toBe(0);
  });

  it('single long frames (a shader build, a collection) never move it', () => {
    const { gov, applied } = make();
    let k = 0;
    run(gov, 300, () => (++k % 40 === 0 ? 400 : 16.7));
    expect(applied).toEqual([]);
  });

  it('steps down within about three seconds of play once frames get long, and stops at the level that keeps up', () => {
    const { gov, applied } = make();
    // 31 ms at full; each rung buys 4 ms
    const cost = (i: number): number => 31 - 4 * i;
    run(gov, WARMUP_MS / 1000 + 3.5, cost);
    expect(gov.index).toBeGreaterThanOrEqual(1);
    run(gov, 12, cost);
    expect(gov.index).toBe(3); // 31 - 12 = 19 ms: under the 22 ms line
    expect(applied).toEqual([1, 2, 3]);
  });

  it('very slow frames take two rungs at a time', () => {
    const { gov, applied } = make();
    run(gov, WARMUP_MS / 1000 + 1.5, () => 60);
    expect(applied[0]).toBe(2);
  });

  it('comes back up slowly, one rung at a time, when the load has gone', () => {
    const { gov, applied } = make();
    let heavy = true;
    const cost = (i: number): number => (heavy ? 34 - 5 * i : 12);
    run(gov, 17, cost);
    const low = gov.index;
    expect(low).toBeGreaterThanOrEqual(3);
    heavy = false;
    run(gov, HOLD_S - 8, cost);
    expect(gov.index).toBe(low); // not yet
    run(gov, 14, cost);
    expect(gov.index).toBe(low - 1);
    run(gov, (HOLD_S + 4) * low, cost);
    expect(gov.index).toBe(0);
    for (let i = 1; i < applied.length; i++) expect(Math.abs(applied[i] - applied[i - 1])).toBeLessThanOrEqual(2);
  });

  it('does not bounce: when the rung above is too heavy it is tried ever more rarely', () => {
    const { gov, applied } = make();
    // level 0 and 1 are too heavy, level 2 keeps up: the classic oscillation set-up
    const cost = (i: number): number => (i <= 1 ? 30 : 15);
    run(gov, 3600, cost);
    const changes = applied.length;
    // without back-off an hour would hold about 150 round trips (one every 23 s); with doubling waits it is nine tries
    expect(changes).toBeLessThanOrEqual(20);
    expect(gov.index).toBeGreaterThanOrEqual(1);
    // and the time spent at the too-heavy rung is small: count frames
    let bad = 0, all = 0;
    const { gov: g2 } = make();
    let t = 0;
    while (t < 3600_000) { const ms = cost(g2.index); if (ms > 22) bad += ms; all += ms; g2.frame(ms); t += ms; }
    expect(bad / all).toBeLessThan(0.02);
  });

  it('a hidden tab or a pause is not a slow frame', () => {
    const { gov, applied } = make();
    run(gov, 20, () => 16.7);
    for (let i = 0; i < 5; i++) { gov.frame(30_000); run(gov, 5, () => 16.7); }
    expect(applied).toEqual([]);
  });

  it('a 30 frames-a-second cap in Settings is not slowness; switched off it returns to full', () => {
    const { gov, applied } = make();
    gov.setFrameCap(30);
    run(gov, 120, () => 33.4);
    expect(applied).toEqual([]);
    gov.setFrameCap(0);
    run(gov, 20, () => 33.4);
    expect(gov.index).toBeGreaterThan(0);
    gov.setEnabled(false);
    expect(gov.index).toBe(0);
    run(gov, 60, () => 50);
    expect(gov.index).toBe(0);
    expect(gov.history.length).toBeGreaterThan(0);
    expect(gov.history.length).toBeLessThanOrEqual(24);
  });

  it('a browser that holds 30 frames a second whatever is drawn gets its full picture back and keeps it', () => {
    const { gov, applied } = make();
    run(gov, 40, () => 1000 / 30);
    expect(gov.index).toBe(0);
    expect(gov.heldAt30).toBe(true);
    const n = applied.length;
    run(gov, 300, () => 1000 / 30);
    expect(applied.length).toBe(n);
    run(gov, 10, () => 1000 / 60);
    expect(gov.heldAt30).toBe(false);
    run(gov, 5, () => 30); // slowness is seen again
    expect(gov.index).toBeGreaterThan(0);
  });

  it('a machine that the ladder does help is never taken for a held one', () => {
    const { gov } = make();
    run(gov, 120, (i) => (i < 3 ? 1000 / 30 : 1000 / 60));
    expect(gov.heldAt30).toBe(false);
    expect(gov.index).toBeGreaterThan(0);
  });
});
