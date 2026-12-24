/**
 * HERO: the fifth table (24 Dec 2026), the north side of one block of Kosciuszko St east of Throop Ave, built by hand. The names are invented;
 * sizes come from the tax-lot tiles and the footprint heights, the look from being looked at only (nothing sampled or traced).
 * Notes: docs/swarm/tasks/HERO.md. Local x runs east to west, so the anchor is each site's EAST end.
 */
import type { LandmarkRow, SourceNote } from './types';

const SRC: SourceNote[] = [
  { what: 'MapPLUTO tax lot facts (class, floors, year, frontage)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' },
  { what: 'Building Footprints (roof height, year, position)', url: 'https://data.cityofnewyork.us/resource/5zhs-2jue.json', licence: 'NYC Open Data terms of use' },
];
const site = (x0: number, x1: number): LandmarkRow['site'] => ({ ax: x1, az: -8.9, fx: -1, fz: 0, nx: 0, nz: -1, w: +(x1 - x0).toFixed(2), d: 30.5, block: 405 });

export const LANDMARKS5: readonly LandmarkRow[] = [
  {
    id: 'bobbin-lofts', name: 'Bobbin & Thimble Lofts', kind: 'kosc', district: 'Bobbin & Thimble Lofts',
    blurb: 'An old brick sewing factory on the corner, now lofts, with a terracotta and grey floor added on top.',
    lots: ['3017827501'], site: site(10.7, 40.32), look: { plan: 'corner', wall: '#b0654c', paint: 0.55 }, sources: SRC,
  },
  {
    id: 'pretzel-pipe', name: 'Pretzel Pipe Shop', kind: 'kosc', district: 'Pretzel Pipe Shop',
    blurb: 'If it is bent, they meant it. A red-painted pipe warehouse with razor wire, an open bay and a loft with a fire escape next door.',
    lots: ['3017820068', '3017820067'], site: site(40.32, 62.47), look: { plan: 'pipeshop', wall: '#93452f', paint: 0.6, split: 14.76 }, sources: SRC,
  },
  {
    id: 'pistachio-arms', name: 'Pistachio Arms', kind: 'kosc', district: 'Pistachio Arms',
    blurb: 'White stucco, sage green bands, grey panels and a balcony each: three matching houses set back from the street and one that would not wait.',
    lots: ['3017820066', '3017820065', '3017820064', '3017820063'], site: site(62.47, 91.99), look: { plan: 'apts', setback: 5.2 }, sources: SRC,
  },
  {
    id: 'honeycomb-residence', name: 'Honeycomb Residence', kind: 'kosc', district: 'Honeycomb Residence',
    blurb: 'A long tan brick residence with cream bands, a corner stair tower and a clipped hedge.',
    lots: ['3017820055'], site: site(91.99, 139.39), look: { plan: 'residence', wall: '#c9935f', paint: 0.75 }, sources: SRC,
  },
];
