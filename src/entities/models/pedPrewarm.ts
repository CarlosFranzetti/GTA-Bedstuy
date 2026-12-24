/**
 * PICFIX (24 Dec): the stop that came with every NEW person on the street.
 *
 * The first pedestrian of a look paints a skin texture (`bakeSkin`), builds three levels of body and clothes and the hair, all in the
 * frame that spawns them: measured as the worst frames of a drive by a wide margin (the profile of `scripts/dev/picfix-stream.mjs`:
 * `buildMhPedModel` is over 90 percent of each of the thirteen worst frames in 740 m). The street stops making new looks at the
 * wardrobe's cap (72 on desktop), so a session has about forty of these stops, most of them in its first minutes.
 *
 * This makes those looks ahead of time, one at a time, while nobody is playing: `step()` is called once a frame while the title
 * screen is up or the game is paused. It rests after each build for as long as the build took, so the title stays responsive. What
 * is not made when play starts is made on demand, as before. The street then finds the wardrobe full and gives each newcomer one of
 * the looks that exist (same group, sex and age first: `pickWardrobeVariant`), which costs nothing.
 *
 * The looks come from a random stream of their own, so no simulation stream is read. Without the people pack nothing happens.
 */
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import { buildMhPedModel, peopleReady } from '@/entities/models/pedMesh';
import { pedPhone } from '@/entities/models/pedBodyHi';
import { wardrobeRoom } from '@/textures/painters/pedWardrobe';

export interface PeoplePrewarmOptions {
  /** clock in ms (tests) */
  now?: () => number;
  /** makes one person and reports nothing (tests); the default builds a street pedestrian and drops the model: its skin and meshes stay cached */
  build?: (rng: Rng) => void;
  /** looks still wanted (tests); the default asks the wardrobe */
  room?: () => number;
  ready?: () => boolean;
}

/** shortest rest between two builds (ms), and the rest as a share of the time the last build took */
export const PREWARM_MIN_REST_MS = 30;
export const PREWARM_REST_SHARE = 1;
/** in the pause menu, where a hand is on the mouse, the rests are longer */
export const PREWARM_REST_SHARE_MENU = 5;

export class PeoplePrewarm {
  /** people made so far */
  built = 0;
  /** true once the wardrobe is full (or it gave up): `step` does nothing more */
  done = false;
  private readonly rng = new Rng('people-prewarm');
  private readonly now: () => number;
  private readonly build: (rng: Rng) => void;
  private readonly room: () => number;
  private readonly ready: () => boolean;
  private restUntil = -Infinity;
  private misses = 0;

  constructor(materials: IMaterialLibrary | null, o: PeoplePrewarmOptions = {}) {
    this.now = o.now ?? ((): number => performance.now());
    this.build = o.build ?? ((rng): void => { if (materials) buildMhPedModel(materials, rng); });
    this.room = o.room ?? ((): number => wardrobeRoom(pedPhone()));
    this.ready = o.ready ?? peopleReady;
  }

  /** Makes at most one person. Call once a frame while nobody is playing. Returns true when it made one. */
  step(restShare = PREWARM_REST_SHARE): boolean {
    if (this.done || !this.ready()) return false;
    const t0 = this.now();
    if (t0 < this.restUntil) return false;
    const before = this.room();
    if (before <= 0) { this.done = true; return false; }
    try { this.build(this.rng); } catch { this.done = true; return false; } // a failed bake must never stop the title screen
    const t1 = this.now();
    this.restUntil = t1 + Math.max(PREWARM_MIN_REST_MS, (t1 - t0) * restShare);
    // one pick in five is a named person who may exist already: no new look, and nearly free. Give up if that keeps happening.
    if (this.room() < before) { this.built++; this.misses = 0; } else if (++this.misses > 40) this.done = true;
    if (this.room() <= 0) this.done = true;
    return true;
  }
}
