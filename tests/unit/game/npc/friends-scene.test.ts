/** CUTDROP: the cutscene "Drop Off" says the owner's lines in his order, with a recorded file each; its fade holds 1.2 s; the pose bends him over. */
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { DROP_ANCHORS, DROP_SCENE, DROP_SCENE_ID, DropStage, PANT, elAt, pantAt } from '@/game/npc/friendsScene';
import { SCENES } from '@/game/cutscene/scenes';
import { extraScene } from '@/game/cutscene/extra';
import { SHOUT } from '@/game/npc/friendsDropOff';
import { KARATE } from '@/game/npc/friendsMoves';

/** seconds of each recorded file (ffprobe, 31 Dec, the second takes) */
const LEN: Record<string, number> = { 'berk-01': 1.54, 'berk-02': 1.41, 'berk-03': 0.6, 'berk-04': 0.63, 'berk-05': 0.71, 'berk-06': 0.86, 'berk-07': 0.86, 'berk-08': 1.02, 'berk-09': 1.15, 'berk-10': 1.15, 'berk-11': 1.07, 'berk-12': 1.57, 'berk-13': 0.91, 'berk-14': 0.94, 'los-01': 1.69, 'los-02': 0.99, 'los-03': 0.62, 'los-04': 2.29 };
const said = DROP_SCENE.shots.flatMap((s) => (s.lines ?? []).map((l) => ({ ...l, shot: s.id, room: s.seconds - l.at })));

