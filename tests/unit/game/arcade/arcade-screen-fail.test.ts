/** REVIEW8: a machine whose game does not load must give the screen back, not only the world. */
import { afterAll, describe, expect, it, vi } from 'vitest';

const screen = vi.hoisted(() => ({ close: vi.fn(), play: vi.fn((_id: string, _back: () => void) => Promise.reject(new Error('arcade script game.js'))) }));
vi.mock('@/game/arcade/screen', () => ({ arcadeScreen: screen, CREDIT: {} }));
vi.mock('@/world/interiors/arcade/content', () => ({ dressArcade: async () => ({ update: () => {} }) }));

import { buildArcadeRoom } from '@/world/interiors/arcade/room';
import { World2D } from '@/physics/World2D';

describe('arcade: a game that fails to load', () => {
  vi.stubGlobal('document', {});
  afterAll(() => vi.unstubAllGlobals());
  it('closes the screen and restarts the world', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const played: boolean[] = [];
    screen.close.mockImplementation(() => { screen.play.mock.calls.at(-1)![1](); });
    const room = buildArcadeRoom({ world: new World2D(), materials: {} as never, onPlay: (p) => played.push(p) });
    room.spots.find((s) => s.id === 'stab')!.use!({} as never);
    await vi.waitFor(() => expect(screen.close).toHaveBeenCalled(), { timeout: 5000 });
    expect(played.at(-1)).toBe(false);
    expect(room.busy!()).toBe(false);
    warn.mockRestore();
  });
});
