/** The story posters, as plain data: read by the page (src/ui/posters.ts) and by vite.config.ts, which puts the first one into the hosted page itself. */
export interface StoryPoster {
  id: string;
  /** One sentence of the opening of the story: read in order, the eight tell it (docs/story/ARC.md, section 1). */
  lead: string;
  /** The line that goes with the picture, set large under the lead. */
  line: string;
  /** Who and where, for logs and alt text. */
  caption: string;
  /** Figure: where its centre stands across the frame (%), and its height as a share of the frame's height (%). Landscape, then portrait. */
  x: number; h: number; xp: number; hp: number;
}

export const STORY_POSTERS: readonly StoryPoster[] = [
  { id: 'horn', lead: "Pedro sleeps on his cousin's couch. His uncle's horn sleeps on the roof.", line: 'It does not work. Yet.', caption: 'Pedro and the horn on the roof at sunset', x: 62, h: 118, xp: 50, hp: 74 },
  { id: 'crate', lead: 'He moves sofas for a living. Then he passes a record shop.', line: 'The envelope said RENT.', caption: 'Pedro on a brownstone block with a crate of records', x: 60, h: 118, xp: 56, hp: 98 },
  { id: 'church', lead: 'Lana sells coats under a church, and can price anything.', line: 'The zip is from 2017. The store is a liar.', caption: 'Lana outside the church, holding up a jacket', x: 56, h: 118, xp: 47, hp: 76 },
  { id: 'el', lead: 'Stavros has a club, and a promise for everybody.', line: 'Maybe soon is a direction.', caption: 'Stavros under the elevated line at dusk', x: 60, h: 116, xp: 50, hp: 98 },
  { id: 'laundromat', lead: 'Adele works while the city sleeps. Tuesday is wash day.', line: 'Nobody leaves before their clothes do.', caption: 'Adele at the laundromat at night', x: 60, h: 116, xp: 52, hp: 98 },
  { id: 'pipe', lead: 'Akira has a boxing gym, late rent and a plan.', line: 'Hit me twice. Properly. Then stop.', caption: 'Akira outside the pipe shop early in the morning', x: 62, h: 118, xp: 58, hp: 98 },
  { id: 'corner', lead: 'Clem had this corner before the club did.', line: 'Watch your car: $0. Tell me a joke: $0.', caption: 'Clem on his corner at night with a red bass', x: 60, h: 118, xp: 52, hp: 100 },
  { id: 'booth', lead: 'Pedro says he wants a residency. He wants one Sunday, on his own street.', line: 'He will not say so. He owes rent.', caption: 'Pedro in the booth at Mothhouse', x: 58, h: 116, xp: 50, hp: 92 },
];
