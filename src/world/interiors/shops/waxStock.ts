/**
 * WAXSHOP: which record stands where in The Wax Museum. Plain data: the bins and the wall are filled from the very list the shop
 * sells, so a sleeve in the HOUSE bin is a house record that can be bought. The `odd` ones are invented wall filler, never sold.
 */
import { PROCEDURAL_RECORDS, type RecordDef } from '@/game/records';
import { archiveStock } from '@/game/archiveRecords';
import { PARODY_SLEEVES } from './parodySleeves';

/** divider card for each genre the shop can stock */
export const GENRE_CARD: Record<string, string> = { house: 'HOUSE', disco: 'DISCO', electro: 'ELECTRO', techno: 'TECHNO', breaks: 'BREAKS', hiphop: 'HIP HOP', prewar: 'OLD 78S' };
export const ODD_CARD = 'ODD ONES';
export const NEW_CARD = 'NEW IN';

const odd = (n: number, title: string, artist: string, a: string, b: string, sleeve: string): RecordDef => ({ id: `odd-${n}`, title, artist, genre: 'odd', price: 0, bpm: 100, colors: [a, b], kind: 'procedural', sleeve, label: 'NOT ON ANY LIST', cat: `ODD ${n}`, year: 1994 + (n % 9) });

/** POSTERS: the parody records stand first, so they are the ones the odd bins and the wall show */
export const ODD_SLEEVES: readonly RecordDef[] = [
  ...PARODY_SLEEVES,
  odd(1, 'Rent Due Dub', 'Landlord Echo', '#e8c21a', '#22303a', 'twelve'), odd(2, 'Two Transfers', 'The G Never Came', '#8ac926', '#2b1d3a', 'blocks'),
  odd(3, 'Chopped & Spun', 'DJ Hero Roll', '#f4a261', '#3d1c10', 'minimal'), odd(4, 'Quiet Hours', 'Upstairs Neighbor', '#cfe1ff', '#31456b', 'picture'),
  odd(5, 'Alternate Side Blues', 'The Parking Tickets', '#e76f51', '#1d3557', 'blocks'), odd(6, 'Radiator Song', 'Steam Heat Sisters', '#d62828', '#f1e3c0', 'paper'),
  odd(7, 'Laundry Day Dub', 'Coin Slot', '#2ec4b6', '#14213d', 'minimal'), odd(8, 'Hydrant Summer', 'Block Party Kids', '#ff9f1c', '#2b6c9e', 'picture'),
  odd(9, 'Last Token', 'Turnstile Choir', '#c7b27a', '#2a2016', 'twelve'), odd(10, 'Everything Must Go', 'Stoop Sale', '#f72585', '#10002b', 'promo'),
  odd(11, 'Box Fan Lullaby', 'Heatwave Orchestra', '#90be6d', '#3a2e1f', 'sticker'), odd(12, 'The Good Bench', 'Old Men & a Radio', '#8a1f3d', '#e9e2cd', 'blocks'),
];

/** everything the shop sells on this build (the archive clips are on the hosted build only) */
export const shopStock = (hosted?: boolean): RecordDef[] => [...PROCEDURAL_RECORDS, ...(hosted === undefined ? archiveStock() : archiveStock(hosted))];

export interface Section { card: string; front: RecordDef; back: RecordDef }
export interface Bin { id: string; x: number; z: number; len: number; /** the side the customer stands on */ face: 'n' | 's' | 'e'; sections: Section[] }

export const BIN_DEPTH = 0.66;
/** the bins of the room, each section named for the genre it wants */
const PLAN: Array<Omit<Bin, 'sections'> & { want: string[] }> = [
  { id: 'back', x: -1.55, z: -3.65, len: 5.5, face: 's', want: ['new', 'house', 'house', 'disco', 'disco', 'electro', 'techno'] },
  { id: 'west', x: -4.65, z: -0.85, len: 4.1, face: 'e', want: ['breaks', 'hiphop', 'prewar', 'prewar'] },
  { id: 'isle-a-north', x: -2.05, z: -1.88, len: 2.7, face: 'n', want: ['house', 'electro', 'disco'] },
  { id: 'isle-a-south', x: -2.05, z: -1.22, len: 2.7, face: 's', want: ['prewar', 'house', 'odd'] },
  { id: 'isle-b-north', x: -2.15, z: 0.4, len: 2.6, face: 'n', want: ['odd', 'breaks', 'house'] },
  { id: 'isle-b-south', x: -2.15, z: 1.06, len: 2.6, face: 's', want: ['new', 'odd', 'odd'] },
];

export function shelfPlan(stock: readonly RecordDef[]): Bin[] {
  const used = new Map<string, number>();
  const next = (key: string, pool: readonly RecordDef[]): RecordDef => { const i = used.get(key) ?? 0; used.set(key, i + 1); return pool[i % pool.length]; };
  return PLAN.map(({ want, ...bin }) => ({
    ...bin,
    sections: want.map((genre): Section => {
      // NEW IN is the newest of the dance crate, else whatever the shop has
      const pool = genre === 'new' ? [...stock].reverse() : genre === 'odd' ? [] : stock.filter((r) => r.genre === genre);
      const from = pool.length ? pool : ODD_SLEEVES, key = pool.length ? genre : 'odd';
      return { card: !pool.length ? ODD_CARD : genre === 'new' ? NEW_CARD : GENRE_CARD[genre], front: next(key, from), back: next(key, from) };
    }),
  }));
}

/** the sleeves on the back wall, left to right, top row first: everything on sale, then the odd ones, round again until it is full */
export function wallPlan(stock: readonly RecordDef[], slots: number): RecordDef[] {
  const all = [...stock, ...ODD_SLEEVES].slice(0, Math.max(slots, stock.length));
  // a stride through the list so that one label's run of sleeves does not sit side by side
  const stride = [7, 11, 13, 5, 3].find((s) => all.length % s) ?? 1;
  return Array.from({ length: slots }, (_, i) => all[(i * stride) % all.length]);
}
