/**
 * CUTDROP: the cutscene "Drop Off" (docs/swarm/tasks/CUTDROP.md), the owner's own script of 31 Dec, word for word: his friend walks
 * past him with the cart in front of the church, asks for a hand, and bolts with the cart, shouting; Los gives chase and gives up;
 * the cart goes into the arcade; later it is under the elevated line; Pedro watches and shakes his head. It is their own running gag:
 * nothing in it explains the shout or makes a joke of either man.
 * The scene is data (`DROP_SCENE`) for the game's cutscene player; this file also gives that player its two actors and the cart
 * (`DropStage`). Loaded only with friends.ts, so a build without the friends has nothing of it. Real map only.
 */
import type { Pedestrian } from '@/entities/Pedestrian';
import type { HumanModel } from '@/entities/models/humanModel';
import { addScene, removeScene } from '@/game/cutscene/extra';
import type { Anchor, Line, Scene, Shot, Stage, StageActor, Track } from '@/game/cutscene/types';
import { groundAt } from '@/world/Ground';
import { TOW } from './friendsCart';
import { SHOUT } from './friendsDropOff';
import { holdHand, type Friends } from './friends';
import { karate, type Move } from './friendsMoves';

export const DROP_SCENE_ID = 'dropoff';

// ---------------------------------------------------------------- the stage: two men and a cart

/** bent over, hands on his knees, getting his breath back: hand-keyed, in his own frame (x right, y up, z behind; he faces -z) */
export const PANT: Move = { hands: [[-0.17, 0.6, -0.3], [0.17, 0.6, -0.3]], legs: [0.34, 0.34], knees: [-0.5, -0.5], twist: 0, lean: 0.92, drop: 0.07 };
/** how far he is into the pose `t` seconds after he stops, and how his back rises and falls as he pants (radians) */
export const pantAt = (t: number): { weight: number; breath: number } => {
  const k = Math.max(0, Math.min(1, t / 0.7));
  return { weight: k * k * (3 - 2 * k), breath: Math.sin(t * Math.PI * 2 * 1.6) * 0.05 };
};

const WHO = { berk: 'berserker', los: 'los' } as const;
type Who = keyof typeof WHO;

export class DropStage implements Stage {
  private readonly poses = new Map<string, { name: string; t0: number }>();
  private readonly peds = new Map<string, Pedestrian>();
  private readonly last = { x: 0, z: 0, set: false };
  private stood = -1;
  private clock = 0;
  constructor(private readonly f: Friends) {}

  ready(): boolean { return this.f.stageReady(); }

  actor(who: string, at: { x: number; z: number }, heading: number): StageActor | null {
    const key = WHO[who as Who];
    if (!key) return null;
    const p = this.f.stageTake(key, at, heading, key === 'berserker');
    if (!p) return null;
    this.peds.set(who, p);
    if (key === 'los') p.afterPose = (m) => this.losPose(p, m);
    else { this.last.x = at.x; this.last.z = at.z; this.last.set = true; }
    return p as unknown as StageActor;
  }

  pose(who: string, pose: string | null): void {
    if (!pose) this.poses.delete(who);
    else if (this.poses.get(who)?.name !== pose) this.poses.set(who, { name: pose, t0: this.clock });
  }

  step(dt: number): void {
    this.clock += dt;
    const p = this.peds.get('berk'), c = this.f.cart;
    if (p && c && this.last.set) {
      // a cut put him somewhere else: the cart is behind him there, not dragged across the map
      const b = p.body;
      if (Math.hypot(b.pos.x - this.last.x, b.pos.z - this.last.z) > 2.5) {
        const hx = Math.sin(b.heading), hz = -Math.cos(b.heading);
        c.axle.x = b.pos.x - hx * (TOW + 0.4); c.axle.z = b.pos.z - hz * (TOW + 0.4);
      }
      this.last.x = b.pos.x; this.last.z = b.pos.z;
    }
    this.f.stageTow();
  }

  end(): void { this.stood = -1; this.poses.clear(); this.peds.clear(); this.last.set = false; this.f.stageEnd(); }

