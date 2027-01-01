/**
 * CUTC: "Drop Off", version C, "fast cuts" (docs/swarm/tasks/CUTC.md): the owner's script (see friendsScene.ts, whose stage, places
 * and marks this borrows) cut like a trailer. Every shout has its own cut, nearer each time; Los's still face in between; the cart's
 * wheels; a passer-by looking round. He runs faster each round: 3.4, then 4.9, then 6.6 metres a second.
 */
import { addScene, removeScene } from '@/game/cutscene/extra';
import type { Pedestrian } from '@/entities/Pedestrian';
import type { HumanModel } from '@/entities/models/humanModel';
import type { Line, P3, Scene, Shot, StageActor, Track } from '@/game/cutscene/types';
import { groundAt } from '@/world/Ground';
import { holdHand, type Friends } from './friends';
import { karate, type Move } from './friendsMoves';
import { DROP_ANCHORS, DROP_SCENE, DropStage, pantAt } from './friendsScene';

export const DROP_C_ID = 'dropoff-c';
/** metres a second, round by round */
export const ROUND_SPEED = [3.4, 4.9, 6.6] as const;

/** bent over with his hands on his knees. Forward is a NEGATIVE torso lean (he faces -z) */
export const BENT: Move = { hands: [[-0.17, 0.66, -0.34], [0.17, 0.66, -0.34]], legs: [0.34, 0.34], knees: [-0.5, -0.5], twist: 0, lean: -0.7, drop: 0.07 };

const base = (id: string, more: Partial<Shot> = {}): Shot => ({ ...DROP_SCENE.shots.find((s) => s.id === id)!, ...more });
const F = 'Los Fiesta', B = 'Berserker';
/** the lines along the church's pavement, as in the base scene */
const BZ = 1.0, LZ = 2.6;
/** where Los gives up (east of the anchor), and how far Berk gets (the pavement is clear to about -145) */
const LOS_END = -48, BERK_END = -142;

const shout = (audio: string, at = 0.1, line = 'VAGINE!', gain = 1): Line => ({ at, line, who: B, audio, gain, hold: 1.1, react: { who: 'berk', kind: 'shout' } });
const hidden = (out: number): Track => ({ who: 'player', at: [out, 2.2] });
const berk = (t: Partial<Track> = {}): Track => ({ who: 'berk', cast: 'stage', ...t });
const los = (t: Partial<Track> = {}): Track => ({ who: 'los', cast: 'stage', ...t });
const run = (round: number): Track => berk({ path: [[BERK_END, BZ, ROUND_SPEED[round]]] });

interface Lens { from: P3; look: P3; fov: number; who?: 'berk' | 'los' }
/** a cut in the chase: both carry on unless given a new way; `near` is where the undrawn player stands, so the street there is built */
const cut = (id: string, seconds: number, near: number, cam: Lens, more: Partial<Shot> = {}, actors: Track[] = [berk(), los()]): Shot => ({
  id, anchor: 'church', seconds, from: cam.from, look: cam.look, fov: cam.fov, hidePlayer: true,
  ...(cam.who ? { follow: { who: cam.who, mode: 'both' as const } } : {}), actors: [hidden(near), ...actors], ...more,
});
// the lens on him runs ahead of him (he runs west, so ahead is minus `out`): wide, medium, close, closer, closest
const WIDE: Lens = { who: 'berk', from: [-5.6, 1.15, -1.6], look: [0.4, 1.0, 0], fov: 40 };
const MED: Lens = { who: 'berk', from: [-3.0, 1.5, -0.7], look: [0, 1.3, 0], fov: 33 };
const CLOSE: Lens = { who: 'berk', from: [-2.0, 1.6, -0.45], look: [-0.1, 1.5, 0], fov: 27 };
const CLOSER: Lens = { who: 'berk', from: [-1.65, 1.68, -0.3], look: [-0.15, 1.72, 0], fov: 21 };
const CLOSEST: Lens = { who: 'berk', from: [-1.45, 1.62, -0.18], look: [-0.18, 1.75, 0], fov: 17 };
const WHEELS: Lens = { who: 'berk', from: [1.5, 0.28, -1.35], look: [1.35, 0.25, 0], fov: 40 };
/** his face, which does nothing: the lens just west of him, where he is looking */
const LOS_FACE: Lens = { who: 'los', from: [-1.35, 1.7, -0.28], look: [0, 1.74, 0], fov: 21 };

