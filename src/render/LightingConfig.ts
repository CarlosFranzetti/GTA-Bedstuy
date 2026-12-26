import { Color } from 'three';

/** Tunable lighting/reflection numbers in one place (owned by the lighting agent; main.ts only reads). */
export const LIGHTING = {
  /** scene.environmentIntensity by day / night (SkyDome now drives it per hour from the time cycle; these are the fallbacks) */
  envIntensityDay: 0.2,
  envIntensityNight: 0.5,
  /** base exposure handed to the pipeline (the per-hour time-cycle exposure multiplies it) */
  exposure: 1.0,
  /** streetlight pool size by quality */
  lampPool: { phone: 4, low: 6, medium: 12, high: 12 },
  /** DayNight start hour */
  startHour: 17.5,
  /** Peak sun elevation sine (sin 60 deg). The sun path is elevation = asin(SUN_PEAK * sin(theta)). */
  sunPeak: 0.866,
  /** Fixed moon colour (about 7500 K). */
  moonColor: 0xcfd6e6,
};

/**
 * One keyframe of the day. Every field is interpolated linearly between keys by game hour (wrapping at 24).
 * Values follow docs/reference/lighting-targets.md section 1 and were tuned against scripts/light-audit.mjs.
 */
export interface TimeCycleKey {
  hour: number;
  /** DirectionalLight intensity of the sun (0 whenever the sun is on or below the horizon). */
  sunI: number;
  sunColor: number;
  /** DirectionalLight intensity of the moon (0 by day); the same light is re-aimed at the moon at night. */
  moonI: number;
  hemiSky: number;
  hemiGround: number;
  hemiI: number;
  /** scene.environmentIntensity (only affects materials that have no own envMap). */
  env: number;
  /** Multiplier on the renderer exposure (RenderPipeline.setExposure base). */
  exposure: number;
  fogNear: number;
  fogFar: number;
  bloomThreshold: number;
  bloomStrength: number;
}

