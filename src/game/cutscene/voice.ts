/** CUTDROP: a recorded line of a scene, played as it is said. One voice at a time per speaker is not kept: lines are short and may overlap. */
const playing = new Set<HTMLAudioElement>();
export function sayFile(url: string, gain = 1, volume = 1): void {
  if (typeof Audio === 'undefined') return;
  try {
    const a = new Audio(url);
    a.volume = Math.max(0, Math.min(1, gain * volume));
    playing.add(a);
    a.addEventListener('ended', () => playing.delete(a));
    void a.play().catch(() => playing.delete(a)); // no sound yet allowed, or no file: the caption still shows
  } catch { /* captions only */ }
}
export function hushFiles(): void { for (const a of playing) { try { a.pause(); } catch { /* gone */ } } playing.clear(); }