const CHASE: Shot[] = [
  // round 1: off he goes; Los has not moved yet
  cut('bolt', 1.4, -8, { who: 'berk', from: [1.5, 0.32, -1.5], look: [1.0, 0.42, 0.1], fov: 44 }, {}, [
    berk({ path: [[-3, BZ, 2.8], [BERK_END, BZ, ROUND_SPEED[0]]] }), los({ faceWho: 'berk' })]),
  cut('r1-wide', 1.1, -10, WIDE, { lines: [shout('berk-04.mp3', 0.1, 'VAGINE!', 0.75)] }),
  cut('los-1', 0.9, -10, LOS_FACE),
  cut('r1-med', 1.1, -16, MED, { lines: [shout('berk-05.mp3', 0.1, 'VAGINE!', 0.85)] }),
  cut('wheels-1', 1.2, -18, WHEELS),
  cut('r1-close', 1.2, -22, CLOSE, { lines: [shout('berk-06.mp3')] }),
  cut('los-2', 1.5, -18, LOS_FACE, { lines: [{ at: 0.3, who: F, line: 'Bro! wait', audio: 'los-02.mp3', hold: 1.2 }] }),
  // round 2: faster; Los sets off after him
  cut('r2-wide', 1.1, -26, WIDE, { lines: [shout('berk-07.mp3', 0.1, 'VAGINE!', 0.8)] }, [run(1), los({ path: [[LOS_END, BZ + 0.9, 3.4]] })]),
  cut('passer', 1.3, -30, { from: [-39.6, 1.62, 1.85], look: [-37, 1.5, 3.05], fov: 34 }, {}, [
    { who: 'passer', cast: 'person', at: [-37, 3.05], face: [-37, 9], faceWho: 'berk' }, berk(), los()]),
  cut('r2-med', 1.15, -34, MED, { lines: [shout('berk-08.mp3', 0.08, 'VAGINE!', 0.9)] }),
  cut('r2-close', 1.25, -34, CLOSE, { lines: [shout('berk-09.mp3', 0.05, 'VAGINE!', 0.95)] }),
  cut('los-3', 1.0, -28, LOS_FACE, { lines: [{ at: 0.2, who: F, line: 'wait.', audio: 'los-03.mp3', hold: 0.8 }] }),
  cut('r2-closer', 1.3, -44, CLOSER, { lines: [shout('berk-10.mp3')] }),
  // round 3: flat out
  cut('wheels-2', 0.7, -50, { ...WHEELS, fov: 34 }, {}, [run(2), los()]),
  cut('r3-close', 1.1, -55, CLOSE, { lines: [shout('berk-15.mp3')] }),
  cut('r3-closer', 1.75, -62, CLOSER, { lines: [shout('berk-16.mp3', 0.08, 'VAGINE!!!')] }),
  cut('r3-closest', 2.8, -74, CLOSEST, { lines: [{ ...shout('berk-17.mp3', 0.08, 'MOTHERFUCKING... VAGINE!'), hold: 2.6 }] }),
  // the beat of silence
  cut('silence', 1.5, -48, LOS_FACE),
  // the long one, as he goes: a low wide lens left standing on the pavement
  cut('away', 2.9, -96, { from: [-93, 1.1, 3.1], look: [-108, 1.1, 0.6], fov: 40 }, { lines: [{ ...shout('berk-18.mp3', 0.08), hold: 2.7 }] }, [
    berk({ at: [-96, BZ], path: [[BERK_END, BZ, ROUND_SPEED[2]]] }), los()]),
];

