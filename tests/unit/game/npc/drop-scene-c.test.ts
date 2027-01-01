/** CUTC: version C of "Drop Off": every line has its file, each shout of the chase has its own cut, and he gets faster. */
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
// friends.ts first, as the game loads it: it and friendsScene.ts import each other
import '@/game/npc/friends';
import { dropC, ROUND_SPEED } from '@/game/npc/dropSceneC';

describe('the cutscene "Drop Off", version C', () => {
  const DROP_C = dropC();
  const said = DROP_C.shots.flatMap((s) => (s.lines ?? []).map((l) => ({ ...l, shot: s.id })));
  it('every line has its recorded file', () => {
    for (const l of said) expect(existsSync(`public/${DROP_C.voice}/${l.audio}`), l.audio).toBe(true);
    for (const f of ['berk-15.mp3', 'berk-16.mp3', 'berk-17.mp3', 'berk-18.mp3']) expect(said.map((l) => l.audio)).toContain(f);
    for (const s of DROP_C.shots) for (const l of s.lines ?? []) expect(l.at).toBeLessThan(s.seconds);
  });
  it('one shout to a cut in the chase, faster every round, silence after the big one', () => {
    const ids = DROP_C.shots.map((s) => s.id);
    for (const s of DROP_C.shots.filter((x) => /^r\d-/.test(x.id))) expect(s.lines).toHaveLength(1);
    expect([...ROUND_SPEED].sort((a, b) => a - b)).toEqual([...ROUND_SPEED]);
    expect(DROP_C.shots[ids.indexOf('r3-closest') + 1].lines).toBeUndefined();
    expect(ids[ids.length - 1]).toBe('end');
    console.log('Drop Off C:', ids.length, 'shots,', DROP_C.shots.reduce((n, s) => n + s.seconds, 0).toFixed(1), 's');
  });
});
