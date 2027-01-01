/** CUTA: version A of "Drop Off": every line has its recorded file and room before the cut; the chase gets faster. */
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { BERK_WAY, dropSceneA } from '@/game/npc/dropSceneA';

describe('the cutscene "Drop Off", version A', () => {
  it('has a file for every line, and every shot it names', () => {
    const DROP_SCENE_A = dropSceneA();
    const lines = DROP_SCENE_A.shots.flatMap((s) => s.lines ?? []);
    for (const l of lines) expect(existsSync(`public/${DROP_SCENE_A.voice}/${l.audio}`), l.audio).toBe(true);
    for (let i = 15; i <= 18; i++) expect(lines.some((l) => l.audio === `berk-${i}.mp3`), `berk-${i}`).toBe(true);
    expect(DROP_SCENE_A.shots.every(Boolean)).toBe(true);
    console.log('Drop Off A:', DROP_SCENE_A.shots.length, 'shots,', DROP_SCENE_A.shots.reduce((n, s) => n + s.seconds, 0).toFixed(1), 's');
  });
  it('never slows him down', () => {
    const v = BERK_WAY.map((w) => w[2]);
    expect([...v].sort((a, b) => a - b)).toEqual(v);
  });
});
