/** SIDEJOBS: the places a fare can name and the doors a patient is taken to, all by their names in the game. */
import type { Lot } from '@/world/types';
import { INTERIORS } from '@/world/interiors/defs';
import { AMBULANCE_SPOT } from '@/game/npc/ambulanceSpot';
import { COYOTTO } from '@/game/npc/crowd/crowdData';
import type { Place } from './world';

const HOSPITAL = 'wexcombe-medical-center';

export async function sideJobPlaces(real: boolean, lots: readonly Lot[], landmarks: ReadonlyArray<{ name: string; kind: string; x: number; z: number }>): Promise<{ places: () => Place[]; clinics: () => Place[] }> {
  const door = (id: keyof typeof INTERIORS, name?: string): Place[] => { const d = INTERIORS[id]; return d ? [{ name: name ?? d.name, x: d.door.x, z: d.door.z }] : []; };
  const own: Place[] = [];
  const clinics: Place[] = [];
  if (real) {
    const { LANDMARKS } = await import('@/world/landmarks/landmarks');
    const h = LANDMARKS.find((l) => l.id === HOSPITAL);
    if (h) { const s = h.site; clinics.push({ name: h.name, x: s.ax + s.fx * s.w / 2 + s.nx * -2.2, z: s.az + s.fz * s.w / 2 + s.nz * -2.2 }); }
    clinics.push({ name: 'the volunteer station', x: AMBULANCE_SPOT.x, z: AMBULANCE_SPOT.z });
    own.push({ name: 'Coyotto', x: COYOTTO.x, z: COYOTTO.z });
    for (const l of landmarks) if (l.kind !== 'facade' && l.kind !== 'hospital' && l.name) own.push({ name: l.name, x: l.x, z: l.z });
  } else {
    const { placesFromLots } = await import('@/ui/MapScreen');
    for (const p of placesFromLots(lots)) if (p.label) own.push({ name: p.label.replace(/…$/, ''), x: p.x, z: p.z });   // the map cuts long names short
    clinics.push(...door('home', 'the Throop Avenue clinic'));
  }
  // the doors are read when asked: the arcade adds its own when it is built, and the real map moves the others
  return { places: () => [...own, ...door('deli'), ...door('arcade', 'Lost Quarter')], clinics: () => clinics };
}
