/**
 * MCBIBBIMS: a cameo (docs/swarm/tasks/MCBIBBIMS.md). His spec: what our own body wears on phones and on "Classic"
 * (the realistic one is baked already dressed: scripts/rocketbox-mcbibbims.mjs). Weight 0 and not a civilian, so the crowd never draws him.
 */
import { registerSpec, pedVariantIndex, PED_SPECS, type PedSpec } from './ped';

export const MCBIBBIMS_SEED = 'cameo-mcbibbims';
export const MCBIBBIMS_NAME = 'McBibbims';

export const MCBIBBIMS_SPEC: PedSpec = {
  id: MCBIBBIMS_SEED, seed: MCBIBBIMS_SEED, role: 'shopkeeper', group: 'me', sex: 'm', age: 'adult',
  skin: '#c6976f', hair: 'short', hairColor: '#0f0d0d', hat: 'church', hatColor: '#e6d698', hatTrim: '#b09652', hatLogo: '',
  face: { eyes: 'dot', brows: 'thick', mouth: 'flat', mustache: true, stubble: true, glasses: '#141416' },
  top: { kind: 'jacket', style: 'overcoat', color: '#decd8c', trim: '#8a763e', sleeves: 'long', print: 'none', printColor: '#c9a24a', under: '#55565c' },
  bottom: { kind: 'trousers', cut: 'baggy', color: '#141418', trim: '#0a0a0c' },
  shoes: { color: '#121214', sole: '#0a0a0a', accent: '#202024' },
  gear: 'none', gearColor: '#334455', build: 'avg', weight: 0,
};

/** MCBIBBIMS5, 9 p.m. to 4 a.m.: all black, the shirt excepted (the realistic body reads the "-night" id; the seed is the same man) */
export const MCBIBBIMS_NIGHT_SPEC: PedSpec = {
  ...MCBIBBIMS_SPEC, id: `${MCBIBBIMS_SEED}-night`, hatColor: '#231f1d', hatTrim: '#0e0e10',
  top: { ...MCBIBBIMS_SPEC.top, color: '#1b1b1e', trim: '#34343a' },
};

/** his variant index for one outfit, registered on first use */
export function mcbibbimsVariant(night = false): number {
  const spec = night ? MCBIBBIMS_NIGHT_SPEC : MCBIBBIMS_SPEC;
  return PED_SPECS.some((s) => s.id === spec.id) ? pedVariantIndex(spec.id) : registerSpec(spec);
}
