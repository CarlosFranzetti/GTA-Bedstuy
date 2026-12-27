/**
 * REFILL: people out together. About a third of the crowd is with somebody, more of it towards evening: two women or two men of the
 * same household, a man with his boys, friends, a couple, a parent with a child. This module only says how many and who; TrafficSystem
 * deals them and `Pedestrian` walks them side by side. Pure.
 */
import { PED_SPECS } from '@/textures/painters/ped';
import type { PedSpec } from '@/textures/painters/ped';
import type { Rng } from '@/core/Rng';

/** the switch: false gives the crowd as it was (groups only in the opening crowd, then everybody alone) */
export const PEDS_TOGETHER = true;

/** the share of people out who are with somebody, by hour */
export function companyShare(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  if (h < 5) return 0.3;
  if (h < 9) return 0.22;
  if (h < 16) return 0.3;
  if (h < 23) return 0.42;
  return 0.3;
}

/** the neighbours are seldom out alone: how often one who would be is given company (the overall share still holds: others get less of it) */
export const HOUSEHOLD_TOGETHER = 0.75;
export const isNeighbour = (id: string): boolean => PED_SPECS.some((s) => s.id === id && s.group === 'hj');

/** Who the others are, after the first: one filter for each. Empty: this person goes alone. */
export function companionsFor(leaderId: string, size: number, hour: number, rng: Rng): Array<(s: PedSpec) => boolean> {
  const lead = PED_SPECS.find((s) => s.id === leaderId);
  if (!lead || size < 2) return [];
  const age = lead.age ?? 'adult', female = lead.sex === 'f', day = hour >= 7 && hour < 20;
  const grown = (s: PedSpec): boolean => (s.age ?? 'adult') === 'adult' || s.age === 'old';
  const all = (n: number, want: (s: PedSpec) => boolean): Array<(s: PedSpec) => boolean> => Array.from({ length: n }, () => want);
  // a child dealt first gets a grown-up, who leads: a man for the neighbours' boys
  if (age === 'kid') return [(s) => (lead.group === 'hj' ? s.group === 'hj' && s.sex !== 'f' : s.group !== 'hj') && grown(s)];
  // the neighbours keep their own company: the women together, the men together or with their boys
  if (lead.group === 'hj') {
    if (age === 'teen') return [];
    if (female) return all(size - 1, (s) => s.group === 'hj' && s.sex === 'f' && grown(s));
    if (day && rng.next() < 0.45) return all(size - 1, (s) => s.group === 'hj' && s.sex !== 'f' && s.age === 'kid');
    return all(size - 1, (s) => s.group === 'hj' && s.sex !== 'f' && grown(s));
  }
  if (age === 'teen') return all(size - 1, (s) => s.group !== 'hj' && s.age === 'teen');
  const r = rng.next();
  // (the roster has one child outside the neighbours, so a parent with a child is kept rare and to the groups it can pass with)
  if (r < 0.15 && day && age === 'adult' && (lead.group === 'ea' || lead.group === 'mx' || lead.group === 'wh')) return [(s) => s.group !== 'hj' && s.age === 'kid'];
  if (r < 0.5 && lead.sex !== 'x') return [(s) => s.group !== 'hj' && grown(s) && s.sex === (female ? 'm' : 'f')];
  return all(size - 1, (s) => s.group !== 'hj' && grown(s));
}
