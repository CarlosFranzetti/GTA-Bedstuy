/**
 * CARS6 (docs/swarm/tasks/CARS6.md): the gate for the open-licensed cars that stand in for lofted bodies the owner voted down.
 * On in hosted and native builds, medium and high only; `VITE_CARS6=0` leaves them out. Phones, low and the single file keep ours, and
 * a car built before the files have arrived is ours too. This file stays small: the builder comes by dynamic import.
 * Models: Daniel Zhabotinsky, CC BY 4.0 (docs/CREDITS.md). Files: public/cars6/<key>.bin (scripts/cars6-bake.mjs).
 */
import type { CarParts } from './carBodies';
import type { IMaterialLibrary, VehicleSpec } from '@/world/types';
import type * as THREE from 'three';

/** file key to the car styles it replaces. Styles not listed (bus, limo, trucks, the upvoted ones) keep their lofted bodies. */
export const CAR_SET: Readonly<Record<string, readonly string[]>> = {
  sedan: ['sedan', 'unmarked'],
  saloon: ['coupe', 'towncar', 'livery', 'luxury'],
  cab: ['cab'],
  cop: ['cop'],
  suv: ['suv', 'bigsuv', 'crossover', 'copsuv'],
  pickup: ['pickup'],
  minitruck: ['minitruck'],
  hatch: ['hatch', 'hothatch'],
  wagon: ['wagon'],
  electric: ['evsedan'],
  muscle: ['muscle', 'pony'],
  tuner: ['jdmcoupe'],
  classic: ['classic', 'donk'],
  van: ['cargo', 'panelvan', 'dollar', 'minivan'],
};
const KEY_OF: Record<string, string> = {};
for (const [k, list] of Object.entries(CAR_SET)) for (const s of list) KEY_OF[s] = k;

export interface OpenSetEntry {
  parts(spec: VehicleSpec, style: string, refine: 1 | 2): CarParts;
  paint(materials: IMaterialLibrary, spec: VehicleSpec, style: string): THREE.Material;
}

const loaded = new Map<string, OpenSetEntry>();
let loading: Promise<void> | null = null;

export const carSetWanted = (): boolean => !!import.meta.env.VITE_HOSTED && import.meta.env.VITE_CARS6 !== '0';

/** Fetch the builder and every car (about 2.9 MB). Safe to call twice; a car whose file fails stays ours. */
export function preloadCarSet(): Promise<void> {
  if (!import.meta.env.VITE_HOSTED || !carSetWanted()) return Promise.resolve();
  loading ??= import('./carSetBuild')
    .then((m) => Promise.all(Object.keys(CAR_SET).map((key) =>
      m.loadSetCar(`${import.meta.env.BASE_URL}cars6/${key}.bin`).then((e) => { loaded.set(key, e); }).catch((err) => { console.warn(err); }))))
    .then(() => undefined)
    .catch((err) => { console.warn(err); });
  return loading;
}

/** The open model for a style, or null (not listed, switched off, or not here yet: the first call starts the download). */
export function openSetFor(style: string): OpenSetEntry | null {
  const key = KEY_OF[style];
  if (!key) return null;
  const hit = loaded.get(key);
  if (hit) return hit;
  void preloadCarSet();
  return null;
}

/** Tests and sheets: hand in a car read some other way (null takes it away). */
export function setCarSetEntry(key: string, e: OpenSetEntry | null): void { if (e) loaded.set(key, e); else loaded.delete(key); }

// start early on desktop, so the parked cars of the first block already have their bodies
if (import.meta.env.VITE_HOSTED && typeof window !== 'undefined' && !window.matchMedia?.('(pointer: coarse)').matches) void preloadCarSet();
