/**
 * INSIDE2: where the built Pistachio Arms stands, from its landmark row and the same numbers `buildKosc.ts` builds it with
 * (bay width, the trio's depth, the set-back storey, the roof deck). `arms-interiors.test.ts` holds them to the built model.
 */
import { LANDMARKS5 } from '../../landmarks/landmarks5';

const row = LANDMARKS5.find((r) => r.id === 'pistachio-arms')!;
const BAY = 7.38, setback = Number(row.look.setback), W = row.site.w;
/** x of the viewer's left (west) end, z of the building line; depth goes to -z */
const x0 = row.site.ax - W, az = row.site.az;
/** walking surface of the sidewalk the landmarks stand on */
export const BASE_Y = 0.15;
export const ARMS = {
  /** the trio's footprint, the collider a player on the roof has to stand inside */
  trio: { minX: x0 + BAY, maxX: x0 + W, minZ: az - (setback + 14), maxZ: az - setback },
  /** the top roof: behind the set-back storey's front wall */
  roof: { minX: x0 + BAY, maxX: x0 + W, minZ: az - (setback + 14), maxZ: az - (setback + 3.1), y: 14 + BASE_Y },
  /** the back yard, fenced on three sides */
  yard: { minX: x0 + BAY, maxX: x0 + W, minZ: az - 30.5, maxZ: az - (setback + 14) },
  /** x of the middle house's back door onto the yard (`backYard` hangs it 4.35 m along its bay, counted from the east) */
  yardDoorX: row.site.ax - (BAY + 4.35 + 0.575),
  /** the middle house's street door (on the set-back face) */
  door: { x: x0 + 2 * BAY + 6.36, z: az - setback },
  /** bulkheads: three, on the roof; x of each west face, and their depth */
  bulkheads: [0, 1, 2].map((i) => ({ minX: x0 + BAY + i * BAY + 0.9, maxX: x0 + BAY + i * BAY + 4.5, minZ: az - (setback + 3.1 + 6.6), maxZ: az - (setback + 3.1 + 2.6) })),
  /** the air units `buildApts` puts on the roof (near detail, not on a phone) */
  units: [0, 1, 2].flatMap((i) => {
    const u = x0 + BAY + i * BAY, z = az - (setback + 3.1 + 1.2);
    return [{ minX: u + 5.3, maxX: u + 6.3, minZ: z - 0.9, maxZ: z }, { minX: u + 5.4, maxX: u + 6.2, minZ: z - 3.4, maxZ: z - 2.6 }];
  }),
} as const;
