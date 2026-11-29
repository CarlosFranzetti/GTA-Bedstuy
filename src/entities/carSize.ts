/**
 * CARSIZE (29 Nov 2026): the game's cars at "pack size, SUV and pickup lowered" (owner's choice after the CARSCALE sheets).
 * Every vehicle size in VEHICLE_SPECS and in the STYLES dims table goes through `packSize`, so there is one place to change.
 * Pure data and no imports: both Vehicle.ts and models/carBodies.ts use it.
 */

/** Sedan to pack sedan (5.37 x 2.06 x 1.47 m, measured numbers only; nothing from the pack is used). */
export const PACK_FACTORS = { L: 1.114, W: 1.126, H: 1.021 } as const;

/**
 * THE ONE SWITCH for trucks and the bus. true = the owner's pick applied to every class (bus 13.9 m x 2.92 m, box truck 7.8 x 2.75 m).
 * false = the heavy types keep today's length and width (see CARSIZE.md for why the lead may want to ask him).
 */
export const HEAVY_AT_PACK_SCALE = true;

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
  return HEAVY_KEYS.has(key) && !HEAVY_AT_PACK_SCALE ? 1 : PACK_FACTORS.W;
}

const r3 = (v: number): number => Math.round(v * 1000) / 1000;

/** Today's size of a vehicle (type or STYLES key) as the new size. */
export function packSize(key: string, d: Dims): Dims {
  if (HEAVY_KEYS.has(key) && !HEAVY_AT_PACK_SCALE) return { ...d };
  return {
    L: r3(d.L * PACK_FACTORS.L),
    W: r3(d.W * PACK_FACTORS.W),
    H: SUVLIKE_HEIGHT[key] ?? r3(d.H * PACK_FACTORS.H),
  };
}
