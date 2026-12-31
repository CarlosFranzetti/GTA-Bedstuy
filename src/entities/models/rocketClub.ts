/**
 * CLUB2: who is on the floor at Aftersloth when the realistic people run: the five bodies painted for COYOTTO's crowd (CROWD2) and
 * crowd bodies already loaded, each in a colour of their own. Fetched and built here, handed to the room (`clubFolk`).
 */
import { clubFolk } from '@/world/interiors/clubFolk';
import type { PedSpec } from '@/textures/painters/ped';
import { PedLod } from './pedBodyHi';
import { buildNamed, NAMED, type Named } from './rocketNamed';
import { byNameOnly, isApart, rocketCount, rocketOptions, rocketTemplate, type RocketEntry } from './rocketPeople';
import type { RocketStock } from './rocketStock';

type Top = PedSpec['top']['kind'];
interface Look { dress?: string; sex: 'f' | 'm'; skin: string; top: [Top, string]; bottom: string }
/** 0 to 9 dance, 10 and 11 stand by the couches. Skin follows the body that is drawn; it is only asked for. */
const LOOKS: readonly Look[] = [
  { dress: 'Dressed_Satin', sex: 'f', skin: '#8a5a3c', top: ['dress', '#0e7a5c'], bottom: '#17141c' },
  { sex: 'm', skin: '#8a5a3c', top: ['jacket', '#c0392b'], bottom: '#1c1c22' },
  { dress: 'Dressed_Cream', sex: 'm', skin: '#4f321f', top: ['jacket', '#e6d3a8'], bottom: '#dcc99e' },
  { sex: 'f', skin: '#a06a48', top: ['hoodie', '#d9a520'], bottom: '#2b2a33' },
  { dress: 'Dressed_Jumpsuit', sex: 'f', skin: '#a06a48', top: ['dress', '#c2407a'], bottom: '#a53268' },
  { sex: 'm', skin: '#c49274', top: ['hoodie', '#6a3f9a'], bottom: '#3a3f4a' },
  { dress: 'Dressed_Coat', sex: 'f', skin: '#e0b090', top: ['jacket', '#b9803e'], bottom: '#1c1a1e' },
  { sex: 'm', skin: '#6e4028', top: ['jacket', '#1f7a7a'], bottom: '#4a3a2c' },
  { sex: 'f', skin: '#c9977a', top: ['jacket', '#2e5fb0'], bottom: '#6b2338' },
  { dress: 'Dressed_Waist', sex: 'm', skin: '#cc9c7e', top: ['jacket', '#20303e'], bottom: '#3a3d46' },
  { sex: 'f', skin: '#7a4a30', top: ['jacket', '#d9662b'], bottom: '#23232b' },
  { sex: 'm', skin: '#8a5a3c', top: ['hoodie', '#2f6b3a'], bottom: '#1d2233' },
];
const WALL = 2;
/** CLUB4: the patrons, the drunk ones, the couple and one in the restroom (places 12 on), in our own plain colours */
const EXTRA: readonly Look[] = [
  { sex: 'f', skin: '#8a5a3c', top: ['jacket', '#8a2438'], bottom: '#22222a' },
  { sex: 'm', skin: '#a06a48', top: ['hoodie', '#2b4f7a'], bottom: '#2a2a30' },
  { sex: 'm', skin: '#6e4028', top: ['jacket', '#5a5f3a'], bottom: '#1c1c22' },
  { sex: 'm', skin: '#e0b090', top: ['jacket', '#3a3f4a'], bottom: '#2b3140' },
  { sex: 'f', skin: '#c9977a', top: ['jacket', '#d9662b'], bottom: '#1d2233' },
  { sex: 'f', skin: '#4f321f', top: ['jacket', '#1f7a7a'], bottom: '#4a2b3c' },
  { sex: 'm', skin: '#cc9c7e', top: ['hoodie', '#7a2f2f'], bottom: '#3a3d46' },
  { sex: 'f', skin: '#7a4a30', top: ['jacket', '#6a3f9a'], bottom: '#23232b' },
  { sex: 'm', skin: '#8a5a3c', top: ['jacket', '#b08a3c'], bottom: '#1a1a20' },
  { sex: 'm', skin: '#4f321f', top: ['jacket', '#c2407a'], bottom: '#202028' },
  { sex: 'f', skin: '#a06a48', top: ['hoodie', '#e8e2d2'], bottom: '#33404f' },
  { sex: 'f', skin: '#e0b090', top: ['jacket', '#2f6b3a'], bottom: '#17141c' },
];
/** seconds a painted body is waited for before somebody from the crowd stands in */
export const DRESS_WAIT = 6;
/** clothes that say a job or a faith are not dealt out for a night out */
const NOT = ['hijab', 'kufi', 'cook', 'medic', 'hardhat', 'toolbelt'];

