/** NPCLIFE: builds the system for a map (lazy chunk: only ever asked for by TrafficSystem.startNpc). */
import type { EventBus } from '@/core/Events';
import type { Graph, Lot } from '@/world/types';
import type { Vec2 } from '@/core/Math2';
import { createNpcLife, type NpcKnowledge, type NpcLife, type NpcOptions } from './NpcLife';

export interface LoadOptions extends Pick<NpcOptions, 'scene' | 'solid' | 'crosswalkIds' | 'lite'> { events: EventBus; sidewalks: Graph; lots: readonly Lot[]; real: boolean; givers?: NpcKnowledge['givers'] }

/** Landmarks (invented names) with a middle point, from the real map's landmark table; the grid map has none. */
export async function landmarkKnowledge(real: boolean): Promise<NpcKnowledge['landmarks']> {
  if (!real) return [];
  const { LANDMARKS } = await import('@/world/landmarks/landmarks');
  const skip = new Set(['subway', 'mural', 'depot', 'stationhouse']);
  return LANDMARKS.filter((l) => !skip.has(l.kind)).map((l) => ({ name: l.name, kind: l.kind, x: l.site.ax + l.site.fx * l.site.w / 2 + l.site.nx * l.site.d / 2, z: l.site.az + l.site.fz * l.site.w / 2 + l.site.nz * l.site.d / 2 }));
}

export async function loadNpcLife(o: LoadOptions): Promise<NpcLife> {
  const landmarks = await landmarkKnowledge(o.real);
  // the city's own bus stops (the furniture file is already fetched for the street props: one promise per page)
  const stops: Vec2[] = [];
  if (o.real) { const f = await (await import('@/world/roadnet/furnitureData')).loadRealFurniture(); if (f) for (let i = 0; i < f.busStops.length; i += 2) stops.push({ x: f.busStops[i], z: f.busStops[i + 1] }); }
  const { INTERIORS } = await import('@/world/interiors/defs');
  const keepClear = Object.values(INTERIORS).map((d) => ({ x: d.door.x, z: d.door.z }));
  return createNpcLife({ keepClear, scene: o.scene, solid: o.solid, crosswalkIds: o.crosswalkIds, lite: o.lite, stops, events: o.events, sidewalks: o.sidewalks, lots: o.lots, knowledge: { landmarks, givers: o.givers ?? [] } });
}
