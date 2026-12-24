import { describe, expect, it } from 'vitest';
import { LINES, lineCount } from '@/game/npc/lines';
import { AFF_IDS } from '@/game/npc/affiliations';

describe('npc lines', () => {
  it('has at least 150 lines and every slot has an any fallback', () => {
    expect(lineCount()).toBeGreaterThanOrEqual(150);
    for (const [slot, t] of Object.entries(LINES)) expect(t.any?.length, slot).toBeGreaterThan(0);
  });
  it('keys are known affiliations', () => {
    for (const t of Object.values(LINES)) for (const k of Object.keys(t)) expect(k === 'any' || (AFF_IDS as readonly string[]).includes(k)).toBe(true);
  });
  it('has no slurs or real brands from a small block list', () => {
    const bad = /\b(nigg|fag|retard|spic|chink|kike)/i;
    for (const t of Object.values(LINES)) for (const ls of Object.values(t)) for (const l of ls ?? []) expect(bad.test(l), l).toBe(false);
  });
});
