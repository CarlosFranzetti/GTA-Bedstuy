/** The story posters, as plain data: read by the page (src/ui/posters.ts) and by vite.config.ts, which puts the first one into the hosted page itself. */
export interface StoryPoster {
  id: string;
  /** One story line, shown under the picture while it is up. */
  line: string;
  /** Who and where, for logs and alt text. */
  caption: string;
  /** Figure: where its centre stands across the frame (%), and its height as a share of the frame's height (%). Landscape, then portrait. */
  x: number; h: number; xp: number; hp: number;
}

export const STORY_POSTERS: readonly StoryPoster[] = [
  { id: 'horn', line: 'It does not work. Yet.', caption: 'Pedro and the horn on the roof at sunset', x: 62, h: 118, xp: 54, hp: 100 },
  { id: 'church', line: 'The zip is from 2017. The store is a liar.', caption: 'Lana outside the church with a coat on a hanger', x: 60, h: 118, xp: 54, hp: 98 },
  { id: 'crate', line: 'The envelope said RENT.', caption: 'Pedro on a brownstone block with a crate of records', x: 60, h: 118, xp: 56, hp: 98 },
  { id: 'laundromat', line: 'Nobody leaves before their clothes do.', caption: 'Adele at the laundromat at night', x: 60, h: 116, xp: 52, hp: 98 },
  { id: 'corner', line: 'Watch your car: $0. Tell me a joke: $0.', caption: 'Clem on his corner at night with a red bass', x: 60, h: 118, xp: 52, hp: 100 },
  { id: 'pipe', line: 'Hit me twice. Properly. Then stop.', caption: 'Akira outside the pipe shop early in the morning', x: 62, h: 118, xp: 58, hp: 98 },
  { id: 'el', line: 'Maybe soon is a direction.', caption: 'Stavros under the elevated line at dusk', x: 60, h: 116, xp: 50, hp: 98 },
  { id: 'booth', line: "You played the headliner's set. Before the headliner.", caption: 'Pedro in the booth at Mothhouse', x: 58, h: 116, xp: 50, hp: 92 },
];