  private losPose(p: Pedestrian, m: HumanModel): void {
    const pose = this.poses.get('los');
    if (pose?.name !== 'pant' || Math.hypot(p.body.vel.x, p.body.vel.z) > 0.3) { this.stood = -1; return; }
    if (this.stood < 0) this.stood = this.clock; // he bends over from the moment he stops, not from when the shot asked
    const k = pantAt(this.clock - this.stood), at = p.body.pos;
    karate(m, holdHand, at, groundAt(at.x, at.z), p.body.heading, { ...PANT, lean: PANT.lean + k.breath }, k.weight);
    m.head.rotation.x += 0.25 * k.weight;
  }
}

// ---------------------------------------------------------------- the scene

const F = 'Los Fiesta', B = 'Berserker';
/**
 * Anchors, in the world (real map). For all of them `out` is east and `south` is south.
 *   church: the kerb line before the middle of St. Osric's front on Gates Avenue (the pavement runs from south 0 to the fence at 3.6;
 *           the block's long clear pavement is to the WEST, so he comes from the west and bolts back that way)
 *   arcade: Lost Quarter's door on west Throop (the door faces east)
 *   el:     under the elevated line
 *   pedro:  Pedro's own street, by his door
 */
export const DROP_ANCHORS: Record<'church' | 'arcade' | 'el' | 'pedro', Anchor> = {
  church: { x: -515, z: 500, outX: 1 },
  arcade: { x: -10.7, z: 138.2, outX: 1 },
  el: { x: 467.7, z: -727.4, outX: 1 },
  pedro: { x: -8.36, z: -97.05, outX: 1 },
};
/** under the elevated line the street runs on a slant: a point `along` metres down the south-west pavement from the anchor's pillar, `side` metres in from the kerb */
const EL_DIR = [0.72, 0.69] as const;
export const elAt = (along: number, side: number): [number, number] => [EL_DIR[0] * along - EL_DIR[1] * side, EL_DIR[1] * along + EL_DIR[0] * side];
const elUp = (along: number, side: number, up: number): [number, number, number] => { const p = elAt(along, side); return [p[0], up, p[1]]; };

/** the two lines along the church's pavement: his with the cart, nearer the kerb, and where Los stands, nearer the fence */
const BZ = 1.0, LZ = 2.6;
const shout = (at: number, audio: string, gain = 1, line: string = SHOUT.text): Line => ({ at, line, who: B, audio, gain, hold: 1.1, react: { who: 'berk', kind: 'shout' } });
/** the player is in none of the first shots, but the street is built round him: he stands, undrawn, near what is filmed */
const hidden = (out: number): Track => ({ who: 'player', at: [out, 2.2] });
const berk = (t: Partial<Track> = {}): Track => ({ who: 'berk', cast: 'stage', ...t });
const los = (t: Partial<Track> = {}): Track => ({ who: 'los', cast: 'stage', ...t });

