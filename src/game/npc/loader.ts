/** NPCLIFE: builds the system for a map (lazy chunk: only ever asked for by TrafficSystem.startNpc). */
import type { EventBus } from '@/core/Events';
import type { Graph, Lot } from '@/world/types';
import type { Vec2 } from '@/core/Math2';
import { createNpcLife, type NpcKnowledge, type NpcLife, type NpcOptions } from './NpcLife';
import type { CameoHost } from './mcbibbims';

export interface LoadOptions extends Pick<NpcOptions, 'scene' | 'solid' | 'crosswalkIds' | 'crossings' | 'lite'> { cameo?: CameoHost; streetAt?: (p: Vec2) => string; lights?: import('@/game/sidejobs/world').Lights; events: EventBus; sidewalks: Graph; lots: readonly Lot[]; real: boolean; givers?: NpcKnowledge['givers'] }

/** Landmarks (invented names) with a middle point, from the real map's landmark table; the grid map has none. */
export async function landmarkKnowledge(real: boolean): Promise<NpcKnowledge['landmarks']> {
  if (!real) return [];
  const { LANDMARKS } = await import('@/world/landmarks/landmarks');
  const skip = new Set(['subway', 'mural', 'depot', 'stationhouse']);
  return LANDMARKS.filter((l) => !skip.has(l.kind)).map((l) => ({ name: l.name, kind: l.kind, x: l.site.ax + l.site.fx * l.site.w / 2 + l.site.nx * l.site.d / 2, z: l.site.az + l.site.fz * l.site.w / 2 + l.site.nz * l.site.d / 2 }));
}

/**
 * MCBIBBIMS: the cameo promoter (mcbibbims.ts). On in hosted builds, `VITE_MCBIBBIMS=0` leaves him out (the rule of cameoOn.ts); needs the street life and the real map.
 */
// spelled out here, not imported: the bundler only drops his chunk when the test is in this file
export const MCBIBBIMS_ON: boolean = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_MCBIBBIMS !== '0';

/**
 * FRIENDS1: Los Fiesta and Berserker Berkshire (friends.ts). On in hosted builds, `VITE_FRIENDS=0` leaves them out; the street life and the real map.
 */
export const FRIENDS_ON: boolean = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_FRIENDS !== '0';

/** CROWD: people asking for change and the bar COYOTTO (crowd/crowd.ts). On in hosted builds on the real map; `VITE_CROWD=0` leaves it out. */
export const CROWD_ON: boolean = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_CROWD !== '0';

/** TACOTRUCK: the parked truck on Throop (tacoTruck.ts). On in hosted builds on the real map; `VITE_TACO=0` leaves it out. */
export const TACO_ON: boolean = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_TACO !== '0';

/** AMBULANCE: the volunteer corps's ambulance at Marcus Garvey and Greene (ambulance.ts). On in hosted builds on the real map; `VITE_AMBULANCE=0` leaves it out. */
export const AMBULANCE_ON: boolean = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_AMBULANCE !== '0';

/** SIDEJOBS: the ambulance and taxi jobs (game/sidejobs). On in hosted builds, both maps; `VITE_SIDEJOBS=0` leaves them out. */
export const SIDEJOBS_ON: boolean = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_SIDEJOBS !== '0';

export async function loadNpcLife(o: LoadOptions): Promise<NpcLife> {
  const landmarks = await landmarkKnowledge(o.real);
  // the city's own bus stops (the furniture file is already fetched for the street props: one promise per page)
  const stops: Vec2[] = [];
  if (o.real) { const f = await (await import('@/world/roadnet/furnitureData')).loadRealFurniture(); if (f) for (let i = 0; i < f.busStops.length; i += 2) stops.push({ x: f.busStops[i], z: f.busStops[i + 1] }); }
  const { INTERIORS } = await import('@/world/interiors/defs');
  const keepClear = Object.values(INTERIORS).map((d) => ({ x: d.door.x, z: d.door.z }));
  const npc = createNpcLife({ keepClear, scene: o.scene, solid: o.solid, crosswalkIds: o.crosswalkIds, crossings: o.crossings, lite: o.lite, stops, events: o.events, sidewalks: o.sidewalks, lots: o.lots, knowledge: { landmarks, givers: o.givers ?? [] } });
  if (MCBIBBIMS_ON && o.real && o.cameo) {
    const { McBibbimsRegular } = await import('./mcbibbims');
    npc.cameo = new McBibbimsRegular({ host: o.cameo, record: INTERIORS.deli.door, club: INTERIORS.club.door, props: npc.props, scene: o.scene });
  }
  if (FRIENDS_ON && o.real && o.cameo) {
    const { Friends } = await import('./friends');
    npc.friends = new Friends({ host: o.cameo, record: INTERIORS.deli.door, scene: o.scene, lite: o.lite, sunrise: MCBIBBIMS_ON });
  }
  if (CROWD_ON && o.real && o.cameo) {
    const { Crowd } = await import('./crowd/crowd');
    npc.crowd = new Crowd({ host: o.cameo, events: o.events, scene: o.scene, props: npc.props, most: o.lite ? 6 : 14 });
  }
  if (TACO_ON && o.real && o.cameo) {
    const { TacoTruck } = await import('./tacoTruck');
    npc.taco = new TacoTruck({ host: o.cameo, scene: o.scene, lite: o.lite });
  }
  if (AMBULANCE_ON && o.real && o.cameo) {
    const { Ambulance } = await import('./ambulance');
    npc.ambulance = new Ambulance({ host: o.cameo, events: o.events, scene: o.scene });
  }
  if (TACO_ON && CROWD_ON && o.real && o.cameo) {   // STREET2: the man who says sorry to bother you, outside the truck and the bar
    const { Asker } = await import('./asker');
    npc.asker = new Asker({ host: o.cameo, events: o.events, hush: (s) => npc.crowd?.hush(s) });
  }
  if (SIDEJOBS_ON && o.cameo) {
    const { SideJobs } = await import('@/game/sidejobs/system');
    const { sideJobPlaces } = await import('@/game/sidejobs/places');
    const p = await sideJobPlaces(o.real, o.lots, landmarks);
    npc.sideJobs = new SideJobs({ host: o.cameo, events: o.events, graph: o.sidewalks, crosswalks: o.crosswalkIds, crossings: o.crossings, lights: o.lights,
      streetAt: o.streetAt ?? (() => 'the next street'), places: p.places, clinics: p.clinics });
  }
  return npc;
}
