/**
 * POSTERS: the posters that open one of the owner's own apps. A spot is a place to stand; while its line is the HUD prompt the
 * action key opens that app in a new tab. Nothing opens by itself: only on the player's own press, with the prompt showing.
 * The keyboard press is taken from the key event itself (browsers only let a tab open from inside one); `use()` is the same
 * door for the touch button, whose press reaches the game loop. A gamepad button is not a press a browser accepts: it gets a line saying so.
 */
export type AppId = 'repartee' | 'discogs' | 'ranyc';

/** addresses as published in each repository's README (github.com/CarlosFranzetti/{Repartee,discogs-stream,ra-nyc}) */
export const APPS: Record<AppId, { name: string; url: string }> = {
  repartee: { name: 're:parteé', url: 'https://repartee-umber.vercel.app' },
  discogs: { name: 'Discogs Stream', url: 'https://discogs-stream.vercel.app' },
  ranyc: { name: 'RA NYC', url: 'https://ra-nyc.vercel.app' },
};

export interface AppSpot { app: AppId; x: number; z: number; r: number }

const spots = new Map<string, AppSpot>();
/** the app whose prompt is up, and until when. Every HUD refresh (every 4th frame) re-arms or disarms it; the time limit is
 *  only for when the refresh stops (paused, a lost tab), and is long enough for a machine drawing a few frames a second */
let armed: AppId | null = null, until = 0, openedAt = -1e9, refusedUntil = 0, listening = false;
const now = (): number => (typeof performance === 'undefined' ? Date.now() : performance.now());

function open(): boolean {
  if (!armed || now() > until) return false;
  if (now() - openedAt < 1500) return true; // one press, one tab
  // REVIEW9: a gamepad button does not let a browser open a tab: say so on the line instead of doing nothing
  if (typeof navigator !== 'undefined' && navigator.userActivation?.isActive === false) { refusedUntil = now() + 4000; return true; }
  openedAt = now();
  window.open(APPS[armed].url, '_blank', 'noopener,noreferrer');
  return true;
}

function listen(): void {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) open(); });
}

export const appLinks = {
  /** `id` keeps a rebuilt room from piling up spots */
  add(id: string, spot: AppSpot): void { spots.set(id, spot); listen(); },
  clear(): void { spots.clear(); armed = null; refusedUntil = 0; openedAt = -1e9; },
  /** the HUD line for where the player stands, '' when no poster is in reach; `busy` (a menu is up, another prompt is showing, at the wheel) disarms */
  prompt(pos: { x: number; z: number }, key = 'F', busy = false): string {
    armed = null;
    if (busy) return '';
    let best = Infinity;
    for (const s of spots.values()) {
      const d = Math.hypot(pos.x - s.x, pos.z - s.z);
      if (d <= s.r && d < best) { best = d; armed = s.app; }
    }
    if (!armed) return '';
    until = now() + 1500;
    if (now() < refusedUntil) return `A controller cannot open a tab: press F on the keyboard for ${APPS[armed].name}`;
    return `${key}  Open ${APPS[armed].name} (new tab)`;
  },
  use(): boolean { return typeof window !== 'undefined' && open(); },
};
