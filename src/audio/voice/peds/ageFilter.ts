/**
 * Who may say what, by age. `minor` comes from the pedestrian's own age (not from the voice: one young voice serves both
 * teenagers and people in their twenties). Children and teenagers never get a line about alcohol, cannabis, dating,
 * brokers or rent (and its relations: leases, landlords, tenants), tobacco or gambling.
 */
import type { Persona, PedVoiceGroup } from './groups';

export type Minor = 'child' | 'teen' | null;

const ADULT_TOPICS = new RegExp('\\b(' + [
  // alcohol, tobacco, gambling
  'got a light', 'lighter', 'beers?', 'wines?', 'liquor', 'drinks?', 'drinking', 'drunk', 'cocktails?', 'mimosas?', 'rum', 'whiske?y', 'vodka', 'tequila', 'hungover', 'bar', 'bars', 'last call', 'cigarettes?', 'lottery',
  // cannabis
  'weed', 'cannabis', 'dispensary', 'kush', 'edibles?', 'gummies', 'blunts?', 'smok(?:e|es|ed|ing)',
  // dating and marriage
  'dat(?:e|es|ed|ing)', 'boyfriends?', 'girlfriends?', 'husbands?', 'wife', 'engaged', 'proposed', 'wedding', 'weddings', 'divorce', 'flirt\\w*', 'kiss\\w*', 'sexy', 'just friends',
  // brokers and rent
  'brokers?', 'rent', 'rents', 'rented', 'renting', 'lease[ds]?', 'landlords?', 'tenants?',
].join('|') + ')\\b', 'i');

/** Lines that only make sense from a grown-up (a child saying "my grandson wants an app"). Teenagers are not checked. */
const GROWN_UP = /\b(my kids?|mine wants|my grandson|thirty-two|i pay taxes|have jobs|work from home)\b/i;

export function isAdultTopic(text: string): boolean { return ADULT_TOPICS.test(text); }

/**
 * May this voice group, on a person of this age, say this line? A line with no personas is anybody's. A child only takes
 * lines written for kids or for anybody; a teenager only lines for the young, kids or anybody.
 */
export function mayVoice(line: { text: string; personas: readonly Persona[] }, group: PedVoiceGroup, minor: Minor): boolean {
  if (minor) {
    if (isAdultTopic(line.text) || (minor === 'child' && GROWN_UP.test(line.text))) return false;
    return !line.personas.length || line.personas.includes('kid') || (minor === 'teen' && line.personas.includes('young'));
  }
  return !line.personas.length || line.personas.some((p) => group.personas.includes(p));
}