// GFXFIX (16 and 24 Dec): the night fill (hemisphere light) puts about twice the old light on a wall turned from the moon (fill luminance 0.18 -> 0.37:
// sky a touch lighter, the street bounce warmer as if from the sodium lamps, intensity 3.5), because such walls crushed to flat black with the brick
// pattern gone. The moon, the sun and every key from 06:00 to 18:00 are unchanged; 19:00 gets about +20 percent. 19:30 has neither sun nor moon, so
// its fill sits between its neighbours: lower, and the street would darken at sunset and brighten again as night falls. Pinned by lighting.test.ts.
// STREETREAL (26 Dec): the day fill from 09:00 to 18:00 is about half again as strong and its ground side lighter and warmer (light
// off sunlit pavements), because a wall in shade read as flat black beside people lit by a photograph. Sun, moon and night keys unchanged.
export const TIME_CYCLE: readonly TimeCycleKey[] = [
  { hour: 0, sunI: 0, sunColor: 0xff9b3d, moonI: 1.2, hemiSky: 0x4a5a82, hemiGround: 0x73583c, hemiI: 3.5, env: 1.15, exposure: 1.1, fogNear: 90, fogFar: 900, bloomThreshold: 1.1, bloomStrength: 0.34 },
  { hour: 3, sunI: 0, sunColor: 0xff9b3d, moonI: 1.2, hemiSky: 0x4a5a82, hemiGround: 0x73583c, hemiI: 3.5, env: 1.15, exposure: 1.1, fogNear: 90, fogFar: 900, bloomThreshold: 1.1, bloomStrength: 0.34 },
  { hour: 5.5, sunI: 0, sunColor: 0xff9b3d, moonI: 1.2, hemiSky: 0x4e5f84, hemiGround: 0x6a523a, hemiI: 3.2, env: 1.15, exposure: 1.12, fogNear: 80, fogFar: 900, bloomThreshold: 1.15, bloomStrength: 0.3 },
  { hour: 6, sunI: 0, sunColor: 0xff9b3d, moonI: 0, hemiSky: 0x9aa4c8, hemiGround: 0x5a4636, hemiI: 1.7, env: 0.55, exposure: 1.15, fogNear: 60, fogFar: 900, bloomThreshold: 1.4, bloomStrength: 0.2 },
  { hour: 7, sunI: 1.3, sunColor: 0xffbb81, moonI: 0, hemiSky: 0x9fc9e8, hemiGround: 0x6b5a4a, hemiI: 1.1, env: 0.4, exposure: 1.1, fogNear: 110, fogFar: 1300, bloomThreshold: 1.8, bloomStrength: 0.12 },
  { hour: 9, sunI: 2.4, sunColor: 0xffe0c7, moonI: 0, hemiSky: 0xb0c8dc, hemiGround: 0x8d8274, hemiI: 1.3, env: 0.3, exposure: 1.05, fogNear: 120, fogFar: 1400, bloomThreshold: 2.0, bloomStrength: 0.1 },
  { hour: 12, sunI: 3.0, sunColor: 0xffedde, moonI: 0, hemiSky: 0xbccedd, hemiGround: 0x8d8274, hemiI: 1.35, env: 0.3, exposure: 1.05, fogNear: 120, fogFar: 1500, bloomThreshold: 2.0, bloomStrength: 0.1 },
  { hour: 15, sunI: 2.9, sunColor: 0xffe4ce, moonI: 0, hemiSky: 0xb4c4d8, hemiGround: 0x96846f, hemiI: 1.6, env: 0.34, exposure: 1.08, fogNear: 100, fogFar: 1300, bloomThreshold: 2.0, bloomStrength: 0.1 },
  { hour: 17, sunI: 2.9, sunColor: 0xffc796, moonI: 0, hemiSky: 0xb0bccf, hemiGround: 0x9c8269, hemiI: 2.1, env: 0.45, exposure: 1.18, fogNear: 80, fogFar: 1000, bloomThreshold: 1.8, bloomStrength: 0.12 },
  { hour: 18, sunI: 2.4, sunColor: 0xffb070, moonI: 0, hemiSky: 0x9aa6c2, hemiGround: 0x80684c, hemiI: 2.4, env: 0.5, exposure: 1.2, fogNear: 70, fogFar: 850, bloomThreshold: 1.4, bloomStrength: 0.2 },
  { hour: 19, sunI: 1.1, sunColor: 0xff9b3d, moonI: 0, hemiSky: 0x66709a, hemiGround: 0x5e4a3a, hemiI: 2.8, env: 0.75, exposure: 1.15, fogNear: 70, fogFar: 900, bloomThreshold: 1.2, bloomStrength: 0.3 },
  { hour: 19.5, sunI: 0, sunColor: 0xff9b3d, moonI: 0, hemiSky: 0x516190, hemiGround: 0x5a4636, hemiI: 3.7, env: 0.9, exposure: 1.15, fogNear: 80, fogFar: 900, bloomThreshold: 1.15, bloomStrength: 0.3 },
  { hour: 20, sunI: 0, sunColor: 0xff9b3d, moonI: 1.2, hemiSky: 0x4a5a82, hemiGround: 0x73583c, hemiI: 3.5, env: 1.2, exposure: 1.1, fogNear: 90, fogFar: 900, bloomThreshold: 1.1, bloomStrength: 0.34 },
  { hour: 22, sunI: 0, sunColor: 0xff9b3d, moonI: 1.2, hemiSky: 0x4a5a82, hemiGround: 0x73583c, hemiI: 3.5, env: 1.2, exposure: 1.1, fogNear: 100, fogFar: 900, bloomThreshold: 1.1, bloomStrength: 0.34 },
  { hour: 24, sunI: 0, sunColor: 0xff9b3d, moonI: 1.2, hemiSky: 0x4a5a82, hemiGround: 0x73583c, hemiI: 3.5, env: 1.15, exposure: 1.1, fogNear: 90, fogFar: 900, bloomThreshold: 1.1, bloomStrength: 0.34 },
];

export interface TimeCycle {
  sunI: number;
  sunColor: Color;
  moonI: number;
  hemiSky: Color;
  hemiGround: Color;
  hemiI: number;
  env: number;
  exposure: number;
  fogNear: number;
  fogFar: number;
  bloomThreshold: number;
  bloomStrength: number;
}

const COLOR_KEYS = {
  sunColor: TIME_CYCLE.map((k) => new Color(k.sunColor)),
  hemiSky: TIME_CYCLE.map((k) => new Color(k.hemiSky)),
  hemiGround: TIME_CYCLE.map((k) => new Color(k.hemiGround)),
};

