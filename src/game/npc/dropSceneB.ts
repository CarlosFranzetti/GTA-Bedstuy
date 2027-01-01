/**
 * CUTB: "Drop Off", version B, "deadpan" (docs/swarm/tasks/CUTB.md): the owner's script with few cuts and long held shots. One locked
 * long lens down the pavement, which is returned to again and again: Los stays small in front, Berk and the cart get smaller and
 * faster and the shouts keep coming. The stage, the anchors and the arcade, black and elevated shots are the base scene's.
 */
import { addScene, removeScene } from '@/game/cutscene/extra';
import type { Line, Scene, Shot, StageActor, Track } from '@/game/cutscene/types';
import { Quaternion } from 'three';
import type { Pedestrian } from '@/entities/Pedestrian';
import type { HumanModel } from '@/entities/models/humanModel';
import { groundAt } from '@/world/Ground';
import { holdHand, type Friends } from './friends';
import { karate } from './friendsMoves';
import { DROP_ANCHORS, DROP_SCENE, DropStage, PANT, pantAt } from './friendsScene';

export const DROP_B_ID = 'dropoff-b';

const F = 'Los Fiesta', B = 'Berserker';
/** as the base scene: Berk's line along the church's pavement with the cart, and where Los stands, nearer the fence */
const BZ = 1.0, LZ = 2.6;
/** where Los is left standing when the cart is gone */
const STOP: readonly [number, number] = [-3.6, 2.4];

const shout = (at: number, audio: string, gain = 1, line = 'VAGINE!', hold = 1.0): Line => ({ at, line, who: B, audio, gain, hold, react: { who: 'berk', kind: 'shout' } });
const los = (t: Partial<Track> = {}): Track => ({ who: 'los', cast: 'stage', ...t });
const berk = (t: Partial<Track> = {}): Track => ({ who: 'berk', cast: 'stage', ...t });
const hidden = (out: number): Track => ({ who: 'player', at: [out, 2.2] });
/** Los where he stopped, looking after the cart */
const losStays = (pose?: string): Track => los({ at: STOP, face: [-90, BZ], ...(pose ? { pose, poseAt: 0 } : {}) });
/** THE shot: the same lens in the same place every time; nothing in it moves but what runs */
const AVENUE = { anchor: 'church', from: [12.5, 1.55, 0.7], look: [-40, 1.0, 1.35], fov: 15, hidePlayer: true } as const;
const before = new Quaternion(), turn = new Quaternion();
/**
 * The base stage's pant leans him BACK (a positive turn of the torso here) and leaves the head where it stood, so the neck stretches.
 * Here he bends FORWARD and the head goes with the chest.
 */
/** made on first use: this file and friendsScene import each other, so DropStage may not exist yet when this file loads */
const stageB = () => class DropStageB extends DropStage {
  private bent = false;
  private since = -1;
  private now = 0;
  override pose(who: string, pose: string | null): void { if (who === 'los') this.bent = pose === 'pant'; }
  override step(dt: number): void { this.now += dt; super.step(dt); }
  override actor(who: string, at: { x: number; z: number }, heading: number): StageActor | null {
    const a = super.actor(who, at, heading);
    if (a && who === 'los') { const p = a as unknown as Pedestrian; p.afterPose = (m) => this.bend(p, m); }
    return a;
  }
  override end(): void { this.bent = false; this.since = -1; super.end(); }
  private bend(p: Pedestrian, m: HumanModel): void {
    if (!this.bent || Math.hypot(p.body.vel.x, p.body.vel.z) > 0.3) { this.since = -1; return; }
    if (this.since < 0) this.since = this.now;
    const k = pantAt(this.now - this.since), at = p.body.pos;
    before.copy(m.torso.quaternion);
    karate(m, holdHand, at, groundAt(at.x, at.z), p.body.heading, { ...PANT, lean: -0.75 - k.breath }, k.weight);
    turn.copy(m.torso.quaternion).multiply(before.invert());
    m.head.position.sub(m.torso.position).applyQuaternion(turn).add(m.torso.position);
    m.head.rotation.x -= 0.2 * k.weight;
  }
};

const base = (id: string): Shot => DROP_SCENE.shots.find((s) => s.id === id)!;

