/**
 * FRIENDS4: how Los Fiesta holds himself where he loiters (docs/swarm/tasks/FRIENDS4.md): arms folded by Coyotto's door, a taco by the
 * truck, a record bag, and his karate: four hand-keyed moves, shown for now only as a rare shadow-boxing idle when nobody is near and
 * ready to be called by a fight (`karate(model, at, heading, move, weight)`, or `Friends.karate(move)` to have him hold one).
 * A figure's own frame: x to his right, y up, z behind him (he faces -z). Loaded only with friends.ts.
 */
import * as THREE from 'three';
import type { HumanModel } from '@/entities/models/humanModel';

/** hands [left, right] as points of his own frame; legs and knees [left, right] in radians (a leg forward is positive, a bent knee negative) */
export interface Move { hands: [readonly [number, number, number], readonly [number, number, number]]; legs: [number, number]; knees: [number, number]; twist: number; lean: number; drop: number }
export type KarateMove = 'stance' | 'punch' | 'block' | 'kick';
export const KARATE: Record<KarateMove, Move> = {
  /** the ready stance: left side forward, knees soft, left hand out as a guard, right fist at the hip */
  stance: { hands: [[-0.1, 1.28, -0.4], [0.22, 1.02, -0.06]], legs: [0.42, -0.3], knees: [-0.5, -0.22], twist: -0.35, lean: 0.04, drop: 0.07 },
  /** a reverse punch: the right fist straight out at chest height, the left drawn back to the hip, hips turned in */
  punch: { hands: [[-0.22, 1.03, -0.02], [0.03, 1.3, -0.66]], legs: [0.5, -0.36], knees: [-0.6, -0.12], twist: 0.3, lean: 0.1, drop: 0.09 },
  /** a rising block: the left forearm over the head, the right fist at the hip */
  block: { hands: [[0.04, 1.84, -0.24], [0.22, 1.02, -0.04]], legs: [0.42, -0.3], knees: [-0.5, -0.22], twist: -0.2, lean: -0.02, drop: 0.07 },
  /** a front kick: the right leg up and out, both hands kept in */
  kick: { hands: [[-0.16, 1.26, -0.26], [0.2, 1.12, -0.16]], legs: [-0.08, 1.25], knees: [-0.12, -0.3], twist: 0, lean: -0.12, drop: 0.0 },
};
/** the shadow-boxing idle: [seconds from its start, the move held from then]; it ends at KATA_LENGTH */
export const KATA: ReadonlyArray<readonly [number, KarateMove]> = [[0, 'stance'], [1.3, 'punch'], [1.9, 'stance'], [2.8, 'block'], [3.5, 'stance'], [4.3, 'kick'], [4.9, 'stance']];
export const KATA_LENGTH = 6;
const BLEND = 0.22;

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export function mixMoves(a: Move, b: Move, k: number): Move {
  const h = (i: 0 | 1): [number, number, number] => [0, 1, 2].map((c) => lerp(a.hands[i][c], b.hands[i][c], k)) as [number, number, number];
  return { hands: [h(0), h(1)], legs: [lerp(a.legs[0], b.legs[0], k), lerp(a.legs[1], b.legs[1], k)], knees: [lerp(a.knees[0], b.knees[0], k), lerp(a.knees[1], b.knees[1], k)], twist: lerp(a.twist, b.twist, k), lean: lerp(a.lean, b.lean, k), drop: lerp(a.drop, b.drop, k) };
}
/** the move of the idle at `t` seconds, and how far it is in (0 at its ends, so it fades in from standing and back) */
export function kataAt(t: number): { move: Move; weight: number } {
  let i = 0; while (i < KATA.length - 1 && KATA[i + 1][0] <= t) i++;
  const from = KARATE[KATA[Math.max(0, i - 1)][1]], to = KARATE[KATA[i][1]], k = Math.min(1, (t - KATA[i][0]) / BLEND);
  return { move: mixMoves(i ? from : to, to, k * k * (3 - 2 * k)), weight: Math.max(0, Math.min(1, t / 0.4, (KATA_LENGTH - t) / 0.5)) };
}

