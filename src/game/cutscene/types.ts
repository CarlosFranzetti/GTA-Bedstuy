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
export interface Anchor { x: number; z: number; outX: 1 | -1 }

export type Ease = 'linear' | 'inOut' | 'out';

/** One actor in one shot. Each shot is a cut, so an actor is put at `at` when the shot starts. */
export interface Track {
  /** 'player', or any name: the same name is the same person or car through the whole scene. */
  who: string;
  /** What to borrow from the street (default a person). `man` / `woman` narrow the choice; only adults are ever used. */
  cast?: 'person' | 'man' | 'woman' | 'car';
  /** For a named person of the story: taken from this crowd group (`PopGroup`) when one is about, else anyone. */
  group?: string;
  at: P2;
  /** Walks or drives there in a straight line. */
  to?: P2;
  /** People: m/s (default 1.35). A car takes the whole shot, slowing into its mark. */
  speed?: number;
  /** Once standing, turn to this point. */
  face?: P2;
}

export interface Shot {
  id: string;
  /** Only on this map (some places stand on one map only). */
  map?: MapName;
  anchor: AnchorId;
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
}

export interface Scene { id: string; shots: readonly Shot[] }
