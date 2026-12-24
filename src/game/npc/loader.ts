/** NPCLIFE: builds the system for a map (lazy chunk: only ever imported behind NPC_LIFE_LOADABLE). */
import type { EventBus } from '@/core/Events';
import type { Graph, Lot } from '@/world/types';
import { createNpcLife, type NpcKnowledge, type NpcLife } from './NpcLife';

export interface LoadOptions { events: EventBus; sidewalks: Graph; lots: readonly Lot[]; real: boolean; givers?: NpcKnowledge['givers'] }

/** Landmarks (invented names) with a middle point, from the real map's landmark table; the grid map has none. */
export async function landmarkKnowledge(real: boolean): Promise<NpcKnowledge['landmarks']> {
  if (!real) return [];
  const { LANDMARKS } = await import('@/world/landmarks/landmarks');
  const skip = new Set(['subway', 'mural', 'depot', 'stationhouse']);
  return LANDMARKS.filter((l) => !skip.has(l.kind)).map((l) => ({ name: l.name, kind: l.kind, x: l.site.ax + l.site.fx * l.site.w / 2 + l.site.nx * l.site.d / 2, z: l.site.az + l.site.fz * l.site.w / 2 + l.site.nz * l.site.d / 2 }));
}

export async function loadNpcLife(o: LoadOptions): Promise<NpcLife> {
  const landmarks = await landmarkKnowledge(o.real);
  return createNpcLife({ events: o.events, sidewalks: o.sidewalks, lots: o.lots, knowledge: { landmarks, givers: o.givers ?? [] } });
}