const shots = (): Shot[] => [
  // 1. one still wide: he walks past with the cart, thinks of something, and comes back
  {
    id: 'church', anchor: 'church', from: [3.2, 1.75, -8.6], look: [-2.4, 2.5, 3], seconds: 10, fov: 52, fadeIn: 0.9, hidePlayer: true,
    actors: [hidden(-4),
      berk({ at: [-9, BZ], path: [[1.0, BZ, 1.4], [1.7, BZ + 0.7, 0.8], [-0.4, LZ - 0.5, 1.1]], faceWho: 'los' }),
      los({ at: [-2, LZ], face: [-2, -6] })],
  },
  // 2. the talk, without a cut; a pause; the first one
  {
    id: 'talk', anchor: 'church', from: [-1.2, 1.55, -1.9], look: [-1.2, 1.3, 2.3], seconds: 7.8, fov: 33, hidePlayer: true,
    actors: [hidden(-2), berk(), los({ faceWho: 'berk' })],
    lines: [
      { at: 0.35, who: B, line: 'Hey man help me pull this cart?', audio: 'berk-01.mp3', hold: 1.7, react: { who: 'berk', kind: 'point' } },
      { at: 2.1, who: B, line: 'Then I need to take stuff upstairs.', audio: 'berk-02.mp3', hold: 1.6 },
      { at: 4.0, who: F, line: 'Sure bro lets do it', audio: 'los-01.mp3', hold: 1.8, react: { who: 'los', kind: 'nod' } },
      shout(6.8, 'berk-03.mp3'),
    ],
  },
  // 3. round one: off he goes, the other way
  {
    ...AVENUE, id: 'go', seconds: 8.6,
    actors: [hidden(-22),
      berk({ path: [[-2.2, BZ - 0.1, 2.6], [-7, BZ, 3.4], [-70, BZ, 3.8]] }),
      los({ wait: 1.2, path: [[STOP[0], STOP[1], 2.4]], face: [-90, BZ] })],
    lines: [
      { at: 1.3, who: F, line: 'Bro! wait', audio: 'los-02.mp3', hold: 1.2 },
      shout(2.8, 'berk-04.mp3', 0.8), shout(4.2, 'berk-05.mp3', 0.9), shout(5.6, 'berk-06.mp3', 1),
    ],
  },
  {
    id: 'los-looks', anchor: 'church', from: [-6.0, 1.66, 1.1], look: [STOP[0], 1.58, STOP[1]], seconds: 2.8, fov: 28, hidePlayer: true,
    actors: [hidden(-30), berk(), losStays()],
    lines: [{ at: 0.8, who: F, line: 'wait.', audio: 'los-03.mp3', hold: 1.4 }],
  },
  // round two: further, faster
  {
    ...AVENUE, id: 'smaller', seconds: 5.8,
    actors: [hidden(-34), berk({ at: [-36, BZ], path: [[-90, BZ, 5.4]] }), losStays()],
    lines: [shout(0.25, 'berk-07.mp3', 0.75), shout(1.5, 'berk-08.mp3', 0.85), shout(2.8, 'berk-09.mp3', 0.92), shout(4.2, 'berk-10.mp3', 1)],
  },
  // 4. a long, still hold: he is done
  {
    id: 'bent', anchor: 'church', from: [-6.6, 1.25, 0.3], look: [STOP[0], 0.95, STOP[1]], seconds: 8, fov: 33, hidePlayer: true,
    actors: [hidden(-40), berk(), losStays('pant')],
    lines: [
      { at: 2.6, who: F, line: 'bro, wait.', audio: 'los-04.mp3', hold: 2.6 },
      shout(6.6, 'berk-15.mp3', 0.45),
    ],
  },
  // round three: a speck, at a sprint
  {
    ...AVENUE, id: 'speck', seconds: 9.6,
    actors: [hidden(-42), berk({ at: [-58, BZ], path: [[-145, BZ, 7.2]] }), losStays('pant')],
    lines: [
      shout(0.4, 'berk-16.mp3', 0.95, 'VAGINE!!!', 1.8),
      shout(2.4, 'berk-17.mp3', 1, 'MOTHERFUCKING... VAGINE!', 3.0),
      shout(6.4, 'berk-18.mp3', 0.4, 'VAGIIINE!', 2.7),
    ],
  },
  {
    ...AVENUE, id: 'service', seconds: 4.8,
    actors: [hidden(-42), berk(), losStays('pant')],
    lines: [shout(0.3, 'berk-11.mp3', 0.35), { at: 1.9, who: B, line: 'I need to go to drop off service!', audio: 'berk-12.mp3', gain: 0.45, hold: 2.4 }],
  },
  // 5. the arcade door; black; the elevated line; Pedro, held too long
  // he starts nearer the door than in the base scene, so the cart is inside before the fade
  { ...base('arcade'), actors: [{ who: 'player', at: [5, 6] }, berk({ at: [2.6, -2.4], path: [[1.9, -0.4, 1.4], [0.4, 0, 1.3], [-1.6, 0, 1.2]] })] },
  base('black'),
  { ...base('el'), lines: [shout(1.4, 'berk-13.mp3'), shout(2.8, 'berk-14.mp3', 1, 'VAGINE!!')] },
  { ...base('pedro'), seconds: 6.2 },
];

/** built on first use, for the same reason as the stage */
export const dropSceneB = (): Scene => ({ id: DROP_B_ID, map: 'real', anchors: DROP_ANCHORS, voice: DROP_SCENE.voice, shots: shots() });

export function installDropSceneB(f: Friends): () => void {
  addScene({ ...dropSceneB(), stage: new (stageB())(f) });
  return () => removeScene(DROP_B_ID);
}
