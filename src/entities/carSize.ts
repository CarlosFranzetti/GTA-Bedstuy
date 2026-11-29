/**
 * CARSIZE (29 Nov 2026): the game's cars at "pack size, SUV and pickup lowered" (owner's choice after the CARSCALE sheets).
 * Every vehicle size in VEHICLE_SPECS and in the STYLES dims table goes through `packSize`, so there is one place to change.
 * Pure data and no imports: both Vehicle.ts and models/carBodies.ts use it.
 */

/** Sedan to pack sedan (5.37 x 2.06 x 1.47 m, measured numbers only; nothing from the pack is used). */
export const PACK_FACTORS = { L: 1.114, W: 1.126, H: 1.021 } as const;

/**
 * CARSIZE2 (29 Nov 2026): ONE uniform shrink of every car (length, width, height, the lowered SUV and pickup too) so the pack proportions
 * fit the real 9.1 m streets. The owner allowed up to 5 percent. 0.95 is the smallest that gives 0.35 m to the centre line and 0.25 m to a
 * parked sedan on 9.1 m (needs R <= (4.55 - 0.03 - 0.6) / 2 = 1.96 m; the pack sedan is 2.061 m). Wheel radius is not scaled.
 */
export const STREET_FIT_SCALE = 0.95;

/** The factors applied to today's sizes: pack factors times STREET_FIT_SCALE (sedan 4.82 x 1.83 x 1.44 -> 5.10 x 1.96 x 1.40). */
export const FINAL_FACTORS = {
  L: PACK_FACTORS.L * STREET_FIT_SCALE,
  W: PACK_FACTORS.W * STREET_FIT_SCALE,
  H: PACK_FACTORS.H * STREET_FIT_SCALE,
} as const;

/**
 * THE ONE SWITCH for trucks and the bus. true = the pack factors applied to every class (bus 13.9 m x 2.92 m, box truck 7.8 x 2.75 m).
 * false (CARSIZE2, the lead's reading of the owner's 29 Nov answer) = the heavy types keep today's size exactly, no shrink either.
 */
export const HEAVY_AT_PACK_SCALE = false;

/** Trucks and buses: the types HEAVY_AT_PACK_SCALE decides about (vans and passenger cars always take the pack factors). */
export const HEAVY_KEYS: ReadonlySet<string> = new Set([
  'boxtruck', 'bus', 'garbage', 'schoolbus', 'towtruck', 'flatbed', 'foodtruck', 'sweeper', 'bucket', 'stepvan', 'icecream',
]);

/** SUVs and pickups: height set directly (about 1.10 to 1.12 times the new 1.47 m sedan) instead of the height factor. */
export const SUVLIKE_HEIGHT: Readonly<Record<string, number>> = {
  suv: 1.65, bigsuv: 1.65, copsuv: 1.65, crossover: 1.62, pickup: 1.62, minitruck: 1.62, wedgetruck: 1.65,
};

export interface Dims { L: number; W: number; H: number }

/** The width factor applied to a type (1 for heavy types when HEAVY_AT_PACK_SCALE is off): fixed-width parts of the truck and bus builders (cab, track) follow it. */
export function widthFactor(key: string): number {
  return HEAVY_KEYS.has(key) && !HEAVY_AT_PACK_SCALE ? 1 : FINAL_FACTORS.W;
}

const r3 = (v: number): number => Math.round(v * 1000) / 1000;

/** Today's size of a vehicle (type or STYLES key) as the new size. */
export function packSize(key: string, d: Dims): Dims {
  if (HEAVY_KEYS.has(key) && !HEAVY_AT_PACK_SCALE) return { ...d };
  return {
    L: r3(d.L * FINAL_FACTORS.L),
    W: r3(d.W * FINAL_FACTORS.W),
    H: r3((SUVLIKE_HEIGHT[key] ?? d.H * PACK_FACTORS.H) * STREET_FIT_SCALE),
  };
}
