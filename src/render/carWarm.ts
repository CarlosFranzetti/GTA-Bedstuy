/**
 * STOPS2 (24 Dec): the stop at the first car of a type.
 *
 * The first car of a type (and of the coupe and cab styles) that comes into view builds the type's parts at the near level and
 * its far model in that frame (`CarLod.place > typeFor > build > buildCarModel > partsFor`: 1.0 s in one frame of PICFIX's drive
 * on this box, the worst frame not made by a person). The parts and the far models are cached by type and style, so they can be
 * made before they are needed: `step()` makes one per call. Call it once a frame while the title screen is up or the game is
 * paused, and every `CAR_WARM_PLAY_EVERY` frames in play, so the common types (first in the list) are there within seconds.
 *
 * It reads no random stream and adds nothing to the scene but the (empty) instanced meshes `CarLod` would add at first sight.
 */
import type { IMaterialLibrary, VehicleSpec, VehicleType } from '@/world/types';
import { buildCarModel, styleFor, type CarModel, type CarStyle } from '@/entities/models/carModel';
import { CarLod, disposeModel } from '@/render/CarLod';

export interface CarWarmOptions {
  /** types in the order to make them (most common on the street first) */
  types: readonly VehicleType[];
  specs: Record<VehicleType, VehicleSpec>;
  /** types that come from a model file: nothing to make */
  skip?: (type: VehicleType) => boolean;
  /** plate variants to look at for styles (3 turns a plain sedan into the coupe) */
  variants?: readonly number[];
  /** tests: the builders */
  near?: (type: VehicleType, variant: number, style: CarStyle) => CarModel | null;
  far?: (type: VehicleType, variant: number, style: CarStyle) => CarModel;
  now?: () => number;
}

/** in play one job every this many frames (one job is one type: a few milliseconds on a desktop) */
export const CAR_WARM_PLAY_EVERY = 45;

interface Job { key: string; type: VehicleType; variant: number; style: CarStyle; styled: boolean }

export class CarWarm {
  /** jobs done, and the longest one (ms) */
  made = 0;
  worstMs = 0;
  private readonly jobs: Job[] = [];
  private frame = 0;
  private readonly now: () => number;

  constructor(private readonly lod: Pick<CarLod, 'has' | 'warm'>, materials: IMaterialLibrary | null, private readonly o: CarWarmOptions) {
    this.now = o.now ?? ((): number => performance.now());
    const m = materials as IMaterialLibrary;
    this.o.near ??= (type, variant): CarModel => buildCarModel(type, o.specs[type], m, variant);
    this.o.far ??= (type, variant, style): CarModel => buildCarModel(type, o.specs[type], m, variant, style, true);
    const seen = new Set<string>();
    for (const type of o.types) {
      if (o.skip?.(type)) continue;
      for (const variant of o.variants ?? [0, 3]) {
        const style = styleFor(type, o.specs[type].color, variant);
        const styled = style === 'coupe' || style === 'cab'; // the styles `CarLod.bindStyle` keeps a far model of their own for
        const key = styled ? `${type}:${style}` : type;
        if (seen.has(key)) continue;
        seen.add(key);
        this.jobs.push({ key, type, variant, style, styled });
      }
    }
  }

  get pending(): number { return this.jobs.length; }
  get done(): boolean { return this.jobs.length === 0; }

  /** In play: does a job only every `CAR_WARM_PLAY_EVERY` calls. */
  stepSlow(): boolean { return ++this.frame % CAR_WARM_PLAY_EVERY === 0 ? this.step() : false; }

  /** Makes the parts and the far model of one type or style. Returns true when it did work. */
  step(): boolean {
    for (;;) {
      const j = this.jobs.shift();
      if (!j) return false;
      const fresh = !this.lod.has(j.key);
      const t0 = this.now();
      try {
        if (fresh && !j.styled) this.lod.warm(j.key); // the plain model: its builder starts from a near model, so the near parts are made too
        else {
          // a style of its own, a type that is never drawn far (police), or one already seen: the near parts (nearly free when they exist)
          const near = this.o.near!(j.type, j.variant, j.style);
          if (near) disposeModel(near);
          if (fresh) this.lod.warm(j.key, j.type, (): CarModel => this.o.far!(j.type, j.variant, j.style));
        }
      } catch { /* a type that cannot be made ahead is made at first sight, as before */ }
      const ms = this.now() - t0;
      if (ms > this.worstMs) this.worstMs = ms;
      this.made++;
      return true;
    }
  }
}
