/** SIGNS2: which kinds of sign a trade hangs, and the sizes each kind takes. Pure data: no three.js, no painting. */
import type { SignKind } from '@/textures/painters/signKinds';
import type { ShopType } from './shopTypes';

const k = (s: string): SignKind[] => s.split('|') as SignKind[];
const FOOD = k('lightbox|channel|neon|awning|blade|painted|led');
const CORNER = k('lightbox|awning|channel|led|letters|banner|painted|blade|sheets');
const SALON = k('awning|neon|painted|lightbox|banner|letters');

/** The kinds that suit the trade and its age (old trades: gold leaf and paint; new ones: dots and vinyl). */
export const SIGN_POOL: Record<ShopType, readonly SignKind[]> = {
  bodega: CORNER, grocery: CORNER, deli: CORNER,
  pizzeria: FOOD, chinese: FOOD, chicken: FOOD, halal: FOOD,
  caribbean: k('painted|awning|neon|blade|letters'),
  bakery: k('gold|painted|awning|blade'),
  coffee: k('painted|neon|gold|blade'),
  liquor: k('neon|channel|blade|gold|painted'),
  bar: k('neon|blade|gold|painted|channel'),
  dollar: k('lightbox|banner|channel|letters'),
  pharmacy: k('channel|gold|led|lightbox'),
  laundromat: k('channel|letters|lightbox|led'),
  barber: k('gold|painted|neon|blade'),
  braiding: SALON, beauty: SALON, nails: SALON,
  phoneRepair: k('led|lightbox|banner|neon'),
  cashing: k('led|channel|lightbox'),
  hardware: k('painted|letters|channel|banner|blade'),
  autoRepair: k('painted|banner|channel|letters'),
  funeral: k('gold|painted'),
  church: k('painted|gold'),
  daycare: k('painted|letters'),
  smoke: k('neon|led|lightbox|letters'),
};

export interface SignShape {
  /** face height (m) with no awning under it */
  h: number;
  /** how far the box stands off the wall (m) */
  depth: number;
  /** share of the frontage it takes */
  span: number;
}

export const SIGN_SHAPE: Record<SignKind, SignShape> = {
  lightbox: { h: 0.94, depth: 0.3, span: 1 },
  painted: { h: 0.84, depth: 0.07, span: 0.94 },
  channel: { h: 0.62, depth: 0.14, span: 1 },
  awning: { h: 0, depth: 0, span: 1 },
  neon: { h: 0.82, depth: 0.08, span: 0.76 },
  led: { h: 0.86, depth: 0.16, span: 0.88 },
  gold: { h: 0.9, depth: 0.05, span: 1 },
  blade: { h: 0.52, depth: 0.07, span: 0.82 },
  banner: { h: 0.9, depth: 0.08, span: 0.9 },
  letters: { h: 0.86, depth: 0.16, span: 0.96 },
  sheets: { h: 0.98, depth: 0.1, span: 1 },
  planks: { h: 0.94, depth: 0.09, span: 1 },
};
