/**
 * SIGNS3: the letters shop signs are painted in. Seven open fonts (SIL OFL 1.1) cut down to capitals, figures and a little
 * punctuation (the serif keeps lower case) and renamed, in public/fonts/signs beside their licence texts; see docs/CREDITS.md.
 * The neon tubes, the stencil cuts and the dot matrix are our own, drawn in code. The single-file build carries none of
 * these files: there each face falls back to a font it has or the system's.
 */

export type Lettering = 'brush' | 'block' | 'slab' | 'round' | 'grot' | 'serifCaps' | 'serifMixed' | 'roman' | 'stencil' | 'tube' | 'board';

export interface Face {
  family: string;
  weight: string;
  /** capitals only (false: the sign may say it in mixed case) */
  caps: boolean;
  /** drawn as one joined word, never letter by letter */
  joined?: boolean;
}

const NARROW = '"Barlow Condensed", "Arial Narrow", sans-serif';
export const FACES: Record<Lettering, Face> = {
  brush: { family: '"Sign Brush", "Brush Script MT", cursive', weight: '400', caps: false, joined: true },
  block: { family: '"Sign Block", "Anton", Impact, sans-serif', weight: '400', caps: true },
  slab: { family: '"Sign Slab", Rockwell, "Anton", serif', weight: '400', caps: true },
  round: { family: '"Sign Round", "Arial Rounded MT Bold", "Barlow", sans-serif', weight: '400', caps: true },
  grot: { family: '"Sign Grot", "Arial Black", "Barlow", sans-serif', weight: '400', caps: true },
  serifCaps: { family: '"Sign Serif", "Times New Roman", Times, serif', weight: '700', caps: true },
  serifMixed: { family: '"Sign Serif", "Times New Roman", Times, serif', weight: '700', caps: false },
  roman: { family: '"Sign Roman", "Times New Roman", serif', weight: '700', caps: true },
  stencil: { family: '"Sign Grot", "Arial Black", "Barlow", sans-serif', weight: '400', caps: true },
  /** single-stroke neon: the family only serves the small print around it */
  tube: { family: NARROW, weight: '700', caps: true },
  board: { family: NARROW, weight: '700', caps: true },
};

export const SIGN_FONT_FILES: ReadonlyArray<readonly [family: string, file: string, weight: string]> = [
  ['Sign Brush', 'sign-brush', '400'], ['Sign Block', 'sign-block', '400'], ['Sign Slab', 'sign-slab', '400'],
  ['Sign Round', 'sign-round', '400'], ['Sign Grot', 'sign-grot', '400'], ['Sign Serif', 'sign-serif', '700'], ['Sign Roman', 'sign-roman', '700'],
];

let ready = false;
let loading: Promise<void> | null = null;

export const signFontsReady = (): boolean => ready;

/** Ask for the sign fonts (once). Resolves when each has arrived or failed; a failed one leaves its fallback. */
export function loadSignFonts(): Promise<void> {
  if (loading) return loading;
  const set = typeof document === 'undefined' ? undefined : (document as Document & { fonts?: FontFaceSet }).fonts;
  if (!set || typeof FontFace === 'undefined') { ready = true; return (loading = Promise.resolve()); }
  const base = import.meta.env?.BASE_URL ?? '/';
  loading = Promise.all(SIGN_FONT_FILES.map(([family, file, weight]) => {
    try {
      const face = new FontFace(family, `url(${base}fonts/signs/${file}.woff2) format("woff2")`, { weight });
      set.add(face);
      return face.load().catch(() => undefined);
    } catch { return Promise.resolve(undefined); }
  })).then(() => { ready = true; }, () => { ready = true; });
  return loading;
}

void loadSignFonts();
