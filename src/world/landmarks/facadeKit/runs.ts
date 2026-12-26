/**
 * FACADEKIT runs: for each 'facade' site row (sites.ts, `look.run`), its lots from LEFT to RIGHT as seen from the street,
 * each a record (what the picture showed) and the lot's open-data facts (MapPLUTO, Building Footprints; NYC Open Data).
 * How to fill one: docs/swarm/tasks/FACADEKIT.md. Shop wording is invented (rule 4). No picture ever enters the repository.
 */
import type { LandmarkRow } from '../types';
import type { FacadeRunEntry } from './build';
import { THROOP_RUNS, THROOP_SITES } from './throop';
import { KOSC_EAST_RUNS } from './koscEast';

/** one file per street (throop.ts, ...), joined here */
export const FACADE_RUNS: Record<string, readonly FacadeRunEntry[]> = { ...THROOP_RUNS, ...KOSC_EAST_RUNS };

/** THROOP as it is today is on the map (owner, 26 Dec 2026: "merge everything go live"). `VITE_FACADES=0` builds without it. */
export const FACADE_KIT_ON: boolean = import.meta.env.VITE_FACADES !== '0';
/** KOSCEAST, the earlier kit: off until it is redone with front.ts like Throop (white frames, near-black brick, flat walls). `VITE_FACADES=1` shows it. */
export const KOSC_EAST_ON: boolean = import.meta.env.VITE_FACADES === '1';

/** the site rows of the runs (joined to the landmarks table): frame from the placed lots (world metres) */
export const FACADE_SITES: readonly LandmarkRow[] = [...THROOP_SITES];
