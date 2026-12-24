// SOUNDS (1 Dec): loudness of each environment bed as it reaches the master (K-weighted LUFS, 30 s each), one source at a time through the real classes,
// with the REAL bus gains read from the live graph. Bundled by scripts/sounds-render.mjs. Also horns (see sounds-horns.ts).
import { AudioSystem } from '@/audio/AudioSystem';
import { EventBus } from '@/core/Events';
import { Mixer } from '@/audio/Mixer';
import { WeatherAudio } from '@/audio/weather/WeatherAudio';
import { newWeatherAudioState } from '@/audio/weather/mix';

const SR = 44100;
function kFilter(x: Float32Array): Float32Array {
  const biq = (b: number[], a: number[], inp: Float32Array) => { const o = new Float32Array(inp.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < inp.length; i++) { const v = (b[0] * inp[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2) / a[0]; x2 = x1; x1 = inp[i]; y2 = y1; y1 = v; o[i] = v; } return o; };
  const G = 3.99984385397, Q = 0.7071752369554193, fc = 1681.9744509555319;
  const A = 10 ** (G / 40); let w0 = 2 * Math.PI * fc / SR, al = Math.sin(w0) / (2 * Q), c = Math.cos(w0); const sA = 2 * Math.sqrt(A) * al;
  const hs = biq([A * ((A + 1) + (A - 1) * c + sA), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - sA)], [(A + 1) - (A - 1) * c + sA, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - sA], x);
  w0 = 2 * Math.PI * 38.13547087613982 / SR; al = Math.sin(w0) / (2 * 0.5003270373238773); c = Math.cos(w0);
  return biq([(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al], hs);
}
const lufsOf = (x: Float32Array, a: number, b: number) => { const k = kFilter(x); let s = 0, n = 0; for (let i = Math.floor(a * SR); i < Math.min(k.length, Math.floor(b * SR)); i++) { s += k[i] * k[i]; n++; } return -0.691 + 10 * Math.log10(s / Math.max(1, n) + 1e-12); };

async function bed(name: string, setup: (ctx: OfflineAudioContext, sys: AudioSystem, tap: GainNode, g: any) => ((dt: number) => void) | void, secs = 30) {
  const ctx = new OfflineAudioContext(1, Math.ceil(secs * SR / 128) * 128, SR);
  const sink = ctx.createGain();
  const proxy = new Proxy(ctx, { get(t, p) { if (p === 'destination') return sink; const v = (t as any)[p]; return typeof v === 'function' ? v.bind(t) : v; } }) as unknown as AudioContext;
  const sys = new AudioSystem(new EventBus(), () => proxy, { mixer: new Mixer(null), storage: null, speech: null, lastStore: null, feed: null, voice: { hosted: false, phone: false, storage: null, store: null } } as any);
  const tap = ctx.createGain(); tap.connect(ctx.destination);
  // night/day must be chosen before start()
  const pre = (setup as any).pre as ((s: AudioSystem) => void) | undefined; pre?.(sys);
  await sys.start();
  const g = (sys as any).g;
  const tick = setup(ctx, sys, tap, g);
  const rendering = ctx.startRendering();
  const STEP = 1 / 30;
  await new Promise<void>((resolve) => {
    let k = 1;
    const next = () => { const t = Math.ceil(k * STEP * SR / 128) * 128 / SR; if (t >= secs - 0.2) { resolve(); return; } ctx.suspend(t).then(() => { tick?.(STEP); k++; next(); ctx.resume(); }).catch(() => resolve()); };
    next();
  });
  const buf = await rendering;
  const x = buf.getChannelData(0);
  return { name, lufs: +lufsOf(x, 8, secs - 1).toFixed(1) };
}

const day = (s: AudioSystem) => s.setNight(false);
const night = (s: AudioSystem) => s.setNight(true);
function withPre(pre: (s: AudioSystem) => void, f: any) { f.pre = pre; return f; }

async function beds() {
  const out: any[] = [];
  const busInfo: any = {};
  // city hum: day and night path (the gate holds hum + day/night path + crickets)
  for (const [nm, pre] of [['hum_day', day], ['hum_night', night]] as const) {
    out.push(await bed(nm, withPre(pre, (ctx: any, sys: any, tap: any, g: any) => { (g.city as any).humGate.connect(tap); const bg = g.ambBus.gain.value; busInfo.ambBus = bg; tap.gain.value = bg; })));
  }
  // traffic wash on foot at 14:00 and 20:00 (peak), and from inside a car
  for (const [nm, hour, car] of [['wash_foot_14h', 14, false], ['wash_foot_8h', 8.5, false], ['wash_car_14h', 14, true]] as const) {
    out.push(await bed(nm, withPre(day, (ctx: any, sys: any, tap: any, g: any) => {
      const va = sys.vehicle as any; va.setEngineEnabled(false); va.setHour(hour); if (car) { va.setType('sedan'); va.setDrive(0, 0, true); } va.update(0.016);
      va.wash.g.connect(tap); tap.gain.value = g.ambBus.gain.value;
      return (dt: number) => va.update(dt);
    })));
  }
  // weather: rain and wind, the open and a car roof
  for (const [nm, rain, wind, inCar] of [['weather_light_rain', 0.3, 0.2, false], ['weather_heavy_rain_wind', 0.8, 0.6, false]] as const) {
    out.push(await bed(nm, withPre(day, (ctx: any, sys: any, tap: any, g: any) => {
      const w = new WeatherAudio(() => ({ ctx, dest: tap })); const st = newWeatherAudioState(); st.rain = rain; st.wind = wind; st.storm = rain > 0.5 ? 0.2 : 0; void inCar;
      tap.gain.value = g.ambBus.gain.value;
      w.update(0.016, st);
      return (dt: number) => w.update(dt, st);
    })));
  }
  // road beds in a sedan, engine off: tyre roll, cabin wind, wet hiss, squeal off, at 8, 14 and 25 m/s (these sit on the effects bus)
  for (const sp of [8, 14, 25]) {
    for (const wet of [false, true]) {
      out.push(await bed(`road_${sp}ms${wet ? '_wet' : ''}`, withPre(day, (ctx: any, sys: any, tap: any, g: any) => {
        const va = sys.vehicle as any; va.setEngineEnabled(false); va.setHour(14); va.setType('sedan'); va.setDrive(sp, 0.3, true); va.setSlip(0); if (wet) va.setWeather(0.6, 0.8);
        va.update(0.016);
        for (const n of [va.roll, va.wind, va.wetN, va.rainN]) n?.g.connect(tap);
        tap.gain.value = g.sfxBus.gain.value;
        return (dt: number) => va.update(dt);
      })));
    }
  }
  return { beds: out, busInfo };
}

(window as any).sounds = { beds };
