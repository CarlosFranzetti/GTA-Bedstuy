/** The painted loading pictures, as plain data: read by the page (src/ui/painted.ts) and by vite.config.ts, which puts the first one into the hosted page itself. */
export interface PaintedPicture {
  id: string;
  /** Set small above `line`: the story, one sentence a picture (docs/story/ARC.md). */
  lead: string;
  line: string;
  /** Who and where, for logs. */
  caption: string;
  /** CSS object-position of the upright and the 16:9 file, so the face stays on screen on other shapes. */
  pos: string; posUp: string;
}

export const PAINTED: readonly PaintedPicture[] = [
  { id: 'pedro', lead: "Pedro moves sofas for a living. His uncle's records came with him.", line: 'The envelope said RENT.', caption: 'Pedro on a brownstone stoop at sunset with his record bag', pos: '50% 30%', posUp: '50% 40%' },
  { id: 'lana', lead: 'Lana can price any coat in the queue, and the man inside it.', line: 'The guest list obeys her.', caption: 'Lana outside a club door at night, neon on the wet ground', pos: '56% 26%', posUp: '48% 36%' },
];
