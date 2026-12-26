/**
 * SCHOOLSIDE rows (24 Dec): the south side of Kosciuszko St from Throop to the school, the church at Lafayette, and the modern brick
 * corner across Throop. Same rules as landmarks.ts: invented names, facts from open data only. The school's own row stays in
 * landmarks.ts (`sparrowhawk-school`, plan 'yard'). Builders: buildKoscSouth.ts. Notes: docs/swarm/tasks/SCHOOLSIDE.md.
 */
import type { LandmarkRow, SourceNote } from './types';
import { DEKALB2_ON } from './facadeKit/runs';

const PLUTO: SourceNote = { what: 'MapPLUTO tax lot facts (frontage, depth, class, floors, year)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' };
const ROOFS: SourceNote = { what: 'Building Footprints (roof height, year)', url: 'https://data.cityofnewyork.us/resource/5zhs-2jue.json', licence: 'NYC Open Data terms of use' };

const ROWS: readonly LandmarkRow[] = [
  {
    id: 'tallowmere-tower', name: 'Tallowmere Tower', kind: 'housing', district: 'Tallowmere Tower',
    blurb: 'Red and white apartment tower over a sports hall with ribbon windows.',
    lots: ['3017877501'],
    site: { ax: 43.8, az: 9.2, fx: 1, fz: 0, nx: 0, nz: 1, w: 37.1, d: 62.8, block: 420 },
    look: { plan: 'podium', floors: 14, wall: '#6f4136', hall: 'BOUNCE HOUSE HOOPS' },
    sources: [PLUTO, ROOFS],
  },
  {
    id: 'garnetwick-corner', name: 'Garnetwick Corner', kind: 'rowhouses', district: 'Garnetwick Corner',
    blurb: 'Dark brick corner house with a fire escape, three low houses and a walk-up.',
    lots: ['3017870002', '3017870003', '3017870004', '3017870005', '3017870006'],
    site: { ax: 11, az: 9.2, fx: 1, fz: 0, nx: 0, nz: 1, w: 32.5, d: 24.8, block: 420 },
    look: { plan: 'corner', wall: '#6b2f29' },
    sources: [PLUTO, ROOFS],
  },
  {
    id: 'mossbell-church', name: 'Mossbell Christian Fellowship', kind: 'church', district: 'Mossbell Christian Fellowship',
    blurb: 'Low church under one great folded shingle roof with a needle spire.',
    lots: ['3017870001'],
    site: { ax: 11, az: 72, fx: 0, fz: -1, nx: 1, nz: 0, w: 37.6, d: 32.6, block: 420 },
    look: { plan: 'folded', wall: '#b39a78' },
    sources: [PLUTO, ROOFS],
  },
  {
    id: 'ferrous-court', name: 'Ferrous Court', kind: 'housing', district: 'Ferrous Court',
    blurb: 'New brick block with orange panels, balconies and dark shopfronts.',
    lots: ['3017810048'],
    site: { ax: -11, az: -41.4, fx: 0, fz: 1, nx: -1, nz: 0, w: 32.2, d: 24.6, block: 404 },
    look: { plan: 'modern', wall: '#7b3a2e' },
    sources: [PLUTO, ROOFS],
  },
];

/** DEKALB2 draws this stretch of Throop itself (facadeKit/dekalb.ts, 'dekalb2-long'): behind its switch */
export const LANDMARKS6: readonly LandmarkRow[] = ROWS.filter((r) => !(DEKALB2_ON && r.id === 'ferrous-court'));
