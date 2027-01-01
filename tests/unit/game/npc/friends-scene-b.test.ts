/** CUTB: every line of "Drop Off" version B has its recorded file, and the cart goes faster each round. */
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { dropSceneB } from '@/game/npc/dropSceneB';

const DROP_B = dropSceneB();

describe('the cutscene "Drop Off", version B', () => {
  it('has a file for every line', () => {
    const lines = DROP_B.shots.flatMap((s) => s.lines ?? []);
    expect(lines.length).toBeGreaterThan(15);
    for (const l of lines) expect(existsSync(`public/${DROP_B.voice}/${l.audio}`), l.audio).toBe(true);
    expect(lines.some((l) => l.line === 'MOTHERFUCKING... VAGINE!' && l.audio === 'berk-17.mp3')).toBe(true);
  });
  it('Berk is faster each round', () => {
    const top = ['go', 'smaller', 'speck'].map((id) => Math.max(...DROP_B.shots.find((s) => s.id === id)!.actors!.find((a) => a.who === 'berk')!.path!.map((p) => p[2])));
    expect(top[0]).toBeLessThan(top[1]); expect(top[1]).toBeLessThan(top[2]);
    console.log('Drop Off B:', DROP_B.shots.reduce((n, s) => n + s.seconds, 0).toFixed(1), 's, top speeds', top.join(' / '), 'm/s');
  });
});
