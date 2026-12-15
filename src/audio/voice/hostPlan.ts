/**
 * VOICEBAKE: the clips of the three recorded hosts (bakedHosts.ts), planned exactly as SpeechPlayer will ask for them
 * (whole sentences, key from packVoiceFor), so the bake script and the runtime agree. Also counts what cannot be baked
 * (sentences with an open slot such as the time or the street): those lines fall back to the browser voice, line by line.
 */
import { CAST_MAP } from './cast';
import { BAKED_HOSTS, packVoiceForBake as packVoiceFor } from './bakedHosts';
import { bakeableUnits } from './packPlan';
import { planSentence } from './prosody';
import { rhythmFor } from './rhythm';
import { clipKey, parseLine, slotsIn } from './script';
import type { Show } from './types';

const FINITE = new Set(['hood', 'weather', 'daypart', 'stars', 'starsWord']);

export interface HostClip { key: string; who: string; text: string; speed: number; /** cast speed of the host: the renderer scales its recipe speed by speed / base */ base: number; pack: string; show: string; bank: string }
export interface HostPlan { clips: HostClip[]; lines: number; unbakedLines: number; unbakedText: string[] }

export function planHostClips(shows: readonly Show[]): HostPlan {
  const out: HostClip[] = [];
  const seen = new Set<string>();
  const unbakedText: string[] = [];
  let lines = 0; let unbakedLines = 0;
  for (const show of shows) {
    for (const l of show.lines) {
      const h = BAKED_HOSTS[l.who];
      const cast = CAST_MAP.get(l.who);
      if (!h || !cast) continue;
      lines++;
      const units = bakeableUnits(l.text);
      const openSentence = parseLine(l.text).some((d) => d.t === 'say' && slotsIn(d.text).some((s) => !FINITE.has(s)));
      if (openSentence) { unbakedLines++; unbakedText.push(l.text); }
      for (const u of units) {
        for (const p of planSentence(u.text, l.who, cast.speed, rhythmFor(l.who), { em: u.em, whole: true })) {
          const key = clipKey(p.text, packVoiceFor(l.who, cast.voice), p.speed);
          if (seen.has(key)) continue;
          seen.add(key);
          out.push({ key, who: l.who, text: p.text, speed: p.speed, base: cast.speed, pack: h.pack, show: show.id, bank: h.bank });
        }
      }
    }
  }
  return { clips: out, lines, unbakedLines, unbakedText };
}

/** Rough seconds of speech at the plan's rate (planStats formula). */
export const approxSeconds = (clips: readonly Pick<HostClip, 'text' | 'speed'>[]): number =>
  clips.reduce((n, c) => n + Math.max(0.6, c.text.split(/\s+/).length / (2.6 * c.speed) + 0.25), 0);
