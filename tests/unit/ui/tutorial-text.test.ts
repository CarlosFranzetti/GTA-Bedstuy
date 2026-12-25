// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { Bindings } from '@/core/Bindings';
import { HINTS, TAUGHT_BY_OLD_WALKTHROUGH } from '@/ui/tutorial/hints';
import { plainText, resolveLine } from '@/ui/tutorial/resolve';
import { STEPS } from '@/ui/tutorial/steps';
import { DEVICES } from '@/ui/tutorial/types';

const OTHER_GAMES = /\b(gta|grand theft|rockstar|saints row|yakuza|mario|zelda|fortnite|minecraft)\b/i;

describe('tutorial words', () => {
  it('every step has a line and a why on every device, in the game\'s voice', () => {
    for (const s of STEPS) {
      expect(s.why.length, s.id).toBeGreaterThan(5);
      for (const d of DEVICES) {
        const t = s.text[d];
        expect(t && t.length > 8, `${s.id} ${d}`).toBe(true);
        for (const line of [t, s.plain?.[d] ?? '', s.why]) {
          expect(line, `${s.id} ${d}: no exclamation marks`).not.toMatch(/!/);
          expect(line, `${s.id} ${d}: no em dash`).not.toMatch(/—/);
          expect(line, `${s.id} ${d}: no other game`).not.toMatch(OTHER_GAMES);
          expect(line, `${s.id} ${d}: no double space`).not.toMatch(/ {2}/);
        }
      }
    }
  });

  it('every token resolves with the default bindings, on every device, on foot and in a car (no "Unbound", no bare TAP)', () => {
    const b = new Bindings(false);
    for (const s of STEPS) for (const d of DEVICES) for (const inVehicle of [false, true]) {
      for (const tpl of [s.text[d], s.plain?.[d]]) {
        if (!tpl) continue;
        const r = resolveLine(tpl, { device: d, inVehicle, bindings: b });
        expect(r.unbound, `${s.id} ${d}: ${plainText(r.parts)}`).toBe(false);
        expect(plainText(r.parts), `${s.id} ${d}`).not.toMatch(/[{}]/);
      }
    }
  });

  it('the hints have text for every device and resolve too', () => {
    const b = new Bindings(false);
    for (const h of HINTS) for (const d of DEVICES) {
      expect(h.text[d].length, `${h.id} ${d}`).toBeGreaterThan(8);
      expect(h.text[d]).not.toMatch(/!/);
      expect(h.text[d]).not.toMatch(OTHER_GAMES);
      expect(resolveLine(h.text[d], { device: d, inVehicle: false, bindings: b }).unbound, `${h.id} ${d}`).toBe(false);
    }
  });

  const hint = (id: string): (typeof HINTS)[number] => HINTS.find((h) => h.id === id)!;
  const read = (tpl: string, device: 'keyboard' | 'gamepad' | 'touch', b: Bindings, inVehicle = false): string => plainText(resolveLine(tpl, { device, inVehicle, bindings: b }).parts);

  it('the keyboard lines show the keys of the binding table, and follow a rebind', () => {
    const b = new Bindings(false);
    const vault = hint('vault');
    expect(read(vault.text.keyboard, 'keyboard', b)).toBe('Run at a parked car\u2019s hood and press [Space] to vault.');
    b.rebind('jump', 0, 'KeyJ');
    expect(read(vault.text.keyboard, 'keyboard', b)).toBe('Run at a parked car\u2019s hood and press [J] to vault.');
    const walk = STEPS.find((s) => s.id === 'walk')!;
    expect(read(walk.text.keyboard, 'keyboard', b)).toBe('Hold [W] [A] [S] [D] to walk.');
    b.rebind('moveForward', 0, 'KeyI');
    expect(read(walk.text.keyboard, 'keyboard', b)).toBe('Hold [I] [A] [S] [D] to walk.');
    expect(read(hint('radio').text.keyboard, 'keyboard', b, true)).toBe('Radio: [.] for the next station, [,] to go back.');
  });

  it('an action with no key is reported unbound, so the host can move on', () => {
    const b = new Bindings(false);
    b.clearSlot('moveForward', 0);
    const drive = STEPS.find((s) => s.id === 'drive')!;
    expect(resolveLine(drive.text.keyboard, { device: 'keyboard', inVehicle: true, bindings: b }).unbound).toBe(true);
  });

  it('the same line reads differently per device: keys, pad buttons, touch captions', () => {
    const b = new Bindings(false);
    const run = hint('run');
    expect(read(run.text.gamepad, 'gamepad', b)).toBe('Hold [A] while walking to run.');
    b.setPadKind('playstation');
    expect(read(run.text.gamepad, 'gamepad', b)).toBe('Hold [Cross] while walking to run.');
    expect(read(run.text.touch, 'touch', b)).toBe('Tap [RUN] to run. Tap it again to stop.');
    const drive = STEPS.find((s) => s.id === 'drive')!;
    expect(read(drive.text.gamepad, 'gamepad', b, true)).toBe('Pull [R2] to drive. Steer with the [Left stick].');
  });

  it('the hints that took over from the walk-through are one short line each (a key counts as a word)', () => {
    for (const id of TAUGHT_BY_OLD_WALKTHROUGH) for (const d of DEVICES) {
      expect(hint(id), id).toBeTruthy();
      expect(hint(id).text[d].split(/\s+/).length, `${id} ${d}`).toBeLessThanOrEqual(13);
      expect(hint(id).text[d]).not.toMatch(/\u2014| {2}/);
    }
  });

  it('the walk-through is five cards and the last points to the job', () => {
    expect(STEPS.map((s) => s.id)).toEqual(['walk', 'look', 'car', 'drive', 'job']);
    expect(STEPS.filter((s) => s.last).map((s) => s.id)).toEqual(['job']);
    expect(new Set(HINTS.map((h) => h.id)).size).toBe(HINTS.length);
  });
});
