/**
 * OPENCAR (25 Dec 2026): the gate for cars built from an openly licensed mesh instead of our lofted bodies.
 * OFF unless the address carries `?opencars=1`, and only on the hosted and native builds (the single-file build drops the import
 * below at build time, so it does not grow). The mesh is fetched from `public/opencar/`, never bundled. Medium and high tiers only
 * (the caller checks the tier). This file stays tiny: the builder and the data arrive by dynamic import.
 */
import type * as THREE from 'three';
import type { CarModel } from './carModel';

export interface OpenCarArgs {
  group: THREE.Group;
  /** our sedan's size in metres and its axle places (z, nose at -z): the mesh is fitted to them */
  length: number; width: number;
  axleFront: number; axleRear: number;
  paint: THREE.Material; glass: THREE.Material;
  headMat: THREE.Material; tailMat: THREE.Material;
}
export interface OpenCarBuilt { wheels: THREE.Object3D[]; steerPivots: THREE.Object3D[]; headlights: THREE.Mesh[]; taillights: THREE.Mesh[]; paintMeshes: THREE.Mesh[]; wheelRadius: number; ownMaterials: THREE.Material[] }
export type OpenCarBuilder = (a: OpenCarArgs) => OpenCarBuilt;
export type { CarModel };

let builder: OpenCarBuilder | null = null;
let asked = false;

export function openCarsWanted(): boolean {
  if (!import.meta.env.VITE_HOSTED) return false;
  try { return typeof location !== 'undefined' && new URLSearchParams(location.search).get('opencars') === '1'; } catch { return false; }
}

/** The builder once the mesh has arrived, else null (cars made before that are ours). The first call starts the download. */
export function openCarBuilder(): OpenCarBuilder | null {
  if (builder || asked) return builder;
  asked = true;
  if (import.meta.env.VITE_HOSTED && openCarsWanted()) {
    void import('./openCarBuild').then((m) => m.loadOpenCar(`${import.meta.env.BASE_URL}opencar/fairheaven80.bin`)).then((b) => { builder = b; }).catch(() => { builder = null; });
  }
  return builder;
}

/** Tests and sheets: hand in a builder made from bytes read some other way (null takes it away). */
export function setOpenCarBuilder(b: OpenCarBuilder | null): void { builder = b; asked = b !== null; }
