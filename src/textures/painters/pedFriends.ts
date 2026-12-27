/**
 * The two friends (docs/swarm/tasks/FRIENDS1.md): what our own bodies wear on phones and on "Classic" (the realistic ones are baked already
 * dressed: scripts/rocketbox-losfiesta.mjs, -berserker.mjs). Weight 0 and not a civilian, so the crowd never draws them.
 */
import { registerSpec, pedVariantIndex, PED_SPECS, type PedSpec } from './ped';

export const LOS_SEED = 'cameo-losfiesta';
export const BERSERKER_SEED = 'cameo-berserker';

export const LOS_SPEC: PedSpec = {
  id: LOS_SEED, seed: LOS_SEED, role: 'shopkeeper', group: 'mx', sex: 'm', age: 'adult',
  skin: '#c99676', hair: 'short', hairColor: '#2a211c', hat: 'none', hatColor: '#2a211c', hatTrim: '#2a211c', hatLogo: '',
  face: { eyes: 'dot', brows: 'thick', mouth: 'flat', mustache: true, stubble: true },
  top: { kind: 'jacket', style: 'track', color: '#50382a', trim: '#decdb2', sleeves: 'long', print: 'none', printColor: '#decdb2', under: '#6a7568' },
  bottom: { kind: 'trousers', cut: 'baggy', color: '#50382a', trim: '#decdb2' },
  shoes: { color: '#d8d0c2', sole: '#8a8478', accent: '#50382a' },
  gear: 'none', gearColor: '#334455', build: 'slim', weight: 0,
};

export const BERSERKER_SPEC: PedSpec = {
  id: BERSERKER_SEED, seed: BERSERKER_SEED, role: 'shopkeeper', group: 'me', sex: 'm', age: 'adult',
  skin: '#c0906c', hair: 'short', hairColor: '#1e1a19', hat: 'none', hatColor: '#1e1a19', hatTrim: '#1e1a19', hatLogo: '',
  face: { eyes: 'dot', brows: 'thick', mouth: 'flat', mustache: true, stubble: true },
  top: { kind: 'hoodie', color: '#4a4239', trim: '#2f2a24', sleeves: 'long', print: 'none', printColor: '#888888' },
  bottom: { kind: 'trousers', color: '#1b1b1d', trim: '#0e0e10' },
  shoes: { color: '#369c94', sole: '#e8e4da', accent: '#1b1b1d' },
  gear: 'none', gearColor: '#334455', build: 'avg', weight: 0,
};

/** the variant index of one of them, registered on first use */
export function friendVariant(spec: PedSpec): number {
  return PED_SPECS.some((s) => s.id === spec.id) ? pedVariantIndex(spec.id) : registerSpec(spec);
}
