/**
 * RADIOSTART: the one rule for when an announcer may speak, shared by the game and the /radio page (both use RadioDirector):
 * the station's media is really MOVING (a position seen to change, not a PLAY event), it has played alone for MUSIC_ALONE_S,
 * and if it stops moving while a line is read the line is dropped after VOICE_CUT_S.
 */

/** Seconds of moving music alone before an announcer starts (the owner's order: music first; 4 to 8 s). */
export const MUSIC_ALONE_S = 5;
/** A position that has not changed for this long is not moving. */
export const MUSIC_STALE_S = 2;
/** The music has not been moving for this long under a voice: stop the voice. */
export const VOICE_CUT_S = 1;
/** After a game pause a resumed browser voice gets this long for the music to move again before it is dropped. */
export const VOICE_RESUME_GRACE_S = 3;

export interface MusicSample { /** Changes with the mix or stream, so a new one has to prove itself. */ key: string; /** Media position, any unit. */ pos: number }

export class MusicGate {
  private key = '';
  private pos = 0;
  private moved = false;
  private still = 0;

  /** True while the media position is changing. */
  get playing(): boolean { return this.moved && this.still < MUSIC_STALE_S; }

  /** Feed the station's clock every frame; null when it is not playing (loading, blocked, muted, off). */
  observe(s: MusicSample | null, dt: number): void {
    if (!s) { this.reset(); return; }
    if (s.key !== this.key) { this.key = s.key; this.pos = s.pos; this.moved = false; this.still = 0; return; }
    if (s.pos !== this.pos) { this.pos = s.pos; this.moved = true; this.still = 0; } else this.still += dt;
  }

  reset(): void { this.key = ''; this.moved = false; this.still = 0; }
}
