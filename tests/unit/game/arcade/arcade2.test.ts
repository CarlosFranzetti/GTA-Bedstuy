/** ARCADE2: the four later machines, and the laserdiscs' rule: nothing is asked of YouTube until the player presses. */
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { DISCS, PLAYER_ORIGIN, embedUrl, listenMessages, outOfOrder, playerError } from '@/game/arcade/laserdisc';

const screen = vi.hoisted(() => ({ close: vi.fn(), play: vi.fn(async () => {}) }));
vi.mock('@/game/arcade/screen', () => ({ arcadeScreen: screen, CREDIT: {} }));
vi.mock('@/world/interiors/arcade/content', () => ({ dressArcade: async () => ({ update: () => {} }) }));

import { buildArcadeRoom } from '@/world/interiors/arcade/room';
import { CABINETS } from '@/world/interiors/arcade/layout';
import { World2D } from '@/physics/World2D';

const room = () => buildArcadeRoom({ world: new World2D(), materials: {} as never, onPlay: () => {} });

describe('arcade: the machines', () => {
  it('has seven, none dead, each with its own spot', () => {
    expect(CABINETS.map((c) => c.id).sort()).toEqual(['aass', 'ld1', 'ld2', 'phonyix', 'stab', 'tadpole', 'terry']);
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

describe('arcade: no photograph of anybody in Get Terry', () => {
  it('draws its head in code', () => {
    const js = readFileSync('arcade/games/terry/get-terry.js', 'utf8');
    expect(js).not.toContain('data:image/jpeg');
    expect(js).toContain('var FACE_SRC = (function');
  });
});
