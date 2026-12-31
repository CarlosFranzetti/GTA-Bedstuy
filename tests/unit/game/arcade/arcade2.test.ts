/** ARCADE2: the four later machines, and the laserdiscs' rule: nothing is asked of YouTube until the player presses. */
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { DISCS, PLAYER_ORIGIN, embedUrl, listenMessages, outOfOrder, playerError } from '@/game/arcade/laserdisc';

const screen = vi.hoisted(() => ({ close: vi.fn(), play: vi.fn(async () => {}) }));
vi.mock('@/game/arcade/screen', () => ({ arcadeScreen: screen, CREDIT: {} }));
vi.mock('@/world/interiors/arcade/content', () => ({ dressArcade: async () => ({ update: () => {} }) }));

import { buildArcadeRoom } from '@/world/interiors/arcade/room';
import { CABINETS, PROPS, ROOM_D, ROOM_W, cabinetBoxes } from '@/world/interiors/arcade/layout';
import { DRESS_SOLIDS } from '@/world/interiors/arcade/booth';
import { World2D } from '@/physics/World2D';

const room = () => buildArcadeRoom({ world: new World2D(), materials: {} as never, onPlay: () => {} });

describe('arcade: the machines', () => {
  it('has nine, none dead, each with its own spot', () => {
    expect(CABINETS.map((c) => c.id).sort()).toEqual(['aass', 'ld1', 'ld2', 'ld3', 'ld4', 'phonyix', 'stab', 'tadpole', 'terry']);
    const labels = room().spots.map((s) => s.label);
    expect(labels).toContain('Play TADPOLE DASH (25c)');
    expect(labels).toContain('Play GET TERRY (25c)');
    expect(labels).toContain('Watch LASERDISC ONE');
    expect(labels.join()).not.toContain('Kick');
  });
  it('a game takes a quarter; a disc takes nothing and opens on the press only', async () => {
    vi.stubGlobal('document', {});
    const r = room(), api = { take: vi.fn(() => true), spend: vi.fn(), give: vi.fn(), say: vi.fn() };
    expect(screen.play).not.toHaveBeenCalled();
    r.spots.find((s) => s.id === 'ld2')!.use!(api as never);
    await vi.waitFor(() => expect(screen.play).toHaveBeenCalledWith('ld2', expect.any(Function)), { timeout: 5000 });
    expect(api.take).not.toHaveBeenCalled();
    r.spots.find((s) => s.id === 'terry')!.use!(api as never);
    expect(api.take).toHaveBeenCalledWith('quarter');
    vi.unstubAllGlobals();
  });
  it('in the desktop app a disc says it is out of order and opens nothing', () => {
    screen.play.mockClear();
    vi.stubGlobal('gtaNative', { isNative: true });
    const api = { say: vi.fn() };
    room().spots.find((s) => s.id === 'ld1')!.use!(api as never);
    expect(api.say).toHaveBeenCalledWith(expect.stringContaining('OUT OF ORDER'));
    expect(screen.play).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe('arcade: the laserdisc player', () => {
  it("is YouTube's own embed, without cookies", () => {
    const url = new URL(embedUrl('ld1', 'https://example.test'));
    expect(url.origin).toBe(PLAYER_ORIGIN);
    expect(url.pathname).toBe(`/embed/${DISCS.ld1.youtubeId}`);
    expect(listenMessages('ld1').join()).toContain('onError');
  });
  it('reads a refusal and says so plainly', () => {
    for (const code of [101, 150]) {
      expect(playerError(JSON.stringify({ event: 'onError', info: code }))).toBe(code);
      expect(outOfOrder(code)).toContain('does not allow');
    }
    expect(outOfOrder(100)).toContain('Out of order');
    for (const other of ['not json', JSON.stringify({ event: 'infoDelivery' }), 'null', 12]) expect(playerError(other)).toBeNull();
  });
});

describe('arcade: four laserdiscs (ARCADE4)', () => {
  it('are four different videos, each named with its uploader', () => {
    const all = Object.values(DISCS);
    expect(all).toHaveLength(4);
    expect(new Set(all.map((d) => d.youtubeId)).size).toBe(4);
    for (const d of all) { expect(d.title).toBeTruthy(); expect(d.channel).toBeTruthy(); }
  });
});

describe('arcade: every machine can be reached (ARCADE4)', () => {
  const solids = [...PROPS, ...DRESS_SOLIDS, ...CABINETS.flatMap(cabinetBoxes)];
  const clearance = (x: number, z: number): number => Math.min(...solids.map(([sx, sz, w, d]) => Math.hypot(Math.max(0, Math.abs(x - sx) - w / 2), Math.max(0, Math.abs(z - sz) - d / 2))));
  const inside = (x: number, z: number): boolean => Math.abs(x) < ROOM_W / 2 - 0.3 && Math.abs(z) < ROOM_D / 2 - 0.3;
  it('has a play spot clear of everything solid and of the other spots', () => {
    const spots = room().spots;
    for (const c of CABINETS) {
      const s = spots.find((p) => p.id === c.id)!;
      expect(inside(s.x, s.z), c.id).toBe(true);
      expect(clearance(s.x, s.z), c.id).toBeGreaterThan(0.3);
      for (const other of spots) if (other !== s && other.r > 0) expect(Math.hypot(other.x - s.x, other.z - s.z), `${c.id} / ${other.id}`).toBeGreaterThan(0.6);
    }
  });
  it('has a walk from the door to every machine', () => {
    // a flood over the floor in 10 cm steps, a body of 0.3 round
    const r = room(), STEP = 0.1, key = (i: number, k: number): string => `${i},${k}`;
    const start = [Math.round(r.spawn.x / STEP), Math.round(r.spawn.z / STEP)], seen = new Set([key(start[0], start[1])]), queue = [start];
    for (let n = 0; n < queue.length; n++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = queue[n][0] + a, k = queue[n][1] + b;
      if (!seen.has(key(i, k)) && inside(i * STEP, k * STEP) && clearance(i * STEP, k * STEP) >= 0.3) { seen.add(key(i, k)); queue.push([i, k]); }
    }
    for (const c of CABINETS) { const s = r.spots.find((p) => p.id === c.id)!; expect(seen.has(key(Math.round(s.x / STEP), Math.round(s.z / STEP))), c.id).toBe(true); }
  });
});

describe('arcade: no photograph of anybody in Get Terry', () => {
  it('draws its head in code', () => {
    const js = readFileSync('arcade/games/terry/get-terry.js', 'utf8');
    expect(js).not.toContain('data:image/jpeg');
    expect(js).toContain('var FACE_SRC = (function');
  });
});
