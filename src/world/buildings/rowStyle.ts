/**
 * ROWS (25 Dec): what sets one house of a row apart from the next: paint and age (wall, trim, cornice, window frames, stoop) and a
 * few shape defaults (roof line a step higher, a box bay, another window rhythm, a rendered base). The pick runs along the row by
 * tax-lot number, so two neighbours never draw the same entry. Pure: the same lot gives the same answer on every visit.
 * A wall colour a photo showed (facadeObserved) is never changed; storey counts are never changed. Lots without a tax-lot id
 * (procedural fallback) are left as they were.
 */
import { lotNumber } from './eraStyle';
import type { MaterialFamily } from './facade';

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** one wall state of a row: name, wall colour, paint amount (1 = a flat painted coat), lintel and sill colour, stoop colour */
interface State { id: string; wall: string; paint: number; trim: string; stoop?: string; weather: number; render?: boolean }
/** weather 0..1 (soot, streaks, patches): a fresh coat or a cleaned front is nearly clean, a neglected one is filthy */
const s = (id: string, wall: string, paint: number, trim: string, stoop?: string): State =>
  ({ id, wall, paint, trim, stoop, weather: id.startsWith('sooty') ? 0.85 : id.startsWith('painted') || id === 'cleaned' ? 0.15 : 0.6 });
/** WEAR2: a front rendered over (flat stucco, no joints): fewer brick walls along a row */
const coat = (id: string, wall: string, trim: string, stoop?: string): State => ({ ...s(id, wall, 1, trim, stoop), weather: 0.35, render: true });

// stone rows: mostly stone in three ages (cleaned, weathered, sooty), one house in four painted
const STONE: State[] = [
  s('cleaned', '#ab7454', 0.55, '#c9a283'), s('painted-cream', '#f0e2bd', 0.97, '#5d4638', '#8a4a3c'), s('sooty', '#6b574c', 0.55, '#9a8f7e'),
  s('brown', '#825844', 0.45, '#8a6450'), s('painted-slate', '#7490ab', 0.95, '#e3dfd2', '#55585c'), s('rust', '#94492f', 0.5, '#d2c4a8'),
  s('limestone', '#b9b3a6', 0.85, '#8e877a'), s('painted-oxblood', '#9a3f35', 0.95, '#d8cdb6', '#4a4340'),
];
const BRICK: State[] = [
  s('red', '#9c5040', 0.6, '#d6ccb4'), coat('painted-white', '#efebdf', '#3f3b38', '#8c4a3a'), s('brown', '#765546', 0.65, '#b7a88c'),
  s('buff', '#c2a678', 0.75, '#e2dccd'), coat('painted-grey', '#8b969e', '#e6e3da', '#4c4e52'), s('deep-red', '#873a32', 0.6, '#bfae90'),
  coat('render-sand', '#c6a887', '#6e5a48'), coat('painted-sage', '#8a9a7c', '#ded7c4', '#6a5548'),
];
const LIME: State[] = [
  s('grey', '#aaa69c', 0.85, '#d5d0c4'), s('cream', '#d8ccac', 0.9, '#8b7a63'), s('sooty', '#6a655e', 0.8, '#b0a996'),
  s('painted-white', '#e2e0d8', 0.97, '#55606a', '#777a7d'), s('warm', '#c0a484', 0.85, '#e4dac4'), s('painted-blue', '#8fa2b2', 0.95, '#e5e1d6', '#5d5f63'),
];

const CORNICE = ['#202124', '#e0dac8', '#6a3f2c', '#35594a', '#94452f', '#8d969c'].map(hex);
const FRAME = ['#eeebe2', '#17181a', '#eeebe2', '#6b4226', '#a9b0b4'].map(hex);
const BASE = ['#8e4a38', '#b3a58c', '#55575b', '#7a5a46'].map(hex);

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return (h ^ (h >>> 13)) >>> 0;
}

export interface RowStyle {
  /** wall state (only for rows the record calls masonry and no photo showed) */
  state: { id: string; wall: RGB; paint: number; weather: number; render: boolean } | null;
  trim: RGB | null;
  stoop: RGB | null;
  cornice: RGB;
  frame: RGB;
  /** extra wall above the top floor (m): neighbouring roof lines step */
  lift: number;
  /** how far the cornice stands out (m) */
  proud: number;
  /** a box bay over the windows beside the door */
  bay: boolean;
  /** upper floors with two wide windows where the others have three */
  wide: boolean;
  /** lintels in the wall's own stone or paint instead of the trim colour, or heavy hoods on every floor */
  lintel: 'trim' | 'wall' | 'hood';
  /** new-build walk-ups: a ground floor in another material and colour */
  base: RGB | null;
  /** window width and upper-window height factors */
  ww: number;
  wh: number;
}

/** The row style of the lot with tax-lot id `bbl`, or null where nothing is known about the lot. */
export function rowStyle(bbl: string | undefined, family: MaterialFamily): RowStyle | null {
  const n = lotNumber(bbl);
  if (!bbl || n < 0) return null;
  const block = bbl.slice(0, 6);
  // position along the row + a shift per block: with `step` coprime to `len`, lots n and n + 1 never draw the same entry
  const at = (salt: string, len: number, step: number): number => (n * step + hash(`${block}:${salt}`)) % len;
  const list = family === 'brownstone' ? STONE : family === 'limestone' ? LIME : BRICK;
  const st = list[at('wall', list.length, list.length === 6 ? 5 : 3)];
  const u = hash(`${bbl}:row`);
  return {
    state: { id: st.id, wall: hex(st.wall), paint: st.paint, weather: st.weather, render: !!st.render },
    trim: hex(st.trim),
    stoop: st.stoop ? hex(st.stoop) : null,
    cornice: CORNICE[at('cornice', CORNICE.length, 5)],
    frame: FRAME[at('frame', FRAME.length, 2)],
    lift: [0, 0.35, 0.75][at('lift', 3, 1)],
    proud: 0.42 + ((u & 255) / 255) * 0.36,
    bay: at('bay', 4, 1) === 0,
    wide: at('wide', 5, 2) === 0,
    lintel: (['trim', 'wall', 'trim', 'hood'] as const)[at('lintel', 4, 1)],
    base: at('base', 2, 1) === 0 ? BASE[at('baseTone', BASE.length, 3)] : null,
    ww: [1, 0.86, 1.14][at('ww', 3, 2)],
    wh: [1, 1.08, 0.9][at('wh', 3, 1)],
  };
}
