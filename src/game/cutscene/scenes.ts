/**
 * Every cutscene: words, cameras and marks. TO CHANGE THE TEXT, change `line` here and nothing else.
 * Rules for a line: one idea, about 90 characters at most, readable in its shot (the tests check), no long dashes, no house numbers,
 * and nothing about who lives in Pistachio Arms. The story told here is the one in the game now ("Air Rights"); Pedro's is switched off.
 */
import type { Scene } from './types';

export const OPENING = 'opening';

export const SCENES: readonly Scene[] = [
  {
    id: OPENING,
    shots: [
      {
        id: 'junction', anchor: 'junction', from: [-13, 9.5, 27], to: [-10, 7.5, 21], look: [13, 5.5, -14], seconds: 5.2, ease: 'linear', fov: 54,
        line: 'You left Bed-Stuy for a while. The dollar slice went to $4.50 without you.',
      },
      {
        id: 'pipe-shop', map: 'real', anchor: 'junction', from: [38, 1.7, 4.2], to: [41.5, 1.7, 4.2], look: [51, 3.6, -12], seconds: 5, ease: 'linear', fov: 52,
        actors: [{ who: 'neighbour', at: [58, -6.9], to: [48, -6.9] }],
        line: 'The pipe shop still bends pipe. Nobody on the block has seen a straight one leave.',
      },
      {
        id: 'laundromat', map: 'grid', anchor: 'laundromat', from: [12, 1.8, 9], to: [12, 1.8, 6], look: [-3, 3, -1], seconds: 5, ease: 'linear', fov: 52,
        actors: [{ who: 'neighbour', at: [0.5, 6], to: [0.5, -4] }],
        line: 'KOSCIUSZ-K-O-MAT is still open. So is the case of your missing blue sock.',
      },
      {
        id: 'clipboard', map: 'real', anchor: 'junction', from: [71.2, 1.5, -7.7], to: [71.8, 1.5, -7.6], look: [76.4, 1.7, -6.9], seconds: 5.2, ease: 'linear', fov: 44,
        actors: [
          { who: 'clipboard', cast: 'man', at: [76, -7.4], face: [76.8, -6.3] },
          { who: 'neighbour', at: [76.8, -6.3], face: [76, -7.4] },
        ],
        line: 'A man with a clipboard has been measuring the sky. He says nobody was using it.',
      },
      {
        id: 'clipboard-grid', map: 'grid', anchor: 'deli', from: [2.6, 1.15, 5.2], to: [2.3, 1.15, 4.6], look: [0, 1.75, 0], seconds: 5.2, ease: 'linear', fov: 44,
        actors: [
          { who: 'clipboard', cast: 'man', at: [0.3, -0.7], face: [0, 0.7] },
          { who: 'neighbour', at: [0, 0.75], face: [0.3, -0.7] },
        ],
        line: 'A man with a clipboard has been measuring the sky. He says nobody was using it.',
      },
      {
        id: 'dekalb', map: 'real', anchor: 'junction', from: [-27, 2.6, -75.5], to: [-29.5, 2.6, -75.5], look: [-38, 3, -93.1], seconds: 5, ease: 'linear', fov: 52,
        actors: [{ who: 'car', cast: 'car', at: [-14, -85], to: [-46, -85] }],
        line: 'DeKale Market opened where the market was. Same apples, one new vowel.',
      },
      {
        id: 'deli', map: 'grid', anchor: 'deli', from: [13.5, 1.7, 8], to: [13.5, 1.7, 5], look: [-1, 2.7, 0], seconds: 5, ease: 'linear', fov: 50,
        actors: [{ who: 'car', cast: 'car', at: [7.4, 21], to: [7.4, -6] }],
        line: 'Troop Deli is open 25 hours a day. Mohammed will not discuss the extra one.',
      },
      {
        id: 'walk', anchor: 'home', from: [0.4, 1.5, -4.4], to: [0.4, 1.5, -5], look: [-0.1, 1.7, 5], lookTo: [-0.1, 1.5, 0], seconds: 4.8, ease: 'linear', fov: 42,
        actors: [{ who: 'player', at: [0.2, 5.6], to: [0, 0] }],
        line: 'Your place kept its green awning. It also kept its lock, so good luck.',
      },
      {
        id: 'home', anchor: 'home', toGame: true, from: [-1.6, -0.5, 0], look: [0, 0, 0], seconds: 3.6, ease: 'out',
        line: 'Home. Try not to sign anything.',
      },
    ],
  },
  {
    id: 'bodega-run',
    shots: [
      {
        id: 'deli', anchor: 'deli', from: [1.1, 1.7, 5.6], to: [1.1, 1.7, 5], look: [-0.3, 1.9, -3], seconds: 3.4, ease: 'linear', fov: 50,
        actors: [{ who: 'mohammed', cast: 'man', at: [-0.6, 0], face: [1, 0] }, { who: 'player', at: [0.9, -4.4], to: [0.75, 0.5], face: [-0.6, 0] }],
        line: 'Three orders are up. The delivery app is down. You have legs.',
      },
      {
        id: 'mohammed', anchor: 'deli', from: [0.55, 1.65, 1.75], look: [-0.6, 1.56, 0], seconds: 3.6, fov: 38,
        actors: [{ who: 'mohammed', cast: 'man', at: [-0.6, 0], face: [0.75, 0.5] }, { who: 'player', at: [0.75, 0.5], face: [-0.6, 0] }],
        who: 'Mohammed', line: 'The app takes thirty percent. You take a sandwich. Mathematics.',
      },
      {
        id: 'bags', anchor: 'deli', from: [2.4, 1.5, -2.6], to: [2.2, 1.5, -2.3], look: [0.1, 1.4, 0.2], seconds: 3.6, fov: 44,
        actors: [{ who: 'mohammed', cast: 'man', at: [-0.6, 0], face: [0.75, 0.5] }, { who: 'player', at: [0.75, 0.5], face: [-0.6, 0] }],
        who: 'Mohammed', line: 'Chopped cheese has a pulse. When it stops, so does the tip.',
      },
    ],
  },
  {
    id: 'laundromat-getaway',
    shots: [
      {
        id: 'mat', anchor: 'laundromat', from: [11, 2, -7], to: [10, 1.9, -6], look: [-1, 2.6, 1], seconds: 3.4, ease: 'linear', fov: 50,
        actors: [{ who: 'neighbour', cast: 'woman', at: [0.5, 5], to: [0.5, -3] }],
        line: 'KOSCIUSZ-K-O-MAT. They wash, they dry, they fold, they remember.',
      },
      {
        id: 'tay', anchor: 'tay', from: [1.9, 1.65, -2.6], look: [0.2, 1.56, -1.5], seconds: 4, fov: 38,
        actors: [{ who: 'tay', cast: 'man', at: [0.2, -1.5], face: [0.5, -2.9] }, { who: 'player', at: [0.5, -2.9], face: [0.2, -1.5] }],
        who: 'Tay', line: 'They took my duffel over a $14 ticket. I dispute at least six of those dollars.',
      },
      {
        id: 'plan', anchor: 'tay', from: [2.8, 1.5, 0], to: [2.6, 1.5, -0.3], look: [0.3, 1.4, -2.2], seconds: 3.6, fov: 44,
        actors: [{ who: 'tay', cast: 'man', at: [0.2, -1.5], face: [0.5, -2.9] }, { who: 'player', at: [0.5, -2.9], face: [0.2, -1.5] }],
        who: 'Tay', line: 'Walk in, grab it, drive away. If it goes wrong, those are your socks.',
      },
    ],
  },
];
