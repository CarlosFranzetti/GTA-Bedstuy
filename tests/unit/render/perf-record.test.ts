/** SLOWDOWN: the `?debug=perf` record: 30 s windows, bounded, plain text with no personal data. */
import { describe, it, expect } from 'vitest';
import { PerfRecorder, PERF_WINDOWS_KEPT, perfDebugRequested } from '@/render/PerfRecord';

describe('PerfRecorder', () => {
  it('is asked for with ?debug=perf only', () => {
    expect(perfDebugRequested('?debug=perf')).toBe(true);
    expect(perfDebugRequested('?q=high&debug=perf')).toBe(true);
    expect(perfDebugRequested('?debug=gfx')).toBe(false);
    expect(perfDebugRequested('')).toBe(false);
  });
  it('closes a window every 30 s with the median, the worst frame and the count of long frames', () => {
    let tex = 400;
    const rec = new PerfRecorder(() => ({ draws: 300, triangles: 800_000, textures: tex, geometries: 700, programs: 110, heapMB: 900, extra: { level: 1 } }));
    for (let t = 0, k = 0; t < 30_000; k++) { const ms = k === 100 ? 240 : k % 50 === 0 ? 60 : 16; rec.frame(ms); t += ms; }
    expect(rec.windows.length).toBe(1);
    const w = rec.windows[0];
    expect(w.medianMs).toBe(16);
    expect(w.worstMs).toBe(240);
    expect(w.long).toBeGreaterThan(30);
    expect(w.frames).toBeGreaterThan(1700);
    tex = 520;
    for (let t = 0; t < 30_000; t += 20) rec.frame(20);
    const text = rec.text(['tier high, pixel ratio 1.50'], ['governor: nothing']);
    expect(text).toContain('tier high');
    expect(text).toContain('16.0ms');
    expect(text).toContain('textures +30%');
    expect(text).toContain('median +25%');
    expect(text).toContain('governor: nothing');
    expect(text).not.toMatch(/@|https?:/); // no address of any kind
  });
  it('keeps the last ten minutes only, and leaves hidden-tab gaps out', () => {
    const rec = new PerfRecorder(() => ({ draws: 1, triangles: 1, textures: 1, geometries: 1, programs: 1, heapMB: -1 }));
    for (let t = 0; t < 3600_000; t += 16) rec.frame(16);
    expect(rec.windows.length).toBe(PERF_WINDOWS_KEPT);
    rec.frame(60_000);
    expect(rec.windows.every((w) => w.worstMs < 100)).toBe(true);
    expect(rec.text([])).toContain('?');
  });
});
