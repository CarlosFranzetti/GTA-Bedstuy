/**
 * CUTSCENE: short scenes played in the running game with the real street, people and cars. A scene is data only (`scenes.ts`).
 * Points are [out, up, south] in metres from an anchor: `out` runs from the building toward the roadway, `south` along +z, so one
 * scene fits both maps (home stands on the west side of Throop on one and on the east side on the other).
 */
export type P3 = readonly [out: number, up: number, south: number];
/** [out, south] on the ground. */
export type P2 = readonly [out: number, south: number];

export type MapName = 'real' | 'grid';
/** `junction`: the middle of Throop Ave x Kosciuszko St, out = east. The others: the sidewalk in front of the door; `tay` is where he waits, along from the laundromat. */
export type AnchorId = 'junction' | 'home' | 'deli' | 'laundromat' | 'tay';
/** CUTDROP: a scene may bring anchors of its own (`Scene.anchors`), named by any other word */
export type AnchorName = AnchorId | (string & {});
export interface Anchor { x: number; z: number; outX: 1 | -1 }

export type Ease = 'linear' | 'inOut' | 'out';

/** One actor in one shot. Each shot is a cut, so an actor is put at `at` when the shot starts. */
export interface Track {
  /** 'player', or any name: the same name is the same person or car through the whole scene. */
  who: string;
  /** What to borrow from the street (default a person). `man` / `woman` narrow the choice; only adults are ever used. */
  cast?: 'person' | 'man' | 'woman' | 'car' | 'stage';
  /** For a named person of the story: taken from this crowd group (`PopGroup`) when one is about, else anyone. */
  group?: string;
  /** Left out (CUTDROP): the actor carries on from where the last shot left them, on the way they were on, unless `to` or `path` gives a new one. */
  at?: P2;
  /** Walks or drives there in a straight line. */
  to?: P2;
  /** People (CUTDROP): a way of marks, each [out, south, m/s]: the speed is the one used on the leg TO that mark. */
  path?: readonly (readonly [out: number, south: number, speed: number])[];
  /** Seconds into the shot before they set off (default 0). */
  wait?: number;
  /** Standing, they turn to this actor (wherever that one goes). */
  faceWho?: string;
  /** A named pose held where they stand ('pant': bent over, hands on knees; 'shake': a small shake of the head), from `poseAt` seconds into the shot. */
  pose?: string;
  poseAt?: number;
  /** People: m/s (default 1.35). A car takes the whole shot, slowing into its mark. */
  speed?: number;
  /** Once standing, turn to this point. */
  face?: P2;
}

export interface Shot {
  id: string;
  /** Only on this map (some places stand on one map only). */
  map?: MapName;
  anchor: AnchorName;
  from: P3;
  to?: P3;
  look: P3;
  lookTo?: P3;
  seconds: number;
  ease?: Ease;
  fov?: number;
  fovTo?: number;
  /** The camera settles into the game's own view of the player: `from` is then [metres back, metres up, 0] from that view, and the shot ends on it exactly. */
  toGame?: boolean;
  actors?: readonly Track[];
  /** Caption, and who says it (left out for the narrator). */
  line?: string;
  who?: string;
  // ---- CUTDROP
  /** Captions said at their own moments of the shot, each with a recorded voice if it has one. */
  lines?: readonly Line[];
  /** The lens goes with an actor: 'look' turns to them (`look` is then measured from their feet), 'both' also travels with them (`from` and `to` too). */
  follow?: { who: string; mode: 'look' | 'both' };
  /** Seconds of fade from black at the start, and to black at the end. */
  fadeIn?: number;
  fadeOut?: number;
  /** The whole shot is black (the hold between a fade out and a fade in). */
  black?: boolean;
  /** The player is not in this shot: he is not drawn (he still stands at his `at`, so the street around the shot is built). */
  hidePlayer?: boolean;
}

/** One spoken caption inside a shot. `at`: seconds into the shot. `audio`: a file under the scene's `voice` folder. */
export interface Line { at: number; line: string; who?: string; audio?: string; /** seconds on screen (default 2.4) */ hold?: number; /** the actor who says it makes this gesture */ react?: { who: string; kind: string }; /** 0..1, how loud the file is played (default 1) */ gain?: number }

/** What a scene's own actors can do: the people a `cast: 'stage'` track names (CUTDROP: the two friends and the cart). */
export interface StageActor {
  body: { id: string; pos: { x: number; z: number }; vel: { x: number; z: number }; heading: number };
  holdAt(x: number, z: number, heading: number): void;
  script: { x: number; z: number; speed: number; face: number | null } | null;
  react?(kind: never, toward: null): void;
}
export interface Stage {
  /** false: not ready (a body still loading): the scene does not start, and may be asked for again later */
  ready(): boolean;
  /** the actor, made on the first call and put at that mark */
  actor(who: string, at: { x: number; z: number }, heading: number): StageActor | null;
  /** a named pose, or null for none; `t` runs from when it was asked for */
  pose(who: string, pose: string | null): void;
  /** once a step, after the actors have moved (a cart is towed here) */
  step(dt: number): void;
  /** everybody home */
  end(): void;
}

export interface Scene {
  id: string; shots: readonly Shot[];
  // ---- CUTDROP
  /** places of this scene's own, in the world (so the scene is for one map: give `map`) */
  anchors?: Readonly<Record<string, Anchor>>;
  map?: MapName;
  stage?: Stage;
  /** where the `audio` files of its lines are, from the site's root (no slash at either end) */
  voice?: string;
}
