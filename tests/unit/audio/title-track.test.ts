import { describe, it, expect, vi, afterEach } from 'vitest';
import { existsSync, statSync, readdirSync } from 'node:fs';
import { createTitleMusic, TRACK_GRACE_MS } from '@/render/TitleMusic';
import { createTrackLoader, createTrackPlayer, loopSec, MARGIN, TITLE_TRACK, TITLE_TRACKS, titleTrackUrl } from '@/audio/titleTrack';

const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
const theme = () => ({ start: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), playing: true });
function fakeCtx(state = 'running', pending = false) {
  const on: Array<() => void> = [];
  const c = { state, destination: {}, resume: vi.fn(() => (pending ? new Promise<void>(() => undefined) : Promise.resolve())), close: vi.fn(async () => undefined), addEventListener: (_: string, f: () => void) => { on.push(f); }, run() { c.state = 'running'; on.forEach((f) => f()); } };
  return c;
}
afterEach(() => { vi.useRealTimers(); });

describe('recorded title track', () => {
  it('the shipped file is there, under 2 MB, alone, and long enough for its loop', () => {
    if (TITLE_TRACK === 'synth') return;
    const f = `public/theme/title-${TITLE_TRACK}.mp3`;
    expect(existsSync(f)).toBe(true); expect(statSync(f).size).toBeLessThan(2_000_000);
    expect(readdirSync('public/theme').filter((x) => x.endsWith('.mp3'))).toEqual([`title-${TITLE_TRACK}.mp3`]);
    for (const id of Object.keys(TITLE_TRACKS) as Array<keyof typeof TITLE_TRACKS>) expect(loopSec(id)).toBeGreaterThan(80);
    expect(titleTrackUrl('b')).toMatch(/theme\/title-b\.mp3$/);
  });
  it('loops exactly one loop length inside the repeated margins', () => {
    const src = { buffer: null as unknown, loop: false, loopStart: 0, loopEnd: 0, connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: null as null | (() => void) };
    const g = { value: 0, cancelScheduledValues: vi.fn(), setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn() };
    const ctx = { currentTime: 5, createGain: () => ({ gain: g, connect: vi.fn(), disconnect: vi.fn() }), createBufferSource: () => src } as unknown as BaseAudioContext;
    const p = createTrackPlayer(ctx, {} as AudioNode, {} as AudioBuffer, 0.5, 85);
    p.start(); p.start();
    expect(src.start).toHaveBeenCalledTimes(1); expect(src.start).toHaveBeenCalledWith(0, MARGIN);
    expect(src.loop).toBe(true); expect(src.loopEnd - src.loopStart).toBeCloseTo(85, 9); expect(p.playing).toBe(true);
    p.stop(3); expect(p.playing).toBe(false); expect(g.linearRampToValueAtTime).toHaveBeenCalledWith(0, 8);
    src.onended!(); expect(src.buffer).toBeNull(); // the decoded audio is let go
  });
  it('fetches once, hands the first buffer over, decodes again later, and survives a failure', async () => {
    const get = vi.fn(async () => new ArrayBuffer(4)); let k = 0; const dec = vi.fn(async () => ({ id: ++k }) as unknown as AudioBuffer);
    const l = createTrackLoader('x', get, dec);
    expect(get).toHaveBeenCalledTimes(1); // at once, before anyone asks
    expect(await l.take()).toEqual({ id: 1 }); expect(await l.take()).toEqual({ id: 2 }); expect(get).toHaveBeenCalledTimes(1);
    expect(await createTrackLoader('x', async () => { throw new Error('offline'); }, dec).take()).toBeNull();
  });
  const setup = (take: () => Promise<AudioBuffer | null>, ctx: ReturnType<typeof fakeCtx>, unlockTarget: unknown = null) => {
    const rec = theme(), syn = theme();
    const m = createTitleMusic({ track: Promise.resolve({ take, player: () => rec }), load: async () => ({ createTitleTheme: () => syn }), makeContext: () => ctx as unknown as AudioContext, unlockTarget: unlockTarget as never });
    return { m, rec, syn };
  };
  it('plays the track when it is ready', async () => {
    const { m, rec, syn } = setup(async () => ({}) as AudioBuffer, fakeCtx()); m.start(); await flush();
    expect(rec.start).toHaveBeenCalledTimes(1); expect(syn.start).not.toHaveBeenCalled();
  });
  it('falls back to the synthesised theme when the track is missing or too slow', async () => {
    const a = setup(async () => null, fakeCtx()); a.m.start(); await flush(); expect(a.syn.start).toHaveBeenCalledTimes(1);
    vi.useFakeTimers();
    const b = setup(() => new Promise(() => undefined), fakeCtx()); b.m.start(); await vi.advanceTimersByTimeAsync(TRACK_GRACE_MS - 100); expect(b.syn.start).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200); expect(b.syn.start).toHaveBeenCalledTimes(1); expect(b.rec.start).not.toHaveBeenCalled();
  });
  it('a locked browser whose resume() never settles still gets the gesture hook, the track queued before the first key', async () => {
    vi.useFakeTimers();
    const ctx = fakeCtx('suspended', true); const h = new Map<string, () => void>();
    const { m, rec, syn } = setup(async () => ({}) as AudioBuffer, ctx, { addEventListener: (e: string, f: () => void) => h.set(e, f), removeEventListener: (e: string) => h.delete(e) });
    m.start(); await vi.advanceTimersByTimeAsync(100);
    expect(h.has('keydown')).toBe(true); expect(rec.start).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(20000); expect(syn.start).not.toHaveBeenCalled(); // locked time does not count
    ctx.run(); h.get('keydown')!(); expect(ctx.resume).toHaveBeenCalledTimes(2);
  });
  it('a stop while the track is still coming means silence, and a start straight after works', async () => {
    let give: (b: AudioBuffer) => void = () => undefined; let first = true;
    const { m, rec } = setup(() => (first ? ((first = false), new Promise((r) => { give = r; })) : Promise.resolve({} as AudioBuffer)), fakeCtx());
    m.start(); await new Promise((r) => setTimeout(r, 5)); m.stop(0); m.start(); give({} as AudioBuffer); await new Promise((r) => setTimeout(r, 5));
    expect(rec.start).toHaveBeenCalledTimes(1);
  });
});