// built when asked for: this file and friendsScene.ts import each other by way of friends.ts
const shots = (): Shot[] => [
  // the walk past, a little quicker than the base scene's: he starts nearer
  base('church-wide', { seconds: 4.5, actors: [hidden(-4),
    berk({ at: [-8, BZ], path: [[1.6, BZ, 1.3], [2.5, BZ + 0.5, 0.8], [1.9, BZ + 1.2, 0.8], [-0.4, LZ - 0.5, 1.0]], faceWho: 'los' }),
    los({ at: [-2, LZ], face: [-2, -6] })] }),
  base('pass', { seconds: 4.0 }),
  base('walks-up', { seconds: 3.5 }),
  base('ask'),
  base('sure', { seconds: 2.1, from: [-0.5, 1.68, LZ + 0.8], look: [-2, 1.56, LZ], fov: 28 }),
  base('vagine', { seconds: 1.1, lines: [shout('berk-03.mp3', 0.25)] }),
  ...CHASE,
  // he has given up
  base('collapse', { seconds: 3.6, follow: { who: 'los', mode: 'both' }, actors: [hidden(-48), berk(), los({ pose: 'pant', poseAt: 0 })], lines: [{ at: 0.9, who: F, line: 'bro, wait.', audio: 'los-04.mp3', hold: 2.4 }] }),
  base('far-off', { seconds: 3.8, from: [3.2, 1.75, 0.9], look: [-40, 0.5, -1.2], fov: 30, fovTo: 24, actors: [hidden(-72), berk({ at: [-64, BZ], path: [[BERK_END, BZ, ROUND_SPEED[2]]] }), los({ pose: 'pant', poseAt: 0 })],
    lines: [shout('berk-11.mp3', 0.3, 'VAGINE!', 0.5), { at: 1.65, who: B, line: 'I need to go to drop off service!', audio: 'berk-12.mp3', gain: 0.55, hold: 2.0 }] }),
  // he starts nearer the door than in the base scene, so he gets there before the black
  base('arcade', { actors: [{ who: 'player', at: [5, 6] }, berk({ at: [2.7, -3.2], path: [[2.5, -0.6, 1.5], [1.4, 0, 1.3], [-1.6, 0, 1.2]] })] }),
  base('black'),
  base('el', { seconds: 4.6, lines: [shout('berk-13.mp3', 1.2), shout('berk-14.mp3', 2.4)] }),
  base('pedro', { seconds: 3.4 }),
  // smash to black
  { id: 'end', anchor: 'pedro', from: [4.0, 1.6, 1.6], look: [0.9, 1.52, 0.6], seconds: 0.8, black: true, actors: [{ who: 'player' }] },
];

export const dropC = (): Scene => ({ id: DROP_C_ID, map: 'real', anchors: DROP_ANCHORS, voice: DROP_SCENE.voice, shots: shots() });

/** the base scene's stage, with Los bent forwards: its own pose leans a realistic body backwards and stretches the neck (seen 1 Jan) */
class StageC {
  static make(f: Friends): DropStage {
    const st = new DropStage(f), actor = st.actor.bind(st), pose = st.pose.bind(st), step = st.step.bind(st);
    let panting = false, clock = 0, stood = -1;
    // a realistic body's head is not a child of its back: it has to be carried round with it, or the neck stretches
    let head: { at: HumanModel['head']; y: number; z: number } | null = null;
    const end = st.end.bind(st);
    const upright = (): void => { if (head) { head.at.position.y = head.y; head.at.position.z = head.z; head = null; } };
    st.end = () => { upright(); end(); };
    st.step = (dt) => { clock += dt; step(dt); };
    st.pose = (who, name) => { if (who === 'los') panting = name === 'pant'; pose(who, name); };
    st.actor = (who, at, heading): StageActor | null => {
      const got = actor(who, at, heading);
      if (got && who === 'los') {
        const p = got as unknown as Pedestrian;
        p.afterPose = (m: HumanModel) => {
          if (!panting || Math.hypot(p.body.vel.x, p.body.vel.z) > 0.3) { stood = -1; upright(); return; }
          if (stood < 0) stood = clock;
          const k = pantAt(clock - stood), pos = p.body.pos;
          karate(m, holdHand, pos, groundAt(pos.x, pos.z), p.body.heading, { ...BENT, lean: BENT.lean - k.breath }, k.weight);
          if (m.head.parent !== m.torso) {
            head ??= { at: m.head, y: m.head.position.y, z: m.head.position.z };
            const a = (BENT.lean - k.breath) * k.weight, t = m.torso.position, y = head.y - t.y, z = head.z - t.z;
            m.head.position.y = t.y + y * Math.cos(a) - z * Math.sin(a);
            m.head.position.z = t.z + y * Math.sin(a) + z * Math.cos(a);
          }
        };
      }
      return got;
    };
    return st;
  }
}

/** Puts version C in the game's list beside the base scene; what it returns takes it out, and then does `also`. */
export function installDropSceneC(f: Friends, also?: () => void): () => void {
  addScene({ ...dropC(), stage: StageC.make(f) });
  return () => { removeScene(DROP_C_ID); also?.(); };
}