describe('the cutscene "Drop Off"', () => {
  it('is the owner\'s script in his order, word for word', () => {
    const words = said.map((l) => `${l.who}: ${l.line}`);
    const once = words.filter((w, i) => w !== words[i - 1]);      // shouts in a row count once here; their number is checked below
    expect(once).toEqual([
      'Berserker: Hey man help me pull this cart?', 'Berserker: Then I need to take stuff upstairs.', 'Los Fiesta: Sure bro lets do it', 'Berserker: Vagine!',
      'Los Fiesta: Bro! wait', 'Berserker: Vagine', 'Berserker: Vagine!', 'Los Fiesta: wait.', 'Berserker: VAGINE!', 'Los Fiesta: bro, wait.', 'Berserker: Vagine!', 'Berserker: I need to go to drop off service!',
      'Berserker: Vagine,', 'Berserker: Vagine!!',
    ]);
    const shouts = (shot: string): number => said.filter((l) => l.shot === shot && /vagine/i.test(l.line)).length;
    expect(shouts('avenue-1')).toBe(3); expect(shouts('faster')).toBe(4); expect(shouts('el')).toBe(2);
    // louder each time
    for (const shot of ['avenue-1', 'faster']) { const g = said.filter((l) => l.shot === shot).map((l) => l.gain ?? 1); expect([...g].sort((a, b) => a - b)).toEqual(g); expect(new Set(g).size).toBe(g.length); }
    expect(said.filter((l) => l.shot === 'faster').every((l) => l.line === SHOUT.text)).toBe(true);
    // far off, he is quieter
    for (const l of said.filter((x) => x.shot === 'far-off')) expect(l.gain).toBeLessThan(0.7);
  });
  it('every line has its recorded file, each file is used once, in order, and has room to be heard before the cut', () => {
    const files = said.map((l) => l.audio!);
    expect(files).toEqual([...Array(2).keys()].map((i) => `berk-0${i + 1}.mp3`).concat(['los-01.mp3', 'berk-03.mp3', 'los-02.mp3', 'berk-04.mp3', 'berk-05.mp3', 'berk-06.mp3', 'los-03.mp3', 'berk-07.mp3', 'berk-08.mp3', 'berk-09.mp3', 'berk-10.mp3', 'los-04.mp3', 'berk-11.mp3', 'berk-12.mp3', 'berk-13.mp3', 'berk-14.mp3']));
    for (const l of said) {
      expect(existsSync(`public/${DROP_SCENE.voice}/${l.audio}`), l.audio).toBe(true);
      expect(l.room, `${l.audio} in ${l.shot}`).toBeGreaterThanOrEqual(LEN[l.audio!.replace('.mp3', '')] - 0.05);
    }
    // nobody talks over himself
    for (const s of DROP_SCENE.shots) { const ls = s.lines ?? []; for (let i = 1; i < ls.length; i++) if (ls[i].who === ls[i - 1].who) expect(ls[i].at, `${s.id} ${ls[i].audio}`).toBeGreaterThanOrEqual(ls[i - 1].at + LEN[ls[i - 1].audio!.replace('.mp3', '')] - 0.02); }
  });
  it('goes church, chase, arcade, 1.2 s of black, the elevated line, Pedro', () => {
    const ids = DROP_SCENE.shots.map((s) => s.id), at = (id: string) => DROP_SCENE.shots.find((s) => s.id === id)!;
    expect(ids.slice(-4)).toEqual(['arcade', 'black', 'el', 'pedro']);
    expect(at('black').black).toBe(true); expect(at('black').seconds).toBe(1.2);
    expect(at('arcade').fadeOut).toBeGreaterThan(0.5); expect(at('el').fadeIn).toBeGreaterThan(0.5); expect(at('church-wide').fadeIn).toBeGreaterThan(0);
    // the cut to Pedro is a cut, and he is the only one drawn in it; in every other shot he is not drawn
    expect(at('pedro').fadeIn).toBeUndefined(); expect(at('pedro').hidePlayer).toBeUndefined(); expect(at('pedro').actors!.map((a) => a.who)).toEqual(['player']); expect(at('pedro').actors![0].pose).toBe('shake');
    for (const s of DROP_SCENE.shots.slice(0, -1)) expect(s.hidePlayer, s.id).toBe(true);
    expect(DROP_SCENE.shots.slice(0, 12).every((s) => s.anchor === 'church')).toBe(true);
    const total = DROP_SCENE.shots.reduce((n, s) => n + s.seconds, 0);
    expect(total).toBeGreaterThan(50); expect(total).toBeLessThan(80);
    console.log('Drop Off:', DROP_SCENE.shots.length, 'shots,', total.toFixed(1), 's');
  });
  it('is not among the scenes every build has, is for the real map, and joins the game only with the friends', () => {
    expect(SCENES.some((s) => s.id === DROP_SCENE_ID)).toBe(false);
    expect(DROP_SCENE.map).toBe('real'); expect(extraScene(DROP_SCENE_ID)).toBeUndefined();
    expect(Object.keys(DROP_ANCHORS).sort()).toEqual(['arcade', 'church', 'el', 'pedro']);
    // he bolts back the way he came: his way in runs east, his way out west, and he gets faster
    const bolt = DROP_SCENE.shots.find((s) => s.id === 'bolt')!.actors!.find((a) => a.who === 'berk')!.path!, walk = DROP_SCENE.shots[0].actors!.find((a) => a.who === 'berk')!;
    expect(walk.path![0][0]).toBeGreaterThan(walk.at![0]); expect(bolt[bolt.length - 1][0]).toBeLessThan(walk.at![0] - 50);
    const speeds = bolt.map((p) => p[2]); expect([...speeds].sort((a, b) => a - b)).toEqual(speeds); expect(speeds[speeds.length - 1]).toBeGreaterThan(5);
    // Los is slower, so the gap opens
    const los = DROP_SCENE.shots.find((s) => s.id === 'bolt')!.actors!.find((a) => a.who === 'los')!.path!;
    expect(Math.max(...los.map((p) => p[2]))).toBeLessThan(speeds[2]);
    const p = elAt(10, 0), q = elAt(0, 3); expect(Math.hypot(p[0], p[1])).toBeCloseTo(10, 0); expect(p[0] * q[0] + p[1] * q[1]).toBeCloseTo(0, 5);
  });
  it('the panting pose bends him well forward with his hands at his knees, comes on smoothly and breathes', () => {
    expect(PANT.lean).toBeGreaterThan(0.7); expect(PANT.lean).toBeGreaterThan(Math.max(...Object.values(KARATE).map((m) => m.lean)) * 4);
    for (const h of PANT.hands) { expect(h[1]).toBeGreaterThan(0.45); expect(h[1]).toBeLessThan(0.7); expect(h[2]).toBeLessThan(0); }
    expect(pantAt(0).weight).toBe(0); expect(pantAt(0.35).weight).toBeCloseTo(0.5, 1); expect(pantAt(2).weight).toBe(1);
    let lo = 0, hi = 0; for (let t = 1; t < 3; t += 0.01) { lo = Math.min(lo, pantAt(t).breath); hi = Math.max(hi, pantAt(t).breath); }
    expect(hi).toBeGreaterThan(0.03); expect(lo).toBeLessThan(-0.03); expect(hi).toBeLessThan(0.1);
  });
  it('the stage gives only its two men, takes the cart with one of them, and sends both home at the end', () => {
    const calls: string[] = [], ped = (id: string) => ({ body: { id, pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, heading: 0 }, afterPose: null as unknown, script: null, holdAt() { /* */ } });
    const f = { cart: null, stageReady: () => true, stageTake: (key: string, _at: unknown, _h: number, cart: boolean) => { calls.push(`${key}${cart ? '+cart' : ''}`); return ped(key); }, stageTow: () => { calls.push('tow'); }, stageEnd: () => { calls.push('end'); } };
    const st = new DropStage(f as never);
    expect(st.ready()).toBe(true);
    expect(st.actor('somebody', { x: 0, z: 0 }, 0)).toBeNull();
    const los = st.actor('los', { x: 1, z: 2 }, 0) as unknown as { afterPose: unknown }; expect(los.afterPose).toBeTypeOf('function');
    expect(st.actor('berk', { x: 1, z: 2 }, 0)).not.toBeNull();
    st.pose('los', 'pant'); st.step(1 / 60); st.pose('los', null); st.end();
    expect(calls).toEqual(['los', 'berserker+cart', 'tow', 'end']);
  });
});
