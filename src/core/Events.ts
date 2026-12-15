/** Typed pub/sub. Systems that must not import each other talk through this. */
import type { Vec2 } from './Math2';

/**
 * hitParked: repeated ramming of parked / civilian cars. sidewalkDriving: driving on the pavement near pedestrians.
 * (hitVehicle is a single bump: it adds no stars but resets the decay timer.)
 * On foot (src/game/combat): assault = a punch that put someone down in view of others (a little heat), thrownHit = a bottle or
 * brick that put someone down (more), gunshot = a pistol shot anyone could hear (a lot).
 */
export type CrimeType = 'hitPed' | 'hitCop' | 'hitVehicle' | 'carjack' | 'hitParked' | 'sidewalkDriving' | 'assault' | 'thrownHit' | 'gunshot'
  /** POLICE2: a landed punch or shove that did not put anyone down (PoliceSystem raises it from `pedHit`), and running a red light in front of a cop */
  | 'punch' | 'redLight'
  /** CARFIRE: a wrecked car blew up near the player */
  | 'explosion';

export interface GameEvents {
  /** Something the cops care about. */
  crime: { type: CrimeType; pos: Vec2 };
  /** Physical impact between bodies; `strength` is relative closing speed in m/s. */
  impact: { a: string; b: string; strength: number; pos: Vec2 };
  enterVehicle: { vehicleId: string };
  exitVehicle: { vehicleId: string };
  /** DOORS: a car door swings open (open true) or has just shut (false) during the player's entry (entering) or exit; the sounds for the two moments main.ts does not already play are timed to it */
  carDoor: { vehicleId: string; open: boolean; entering: boolean; type: string };
  horn: { pos: Vec2 };
  wantedChanged: { stars: number };
  /** POLICE2: the player was arrested. `fine` is what was taken, `stars` the level they had. Missions fail on it; the host shows the card. */
  busted: { stars: number; fine: number };
  /** Player asked the radio to change station. */
  radioNext: Record<string, never>;
  /** Fired once when the player first interacts (needed to start WebAudio). */
  userGesture: Record<string, never>;
  pedKnockedDown: { id: string; pos: Vec2 };
  /** On-foot combat (src/game/combat): the player hit a pedestrian. `down` is true when it put them on the ground. */
  pedHit: { id: string; pos: Vec2; by: 'fist' | 'thrown' | 'shot'; down: boolean };
  /** A pistol shot was fired (the muzzle position). */
  gunshot: { pos: Vec2 };
  /** CARFIRE: a car exploded at `pos`; `dist` is how far the listener (the player) is from it, m. */
  explosion: { pos: Vec2; dist: number };
  /** A pedestrian says something short out loud (PedSocial). Speak it with PedVoice (src/audio/voice/PedVoice.ts) and show the subtitle. */
  pedBark: { id: string; text: string; kind: string; pos: Vec2; pitch: number; rate: number; sex: 'm' | 'f' | 'x'; age: 'kid' | 'teen' | 'adult' | 'old'; /** 0..1 how loud: shouts are 1, small talk 0.6 */ loud: number };
  /** Mission framework (src/game/missions). */
  'mission:started': { id: string; title: string; blurb: string };
  'mission:objective': { id: string; index: number; total: number; text: string };
  'mission:completed': { id: string; title: string; cash: number; message: string; totalCash: number };
  'mission:failed': { id: string; title: string; reason: string; message: string };
  'mission:twist': { id: string; text: string };
  'mission:abandoned': { id: string };
  /** Story delivery: a dialogue line (speaker + text), a letterbox beat, a fork decision. */
  'mission:subtitle': { id: string; who: string; text: string };
  'mission:beat': { id: string; seconds: number };
  'mission:choice': { id: string; fork: string; flag: string; label: string };
  /** Interiors, record shop and DJ game (src/world/interiors, src/game/DjGame.ts, src/ui/ShopUi.ts). */
  'interior:entered': { id: string };   // 'wax-deli' | 'aftersloth' | 'home'
  'interior:exited': { id: string };
  'shop:bought': { recordId: string; price: number; shop: string };
  'shop:sold': { recordId: string; price: number; shop: string };
  'record:pressed': { recordId: string };
  'dj:setFinished': { venue: string; score: number; minutes: number };
}

type Handler<T> = (payload: T) => void;

export class EventBus {
  private handlers = new Map<keyof GameEvents, Set<Handler<unknown>>>();
  on<K extends keyof GameEvents>(type: K, fn: Handler<GameEvents[K]>): () => void {
    let set = this.handlers.get(type);
    if (!set) { set = new Set(); this.handlers.set(type, set); }
    set.add(fn as Handler<unknown>);
    return () => { set!.delete(fn as Handler<unknown>); };
  }
  emit<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): void {
    this.handlers.get(type)?.forEach((fn) => fn(payload));
  }
}
