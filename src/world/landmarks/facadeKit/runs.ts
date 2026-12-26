/**
 * FACADEKIT runs: for each 'facade' site row (sites.ts, `look.run`), its lots from LEFT to RIGHT as seen from the street,
 * each a record (what the picture showed) and the lot's open-data facts (MapPLUTO, Building Footprints; NYC Open Data).
 * How to fill one: docs/swarm/tasks/FACADEKIT.md. Shop wording is invented (rule 4). No picture ever enters the repository.
 */
import type { LandmarkRow } from '../types';
import type { FacadeRunEntry } from './build';
import { THROOP_RUNS, THROOP_SITES } from './throop';

/** one file per street (throop.ts, ...), joined here */
export const FACADE_RUNS: Record<string, readonly FacadeRunEntry[]> = { ...THROOP_RUNS };

/** The lots entered from the owner's pictures are on the map. Off until the lead has looked at the first run in the game. */
export const FACADE_KIT_ON: boolean = import.meta.env.VITE_FACADES === '1';

/** the site rows of the runs (joined to the landmarks table): frame from the placed lots (world metres) */
export const FACADE_SITES: readonly LandmarkRow[] = [...THROOP_SITES];
