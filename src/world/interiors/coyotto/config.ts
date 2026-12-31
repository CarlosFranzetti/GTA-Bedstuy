/**
 * COYOTTOIN: the few facts of Coyotto's inside, three-free so tests, the door list and the people can read them. Room frame as every
 * interior: centre (0, 0), x east, z south, the street door in the south wall.
 */
export const COYOTTO_ID = 'coyotto' as const;
export const WC_ID = 'coyotto:wc' as const;
export const WC1_ID = 'coyotto:wc1' as const;
export const COYOTTO_NAME = 'COYOTTO';

/** open from three in the afternoon until four in the morning */
export const COYOTTO_OPEN = 15, COYOTTO_CLOSE = 4;
export const coyottoOpenAt = (hour: number): boolean => { const h = ((hour % 24) + 24) % 24; return h >= COYOTTO_OPEN || h < COYOTTO_CLOSE; };
export const COYOTTO_SHUT_TEXT = 'Coyotto opens 3 PM to 4 AM';

/**
 * The owner's own two apps, on a banner and a poster in the room. Addresses from his public repositories: RA-NYC's README ("Live at"),
 * Discogs Stream's docs/HISTORY.md. Opened only on the player's own key press, in a new tab, `noopener noreferrer`.
 */
export const RA_NYC_URL = 'https://ra-nyc.vercel.app';
export const DISCOGS_STREAM_URL = 'https://discogs-stream.vercel.app';

/** false when the browser would refuse a new tab: a tab only opens from a key, click or tap (a gamepad button is none of those) */
const pressGrants = (): boolean => (typeof navigator === 'undefined' ? true : navigator.userActivation?.isActive !== false);

/** Opens one of the two addresses above (and nothing else) in a new tab; false where there is no window or the browser refuses. */
export function openApp(url: typeof RA_NYC_URL | typeof DISCOGS_STREAM_URL): boolean {
  if (typeof window === 'undefined' || (url !== RA_NYC_URL && url !== DISCOGS_STREAM_URL)) return false;
  if (!pressGrants()) return false; // REVIEW9: a gamepad button: the browser would swallow the tab, so do not say it opened
  try { const w = window.open(url, '_blank', 'noopener,noreferrer'); if (w) w.opener = null; return true; } catch { return false; }
}

/**
 * REVIEW9: you do not walk through somebody. The player is eased out to `min` metres from `at` (room frame). Not a physics body, so
 * there is still nothing to hit; the walls and boxes have the last word on the next physics step.
 */
export function keepOff(world: { bodies(): Iterable<{ kind: string; pos: { x: number; z: number } }> }, at: { x: number; z: number }, min: number): void {
  for (const b of world.bodies()) {
    if (b.kind !== 'player') continue;
    const dx = b.pos.x - ROOM.origin.x - at.x, dz = b.pos.z - ROOM.origin.z - at.z, d = Math.hypot(dx, dz);
    if (d >= min) return;
    const ux = d > 1e-3 ? dx / d : -1, uz = d > 1e-3 ? dz / d : 0; // dead centre: out to the aisle side
    b.pos.x = ROOM.origin.x + at.x + ux * min; b.pos.z = ROOM.origin.z + at.z + uz * min;
    return;
  }
}

// ---------------------------------------------------------------- the floor plan

export const ROOM = { w: 6.6, d: 16, h: 3.1, origin: { x: 4020, z: 3000 } } as const;
export const WC = { w: 4.4, d: 3.8, h: 2.7, origin: { x: 4020, z: 3120 } } as const;
export const WC1 = { w: 1.8, d: 2.3, h: 2.6, origin: { x: 4020, z: 3240 } } as const;
const HX = ROOM.w / 2, HZ = ROOM.d / 2;

/**
 * The bar: its customer edge runs north along x = BAR.x0 from z = BAR.z0 to z = BAR.z1, then bends round east (a quarter circle about
 * (BAR.cx, BAR.z1)) and meets the east wall. The counter is BAR.depth deep and BAR.top high; the bartender works between it and the wall.
 */
export const BAR = { x0: 1.3, z0: 4.6, z1: -3.4, cx: HX, depth: 0.6, top: 1.08 } as const;
export const BAR_R = BAR.cx - BAR.x0;
/** points of the bend's customer edge, south end first (`n` + 1 of them) */
export function bendPoints(n = 8, inset = 0): Array<{ x: number; z: number; a: number }> {
  const out: Array<{ x: number; z: number; a: number }> = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * (Math.PI / 2), r = BAR_R - inset; out.push({ x: BAR.cx - Math.cos(a) * r, z: BAR.z1 - Math.sin(a) * r, a }); }
  return out;
}
/** boxes the player cannot walk through, for the counter: [x, z, w, d] */
export function barSolids(): Array<[number, number, number, number]> {
  const out: Array<[number, number, number, number]> = [[BAR.x0 + BAR.depth / 2, (BAR.z0 + BAR.z1) / 2, BAR.depth, BAR.z0 - BAR.z1]];
  const p = bendPoints(8, BAR.depth / 2);
  for (const q of p) out.push([q.x, q.z, 0.56, 0.56]);
  return out;
}

