/**
 * CLUB4: more life at Aftersloth. Two at the tall tables, two at the bar, two talking by the door wall; drunk ones seen only by
 * how they move (one sways, one leans on the wall with his head down, one asleep on a sofa, and one of the dancers off the
 * beat); and two adults, dressed, kissing on the south sofa (with "Intimate scenes" off they sit apart and talk). Nothing more
 * than a kiss. Nobody here is a target: they are room figures, not street people. They come one a frame after the player does.
 */
import * as THREE from 'three';
import type { HumanModel } from '@/entities/models/humanModel';
import { sitPose } from '@/entities/models/sitPose';
import { intimateOn } from '@/ui/story/storySettings';
import { textureTier } from '@/textures/texTier';
import type { Beat } from './rooms';

export type Role = 'kissWest' | 'kissEast' | 'sleep' | 'lean' | 'sway' | 'table' | 'bar' | 'talk';
export interface Place { role: Role; x: number; z: number; heading: number; seat?: number; cup?: boolean }

const N = 0, E = Math.PI / 2, W = -Math.PI / 2;
/** the couple's sofa (the south one, facing north) and how far each sits from its middle: kissing, or only talking */
export const COUPLE = { x: -5.2, z: 6.42, close: 0.26, apart: 0.52 } as const;
/** in the order they arrive; room coordinates */
export const EXTRAS: readonly Place[] = [
  { role: 'kissWest', x: COUPLE.x - COUPLE.close, z: COUPLE.z, heading: N, seat: 0.45 },
  { role: 'kissEast', x: COUPLE.x + COUPLE.close, z: COUPLE.z, heading: N, seat: 0.45 },
  { role: 'sleep', x: -8.14, z: 0.05, heading: E, seat: 0.45 },
  { role: 'lean', x: 8.4, z: -4.05, heading: Math.PI },
  { role: 'sway', x: 2.5, z: 3.0, heading: -0.7, cup: true },
  { role: 'table', x: 5.0, z: -1.62, heading: N, cup: true },
  { role: 'table', x: -3.3, z: 4.7, heading: E, cup: true },
  { role: 'bar', x: 7.05, z: 0.05, heading: E + 0.3, cup: true },
  { role: 'bar', x: 7.02, z: 2.75, heading: E - 0.4, cup: true },
  { role: 'talk', x: 2.3, z: 6.2, heading: E },
  { role: 'talk', x: 3.12, z: 6.25, heading: W },
];
/** what the drunk ones say when walked into */
export const DRUNK_LINES: readonly string[] = [
  'Careful. I am very full of one drink.',
  'You are my best friend. What is your name?',
  'The floor moved first. I saw it.',
  'I love this song. Is there a song?',
  'If you see my coat, tell it I said hi.',
  'I am not drunk. I am on the slow setting.',
  'I lost a shoe. No, wait. It is on me.',
  'You smell like outside. That is nice.',
  'Water is just soup that gave up.',
  'Five more minutes. Then five more minutes.',
  'We should start a band. Never tomorrow.',
  'Shh. The wall is telling me something.',
];
export const COUPLE_LINE = 'Do you mind?';

export interface ClubLifeDeps {
  group: THREE.Group;
  /** the person for extra place `k`, or null while their body is on its way */
  make(k: number): HumanModel | null;
  say?: (text: string) => void;
}

export interface ClubLife {
  /** puts at most one more person in; true when it did */
  arrive(): boolean;
  /** `player` in room coordinates, or null */
  update(t: number, beat: Beat, player: { x: number; z: number } | null): void;
  /** on top of the dance, for the one dancer who has had too much; `base` is where his place on the floor is */
  stumble(m: HumanModel, t: number, base: { x: number; z: number }): void;
  empty(): void;
  /** who is in, by place index */
  readonly people: ReadonlyArray<HumanModel | undefined>;
}

const CUP = new THREE.CylinderGeometry(0.035, 0.028, 0.11, 8);
const V = new THREE.Vector3(), M = new THREE.Matrix4(), GONE = new THREE.Matrix4().makeScale(0, 0, 0);