export type Hold = (m: HumanModel, side: 0 | 1, at: THREE.Vector3, way: THREE.Vector3) => void;
const G = new THREE.Vector3(), Wy = new THREE.Vector3();
/** a point of his own frame, in the world */
export function ownPoint(at: { x: number; z: number }, ground: number, heading: number, p: readonly [number, number, number], out = G): THREE.Vector3 {
  const c = Math.cos(heading), s = Math.sin(heading);
  return out.set(at.x + c * p[0] - s * p[2], ground + p[1], at.z + s * p[0] + c * p[2]);
}
/** both hands to points of his own frame, elbows down and out */
export function handsTo(m: HumanModel, hold: Hold, at: { x: number; z: number }, ground: number, heading: number, hands: Move['hands'], weight = 1, down = -0.7): void {
  const c = Math.cos(heading), s = Math.sin(heading);
  for (const side of [0, 1] as const) {
    const k = side ? 1 : -1, h = hands[side], rest: [number, number, number] = [k * 0.27, 0.84, -0.02];
    ownPoint(at, ground, heading, weight >= 1 ? h : [lerp(rest[0], h[0], weight), lerp(rest[1], h[1], weight), lerp(rest[2], h[2], weight)]);
    Wy.set(c * k * 0.7 - s * 0.35, down, s * k * 0.7 + c * 0.35);
    hold(m, side, G, Wy);
  }
}
/** Puts a figure in a karate move (after the frame's own pose). `weight` 0 leaves him as he stood. */
export function karate(m: HumanModel, hold: Hold, at: { x: number; z: number }, ground: number, heading: number, move: Move, weight = 1): void {
  if (weight <= 0) return;
  const w = Math.min(1, weight);
  for (const i of [0, 1]) { m.legs[i].rotation.x = lerp(m.legs[i].rotation.x, move.legs[i], w); m.knees[i].rotation.x = lerp(m.knees[i].rotation.x, move.knees[i], w); }
  m.hips.rotation.y += move.twist * 0.4 * w; m.torso.rotation.y += move.twist * 0.6 * w; m.torso.rotation.x += move.lean * w; m.rig.position.y -= move.drop * w;
  m.group.updateMatrixWorld(true);
  handsTo(m, hold, at, ground, heading, move.hands, w);
}

/** thumbs in his pockets, as a man who is waiting for nobody in particular (folded arms were tried and read as a gesture) */
export const FOLDED: Move['hands'] = [[-0.16, 0.97, -0.1], [0.16, 0.97, -0.1]];
/** the taco: [down by the chest, up at the mouth] for the right hand; the left hangs */
export const TACO_HAND = { low: [0.17, 1.14, -0.3], high: [0.05, 1.5, -0.2] } as const;
/** how far the taco is up at `t` seconds: a bite about every seven */
export const biteAt = (t: number): number => { const u = t % 7, k = Math.max(0, Math.min(1, (u - 3.6) / 0.7, (6.2 - u) / 0.7)); return k * k * (3 - 2 * k); };

const flat = (c: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide });
/** a folded tortilla with something green and something red in it: nobody's brand of anything */
export function tacoProp(): THREE.Group {
  const g = new THREE.Group(); g.name = 'los-taco';
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.03, 12, 1, true, 0, Math.PI), flat('#d9b266')); shell.rotation.set(Math.PI / 2, 0, Math.PI / 2); g.add(shell);
  for (const [c, x] of [['#5d8a3a', -0.018], ['#b5402c', 0.02], ['#e8dcc0', 0]] as const) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.022), flat(c)); f.position.set(x, 0.022, 0); g.add(f); }
  return g;
}
/** a paper record bag, square, plain */
export function bagProp(): THREE.Group {
  const g = new THREE.Group(); g.name = 'los-bag';
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.34, 0.02), flat('#b89a6c')); b.position.y = -0.2; g.add(b);
  return g;
}
export function dropProp(o: THREE.Object3D | null): void { if (!o) return; o.parent?.remove(o); o.traverse((x) => { const k = x as THREE.Mesh; k.geometry?.dispose(); (k.material as THREE.Material | undefined)?.dispose(); }); }
