/** Where the lens is at a moment of a shot. Pure: no scene graph, no clock. */
import type { Anchor, Ease, P2, P3, Shot } from './types';

export interface V3 { x: number; y: number; z: number }
export interface LensPose { pos: V3; look: V3; fov: number }

export const DEFAULT_FOV = 50;

export function eased(k: number, ease: Ease = 'inOut'): number {
  const t = !(k > 0) ? 0 : k > 1 ? 1 : k;
  return ease === 'linear' ? t : ease === 'out' ? 1 - (1 - t) * (1 - t) : t * t * (3 - 2 * t);
}
export const place = (a: Anchor, p: P3): V3 => ({ x: a.x + a.outX * p[0], y: p[1], z: a.z + p[2] });
export const ground = (a: Anchor, p: P2): { x: number; z: number } => ({ x: a.x + a.outX * p[0], z: a.z + p[1] });
const mix = (a: V3, b: V3, k: number): V3 => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });

/** The lens `t` seconds into `shot`. `game` is the game's own view when the scene began (its `look` a point some metres ahead). */
export function lensAt(shot: Shot, t: number, anchor: Anchor, game: LensPose): LensPose {
  const k = eased(shot.seconds > 0 ? t / shot.seconds : 1, shot.ease);
  if (shot.toGame) {
    const dx = game.look.x - game.pos.x, dz = game.look.z - game.pos.z, l = Math.hypot(dx, dz) || 1, r = 1 - k;
    return {
      pos: { x: game.pos.x - (dx / l) * shot.from[0] * r, y: game.pos.y + shot.from[1] * r, z: game.pos.z - (dz / l) * shot.from[0] * r },
      look: { ...game.look }, fov: (shot.fov ?? game.fov) * r + game.fov * k,
    };
  }
  const pos = place(anchor, shot.from), look = place(anchor, shot.look), fov = shot.fov ?? DEFAULT_FOV;
  return {
    pos: shot.to ? mix(pos, place(anchor, shot.to), k) : pos,
    look: shot.lookTo ? mix(look, place(anchor, shot.lookTo), k) : look,
    fov: fov + ((shot.fovTo ?? fov) - fov) * k,
  };
}

export const sceneSeconds = (shots: readonly Shot[]): number => shots.reduce((s, x) => s + x.seconds, 0);
