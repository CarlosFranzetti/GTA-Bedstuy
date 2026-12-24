// @vitest-environment jsdom
/** FEEL seat (24 Dec): raw mouse (off by default, with its fallback) and the pad's crash thump. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Input, rawMouseOn, setRawMouse } from '@/core/Input';
import { crashRumble, GamepadInput } from '@/core/Gamepad';

const make = (impl: (o?: unknown) => unknown) => {
  const el = document.createElement('div'); const req = vi.fn(impl); (el as unknown as { requestPointerLock: unknown }).requestPointerLock = req;
  return { input: new Input(el), req };
};
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('raw mouse', () => {
  beforeEach(() => setRawMouse(false));
  it('is off by default: the plain request, with no options', () => {
    expect(rawMouseOn()).toBe(false);
    const { input, req } = make(() => Promise.resolve()); input.requestLock();
    expect(req.mock.calls).toEqual([[]]);
  });
  it('on: asks for unadjusted movement, once, when the browser agrees', async () => {
    setRawMouse(true); const { input, req } = make(() => Promise.resolve()); input.requestLock(); await tick();
    expect(req.mock.calls).toEqual([[{ unadjustedMovement: true }]]);
  });
  it('falls back to the plain request when it is refused, by promise or by throwing', async () => {
    setRawMouse(true);
    const a = make((o) => (o ? Promise.reject(new Error('NotSupportedError')) : Promise.resolve())); a.input.requestLock(); await tick();
    expect(a.req.mock.calls).toEqual([[{ unadjustedMovement: true }], []]);
    const b = make((o) => { if (o) throw new Error('no'); return undefined; }); b.input.requestLock();
    expect(b.req).toHaveBeenCalledTimes(2);
  });
  it('an old browser that returns nothing is asked once, and a menu opened meanwhile is not robbed of the pointer', async () => {
    setRawMouse(true); const a = make(() => undefined); a.input.requestLock(); await tick(); expect(a.req).toHaveBeenCalledTimes(1);
    const b = make(() => Promise.reject(new Error('x'))); b.input.requestLock(); b.input.blocked = true; await tick(); expect(b.req).toHaveBeenCalledTimes(1);
  });
});

describe('crash thump on the pad', () => {
  it('nothing for a touch, then stronger and longer up to 14 m/s', () => {
    expect(crashRumble(0.6)).toBeNull(); expect(crashRumble(2)).toBeNull(); expect(crashRumble(NaN)).toBeNull();
    const a = crashRumble(3)!, b = crashRumble(8)!, c = crashRumble(14)!, d = crashRumble(40)!;
    expect(a.strong).toBeLessThan(b.strong); expect(b.strong).toBeLessThan(c.strong); expect(a.ms).toBeLessThan(c.ms); expect(d).toEqual(c);
    expect(c.strong).toBeLessThanOrEqual(1); expect(c.ms).toBeLessThanOrEqual(300);
  });
  it('reaches the pad, and not when vibration is off or the game is paused', () => {
    const play = vi.fn(() => Promise.resolve()); const pad = { connected: true, vibrationActuator: { playEffect: play } };
    const g = new GamepadInput(new Input(document.createElement('div')), { getPads: () => [pad as never], tuning: { moveDeadZone: 0.1, lookDeadZone: 0.1, lookSpeed: 1, lookCurve: 1, triggerDead: 0.1, vibration: true } });
    g.crash(1); expect(play).toHaveBeenCalledTimes(0);
    g.crash(10); expect(play).toHaveBeenCalledTimes(1);
    g.paused = true; g.crash(10); g.paused = false; g.tuning.vibration = false; g.crash(10); expect(play).toHaveBeenCalledTimes(1);
  });
});
