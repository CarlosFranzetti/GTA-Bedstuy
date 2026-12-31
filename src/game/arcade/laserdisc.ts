/**
 * ARCADE2, ARCADE4: the four laserdisc machines. They only STREAM: YouTube's own embedded player (youtube-nocookie.com), made when
 * the player asks and destroyed when they walk away. Nothing is fetched before that, downloaded, kept or re-hosted, and the player is
 * left as YouTube draws it (its title, channel and adverts). Picked from LaserCade's list (data/videos.json, 1 Dec, "verified and
 * embeddable", complete runs); title and channel are copied from it. That list has no rights holder's own channel for any of these:
 * no uploader's right to upload is confirmed.
 */
export type DiscId = 'ld1' | 'ld2' | 'ld3' | 'ld4';
export const DISCS: Record<DiscId, { cabinet: string; youtubeId: string; title: string; channel: string }> = {
  ld1: { cabinet: 'LASERDISC ONE', youtubeId: 'vgEJREf8PZU', title: "Dragon's Lair Full Playthrough / Entire Game / Animation / Laserdisc Arcade / 1983", channel: 'Hillside Games NC' },
  ld2: { cabinet: 'LASERDISC TWO', youtubeId: 'rlQrjjHW8Iw', title: 'Space Ace - Full Playthrough', channel: 'DoctorBadvibes' },
  ld3: { cabinet: 'LASERDISC THREE', youtubeId: 'ciMTAcqdh4o', title: 'Road Blaster longplay (arcade game, 1985)', channel: 'laffer35' },
  ld4: { cabinet: 'LASERDISC FOUR', youtubeId: '0j9xL5NxkYg', title: 'Cobra Command [Arcade Longplay] (1984) Data East {M.A.C.H. 3 hardware}', channel: 'hirudov' },
};
export const isDisc = (id: string): id is DiscId => Object.prototype.hasOwnProperty.call(DISCS, id);
export const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com';

/** `origin` is this page's: the player posts its errors back to it */
export const embedUrl = (id: DiscId, origin: string): string =>
  `${PLAYER_ORIGIN}/embed/${DISCS[id].youtubeId}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(origin)}`;

/** what the player must be told before it reports anything (the protocol YouTube's iframe API speaks) */
export const listenMessages = (id: DiscId): string[] => [
  JSON.stringify({ event: 'listening', id, channel: 'widget' }),
  JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onError'], id, channel: 'widget' }),
];

/** the error code in a message from the player, or null. 101 and 150: the owner does not allow embedding. */
export function playerError(data: unknown): number | null {
  if (typeof data !== 'string') return null;
  try { const m = JSON.parse(data) as { event?: string; info?: unknown }; return m?.event === 'onError' ? Number(m.info) || 0 : null; } catch { return null; }
}
export const outOfOrder = (code: number): string =>
  code === 101 || code === 150 ? 'Out of order. The owner of this disc does not allow it to play here.' : `Out of order. The disc would not play (error ${code}).`;

/** the desktop apps' content policy only frames SoundCloud (native/src/policy.ts), so the discs do not turn there */
export const DESKTOP_DISC_LINE = 'OUT OF ORDER. The discs only spin in the web version.';