export function createClubLife(deps: ClubLifeDeps): ClubLife {
  const g = deps.group;
  const people: Array<HumanModel | undefined> = EXTRAS.map(() => undefined);
  const drops: number[] = EXTRAS.map(() => 0);
  const holders = EXTRAS.map((p, i) => (p.cup ? i : -1)).filter((i) => i >= 0);
  const cups = new THREE.InstancedMesh(CUP, new THREE.MeshBasicMaterial({ color: '#b98a3c', fog: false }), holders.length);
  cups.name = 'cups'; cups.frustumCulled = false;
  holders.forEach((_, n) => cups.setMatrixAt(n, GONE));
  g.add(cups);
  /** the drunk dancer, where he is now (for walking into) */
  let reeling: { x: number; z: number } | null = null;
  const near = new Set<string>();
  let line = 0, quietUntil = 0, close = true;

  const put = (i: number, m: HumanModel): void => {
    const p = EXTRAS[i];
    m.group.position.set(p.x, 0, p.z); m.group.rotation.y = -p.heading;
    people[i] = m;
    if (p.seat) drops[i] = sitPose(m, p.seat); // left to be culled: a sitter is inside a standing body's bounds
    // the far skin from a few metres: these stand about the walls and there are many of them
    const lod = m.group.getObjectByName('pedLod') as THREE.LOD | undefined;
    if (lod?.levels[2]) lod.levels[2].distance = 5;
    g.add(m.group);
  };

  const splayOf = (m: HumanModel): number => ((m.group.userData.splay as number | undefined) ?? 0.03) - ((m.group.userData.armRest as number | undefined) ?? 0);
  const arms = (m: HumanModel, x0: number, e0: number, x1: number, e1: number, out = 0.08): void => {
    const s = splayOf(m);
    m.arms[0].rotation.x = x0; m.elbows[0].rotation.x = e0; m.arms[0].rotation.z = -(s + out);
    m.arms[1].rotation.x = x1; m.elbows[1].rotation.x = e1; m.arms[1].rotation.z = s + out;
  };

  const pose = (m: HumanModel, i: number, t: number): void => {
    const p = EXTRAS[i], seed = i * 1.9, breath = Math.sin(t * 1.5 + seed) * 0.005;
    switch (p.role) {
      case 'kissWest': case 'kissEast': {
        const side = p.role === 'kissWest' ? 1 : -1; // +1: the other one is on this one's +x side
        const off = close ? COUPLE.close : COUPLE.apart;
        m.group.position.x = COUPLE.x - side * off;
        m.rig.position.y = drops[i] + breath * 0.6;
        const sway = Math.sin(t * 0.7) * 0.025;
        if (close) {
          // the whole of him tips toward the other (the head's pivot does not ride the chest, so the rig does it)
          m.rig.rotation.z = -side * 0.11 + sway * 0.3;
          m.torso.rotation.set(0.04, -side * 0.34, 0);
          m.head.rotation.set(side * 0.06 + Math.sin(t * 1.1) * 0.03, -side * 0.95, -side * 0.2 - sway);
          // the west one's arm goes round behind the other's shoulders; the other's hand rests on his knee
          if (side > 0) { m.arms[1].rotation.set(-0.05, 0, 1.75); m.elbows[1].rotation.x = 1.7 + sway; m.arms[0].rotation.set(0.45, 0, -0.1); m.elbows[0].rotation.x = 0.8; }
          else { m.arms[0].rotation.set(0.6, 0, -0.45 - sway); m.elbows[0].rotation.x = 0.55; m.arms[1].rotation.set(0.3, 0, 0.1); m.elbows[1].rotation.x = 0.9; }
        } else {
          m.rig.rotation.z = 0;
          m.torso.rotation.set(0.04, -side * 0.18, 0);
          m.head.rotation.set(Math.sin(t * 2.1 + seed) * 0.07, -side * 0.6 + Math.sin(t * 0.4 + seed) * 0.12, 0);
          arms(m, 0.3, 0.9, 0.32 + Math.max(0, Math.sin(t * 0.8 + seed)) * 0.25, 0.85 + Math.sin(t * 2.4 + seed) * 0.12, 0.04);
        }
        break;
      }
      case 'sleep':
        m.rig.position.y = drops[i] + Math.sin(t * 0.9) * 0.006;
        // slid over sideways, chin on his chest
        m.rig.rotation.z = 0.24; m.group.position.x = p.x + 0.04;
        m.torso.rotation.set(0.18, 0.1, 0.26 + Math.sin(t * 0.9) * 0.015);
        m.head.rotation.set(-0.6, 0.2, 0.55);
        arms(m, 0.32, 0.5, 0.15, 0.3, 0.16);
        break;
      case 'lean': {
        const nod = Math.max(0, Math.sin(t * 0.33)) ** 6; // nearly up, then down again
        m.rig.rotation.z = 0.2; m.rig.position.y = breath; // a shoulder against the brick
        m.torso.rotation.set(-0.14, 0, 0.06);
        m.head.rotation.set(-0.8 + nod * 0.4 + breath, 0.12, 0.22);
        arms(m, 0.05, 0.12, 0.12, 0.2, 0.05);
        m.knees[1].rotation.x = -0.22; m.legs[1].rotation.x = 0.18;
        break;
      }
      case 'sway': {
        const a = Math.sin(t * 1.05), b = Math.sin(t * 0.71 + 2);
        m.rig.rotation.z = a * 0.1; m.rig.rotation.x = b * 0.07; m.rig.position.y = -Math.abs(a) * 0.02;
        m.torso.rotation.set(-0.06, b * 0.15, -a * 0.05);
        m.head.rotation.set(-0.2 + b * 0.12, a * 0.25, a * 0.18);
        arms(m, 0.1 + b * 0.12, 0.2, 0.35, 1.15, 0.14 + Math.max(0, -a) * 0.2);
        for (let k = 0; k < 2; k++) { m.knees[k].rotation.x = -0.12 - Math.max(0, k ? a : -a) * 0.2; m.legs[k].rotation.x = 0.06; }
        break;
      }
      case 'table': {
        const sip = Math.max(0, Math.sin(t * 0.43 + seed)) ** 8;
        m.rig.position.y = breath;
        m.torso.rotation.set(-0.07, Math.sin(t * 0.3 + seed) * 0.12, 0);
        m.head.rotation.set(sip * 0.18, Math.sin(t * 0.47 + seed * 2) * 0.5, 0);
        arms(m, 0.5, 1.0, 0.35 + sip * 0.55, 1.25 + sip * 0.85);
        break;
      }
      case 'bar': {
        const sip = Math.max(0, Math.sin(t * 0.37 + seed)) ** 8;
        m.rig.position.y = breath;
        m.torso.rotation.set(-0.14, 0, Math.sin(t * 0.25 + seed) * 0.03);
        m.head.rotation.set(-0.05 + sip * 0.2, Math.sin(t * 0.41 + seed) * 0.55, 0);
        arms(m, 0.55, 1.05, 0.45 + sip * 0.5, 1.15 + sip * 0.9, 0.1);
        break;
      }
      case 'talk': {
        // one talks with a hand while the other nods
        const mine = (Math.sin(t * 0.5) > 0) === (p.heading === E);
        m.rig.position.y = breath;
        m.torso.rotation.set(0, Math.sin(t * 0.6 + seed) * 0.08, 0);
        m.head.rotation.set(mine ? Math.sin(t * 2.6) * 0.05 : Math.sin(t * 1.8) * 0.09, Math.sin(t * 0.5 + seed) * 0.15, 0);
        arms(m, 0.08, 0.3, mine ? 0.45 + Math.sin(t * 2.2) * 0.14 : 0.1, mine ? 1.2 + Math.sin(t * 3.1) * 0.25 : 0.35, 0.1);
        break;
      }
    }
  };

  const holdCups = (): void => {
    g.updateWorldMatrix(true, false);
    holders.forEach((i, n) => {
      const m = people[i];
      if (!m) { cups.setMatrixAt(n, GONE); return; }
      const hold = (m.group.userData.hands as { holdR?: THREE.Vector3 } | undefined)?.holdR;
      if (hold) V.copy(hold); else V.set(0, -0.28, 0);
      m.elbows[1].updateWorldMatrix(true, false);
      g.worldToLocal(m.elbows[1].localToWorld(V));
      cups.setMatrixAt(n, M.makeTranslation(V.x, V.y + 0.02, V.z));
    });
    cups.instanceMatrix.needsUpdate = true;
  };

  /** walked into: once on the way in, not again until he has stepped off, and never two lines on top of each other */
  const bump = (key: string, t: number, at: { x: number; z: number }, player: { x: number; z: number }, r: number, text: () => string): void => {
    const d = Math.hypot(at.x - player.x, at.z - player.z);
    if (d > r + 0.35) near.delete(key);
    else if (d < r && !near.has(key) && t >= quietUntil) { near.add(key); quietUntil = t + 3; deps.say?.(text()); }
  };
  const drunk = (): string => `"${DRUNK_LINES[line++ % DRUNK_LINES.length]}"`;

  return {
    people,
    arrive() {
      // the low and phone settings go without the two talking by the door: they would be a fifth over the room's draws
      const tier = textureTier(), few = tier === 'low' || tier === 'phone';
      const i = people.findIndex((p, n) => !p && !(few && EXTRAS[n].role === 'talk'));
      if (i < 0) return false;
      const m = deps.make(i);
      if (!m) return false;
      put(i, m);
      return true;
    },
    update(t, _beat, player) {
      close = intimateOn();
      people.forEach((m, i) => { if (m) pose(m, i, t); });
      holdCups();
      if (!player) return;
      EXTRAS.forEach((p, i) => {
        const m = people[i];
        if (!m) return;
        if (p.role === 'kissWest') bump('couple', t, { x: COUPLE.x, z: p.z }, player, 1.15, () => `"${COUPLE_LINE}"`);
        else if (p.role === 'sleep') bump('sleep', t, p, player, 1.15, drunk);
        else if (p.role === 'lean' || p.role === 'sway') bump(p.role, t, p, player, 0.8, drunk);
      });
      if (reeling) bump('reel', t, reeling, player, 0.75, drunk);
    },
    stumble(m, t, base) {
      // every few seconds a foot goes wrong: he lurches, windmills, and gets it back
      const u = (t % 4.7) / 1.3, k = u < 1 ? Math.sin(u * Math.PI) : 0;
      m.group.position.x = base.x + k * 0.34 + Math.sin(t * 0.8) * 0.08;
      m.group.position.z = base.z + k * 0.14;
      m.rig.rotation.z = -k * 0.3 + Math.sin(t * 1.3) * 0.07;
      m.rig.rotation.x = -k * 0.16;
      if (k > 0.15) { m.arms[0].rotation.x = 1.3 * k; m.arms[1].rotation.z = 0.9 * k; m.knees[1].rotation.x = -0.6 * k; m.legs[1].rotation.x = 0.35 * k; }
      m.head.rotation.z = Math.sin(t * 0.9) * 0.22; m.head.rotation.x = -0.15;
      reeling = { x: m.group.position.x, z: m.group.position.z };
    },
    empty() {
      for (let i = 0; i < people.length; i++) {
        const m = people[i];
        if (!m) continue;
        (m.group.userData.lookRelease as (() => void) | undefined)?.();
        g.remove(m.group); m.group.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose());
        people[i] = undefined;
      }
      holders.forEach((_, n) => cups.setMatrixAt(n, GONE)); cups.instanceMatrix.needsUpdate = true;
      reeling = null; near.clear(); quietUntil = 0;
    },
  };
}
