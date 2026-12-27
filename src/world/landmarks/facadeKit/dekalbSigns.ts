/**
 * DEKALB2: the sign bands of the DeKalb and Throop fronts. Plain data, one row per shopfront: where its board hangs and whose it
 * is. The painted board here is a plain placeholder (the shop's name on its colour); SIGNS2 can paint a better one into the same
 * band. `a` metres from the viewer's left end of that face, `y` above the pavement, `w` x `h` metres. All names invented.
 */
export interface SignBand {
  /** shop id (the existing ids of landmarks7.ts where the shop has one) */ id: string;
  name: string;
  /** which run and which face of it: 'front' is the run's street face, 'left' / 'right' the second street face */
  run: 'dekalb2-corner' | 'dekalb2-long' | 'dekalb3-grocery';
  face: 'front' | 'left' | 'right';
  a: number; y: number; w: number; h: number;
  bg: string; fg: string;
}

const S = (run: SignBand['run'], face: SignBand['face'], id: string, name: string, a: number, y: number, w: number, h: number, bg: string, fg: string): SignBand => ({ id, name, run, face, a, y, w, h, bg, fg });

export const DEKALB2_SIGNS: readonly SignBand[] = [
  // the corner building: 'front' is DeKalb (a = 0 at the east end), 'right' is Throop (a = 0 at DeKalb)
  S('dekalb2-corner', 'front', 'cornerm', 'Corner the Market', 18.0, 3.5, 4.6, 0.56, '#1d3f7a', '#ffe9a8'),
  S('dekalb2-corner', 'right', 'cornerm', 'Corner the Market', 4.6, 3.5, 4.6, 0.56, '#1d3f7a', '#ffe9a8'),
  S('dekalb2-corner', 'right', 'troop', 'Troop Deli & Grocery', 15.6, 3.3, 5.6, 0.68, '#c22a26', '#fff1cf'),
  S('dekalb2-corner', 'right', 'perch', 'The Perchwell', 23.2, 3.1, 3.4, 0.5, '#d9d5cb', '#6d7072'),
  // the long brick building on Throop: a = 0 at its south end, DeKalb at the far end
  S('dekalb2-long', 'front', 'kush', 'Handy Kush Tush', 49.9, 3.02, 5.2, 0.6, '#14231a', '#8dff9a'),
  S('dekalb2-long', 'front', 'corks', 'Corks and Stoops', 40.8, 3.02, 4.4, 0.56, '#2a1d14', '#e9c979'),
  S('dekalb2-long', 'front', 'curtain', 'Bamboo Curtain Call', 32.8, 3.02, 4.6, 0.56, '#3a1216', '#f4e2c0'),
  S('dekalb2-long', 'front', 'tortilla', 'Tortilla Parlour', 25.7, 2.9, 3.6, 0.56, '#f1ede2', '#b3261a'),
  S('dekalb2-long', 'front', 'rinse', 'Rinse Cycle Club Laundry', 16.7, 3.32, 7.4, 0.8, '#1c7a48', '#ffffff'),
  // DEKALB3, the grocery corner: 'front' is Throop (a = 0 at its south end), 'right' is Kosciuszko (a = 0 at Throop). The
  // corner SIGNS2 wanted for this name: its lot (familyShops HOME_CORNER) is this building's when the switch is on. Each band is
  // the whole plank fascia, painted by SIGNS3's plank kind.
  S('dekalb3-grocery', 'front', 'newnew', 'The Fresh New New York Deli', 4.7, 3.18, 9.4, 1.0, '#17181a', '#f2efe6'),
  S('dekalb3-grocery', 'right', 'newnew', 'The Fresh New New York Deli', 3.4, 3.18, 6.8, 1.0, '#17181a', '#f2efe6'),
];
export const signsOn = (run: SignBand['run'], face: SignBand['face']): SignBand[] => DEKALB2_SIGNS.filter((s) => s.run === run && s.face === face);
