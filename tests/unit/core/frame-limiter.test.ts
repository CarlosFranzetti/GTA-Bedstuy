import { describe, expect, it } from 'vitest';
import { FrameLimiter } from '@/core/Game';

/** Frames drawn per second on a screen of `hz` with a cap of `fps`, over ten seconds of vsyncs (0.3 ms of stamp jitter). */
function drawn(hz: number, fps: number): number {
  const lim = new FrameLimiter();
  let n = 0;
  for (let i = 0; i < hz * 10; i++) if (lim.accept(1000 + (i * 1000) / hz + (i % 3) * 0.15, fps)) n++;
  return n / 10;
}

describe('FrameLimiter', () => {
  it('holds the cap on screens that are not a multiple of it', () => {
    for (const hz of [60, 75, 90, 120, 144, 165, 240]) expect(Math.abs(drawn(hz, 60) - 60)).toBeLessThan(1);
    for (const hz of [60, 75, 90, 144]) expect(Math.abs(drawn(hz, 30) - 30)).toBeLessThan(1);
  });
  it('draws every frame of a screen slower than the cap, and with no cap', () => {
    expect(drawn(50, 60)).toBeCloseTo(50, 0);
    expect(drawn(144, 0)).toBe(144);
  });
  it('never drops a frame on a screen that runs a little fast', () => {
    for (const hz of [59.94, 60.2, 60.5, 61, 62]) {
      const lim = new FrameLimiter(); let skipped = 0;
      for (let i = 0; i < 6000; i++) if (!lim.accept(1000 + (i * 1000) / hz, 60) && i > 30) skipped++;
      expect(skipped, `${hz} Hz`).toBe(0);
    }
  });
  it('does not burst after a stall, and follows a change of cap at once', () => {
    const lim = new FrameLimiter();
    expect(lim.accept(1000, 30)).toBe(true);
    expect(lim.accept(9000, 30)).toBe(true);
    expect(lim.accept(9007, 30)).toBe(false);
    expect(lim.accept(9017, 60)).toBe(true);
  });
});
