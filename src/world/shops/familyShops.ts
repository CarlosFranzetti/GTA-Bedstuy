/**
 * SIGNS2: the New Fresh Deli family, named and placed by the owner on 26 Dec ("Nee" is his spelling). They are shopfronts that
 * already stood there, so the joke is met by walking: the two Kings face each other across a street, three of the delis stand in
 * a run down one block, each copying the one before, one numeral up, and one holds the corner at Kosciuszko and Throop. On the
 * real map the lot ON that corner is built as a house; the shopfront used is the one next to it on Kosciuszko, and no shopfront
 * stands opposite. Invented names, no real shop's.
 * Keys are lot ids: the tax lot number (BBL) on the real-street map, `block-side-index` on the grid map.
 */
import type { SignKind } from '@/textures/painters/signKinds';
import type { ShopType } from './shopTypes';

export interface FamilyShop {
  name: string;
  tagline: string;
  type: ShopType;
  sign: SignKind;
  pal: number;
  /** a small green neon box in the window */
  neonBox?: boolean;
}

export const FAMILY: Record<'newFresh' | 'afresh' | 'newYork' | 'mrIII' | 'kingII' | 'queens', FamilyShop> = {
  newFresh: { name: 'NEW FRESH DELI', tagline: 'WE ARE THE FRESH ONE', type: 'deli', sign: 'lightbox', pal: 1 },
  afresh: { name: 'DELI A FRESH NEE II', tagline: 'WE ARE THE FRESHER ONE', type: 'deli', sign: 'banner', pal: 1 },
  mrIII: { name: 'MR. NEE FRESH DELI III', tagline: 'WE ARE THE FRESHEST ONE', type: 'deli', sign: 'letters', pal: 0 },
  newYork: { name: 'THE FRESH NEW NEW YORK DELI', tagline: 'BOTH NEWS ARE INTENDED', type: 'bodega', sign: 'planks', pal: 0, neonBox: true },
  kingII: { name: 'BODEGA KING II', tagline: 'THE ONLY KING ON THIS STREET', type: 'bodega', sign: 'painted', pal: 1 },
  queens: { name: 'KING II BODEGA QUEENS ORGANIC', tagline: 'THE ONLY KING ACROSS THE STREET', type: 'bodega', sign: 'lightbox', pal: 2 },
};

/** the two that face each other across a street, and the three in a row, on either map (a test keeps them so) */
export const FACING_PAIR: Readonly<Record<'real' | 'grid', readonly [string, string]>> = {
  real: ['3017677502', '3017680004'], // Tompkins Ave below Willoughby, both fronts square across the avenue
  grid: ['r1c0-E-1', 'r1c1-W-10'],
};
export const RUN_OF_THREE: Readonly<Record<'real' | 'grid', readonly [string, string, string]>> = {
  real: ['3017820024', '3017820023', '3017820022'], // three fronts wall to wall; read left to right from the walk across: I, II, III
  grid: ['r0c0-W-2', 'r0c0-W-3', 'r0c0-W-5'],
};
export const HOME_CORNER = { real: '3017860035', grid: 'r2c0-E-3' } as const;

/** lot id -> who trades there */
export const FAMILY_SHOPS: Readonly<Record<string, FamilyShop>> = Object.fromEntries(
  (['real', 'grid'] as const).flatMap((m): Array<[string, FamilyShop]> => [
    [FACING_PAIR[m][0], FAMILY.kingII], [FACING_PAIR[m][1], FAMILY.queens],
    [RUN_OF_THREE[m][0], FAMILY.newFresh], [RUN_OF_THREE[m][1], FAMILY.afresh], [RUN_OF_THREE[m][2], FAMILY.mrIII],
    [HOME_CORNER[m], FAMILY.newYork],
  ]),
);
