/**
 * FACADEKIT runs: for each 'facade' site row (sites.ts, `look.run`), its lots from LEFT to RIGHT as seen from the street,
 * each a record (what the picture showed) and the lot's open-data facts (MapPLUTO, Building Footprints; NYC Open Data).
 * How to fill one: docs/swarm/tasks/FACADEKIT.md. Shop wording is invented (rule 4). No picture ever enters the repository.
 */
import type { LandmarkRow } from '../types';
import type { FacadeRunEntry } from './build';
import { THROOP_RUNS, THROOP_SITES } from './throop';
import { KOSC_EAST_RUNS } from './koscEast';
import { DEKALB2_RUNS, DEKALB2_SITES } from './dekalb';
import { DEKALB3_RUNS, DEKALB3_SITES } from './dekalb3';
import { DEKALB_TODAY_RUNS, DEKALB_TODAY_SITES } from './dekalbToday';
import { COYOTTO2_RUNS, COYOTTO2_SITES } from './coyotto2';
import { THROOP2_RUNS, THROOP2_SITES } from './throop2';
import { THROOP2_ON } from '../throop2Flag';

/** one file per street (throop.ts, ...), joined here */

/** THROOP as it is today is on the map (owner, 26 Dec 2026: "merge everything go live"). `VITE_FACADES=0` builds without it. */
export const FACADE_KIT_ON: boolean = import.meta.env.VITE_FACADES !== '0';
/** Kosciuszko from the residence to Marcus Garvey, rebuilt with front.ts like Throop (KOSC2, 26 Dec 2026). `VITE_FACADES=0` builds without it. */
export const KOSC_EAST_ON: boolean = import.meta.env.VITE_FACADES !== '0';

/** DEKALB AND THROOP from the owner's own photos of today (DEKALB2 to DEKALB4, 26 Dec 2026): on. `VITE_DEKALB2=0` builds without it. */
export const DEKALB2_ON: boolean = FACADE_KIT_ON && import.meta.env.VITE_DEKALB2 !== '0';

/** DEKALB3, the owner's photos of 31 Dec (dekalbToday.ts): on. `VITE_DEKALB3=0` builds without it. */
export const DEKALB_TODAY_ON: boolean = DEKALB2_ON && import.meta.env.VITE_DEKALB3 !== '0';

/** one file per street (throop.ts, ...), joined here */
export const FACADE_RUNS: Record<string, readonly FacadeRunEntry[]> = { ...THROOP_RUNS, ...KOSC_EAST_RUNS, ...DEKALB2_RUNS, ...DEKALB3_RUNS, ...(DEKALB_TODAY_ON ? DEKALB_TODAY_RUNS : {}), ...COYOTTO2_RUNS, ...THROOP2_RUNS };

/** the site rows of the runs (joined to the landmarks table): frame from the placed lots (world metres) */
export const FACADE_SITES: readonly LandmarkRow[] = [...THROOP_SITES, ...(DEKALB2_ON ? [...DEKALB2_SITES, ...DEKALB3_SITES] : []), ...(DEKALB_TODAY_ON ? DEKALB_TODAY_SITES : []), ...(FACADE_KIT_ON ? COYOTTO2_SITES : []), ...(FACADE_KIT_ON && THROOP2_ON ? THROOP2_SITES : [])];
