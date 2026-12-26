/**
 * MCBIBBIMS: a cameo (docs/swarm/tasks/MCBIBBIMS.md). His spec: what our own body wears on phones and on "Classic"
 * (the realistic one is baked already dressed: scripts/rocketbox-mcbibbims.mjs). Weight 0 and not a civilian, so the crowd never draws him.
 */
import { registerSpec, pedVariantIndex, PED_SPECS, type PedSpec } from './ped';

export const MCBIBBIMS_SEED = 'cameo-mcbibbims';
export const MCBIBBIMS_NAME = 'McBibbims';

export const MCBIBBIMS_SPEC: PedSpec = {
  id: MCBIBBIMS_SEED, seed: MCBIBBIMS_SEED, role: 'shopkeeper', group: 'me', sex: 'm', age: 'adult',
  skin: '#c6976f', hair: 'short', hairColor: '#0f0d0d', hat: 'church', hatColor: '#c4a574', hatTrim: '#5a4330', hatLogo: '',
  face: { eyes: 'dot', brows: 'thick', mouth: 'flat', mustache: true, stubble: true, glasses: '#141416' },
  top: { kind: 'jacket', style: 'overcoat', color: '#1b2136', trim: '#171a24', sleeves: 'long', print: 'none', printColor: '#c9a24a', under: '#55565c' },
  bottom: { kind: 'trousers', cut: 'baggy', color: '#141418', trim: '#0a0a0c' },
  shoes: { color: '#121214', sole: '#0a0a0a', accent: '#202024' },
  gear: 'none', gearColor: '#334455', build: 'avg', weight: 0,
};

/** his variant index, registered on first use */
export function mcbibbimsVariant(): number {
  return PED_SPECS.some((s) => s.id === MCBIBBIMS_SEED) ? pedVariantIndex(MCBIBBIMS_SEED) : registerSpec(MCBIBBIMS_SPEC);
}