const spec = (i: number, l: Look): PedSpec => ({
  id: `club-${i}`, seed: `club-${i}`, role: 'shopkeeper', group: 'mx', sex: l.sex, age: 'adult', skin: l.skin,
  hair: 'short', hairColor: '#1b1612', hat: 'none', hatColor: '#222222', hatTrim: '#111111', hatLogo: '',
  face: { eyes: 'dot', brows: 'thick', mouth: 'smile' },
  top: { kind: l.top[0], color: l.top[1], trim: '#1a1a1c', sleeves: 'long', print: 'none', printColor: '#ffffff' },
  bottom: { kind: l.dress || l.top[0] !== 'dress' ? 'jeans' : 'skirt', color: l.bottom, trim: '#15151a' },
  shoes: { color: '#1c1a1a', sole: '#141414', accent: '#1c1a1a' }, gear: 'none', gearColor: '#334455', build: 'avg', weight: 0,
});

export function enableClubFolk(stock: Pick<RocketStock, 'isPinned'>): void {
  const loaded = (): RocketEntry[] => Array.from({ length: rocketCount() }, (_, i) => rocketTemplate(i)!.entry);
  /** what this room pinned itself, so that it lets go of nothing somebody else asked for */
  const mine = new Set<string>();
  const dress = LOOKS.flatMap((l) => (l.dress ? [l.dress] : []));
  clubFolk.current = {
    floor: LOOKS.length - WALL, wall: WALL,
    ask() {
      for (const n of dress) if (!stock.isPinned(n)) { mine.add(n); rocketOptions.want?.(n); }
    },
    make(i, waited, taken) {
      const extra = i >= LOOKS.length, l = extra ? EXTRA[(i - LOOKS.length) % EXTRA.length] : LOOKS[i];
      if (!l) return null;
      const all = loaded();
      let body = l.dress && !taken.has(l.dress) && all.some((e) => e.name === l.dress) ? l.dress : undefined;
      if (!body) {
        if (l.dress && waited < DRESS_WAIT) return null;
        // CLUB4: the extras are grown adults only (some of them drink, two of them kiss), and may share a body
        const fit = all.filter((e) => !isApart(e) && !byNameOnly(e) && !rocketOptions.reserved?.has(e.name)
          && (e.age === 'adult' || (!extra && e.age === 'young')) && !e.tags?.some((t) => NOT.includes(t)));
        let free = fit.filter((e) => !taken.has(e.name));
        if (extra && !free.some((e) => (e.sex ?? 'm') === l.sex)) free = fit;
        const same = free.filter((e) => (e.sex ?? 'm') === l.sex), pool = same.length ? same : free;
        body = pool[(i * 5) % Math.max(1, pool.length)]?.name;
      }
      if (!body) return null;
      (NAMED as Record<string, Named>)[`club-${i}`] = { body, hat: null, acc: [], note: 'CLUB2' };
      const m = buildNamed(spec(i, l), `club-${i}`, 0);
      if (!m) return null;
      // the close skin only right by the lens (ten close ones are four times the triangles of the old room), and no shadow pass:
      // the room is lit into its own colours and nobody's shadow is drawn on it
      const lod = m.group.getObjectByName('pedLod') as PedLod;
      lod.traverse((o) => { o.castShadow = false; });
      if (lod.levels[1]) lod.levels[1].distance = 2.2;
      if (lod.levels[2]) lod.levels[2].distance = 30;
      return m;
    },
    done() {
      for (const n of mine) rocketOptions.unwant?.(n);
      mine.clear();
    },
  };
}
