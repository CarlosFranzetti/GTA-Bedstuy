/**
 * CUTDROP: scenes that live outside `scenes.ts` because a build may be made without them (the friends' scene comes with the friends'
 * code, and leaves with it). Whoever owns one adds it here when its own code loads; `Cutscenes.play(id)` finds it by id.
 */
import type { Scene } from './types';

const extra = new Map<string, Scene>();
export function addScene(scene: Scene): void { extra.set(scene.id, scene); }
export function removeScene(id: string): void { extra.delete(id); }
export const extraScene = (id: string): Scene | undefined => extra.get(id);
export const extraSceneIds = (): string[] => [...extra.keys()];

/** CUTPREP: the game's scene player, for code outside main.ts that has a scene of its own to start (`Cutscenes` puts itself here). */
export interface SceneRunner {
  /** false: cutscenes are switched off, or this page never plays one */
  readonly allowed: boolean;
  plan(id: string): readonly unknown[];
  play(id: string): boolean;
}
export const sceneRunner: { current: SceneRunner | null } = { current: null };
