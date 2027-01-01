/**
 * CUTA: version A of the cutscene "Drop Off", "THE CHASE" (docs/swarm/tasks/CUTA.md): the owner's script beat for beat, played as a
 * chase that keeps getting faster. Three rounds of shouts, each on a quicker stretch of one long way down the pavement. The stage,
 * the places and the shots before and after the chase are the base scene's (friendsScene.ts).
 */
import { addScene, removeScene } from '@/game/cutscene/extra';
import type { Line, Scene, Shot, Stage, Track } from '@/game/cutscene/types';
import type { Friends } from './friends';
import { DROP_SCENE, DropStage, PANT, pantAt } from './friendsScene';
import { holdHand } from './friends';
import { karate } from './friendsMoves';
import type { HumanModel } from '@/entities/models/humanModel';
import { groundAt } from '@/world/Ground';

export const DROP_SCENE_A_ID = 'dropoff-a';

/** his line along the pavement and Los's, metres south of the kerb (as in the base scene) */
const BZ = 1.0, LZ = 2.6;
const SHOUTED = 'VAGINE!';
const shout = (at: number, audio: string, gain: number, line = SHOUTED, hold = 1.0): Line => ({ at, line, who: 'Berserker', audio, gain, hold, react: { who: 'berk', kind: 'shout' } });
const los = (at: number, audio: string, line: string, hold: number): Line => ({ at, line, who: 'Los Fiesta', audio, hold });
/** the undrawn player stands near what is filmed, so the street there is built */
const chase = (near: number, ...more: Partial<Track>[]): Track[] => [
  { who: 'player', at: [near, 2.2] }, { who: 'berk', cast: 'stage' }, { who: 'los', cast: 'stage', ...more[0] },
];

/** his way out, [out, south, metres a second]: every stretch quicker than the one before (the speeds the shots see) */
export const BERK_WAY: readonly (readonly [number, number, number])[] = [
  [-2.2, BZ - 0.1, 2.8], [-6, BZ, 3.8], [-11, BZ, 4.2], [-28, BZ, 4.8], [-36, BZ, 5.4], [-68, BZ, 6.4], [-96, BZ, 7.6], [-118, BZ, 8.4], [-146, BZ, 9.2], [-175, BZ, 9.2],
];
/** Los keeps at it, never fast enough, and stops for good */
const LOS_WAY: readonly (readonly [number, number, number])[] = [[-6, LZ - 0.6, 2.8], [-18, BZ + 0.9, 3.4], [-46, BZ + 0.9, 3.4]];

const CHASE: Shot[] = [
  // he bolts: low on the cart's wheels as they start to spin
  {
    id: 'bolt', anchor: 'church', from: [1.5, 1.75, -2.0], to: [1.9, 1.6, -1.8], look: [0.8, 0.45, 0.1], seconds: 3.2, ease: 'linear', fov: 44, hidePlayer: true, follow: { who: 'berk', mode: 'both' },
    actors: [{ who: 'player', at: [-12, 2.2] }, { who: 'berk', cast: 'stage', path: BERK_WAY }, { who: 'los', cast: 'stage', wait: 1.4, path: LOS_WAY }],
    lines: [los(1.5, 'los-02.mp3', 'Bro! Wait!', 1.4)],
  },
  // round one: side-on, running with them
  {
    id: 'round-1', anchor: 'church', from: [-1.2, 1.55, -3.6], to: [-0.4, 1.5, -3.2], look: [0.5, 1.05, 0], seconds: 3.6, ease: 'linear', fov: 46, hidePlayer: true, follow: { who: 'berk', mode: 'both' },
    actors: chase(-22),
    lines: [shout(0.2, 'berk-04.mp3', 0.7), shout(1.2, 'berk-05.mp3', 0.8), shout(2.4, 'berk-06.mp3', 0.9)],
  },
  // Los, from in front: still coming
  {
    id: 'wait', anchor: 'church', from: [-3.4, 1.55, -0.5], to: [-2.9, 1.55, -0.4], look: [0, 1.4, 0], seconds: 1.6, fov: 34, hidePlayer: true, follow: { who: 'los', mode: 'both' },
    actors: chase(-30),
    lines: [los(0.4, 'los-03.mp3', 'Wait!', 1.2)],
  },
  // round two: ahead of him, low, he is coming on faster
  {
    id: 'round-2', anchor: 'church', from: [-4.2, 1.05, -2.2], to: [-3.2, 0.95, -1.8], look: [0.4, 1.1, 0], seconds: 5.2, ease: 'linear', fov: 34, fovTo: 40, hidePlayer: true, follow: { who: 'berk', mode: 'both' },
    actors: chase(-50),
    lines: [shout(0.15, 'berk-07.mp3', 0.75), shout(1.25, 'berk-08.mp3', 0.85), shout(2.5, 'berk-09.mp3', 0.95), shout(3.9, 'berk-10.mp3', 1)],
  },
  // round three: flat out, the wheels
  {
    id: 'round-3-wheels', anchor: 'church', from: [0.2, 0.3, -2.5], to: [0.9, 0.3, -2.0], look: [0.6, 0.75, 0], seconds: 2.7, ease: 'linear', fov: 54, fovTo: 62, hidePlayer: true, follow: { who: 'berk', mode: 'both' },
    actors: chase(-78),
    lines: [shout(0.05, 'berk-15.mp3', 0.9), shout(1.05, 'berk-16.mp3', 1, 'VAGINE!!!', 1.6)],
  },
  {
    id: 'round-3-side', anchor: 'church', from: [-1.6, 1.3, -3.4], to: [0.6, 1.2, -2.7], look: [0.2, 1.15, 0], seconds: 2.9, ease: 'linear', fov: 48, fovTo: 40, hidePlayer: true, follow: { who: 'berk', mode: 'both' },
    actors: chase(-98),
    lines: [shout(0.15, 'berk-17.mp3', 1, 'MOTHERFUCKING... VAGINE!', 2.7)],
  },
  // over Los's shoulder: he shrinks down the avenue
  {
    id: 'vanish', anchor: 'church', from: [2.0, 1.8, 0.75], look: [-40, 1.0, -0.85], seconds: 3.1, fov: 28, hidePlayer: true, follow: { who: 'los', mode: 'both' },
    actors: chase(-58),
    lines: [shout(0.15, 'berk-18.mp3', 0.8, 'VAGIIINE!', 2.7)],
  },
  // Los gives up
  {
    id: 'collapse', anchor: 'church', from: [-3.0, 1.25, -1.3], to: [-2.1, 1.15, -0.9], look: [-0.1, 1.2, 0], seconds: 4.4, fov: 42, hidePlayer: true, follow: { who: 'los', mode: 'both' },
    actors: chase(-50, { pose: 'pant', poseAt: 0 }),
    lines: [los(1.5, 'los-04.mp3', 'Bro... wait.', 2.5)],
  },
  {
    id: 'far-off', anchor: 'church', from: [3.4, 1.75, -0.9], look: [-60, 0.9, 0.9], seconds: 4.0, fov: 24, fovTo: 18, hidePlayer: true, follow: { who: 'los', mode: 'both' },
    actors: chase(-80, { pose: 'pant', poseAt: 0 }),
    lines: [shout(0.35, 'berk-11.mp3', 0.5), { at: 1.75, who: 'Berserker', line: 'I need to go to drop off service!', audio: 'berk-12.mp3', gain: 0.55, hold: 2.0 }],
  },
];