function wrapHour(hour: number): number {
  if (!Number.isFinite(hour)) return 0;
  const m = hour % 24;
  return m < 0 ? m + 24 : m;
}

export function newTimeCycle(): TimeCycle {
  return {
    sunI: 0, sunColor: new Color(), moonI: 0, hemiSky: new Color(), hemiGround: new Color(), hemiI: 0,
    env: 0, exposure: 1, fogNear: 100, fogFar: 900, bloomThreshold: 2, bloomStrength: 0.1,
  };
}

/** Interpolated time-cycle values for a game hour (wraps at 24). Pass `out` to avoid allocating. */
export function timeCycleAt(hour: number, out: TimeCycle = newTimeCycle()): TimeCycle {
  const h = wrapHour(hour);
  let i = 0;
  while (i < TIME_CYCLE.length - 2 && h >= TIME_CYCLE[i + 1].hour) i++;
  const a = TIME_CYCLE[i];
  const b = TIME_CYCLE[i + 1];
  const t = (h - a.hour) / (b.hour - a.hour);
  const l = (x: number, y: number): number => x + (y - x) * t;
  out.sunI = l(a.sunI, b.sunI);
  out.moonI = l(a.moonI, b.moonI);
  out.hemiI = l(a.hemiI, b.hemiI);
  out.env = l(a.env, b.env);
  out.exposure = l(a.exposure, b.exposure);
  out.fogNear = l(a.fogNear, b.fogNear);
  out.fogFar = l(a.fogFar, b.fogFar);
  out.bloomThreshold = l(a.bloomThreshold, b.bloomThreshold);
  out.bloomStrength = l(a.bloomStrength, b.bloomStrength);
  out.sunColor.copy(COLOR_KEYS.sunColor[i]).lerp(COLOR_KEYS.sunColor[i + 1], t);
  out.hemiSky.copy(COLOR_KEYS.hemiSky[i]).lerp(COLOR_KEYS.hemiSky[i + 1], t);
  out.hemiGround.copy(COLOR_KEYS.hemiGround[i]).lerp(COLOR_KEYS.hemiGround[i + 1], t);
  return out;
}

/**
 * Aerial-perspective haze by hour (GFX): `amount` is the share of the horizon colour mixed in at about 1/k metres, `glow` the
 * forward-scatter toward the sun. Cold thin haze at night and noon, warm thick haze at dawn, golden hour and dusk
 * (BIBLE section 3: "sunrise/sunset haze", "orange haze"). Rain thickens it.
 */
export const HAZE_KEYS: readonly { hour: number; amount: number; glow: number }[] = [
  { hour: 0, amount: 0.1, glow: 0 },
  { hour: 4.5, amount: 0.14, glow: 0 },
  { hour: 6, amount: 0.3, glow: 0.25 },
  { hour: 8, amount: 0.2, glow: 0.2 },
  { hour: 12, amount: 0.08, glow: 0 },
  { hour: 15.5, amount: 0.14, glow: 0.1 },
  { hour: 17.5, amount: 0.38, glow: 0.5 },
  { hour: 19, amount: 0.36, glow: 0.35 },
  { hour: 20.3, amount: 0.18, glow: 0 },
  { hour: 22.5, amount: 0.1, glow: 0 },
  { hour: 24, amount: 0.1, glow: 0 },
];

export function hazeAt(hour: number, rain = 0): { amount: number; glow: number } {
  const h = Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : 0;
  let i = 0;
  while (i < HAZE_KEYS.length - 2 && h >= HAZE_KEYS[i + 1].hour) i++;
  const a = HAZE_KEYS[i];
  const b = HAZE_KEYS[i + 1];
  const t = (h - a.hour) / (b.hour - a.hour);
  const r = Math.min(1, Math.max(0, rain));
  return { amount: Math.min(0.7, a.amount + (b.amount - a.amount) * t + 0.22 * r), glow: (a.glow + (b.glow - a.glow) * t) * (1 - 0.7 * r) };
}

/** Film grain amplitude: faint by day, stronger on the dark side of the clock (night), driven by the moon share of the time cycle. */
export function grainAmount(moonI: number): number {
  const n = Math.min(1, Math.max(0, moonI / 2.7));
  return 0.012 + 0.03 * n;
}
