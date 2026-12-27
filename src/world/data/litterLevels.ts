/**
 * TRASH: how littered each neighbourhood is, 0 (spotless) to 1. A new neighbourhood adds one line to LITTER_LEVELS; single blocks
 * that differ are either named in LITTER_SPOTS (a circle on the map) or simply vary by their seed (litterLevelAt).
 */
import { Rng } from '@/core/Rng';

export const LITTER_LEVELS: Readonly<Record<string, number>> = {
  bedstuy: 0.65,
};
export const DEFAULT_LITTER = 0.5;

/** `hot`: not a block's level but one bad patch of pavement at (x, z), heaped up whatever the block around it is like. */
export interface LitterSpot { hood: string; x: number; z: number; r: number; level: number; why: string; hot?: boolean }
export const LITTER_SPOTS: LitterSpot[] = [
  { hood: 'bedstuy', x: 120, z: 92, r: 45, level: 0.06, why: 'swept every morning: somebody on this block takes it personally' },
  { hood: 'bedstuy', x: -11.5, z: -112, r: 5, level: 1, why: 'the bad corner up Throop', hot: true },
  { hood: 'bedstuy', x: -37, z: -74, r: 5, level: 1, why: 'the empty lot on DeKalb', hot: true },
];

/** How far a block strays from its neighbourhood by its own seed: 0.7 to 1.3 times. */
export const BLOCK_SPREAD: readonly [number, number] = [0.7, 1.3];

/** Level of the pavement at (x, z) of block `blockKey`: the named spot if it is in one, else the neighbourhood times the block's own factor. */
export function litterLevelAt(x: number, z: number, blockKey: string, hood = 'bedstuy'): number {
  for (const s of LITTER_SPOTS) if (!s.hot && s.hood === hood && Math.hypot(x - s.x, z - s.z) <= s.r) return s.level;
  const base = LITTER_LEVELS[hood] ?? DEFAULT_LITTER;
  const t = new Rng(Rng.hash(`litter-block:${blockKey}`)).next();
  return Math.max(0, Math.min(1, base * (BLOCK_SPREAD[0] + t * (BLOCK_SPREAD[1] - BLOCK_SPREAD[0]))));
}