const base = (id: string): Shot => DROP_SCENE.shots.find((s) => s.id === id)!;
/** a base shot with its shouts written in capitals */
const loud = (id: string): Shot => ({ ...base(id), lines: base(id).lines?.map((l) => (/vagine/i.test(l.line) ? { ...l, line: SHOUTED } : l)) });

export const dropSceneA = (): Scene => ({
  ...DROP_SCENE,
  id: DROP_SCENE_A_ID,
  shots: [...['church-wide', 'pass', 'walks-up', 'ask', ].map(loud), onLos(loud('sure')), onHisFace(loud('vagine')), ...CHASE, intoTheArcade(loud('arcade')), ...['black', 'el', 'pedro'].map(loud)],
});

/** the one shout before the bolt: the lens stays on his face wherever he stopped */
function onHisFace(s: Shot): Shot {
  return { ...s, from: [-1.35, 1.66, 0.35], to: undefined, look: [0, 1.52, 0], fov: 36, follow: { who: 'berk', mode: 'both' } };
}

/** the door: brisker than the base scene's, so the cart is through it before the black */
function intoTheArcade(s: Shot): Shot {
  return { ...s, actors: s.actors?.map((a) => (a.who === 'berk' ? { ...a, path: [[2.7, -0.7, 2.6], [1.5, 0, 2.2], [-1.4, 0, 2.0]] } : a)) };
}

/** his answer, on his own face (the base camera ends up behind Berk here) */
function onLos(s: Shot): Shot {
  return { ...s, from: [1.15, 1.72, 0.6], to: undefined, look: [0, 1.7, 0], fov: 38, follow: { who: 'los', mode: 'both' } };
}

/**
 * The base stage with Los sagging over his knees. The model faces -z, so a forward lean is a negative turn about x; and on the
 * realistic body the head does not go with the chest, so the lean stays small (the base pose's 0.92 pulls his neck out).
 */
function chaseStage(f: Friends): Stage {
  const st = new DropStage(f), actor = st.actor.bind(st), step = st.step.bind(st), end = st.end.bind(st);
  let bent = false, since = -1, now = 0;
  st.actor = (who, at, heading) => {
    const got = actor(who, at, heading);
    if (got && who === 'los') {
      const p = got as unknown as { body: { pos: { x: number; z: number }; vel: { x: number; z: number }; heading: number }; afterPose: ((m: HumanModel) => void) | null };
      p.afterPose = (m) => {
        if (!bent || Math.hypot(p.body.vel.x, p.body.vel.z) > 0.3) { since = -1; return; }
        if (since < 0) since = now;
        const k = pantAt(now - since), q = p.body.pos;
        karate(m, holdHand, q, groundAt(q.x, q.z), p.body.heading, { ...PANT, hands: [[-0.17, 0.78, -0.24], [0.17, 0.78, -0.24]], knees: [-0.65, -0.65], legs: [0.4, 0.4], lean: -0.2 - k.breath, drop: 0.13 }, k.weight);
      };
    }
    return got;
  };
  st.pose = (who, pose) => { if (who === 'los') bent = pose === 'pant'; };
  st.step = (dt) => { now += dt; step(dt); };
  st.end = () => { bent = false; since = -1; end(); };
  return st;
}

/** Puts version A in the game's list, with these friends as its actors. Returns what takes it out again. */
export function installDropSceneA(f: Friends): () => void {
  addScene({ ...dropSceneA(), stage: chaseStage(f) });
  return () => removeScene(DROP_SCENE_A_ID);
}