const SHOTS: Shot[] = [
  // 1. he walks past with the cart, in front of the church
  {
    id: 'church-wide', anchor: 'church', from: [7.5, 1.75, -11.5], to: [5.5, 1.7, -10.8], look: [-4, 4.4, 4], seconds: 6, ease: 'linear', fov: 60, fadeIn: 0.9, hidePlayer: true,
    actors: [hidden(-4),
      berk({ at: [-13.5, BZ], path: [[1.6, BZ, 1.3], [2.5, BZ + 0.5, 0.8], [1.9, BZ + 1.2, 0.8], [-0.4, LZ - 0.5, 1.0]], faceWho: 'los' }),
      los({ at: [-2, LZ], face: [-2, -6] })],
  },
  {
    id: 'pass', anchor: 'church', from: [3.4, 1.5, -1.6], to: [3.0, 1.5, -1.2], look: [-2, 1.2, 2], seconds: 5.2, fov: 40, hidePlayer: true, follow: { who: 'berk', mode: 'look' },
    actors: [hidden(-2), berk(), los({ faceWho: 'berk' })],
  },
  {
    id: 'walks-up', anchor: 'church', from: [-3.3, 1.68, LZ + 0.75], look: [0, 1.25, 0], seconds: 4.4, fov: 34, hidePlayer: true, follow: { who: 'berk', mode: 'look' },
    actors: [hidden(-2), berk(), los({ faceWho: 'berk' })],
  },
  // 2. the talk
  {
    id: 'ask', anchor: 'church', from: [-2.85, 1.7, LZ + 0.7], to: [-2.75, 1.7, LZ + 0.65], look: [-0.4, 1.5, LZ - 0.5], seconds: 3.9, fov: 30, hidePlayer: true,
    actors: [hidden(-2), berk(), los({ faceWho: 'berk' })],
    lines: [
      { at: 0.35, who: B, line: 'Hey man help me pull this cart?', audio: 'berk-01.mp3', hold: 1.7, react: { who: 'berk', kind: 'point' } },
      { at: 2.15, who: B, line: 'Then I need to take stuff upstairs.', audio: 'berk-02.mp3', hold: 1.65 },
    ],
  },
  {
    id: 'sure', anchor: 'church', from: [0.5, 1.68, LZ - 1.15], look: [-2, 1.52, LZ], seconds: 2.3, fov: 30, hidePlayer: true,
    actors: [hidden(-2), berk(), los({ faceWho: 'berk' })],
    lines: [{ at: 0.3, who: F, line: 'Sure bro lets do it', audio: 'los-01.mp3', hold: 1.8, react: { who: 'los', kind: 'nod' } }],
  },
  {
    id: 'vagine', anchor: 'church', from: [-1.9, 1.62, LZ - 0.25], look: [-0.4, 1.56, LZ - 0.5], seconds: 1.3, fov: 26, hidePlayer: true,
    actors: [hidden(-2), berk(), los({ faceWho: 'berk' })],
    lines: [shout(0.3, 'berk-03.mp3', 1, 'Vagine!')],
  },
  // 3. he runs off the other way with the cart
  {
    id: 'bolt', anchor: 'church', from: [1.5, 0.32, -1.5], to: [1.9, 0.34, -1.25], look: [1.0, 0.42, 0.1], seconds: 3.3, ease: 'linear', fov: 44, hidePlayer: true, follow: { who: 'berk', mode: 'both' },
    actors: [hidden(-12),
      berk({ path: [[-2.2, BZ - 0.1, 2.6], [-7, BZ, 3.8], [-26, BZ, 4.3], [-52, BZ, 4.8], [-84, BZ, 5.4], [-112, BZ, 5.4], [-142, BZ, 5.4]] }),
      los({ wait: 1.5, path: [[-6, LZ - 0.6, 2.6], [-24, BZ + 0.9, 3.5], [-41, BZ + 0.9, 3.3]]})],
    lines: [{ at: 1.5, who: F, line: 'Bro! wait', audio: 'los-02.mp3', hold: 1.4 }],
  },
  {
    id: 'avenue-1', anchor: 'church', from: [8, 1.55, BZ + 0.7], look: [-60, 1.1, BZ + 0.4], seconds: 3.5, fov: 15, fovTo: 13, hidePlayer: true,
    actors: [hidden(-26), berk(), los()],
    lines: [shout(0.3, 'berk-04.mp3', 0.7, 'Vagine'), shout(1.2, 'berk-05.mp3', 0.85, 'Vagine'), shout(2.2, 'berk-06.mp3', 1, 'Vagine!')],
  },
  {
    id: 'wait', anchor: 'church', from: [-3.6, 1.5, -0.3], look: [0, 1.4, 0], seconds: 1.6, fov: 38, hidePlayer: true, follow: { who: 'los', mode: 'both' },
    actors: [hidden(-34), berk(), los()],
    lines: [{ at: 0.45, who: F, line: 'wait.', audio: 'los-03.mp3', hold: 1.2 }],
  },
  {
    id: 'faster', anchor: 'church', from: [-5.2, 0.95, -1.2], to: [-4.6, 1.0, -0.9], look: [0.6, 1.15, 0.2], seconds: 5.3, ease: 'linear', fov: 40, hidePlayer: true, follow: { who: 'berk', mode: 'both' },
    actors: [hidden(-60), berk(), los()],
    lines: [shout(0.3, 'berk-07.mp3', 0.75), shout(1.4, 'berk-08.mp3', 0.85), shout(2.6, 'berk-09.mp3', 0.95), shout(3.9, 'berk-10.mp3', 1)],
  },
  // 4. Los gives up
  {
    id: 'collapse', anchor: 'church', from: [-2.9, 1.25, -2.1], to: [-2.6, 1.2, -1.9], look: [0, 0.95, 0], seconds: 5.2, fov: 40, hidePlayer: true, follow: { who: 'los', mode: 'look' },
    actors: [hidden(-58), berk(), los({ pose: 'pant', poseAt: 0 })],
    lines: [
      { at: 2.3, who: F, line: 'bro, wait.', audio: 'los-04.mp3', hold: 2.5 },
    ],
  },
  {
    id: 'far-off', anchor: 'church', from: [4.5, 1.5, 1.9], look: [-60, 1.0, -1.4], seconds: 4.0, fov: 13, fovTo: 11.5, hidePlayer: true, follow: { who: 'los', mode: 'both' },
    actors: [hidden(-80), berk(), los({ pose: 'pant', poseAt: 0 })],
    lines: [shout(0.35, 'berk-11.mp3', 0.5, 'Vagine!'), { at: 1.75, who: B, line: 'I need to go to drop off service!', audio: 'berk-12.mp3', gain: 0.55, hold: 2.0 }],
  },
  // 5. the arcade door; black; the elevated line; Pedro
  {
    id: 'arcade', anchor: 'arcade', from: [6.6, 1.5, 4.4], to: [6.0, 1.5, 4.0], look: [0.6, 1.3, -0.6], seconds: 4.4, fov: 42, fadeOut: 0.9, hidePlayer: true,
    actors: [{ who: 'player', at: [5, 6] }, berk({ at: [2.7, -6.6], path: [[2.7, -0.7, 1.25], [1.5, 0, 1.1], [-1.4, 0, 1.0]] })],
  },
  { id: 'black', anchor: 'arcade', from: [6, 1.5, 3], look: [0, 1.2, 0], seconds: 1.2, black: true, hidePlayer: true, actors: [{ who: 'player' }, berk()] },
  {
    id: 'el', anchor: 'el', from: elUp(23, 4.6, 1.0), to: elUp(22.4, 4.3, 1.05), look: elUp(9, -1.5, 3.4), seconds: 5.2, fov: 50, fadeIn: 0.9, hidePlayer: true,
    actors: [{ who: 'player', at: elAt(16, 9) }, berk({ at: elAt(7.5, 2.6), path: [[...elAt(40, 2.6), 1.2]] })],
    lines: [shout(1.5, 'berk-13.mp3', 1, 'Vagine,'), shout(2.7, 'berk-14.mp3', 1, 'Vagine!!')],
  },
  {
    id: 'pedro', anchor: 'pedro', from: [4.3, 1.6, 1.7], to: [4.0, 1.6, 1.6], look: [0.9, 1.52, 0.6], seconds: 3.8, fov: 30,
    actors: [{ who: 'player', at: [0.9, 0.6], face: [8, 3], pose: 'shake', poseAt: 1.4 }],
  },
];

export const DROP_SCENE: Scene = { id: DROP_SCENE_ID, map: 'real', anchors: DROP_ANCHORS, voice: 'voice/scenes/dropoff', shots: SHOTS };

/** Puts the scene in the game's list, with these friends as its actors. Returns what takes it out again. */
export function installDropScene(f: Friends, places?: Partial<typeof DROP_ANCHORS>): () => void {
  addScene({ ...DROP_SCENE, anchors: { ...DROP_ANCHORS, ...places }, stage: new DropStage(f) });
  return () => removeScene(DROP_SCENE_ID);
}
