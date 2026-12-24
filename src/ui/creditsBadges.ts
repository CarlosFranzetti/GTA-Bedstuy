/**
 * The little badge beside every name in the credits (CREDITS2). Our own drawings, in code, in one hand: a flat tile with an
 * arched top like the windows of the brownstone mark (docs/brand/BRAND.md), white lines, one gold touch. No faces, no lettering.
 * The emblem is picked by hand for the job; the tile's colour and foot are seeded from the name, so a name always looks the same.
 * Cheap to paint: a few flat paths each, no gradients, filters or shadows.
 */

/** Each emblem is drawn on a 24 x 24 field: `w` is stroked white, `g` is stroked gold. */
const E = {
  stoop: { w: 'M5 21V6h14v15M9 10v3M15 10v3', g: 'M3 6h18M9 21h9M11 18.5h7M13 16h5' },
  switchboard: { w: 'M4 5h16v14H4zM8 9h.01M12 9h.01M16 9h.01M8 13h.01M16 13h.01', g: 'M12 13c0 5 6 3 6 8' },
  compass: { w: 'M12 3a9 9 0 1 0 .01 0z', g: 'M15.500 8.500l-2.200 4.800-4.800 2.200 2.200-4.800z' },
  inkwell: { w: 'M7 11h10l2 9H5zM9 11V8h6v3', g: 'M13 8l6-5' },
  antenna: { w: 'M12 10v11M8 21h8M8 6a5 5 0 0 0 0 8M16 6a5 5 0 0 1 0 8', g: 'M12 10h.01' },
  gear: { w: 'M12 7a5 5 0 1 0 .01 0zM12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.500 2.500M15.500 15.500L18 18M18 6l-2.500 2.500M8.500 15.500L6 18', g: 'M12 12h.01' },
  brick: { w: 'M3 6h18v12H3zM3 12h18M9 6v6M15 12v6', g: 'M15 6v6' },
  crossroads: { w: 'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6', g: 'M12 4v3M12 17v3' },
  lots: { w: 'M4 4h16v16H4zM4 12h16M10 4v8M15 12v8', g: 'M6.500 15h5v3h-5z' },
  swatches: { w: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4z', g: 'M13 13h7v7h-7z' },
  tree: { w: 'M12 13v8M8 21h8M12 3a5 5 0 0 0-5 6 4 4 0 0 0 2 6h6a4 4 0 0 0 2-6 5 5 0 0 0-5-6z', g: 'M12 16l3-3' },
  needle: { w: 'M5 19L18 6M16 5l3 3', g: 'M17.500 6.500c4 4-3 5-5 8s0 7-6 6' },
  nib: { w: 'M12 3l6 10-3 6H9l-3-6z', g: 'M12 5v8M12 13.500h.01M9 21h6' },
  wrench: { w: 'M5 20l8-8M13 12a5 5 0 0 1 6-7l-3 3 2 2 3-3a5 5 0 0 1-7 6', g: 'M5 20h.01' },
  wheel: { w: 'M12 3a9 9 0 1 0 .01 0zM12 3v6M4 16l5-3M20 16l-5-3', g: 'M12 9a3 3 0 1 0 .01 0z' },
  gamepad: { w: 'M7 8h10a5 5 0 0 1 3 10l-4-3H8l-4 3A5 5 0 0 1 7 8zM8 10v3M6.500 11.500h3', g: 'M16 11h.01M18 13h.01' },
  pin: { w: 'M12 21c-4-5-6-8-6-11a6 6 0 0 1 12 0c0 3-2 6-6 11z', g: 'M12 10h.01M9 21h6' },
  shirt: { w: 'M9 4L3 8l3 4 2-1v9h8v-9l2 1 3-4-6-4', g: 'M9 4a3 3 0 0 0 6 0' },
  car: { w: 'M3 16v-4l3-1 2-4h8l3 4 2 1v4zM7 18h.01M17 18h.01', g: 'M9 10h6' },
  radio: { w: 'M3 9h18v11H3zM6 9l10-5M14 14.500h4', g: 'M8 12.500a2 2 0 1 0 .01 0z' },
  speaker: { w: 'M4 9h4l5-4v14l-5-4H4z', g: 'M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11' },
  bubble: { w: 'M4 5h16v11h-9l-5 4v-4H4z', g: 'M8 10.500h.01M12 10.500h.01M16 10.500h.01' },
  cloud: { w: 'M7 18a4 4 0 0 1 0-8 5 5 0 0 1 10 0 4 4 0 0 1 0 8z', g: 'M10 11.500v4l4-2z' },
  record: { w: 'M12 3a9 9 0 1 0 .01 0zM12 6.500a5.500 5.500 0 0 0-5.500 5.500', g: 'M12 10a2 2 0 1 0 .01 0z' },
  trafficlight: { w: 'M8 3h8v15H8zM12 18v4M12 7h.01M12 14h.01', g: 'M12 10.500h.01' },
  mesh: { w: 'M12 4l9 16H3zM7.500 12h9M7.500 12L12 20l4.500-8', g: 'M12 4v.01' },
  bulb: { w: 'M9 15a6 6 0 1 1 6 0v3H9zM10 21h4', g: 'M10 10l2 2 2-2' },
  laptop: { w: 'M5 6h14v10H5zM2 19h20', g: 'M10 11l2 2 3-4' },
  checklist: { w: 'M6 4h12v17H6zM12 9h4M12 14h4', g: 'M8 9l1 1 2-2M8 14l1 1 2-2' },
  uturn: { w: 'M7 21V9a5 5 0 0 1 10 0v8', g: 'M13.500 14l3.500 4 3.500-4' },
  crosswalk: { w: 'M5 5v14M10 5v14M15 5v14', g: 'M20 5v14' },
  book: { w: 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1z', g: 'M12 6v14' },
  horn: { w: 'M3 10h5l10-5v14L8 14H3zM8 14l2 6', g: 'M21 9v6' },
  note: { w: 'M9 18V5l10-2v13', g: 'M7 16a2.200 2.200 0 1 0 .01 0zM17 14a2.200 2.200 0 1 0 .01 0z' },
  pencil: { w: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', g: 'M12 21h8' },
  mask: { w: 'M4 5c5 2 11 2 16 0v6c0 6-4 9-8 10-4-1-8-4-8-10zM8 11h2M14 11h2', g: 'M9 15c2 2 4 2 6 0' },
  dial: { w: 'M3 7h18v10H3zM6 10v2M9 10v3M15 10v3M18 10v2', g: 'M12 7v10' },
  headphones: { w: 'M5 15v-3a7 7 0 0 1 14 0v3', g: 'M4 14h3v6H4zM17 14h3v6h-3z' },
  door: { w: 'M6 21V4h12v17M3 21h18', g: 'M15 12.500h.01' },
  awning: { w: 'M5 11v10h14V11M9 21v-6h6v6', g: 'M3 10l2-6h14l2 6c-2 2-4 2-6 0-2 2-4 2-6 0-2 2-4 2-6 0z' },
  wave: { w: 'M3 9c3-4 6 4 9 0s6 4 9 0M3 15c3-4 6 4 9 0s6 4 9 0', g: 'M5 20h14' },
  magnifier: { w: 'M10 4a6 6 0 1 0 .01 0zM14.500 14.500L20 20', g: 'M7.500 10a2.500 2.500 0 0 1 2.500-2.500' },
  window: { w: 'M6 21V9a6 6 0 0 1 12 0v12zM6 14h12M12 3v18', g: 'M4 21h16' },
  box: { w: 'M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10', g: 'M8 5l8 4' },
  menu: { w: 'M5 4h14v16H5zM11 9h5M11 13h5M11 17h5', g: 'M8 9h.01M8 13h.01M8 17h.01' },
  leaf: { w: 'M5 19C4 9 11 4 20 4c0 10-6 16-15 15z', g: 'M3 21L15 9' },
  flame: { w: 'M12 3c1 5 7 7 6 12a6 6 0 0 1-12 0c0-3 2-4 3-6 2 2 3 1 3-6z', g: 'M12 13c3 3 3 6 0 6s-3-3 0-6z' },
  bell: { w: 'M6 17c2-2 1-9 6-11 5 2 4 9 6 11zM12 3v3', g: 'M10 20h4' },
  chat: { w: 'M3 4h12v8H8l-3 3v-3H3z', g: 'M11 15h4l3 3v-3h3V9h-3' },
  moon: { w: 'M14 3a9 9 0 1 0 7 13 7 7 0 0 1-7-13z', g: 'M18 6h.01M21 10h.01' },
  eye: { w: 'M2 12c6-8 14-8 20 0-6 8-14 8-20 0z', g: 'M12 9a3 3 0 1 0 .01 0z' },
  hydrant: { w: 'M8 21V9a4 4 0 0 1 8 0v12M6 21h12M6 9h12', g: 'M5 13h3M16 13h3M12 13h.01' },
  poster: { w: 'M5 3h14v18H5zM8 17h8', g: 'M8 13l3-4 2 2.500 1.500-1.500 1.500 3z' },
  glove: { w: 'M8 21v-5c-3-2-3-11 3-11h3c5 0 6 8 2 11v5zM8 18h8', g: 'M10 11c0 3 4 3 4 0' },
  reel: { w: 'M6 3h12v18H6zM9 3v18M15 3v18', g: 'M6 8h3M6 13h3M6 18h3M15 8h3M15 13h3M15 18h3' },
} as const;

export type Emblem = keyof typeof E;
export const EMBLEMS = Object.keys(E) as Emblem[];

/** Muted fields from the Stoop Light palette: brownstone, oxblood, olive, denim, navy, soot, tar green, plum. */
export const FIELDS = ['#5c3a2e', '#6b2f2a', '#4d5233', '#34506b', '#232c4a', '#33323a', '#2f4a42', '#4d3550'] as const;
const GOLD = '#f2c230';

/** FNV-1a: the same name always gets the same tile. */
export function seedOf(name: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/** The foot of the tile, like the steps and sills of the block: four cuts. */
const FEET = ['M2 37h28', 'M8 37h16', 'M2 37h8M22 37h8', 'M7 37h2M15 37h2M23 37h2'] as const;

const NS = 'http://www.w3.org/2000/svg';

export function badge(doc: Document, name: string, emblem: Emblem): SVGSVGElement {
  const seed = seedOf(name);
  const svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 32 40');
  svg.setAttribute('class', 'cr-badge');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('data-emblem', emblem);
  const path = (d: string, fill: string, stroke: string, width: number, move?: string): void => {
    const p = doc.createElementNS(NS, 'path');
    for (const [k, v] of Object.entries({ d, fill, stroke, 'stroke-width': String(width), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) p.setAttribute(k, v);
    if (move) p.setAttribute('transform', move);
    svg.appendChild(p);
  };
  path('M2 34V14a14 13 0 0 1 28 0v20z', FIELDS[seed % FIELDS.length], 'rgba(255,255,255,0.22)', 1);
  path(FEET[(seed >>> 8) % FEET.length], 'none', GOLD, 2);
  const e = E[emblem];
  path(e.w, 'none', '#fff', 1.7, 'translate(4 7)');
  path(e.g, 'none', GOLD, 1.9, 'translate(4 7)');
  return svg;
}