/** the decks, ON the bar just before the bend: two turntables with the mixer between, reachable from both sides */
export const DECKS = { x: BAR.x0 + BAR.depth / 2, z: -2.55, gap: 0.47 } as const;
/** where somebody stands to spin: a regular on the customers' side, the bartender behind */
export const SPIN_FRONT = { x: BAR.x0 - 0.3, z: DECKS.z, heading: Math.PI / 2 } as const;
export const SPIN_BACK = { x: BAR.x0 + BAR.depth + 0.36, z: DECKS.z, heading: -Math.PI / 2 } as const;
export const BARTENDER_HOME = { x: BAR.x0 + BAR.depth + 0.42, z: 1.2, heading: -Math.PI / 2 } as const;

export const STOOL = { x: BAR.x0 - 0.42, seat: 0.76, rail: 0.3 } as const;
export const STOOLS: readonly number[] = [3.9, 3.05, 2.2, 0.75, -0.1, -0.95];

/** diner booths on the west wall: two benches facing each other across a table, `z` the table's middle */
export const BOOTH = { depth: 1.45, bench: 0.5, table: 0.7, gap: 0.08, seat: 0.46 } as const;
export const BOOTHS: readonly number[] = [4.2, 1.6, -1.0];
export const boothSeat = (i: number, north: boolean, inner = true): { x: number; z: number; heading: number } =>
  ({ x: -HX + (inner ? 0.5 : 1.05), z: BOOTHS[i] + (north ? -1 : 1) * (BOOTH.table / 2 + BOOTH.gap + BOOTH.bench / 2 - 0.05), heading: north ? Math.PI : 0 });

export const PHOTOBOOTH = { x: -HX + 0.6, z: -6.35, w: 1.2, d: 1.5, h: 2.05 } as const;
/** where the player sits for the pictures (inside, on the stool) and what he looks into */
export const PHOTO_SIT = { x: PHOTOBOOTH.x + 0.1, z: PHOTOBOOTH.z + 0.3, heading: 0 } as const;
export const PHOTO_SPOT = { x: PHOTOBOOTH.x + PHOTOBOOTH.w / 2 + 0.55, z: PHOTOBOOTH.z + 0.2 } as const;

/** the banner and the poster (west wall), and where you stand to read them */
export const BANNER = { z: -3.75, y: 1.95, w: 2.3, h: 0.86, tilt: -0.075 } as const;
export const POSTER = { z: 0.3, y: 1.72, w: 0.6, h: 0.84, tilt: 0.11 } as const;

/** the three doors in the back (north) wall: two single ones and the larger one */
export const WC_DOORS = { a: -1.55, b: -0.45, big: 1.3 } as const;
export const BACK_Z = -HZ;
/** arriving back in the bar from a bathroom */
export const WC_BACK = { x: WC_DOORS.big, z: BACK_Z + 1.1, heading: Math.PI } as const;
export const WC1_BACK = (x: number): { x: number; z: number; heading: number } => ({ x, z: BACK_Z + 1.1, heading: Math.PI });

/** is a single bathroom free? Changes every 10 game minutes or so; never both at the same time more than now and then. */
export function singleFree(door: 0 | 1, hour: number): boolean {
  const slot = Math.floor((((hour % 24) + 24) % 24) * 6) + door * 7;
  return ((slot * 2654435761) >>> 0) % 5 < 2;
}

/** dogs: Lalila by the middle booth, the other one flat out by the far booth */
export const LALILA_HOME = { x: -HX + BOOTH.depth + 0.42, z: 2.45, heading: Math.PI / 2 } as const;
export const DOG2_HOME = { x: -HX + BOOTH.depth + 0.38, z: -1.75, heading: 2.2 } as const;
/** is the second dog in today? (Lalila always is) */
export const secondDogIn = (hour: number): boolean => { const h = ((hour % 24) + 24) % 24; return h >= 18 || h < 2; };

export const SPAWN = { x: 0, z: HZ - 1.3, heading: 0 } as const;

/** how many of the crowd are inside (the bartender not counted): a few in the afternoon, the room's fill at night; `most` is the tier's */
export function insideCount(hour: number, most: number): number {
  const h = ((hour % 24) + 24) % 24;
  if (!coyottoOpenAt(h)) return 0;
  const k = h >= 15 && h < 19 ? 0.45 : h >= 19 && h < 21 ? 0.75 : h >= 2 && h < 4 ? 0.6 : 1;
  return Math.max(3, Math.round(most * k));
}
