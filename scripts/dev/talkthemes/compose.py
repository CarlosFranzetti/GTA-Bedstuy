#!/usr/bin/env python3
"""TALKTHEMES: every show theme, outro, motif, ad sting and effect of WBSY Talk, rendered offline.
  python3 scripts/dev/talkthemes/compose.py [out dir]      (default public/voice/themes)
All notes below were written for this game; no sample of music and no existing tune. The only recordings are the CC0
effects in cc0/ (sources.json). Writes <name>.mp3 and index.json (seconds, loudness, peak of the decoded mp3)."""
import json, os, subprocess, sys, re
import numpy as np
from scipy.io import wavfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../..')
sys.path.insert(0, ROOT + '/scripts/theme')
from synth import *
from scipy.signal import lfilter
OUT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ROOT + '/public/voice/themes'
os.makedirs(OUT, exist_ok=True)

# ------------------------------------------------------------------ extra instruments (mono float)
def T(sec): n = int(sec * SR); return n, np.arange(n) / SR
def noise(n): return rng.standard_normal(n)
def env(t, dur, a=.01, rel=.08): return np.clip(t / a, 0, 1) * np.clip((dur + rel - t) / rel, 0, 1)
def add(f, amps, t):
    ph = TAU * np.cumsum(f) / SR; return sum(a * np.sin(k * ph) for k, a in enumerate(amps, 1) if a)
def brass(m, dur, vel=1.0):
    n, t = T(dur + .09); f = hz(m) * (1 - .03 * np.exp(-t / .03)) * (1 + .004 * np.sin(TAU * 5.2 * t) * np.clip((t - .25) / .2, 0, 1))
    x = sum(osc(saw(m), f * d, rng.random()) for d in (.996, 1.0, 1.005)) / 3
    x = sweep(np.stack([x, x], 1), 500 + 3800 * vel * np.clip(t / .06, 0, 1) * (.55 + .45 * np.exp(-t / .35)), 1.1, wrap=False)[:, 0]
    return fades(x * env(t, dur, .025, .08) * vel, .003, .01)
def organ(m, dur, vel=1.0, bars=(1, .8, .55, .3, 0, .2, 0, .12), trem=6.1, depth=.25):
    n, t = T(dur + .12); x = add(np.full(n, hz(m)), bars, t) + .5 * np.sin(TAU * hz(m - 12) * t)
    x *= 1 + depth * np.sin(TAU * trem * t); return fades(x * env(t, dur, .02, .12) * vel * .4, .004, .01)
def reed(m, dur, vel=1.0, frm=None, bright=1.0):
    """clarinet or lazy sax: odd-leaning partials, breath, scoop into the note"""
    n, t = T(dur + .08); p = np.full(n, float(m)) - .9 * np.exp(-t / .05)
    if frm is not None: p = m + (frm - m) * np.exp(-t / .06)
    p += .2 * np.sin(TAU * 5 * t) * np.clip((t - .18) / .2, 0, 1)
    x = add(hz(p), (1, .25 * bright, .6, .18 * bright, .32 * bright, .08, .14 * bright), t) + filt(noise(n), 'band', [1500, 4000]) * .06
    return fades(x * env(t, dur, .035, .08) * vel * .4, .003, .01)
def flute(m, dur, vel=1.0):
    n, t = T(dur + .2); p = m + .18 * np.sin(TAU * 4.6 * t) * np.clip((t - .3) / .3, 0, 1)
    x = add(hz(p), (1, .12, .05), t) + filt(noise(n), 'band', [hz(m) * 1.6, hz(m) * 3.2]) * .12
    return fades(x * env(t, dur, .09, .2) * vel * .6, .004, .02)
def whistle(m, dur, vel=1.0):
    n, t = T(dur + .08); p = m - .6 * np.exp(-t / .04) + .25 * np.sin(TAU * 5.6 * t) * np.clip((t - .12) / .15, 0, 1)
    return fades((add(hz(p), (1, .03), t) + filt(noise(n), 'band', [2000, 6000]) * .03) * env(t, dur, .04, .08) * vel * .55, .003, .01)
def mallet(m, dur, vel=1.0, wood=True):
    n, t = T(max(dur, .5) + (0 if wood else .9)); f = hz(m)
    parts = ((1, 1, .22), (4, .3, .06), (10, .08, .02)) if wood else ((1, 1, .9), (2.76, .35, .4), (5.4, .2, .18), (8.9, .08, .08))
    return fades(sum(a * np.sin(TAU * f * r * t) * np.exp(-t / d) for r, a, d in parts if f * r < 18000) * vel * .6, .001, .05)
def bowl(m, dur, vel=1.0):
    n, t = T(dur); f = hz(m)
    x = sum(a * np.sin(TAU * f * r * t + r) * (1 + .3 * np.sin(TAU * (2.1 + r / 3) * t)) * np.exp(-t / d) for r, a, d in ((1, 1, 2.6), (2.71, .45, 1.8), (5.1, .18, .9)))
    return fades(x * vel * .35, .03, .3)
def square(m, dur, vel=1.0, duty=.5):
    n, t = T(dur + .02); ph = (hz(m) * t) % 1
    return fades(filt((ph < duty).astype(float) - duty, 'low', 5000) * env(t, dur, .003, .02) * np.exp(-t / .5) * vel * .7, .001, .005)
def harpsi(m, dur, vel=1.0):
    n, t = T(dur + .1); f = hz(m)
    x = sum(abs(np.sin(np.pi * k * .09)) / k ** .7 * np.sin(TAU * k * f * t) * np.exp(-t / (.9 / (1 + .2 * k))) for k in range(1, min(40, int(9000 / f))))
    return fades((x + filt(noise(n), 'high', 3000) * np.exp(-t / .003) * .3) * env(t, dur, .001, .1) * vel * .5, .001, .01)
def timpani(m, vel=1.0):
    n, t = T(.9); f = hz(m) * (1 + .03 * np.exp(-t / .03))
    return fades((add(f, (1, 0, 0), t) * np.exp(-t / .35) + .4 * np.sin(TAU * np.cumsum(f * 1.5) / SR) * np.exp(-t / .2) + filt(noise(n), 'low', 900) * np.exp(-t / .03) * .5) * vel, .001, .05)
def tuba(m, dur, vel=1.0):
    n, t = T(dur + .05); return fades(sat(add(np.full(n, hz(m)), (1, .55, .3, .15, .07), t) * env(t, dur, .03, .05), 1.3) * vel * .6, .003, .01)
def snap(vel=1.0):
    n, t = T(.12); return fades(filt(noise(n), 'band', [1400, 3200]) * np.exp(-t / .012) * vel * 1.6, .0005, .02)
def tick(vel=1.0, f=3800):
    n, t = T(.03); return fades((np.sin(TAU * f * t) + noise(n) * .4) * np.exp(-t / .003) * vel * .5, .0003, .005)
def brush(dur, vel=1.0):
    n, t = T(dur); return fades(filt(noise(n), 'band', [1800, 7000]) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2 * vel * .25, .01, .02)
def gong(m, dur=3.0, vel=1.0, bend=0.0, at=1.0):
    """a gong; bend: semitones it sags by from `at` seconds (the wellness one goes wrong)"""
    n, t = T(dur); p = m + bend * np.clip((t - at) / .7, 0, 1) ** 1.4 + .5 * np.sin(TAU * 6.5 * t) * np.clip((t - at) / .2, 0, 1) * (bend != 0); f = hz(p)
    x = sum(a * np.sin(TAU * np.cumsum(f * r) / SR + 7 * r) * np.exp(-t / d) for r, a, d in ((1, 1, 1.8), (1.48, .6, 1.5), (2.09, .5, 1.1), (2.93, .35, .8), (4.2, .25, .5), (5.6, .15, .3)))
    x += filt(noise(n), 'band', [300, 2500]) * np.exp(-t / .1) * .3
    return fades(x * np.clip(t / .006, 0, 1) * vel * .35, .001, .25)
def snare_roll(dur, vel=1.0):
    n = int((dur + .3) * SR); y = np.zeros(n); s = snare(); k = 0.0
    while k < dur:
        i = int(k * SR); g = .15 + .55 * (k / dur) ** 2; y[i:i + len(s)] += s[:n - i] * g; k += .045
    return y * vel

# ------------------------------------------------------------------ a little sequencer
class Song:
    def __init__(self, bpm, beats, tail=1.2, swing=.5, pickup=0.0):
        self.spb = 60 / bpm; self.sw = swing; self.n = int((beats * self.spb + tail) * SR); self.x = np.zeros((self.n, 2))
    def at(self, beat):
        w = int(beat // 1); r = beat - w
        if self.sw != .5: r = r * 2 * self.sw if r < .5 else self.sw + (r - .5) * 2 * (1 - self.sw)
        return (w + r) * self.spb
    def hit(self, beat, sound, gain=1.0, pan=0.0):
        i = int(self.at(beat) * SR); s = np.asarray(sound)
        if i >= self.n: return
        put(self.x, fades(s[:self.n - i], .0005, .01), i, gain, pan)
    def play(self, inst, notes, gain=1.0, pan=0.0, legato=.92, **kw):
        """notes: (beat, length in beats, midi or [chord])"""
        for b, l, m in notes:
            if inst is strings: self.hit(b, strings(m if isinstance(m, (list, tuple)) else [m], max(.05, l * self.spb * legato), **kw), gain, pan); continue
            for i, mm in enumerate(m if isinstance(m, (list, tuple)) else [m]):
                self.hit(b, inst(mm, max(.05, l * self.spb * legato), **kw), gain, pan + (i % 3 - 1) * .18 if isinstance(m, (list, tuple)) else pan)
    def drums(self, sound, beats, gain=1.0, pan=0.0):
        for b in beats: self.hit(b, sound, gain, pan)
    def mix(self, wet=.14, dec=1.1):
        y = self.x + wet * room(self.x, dec) if wet else self.x
        return fades(eq(y, hp(45), bell(3200, 1.5), shelf(9000, -1)), .003, .35)

def run(start, step, ns, ln=None):
    return [(start + i * step, ln or step, m) for i, m in enumerate(ns) if m is not None]

# ------------------------------------------------------------------ the shows: theme (8 to 10 s), outro (3 to 5 s), motif (1 to 2 s)
# every function returns a finished mix; SHOWS also gives the second at which the host comes in
SHOWS = {}
def show(name, lead, **meta):
    def deco(f): SHOWS[name] = dict(make=f, lead=lead, **meta); return f
    return deco

@show('mercer', 5.6, key='B flat major', bpm=128, line='brass stabs, walking bass and a big-mouth snare roll: morning-drive swagger')
def mercer(part):
    hook = [(0, .5, 70), (.75, .25, 70), (1, .5, 74), (2, .5, 77), (2.75, .25, 79), (3, 1, 77)]
    stab = [(0, .4, [58, 62, 65]), (1.5, .4, [58, 62, 65]), (3, .8, [60, 63, 69])]
    if part == 'motif': s = Song(128, 4, .4); s.play(brass, hook[:4], .5); s.hit(2.5, snare(), .5); s.hit(2.5, kick(), .6); return s.mix(.1, .7)
    if part == 'outro':
        s = Song(128, 7, .9); s.play(brass, hook + [(4, .5, 75), (4.5, .5, 74), (5, 2, [70, 74, 77])], .42); s.play(bass, [(0, 1, 34), (1, 1, 38), (2, 1, 41), (3, 1, 39), (4, 1, 41), (5, 2, 34)], .5)
        s.drums(kick(), [0, 2, 4, 5], .6); s.drums(clap(), [1, 3], .4); s.hit(5, crash(1.4), .35); return s.mix(.14, 1.0)
    s = Song(128, 18, 1.4); s.hit(0, snare_roll(.9), .55)
    for bar in (2, 6, 10): s.play(brass, [(b + bar, l, m) for b, l, m in hook], .42, -.1); s.play(brass, [(b + bar, l, m) for b, l, m in stab], .18, .3)
    s.play(bass, run(2, 1, [34, 38, 41, 43, 39, 43, 41, 36, 34, 38, 41, 43, 39, 41, 34]), .5)
    s.drums(kick(), range(2, 17), .55); s.drums(clap(), [3, 5, 7, 9, 11, 13, 15], .36); s.drums(hat(), [2.5 + i for i in range(14)], .16); s.hit(2, crash(1.6), .3); s.hit(16, crash(1.4), .3)
    s.play(brass, [(14, .4, [70, 74]), (15, .4, [72, 75]), (16, 1.6, [74, 77])], .35)
    return s.mix(.13, 1.0)

@show('flip', 6.0, key='E flat minor', bpm=92, line='sleazy real estate vamp: finger snaps, electric piano and a sax-like lead that slides into every note')
def flip(part):
    sax = [(0, .66, 70), (.66, .34, 73), (1, 1.5, 75), (3, .33, 73), (3.33, .33, 70), (3.66, .34, 68), (4, 2.2, 70)]
    if part == 'motif': s = Song(92, 2.6, .4); s.play(reed, [(0, .5, 70), (.5, .5, 73), (1, 1.3, 75)], .6); s.hit(1, snap(), .7); return s.mix(.18, .9)
    ch = [(0, 1.6, [54, 58, 61, 65]), (1.66, .34, [54, 58, 61, 65]), (4, 1.6, [56, 60, 63, 66]), (5.66, .34, [56, 60, 63, 66])]
    if part == 'outro':
        s = Song(92, 5, .9); s.play(rhodes, [(0, 1.6, [54, 58, 61, 65]), (2, 1, [53, 56, 59, 63]), (3.5, 1.6, [51, 54, 58, 61, 65])], .3); s.play(reed, [(0, .66, 75), (.66, .34, 73), (1, 1, 70), (2, 1, 68), (3, .5, 66), (3.5, 1.5, 63)], .5)
        s.play(bass, [(0, 2, 39), (2, 1.5, 41), (3.5, 1.5, 27)], .5); s.drums(snap(), [1, 3], .5); return s.mix(.2, 1.2)
    s = Song(92, 14, 1.2)
    for off in (0, 8): s.play(rhodes, [(b + off, l, m) for b, l, m in ch], .22, -.25)
    s.play(bass, [(0, 1, 39), (1.66, .34, 39), (2, .66, 46), (2.66, .34, 49), (3, 1, 46), (4, 1, 44), (5.66, .34, 44), (6, .66, 48), (6.66, .34, 49), (7, 1, 50), (8, 1, 39), (9.66, .34, 39), (10, 1, 46), (11, 1, 37), (12, 1.5, 39)], .5)
    s.drums(snap(), [1, 3, 5, 7, 9, 11, 13], .55, .3); s.drums(shaker(), [i + .66 for i in range(13)], .25, -.4); s.drums(kick(dec=.16), [0, 2, 4, 6, 8, 10, 12], .3)
    s.play(reed, [(b + 4, l, m) for b, l, m in sax], .5, .15); s.play(reed, [(10.66, .34, 73), (11, .66, 75), (11.66, .34, 78), (12, 1.8, 75)], .5, .15)
    return s.mix(.18, 1.2)

@show('board', 5.4, key='F major', bpm=104, line='a tiny, out-of-tune municipal march (tuba, clarinet, snare): pomposity on a budget')
def board(part):
    mel = [(0, .75, 72), (.75, .25, 72), (1, 1, 77), (2, .5, 76), (2.5, .5, 74), (3, 1, 72), (4, .75, 74), (4.75, .25, 74), (5, .5, 70), (5.5, .5, 74), (6, 2, 72)]
    if part == 'motif': s = Song(104, 2.4, .4); s.play(reed, mel[:3], .55); s.play(tuba, [(0, .5, 41), (1, 1, 36)], .5); return s.mix(.2, .8)
    def band(s, off, bars):
        s.play(tuba, run(off, 1, [41, 36] * bars, .6), .5)
        s.play(organ, [(off + i + .5, .35, [65, 69, 72]) for i in range(bars * 2)], .09, .35, trem=0, depth=0)
        for i in range(bars * 2): s.hit(off + i + .5, snare(), .22, -.2); s.hit(off + i, kick(52, .5, .12), .35)
    if part == 'outro':
        s = Song(104, 6, .8); band(s, 0, 2); s.play(reed, [(0, .5, 74), (.5, .5, 76), (1, 1, 77), (2, .5, 72), (2.5, .5, 70), (3, 1, 69), (4, 1.4, 65)], .5); s.play(tuba, [(4, 1.2, 29)], .6); s.hit(3.5, snare_roll(.3), .4); s.hit(4, kick(), .5); return s.mix(.2, 1.0)
    s = Song(104, 14, 1.3); s.hit(0, snare_roll(1.0), .5); band(s, 2, 5)
    s.play(reed, [(b + 2, l, m) for b, l, m in mel], .48, -.15); s.play(reed, [(b + 2, l, m - 4 + .25) for b, l, m in mel], .22, .25)
    s.play(reed, [(10, .5, 77), (10.5, .5, 76), (11, .5, 74), (11.5, .5, 70), (12, 1.2, 65)], .45); s.hit(12, crash(1.2), .25)
    return s.mix(.22, 1.0)

@show('breathe', 6.2, key='D lydian', bpm=66, line='singing bowls and flute, then the wellness gong sags out of tune')
def breathe(part):
    fl = [(0, 1, 81), (1, .5, 83), (1.5, 1.5, 80), (3, .5, 78), (3.5, 1.5, 76)]
    if part == 'motif': s = Song(66, 1.4, .5); s.play(mallet, [(0, .4, 81), (.33, .4, 80), (.66, 1, 76)], .5, wood=False); return s.mix(.3, 1.2)
    if part == 'outro':
        s = Song(66, 3.4, 1.2); s.play(flute, [(0, .5, 80), (.5, .5, 78), (1, 1.4, 74)], .45); s.hit(0, bowl(50, 3.5), .5, -.3); s.hit(2.4, gong(43, 2.0, 1, bend=-4, at=.45), .7); return s.mix(.3, 1.4)
    s = Song(66, 9, 1.4); s.hit(0, bowl(50, 4.5), .6, -.35); s.hit(1, bowl(57, 4.0), .45, .35); s.hit(4, bowl(52, 4.0), .45, -.15)
    s.play(strings, [(0, 4, [50, 57, 66]), (4, 4.5, [52, 59, 68])], .25, att=1.0, rel=.8, bright=2200)
    s.play(flute, [(b + 1, l, m) for b, l, m in fl], .42, .1); s.play(mallet, [(.5, .5, 86), (2.5, .5, 88), (4.5, .5, 85)], .18, .5, wood=False)
    s.hit(6, gong(38, 3.2, 1, bend=-5, at=1.2), .75)
    return s.mix(.3, 1.6)

@show('deadair', 6.0, key='C minor', bpm=70, line='late-night organ with a slow tremolo, brushes and one vibraphone line')
def deadair(part):
    vib = [(0, 1.5, 79), (1.5, .5, 80), (2, 2, 75), (4, 1.5, 77), (5.5, .5, 74), (6, 1.6, 72)]
    if part == 'motif': s = Song(70, 1.6, .5); s.play(organ, [(0, 1.4, [51, 55, 58, 62])], .2, trem=5.5); s.play(mallet, [(0, .5, 79), (.5, 1, 75)], .42, wood=False); return s.mix(.25, 1.2)
    if part == 'outro':
        s = Song(70, 4, 1.0); s.play(organ, [(0, 1.3, [53, 56, 60, 63]), (1.3, .7, [53, 55, 59, 62]), (2, 2, [48, 51, 55, 62, 67])], .24, trem=4.5); s.play(organ, [(0, 1.3, 41), (1.3, .7, 43), (2, 2, 36)], .3, depth=.1); s.play(mallet, [(2, 1, 86), (2.5, 1, 91)], .25, .3, wood=False); return s.mix(.28, 1.5)
    s = Song(70, 10, 1.3, swing=.62)
    s.play(organ, [(0, 2, [51, 55, 58, 62]), (2, 2, [51, 56, 60, 63]), (4, 2, [50, 53, 56, 60]), (6, 3.6, [51, 55, 58, 62])], .2, -.1, trem=5.8, legato=1.0)
    s.play(organ, [(0, 2, 36), (2, 2, 32), (4, 2, 29), (6, 3.6, 36)], .3, depth=.08, legato=1.0)
    for i in range(10): s.hit(i, brush(.5), .5, .35 if i % 2 else -.35)
    s.play(mallet, [(b + 1.5, l, m) for b, l, m in vib], .4, .2, wood=False)
    return s.mix(.28, 1.6)

@show('blocktalk', 5.6, key='G minor', bpm=90, line='stoop boom-bap: dusty electric piano chops, fat kick and snare, a two-note call')
def blocktalk(part):
    call = [(0, .5, 74), (.75, .75, 70), (2, .5, 72), (2.5, .25, 70), (2.75, 1, 67)]
    ch = [(0, .7, [58, 62, 65, 69]), (1.75, .2, [58, 62, 65, 69]), (2.5, 1.2, [55, 58, 62, 65])]
    bl = [(0, 1.2, 31), (1.5, .4, 31), (2.5, .5, 34), (3, .5, 36), (3.5, .4, 38)]
    def beat(s, off, bars):
        for b in range(bars):
            o = off + b * 4; s.drums(kick(), [o, o + .75, o + 2.5], .65); s.drums(snare(), [o + 1, o + 3], .6); s.drums(hat(), [o + i * .5 for i in range(8)], .15, .25)
            s.play(rhodes, [(o + b_, l, m) for b_, l, m in ch], .24, -.2); s.play(bass, [(o + b_, l, m) for b_, l, m in bl], .52)
    if part == 'motif': s = Song(90, 2.5, .4, swing=.6); s.play(lambda m, d: lead('keys', m, d), call[:2], .55); s.hit(0, kick(), .5); s.hit(1, snare(), .45); return s.mix(.12, .8)
    if part == 'outro':
        s = Song(90, 5, .9, swing=.6); beat(s, 0, 1); s.play(lambda m, d: lead('keys', m, d), call, .5, .1); s.play(rhodes, [(4, 1.2, [55, 58, 62, 69])], .3); s.hit(4, kick(), .6); return s.mix(.15, 1.0)
    s = Song(90, 12, 1.2, swing=.6); beat(s, 0, 3)
    for o in (4, 8): s.play(lambda m, d: lead('keys', m, d), [(o + b, l, m) for b, l, m in call], .48, .15)
    s.hit(3.5, scratch(.09), .7); return s.mix(.13, .9)

@show('news', 5.8, key='C major', bpm=112, line='a very pompous brass and timpani fanfare over teletype ticks, for very small news')
def news(part):
    fan = [(0, .66, 67), (.66, .17, 67), (.83, .17, 67), (1, 1, 72), (2, .5, 76), (2.5, .5, 74), (3, .5, 76), (3.5, .5, 77), (4, 2, 79)]
    def ticks(s, a, b):
        for i in range(int((b - a) * 4)): s.hit(a + i * .25, tick(.7 if i % 4 == 0 else .35), .5, .5)
    if part == 'motif': s = Song(112, 2.6, .4); s.play(brass, fan[:4], .5); s.hit(1, timpani(36), .55); return s.mix(.18, .9)
    if part == 'outro':
        s = Song(112, 6, 1.0); ticks(s, 0, 3); s.play(brass, [(0, 1, 79), (1, .5, 77), (1.5, .5, 74), (2, 3, 72)], .45); s.play(brass, [(0, 2, [64, 67]), (2, 3, [64, 67])], .2, .2)
        s.hit(0, timpani(43), .5); s.hit(2, timpani(36), .7); s.play(strings, [(2, 3.2, [48, 55, 64])], .4); s.hit(2, crash(1.8), .25); return s.mix(.2, 1.3)
    s = Song(112, 17, 1.4); s.hit(0, timpani(43), .6)
    s.play(brass, [(b + 1, l, m) for b, l, m in fan], .42, -.1); s.play(brass, [(2, 2, [60, 64, 67]), (5, 2, [65, 69, 72])], .2, .25)
    s.play(brass, [(8, .5, 81), (8.5, .5, 79), (9, .5, 77), (9.5, .5, 74), (10, .66, 79), (10.66, .17, 79), (10.83, .17, 79), (11, 3, 84)], .42)
    s.play(brass, [(11, 3, [64, 67, 72])], .22, .2); s.play(strings, [(1, 7, [48, 55, 60]), (8, 3, [53, 57, 65]), (11, 5.5, [48, 55, 64])], .35)
    for b, m in ((2, 36), (5, 41), (8, 43), (10.5, 43), (11, 36)): s.hit(b, timpani(m), .6)
    s.hit(11, crash(2.0), .3); ticks(s, 0, 2); ticks(s, 12, 16)
    return s.mix(.2, 1.3)

@show('fielddesk', 5.2, key='E minor', bpm=140, line='urgent live-report ostinato: nervous strings, a two-pitch wire signal and a hard stop')
def fielddesk(part):
    def ost(s, off, n, g=.55):
        for i in range(n): s.hit(off + i * .5, strings([64 if i % 8 < 4 else 65, 52], .12, att=.008, rel=.06, bright=5000), g * (1.0 if i % 4 == 0 else .7))
    sig = [(0, .2, 88), (.5, .2, 88), (1, .2, 83), (1.25, .2, 83), (2, .6, 90)]
    if part == 'motif': s = Song(140, 3, .3); s.play(square, sig, .25, duty=.25); ost(s, 0, 6); return s.mix(.12, .6)
    if part == 'outro':
        s = Song(140, 8, .8); ost(s, 0, 10); s.play(square, sig, .22, .3, duty=.25); s.play(brass, [(5, .3, [52, 59, 64]), (6, 1.2, [52, 59, 67])], .3); s.hit(5, kick(), .7); s.hit(6, kick(), .7); s.hit(6, crash(1.2), .25); return s.mix(.14, .9)
    s = Song(140, 19, 1.0); ost(s, 0, 36)
    for o in (2, 6, 14): s.play(square, [(o + b, l, m) for b, l, m in sig], .22, .35, duty=.25)
    s.drums(kick(dec=.12), range(4, 18), .45); s.drums(hat(.015), [i * .5 for i in range(8, 36)], .14, -.3)
    s.play(brass, [(8, 1.5, [52, 59]), (10, .5, [55, 62]), (10.5, 2.5, [57, 64]), (16, .4, [52, 59, 64]), (17, 1.4, [52, 59, 67])], .3)
    s.play(bass, run(4, .5, [28] * 24 + [31] * 4, .4), .35); return s.mix(.14, .9)

@show('billionaire', 5.8, key='D flat major', bpm=132, line='a rich little waltz: harpsichord, strings and a cash-bright glockenspiel')
def billionaire(part):
    mel = [(0, 1, 80), (1, .5, 77), (1.5, .5, 80), (2, 1, 85), (3, 1.5, 84), (4.5, .5, 82), (5, 1, 80), (6, 1, 78), (7, .5, 75), (7.5, .5, 78), (8, 1, 82), (9, 3, 80)]
    def waltz(s, off, chords):
        for i, (root, tri) in enumerate(chords):
            o = off + i * 3; s.play(bass, [(o, .9, root)], .42); s.play(harpsi, [(o + 1, .5, tri), (o + 2, .5, tri)], .22, -.3)
    D, G, A = (37, [61, 65, 68]), (30, [58, 61, 66]), (32, [60, 63, 66])
    if part == 'motif': s = Song(132, 3, .5); s.play(harpsi, mel[:4], .5); s.play(mallet, [(2, 1, 97)], .25, .3, wood=False); return s.mix(.2, 1.0)
    if part == 'outro':
        s = Song(132, 9, 1.0); waltz(s, 0, [G, A]); s.play(harpsi, [(0, 1, 82), (1, 1, 78), (2, 1, 75), (3, 1, 72), (4, 1, 75), (5, 1, 78), (6, 3, 85)], .45)
        s.play(harpsi, [(6, 2.5, [61, 65, 68, 73])], .25); s.play(bass, [(6, 2, 25)], .5); s.play(mallet, [(6, 1, 92), (6.5, 1, 97)], .22, .3, wood=False); return s.mix(.2, 1.2)
    s = Song(132, 19, 1.2); waltz(s, 0, [D, D, G, A, D, D]); s.play(harpsi, [(b + 3, l, m) for b, l, m in mel], .46, .1); s.play(strings, [(3, 6, [65, 68]), (9, 3, [66, 70]), (12, 3, [63, 68]), (15, 3.5, [65, 73])], .4)
    s.play(mallet, [(0, 1, 92), (5, 1, 97), (11, 1, 94), (15, 1, 97), (16, 1, 101)], .2, .45, wood=False); return s.mix(.2, 1.2)

@show('phonestudies', 5.6, key='A dorian', bpm=104, line='lab blips and a soft marimba that keeps being interrupted by a phone-like trill')
def phonestudies(part):
    mel = [(0, .5, 69), (.5, .5, 72), (1, .5, 76), (1.75, .25, 78), (2, 1, 76), (3.5, .5, 74)]
    trill = lambda s, b: [s.hit(b + i * .125, square(93 if i % 2 else 89, .05, duty=.5), .16, .4) for i in range(6)]
    if part == 'motif': s = Song(104, 2.6, .4); s.play(mallet, mel[:3], .6); trill(s, 1.6); return s.mix(.12, .8)
    if part == 'outro':
        s = Song(104, 6, .8); s.play(mallet, [(0, .5, 74), (.5, .5, 72), (1, .5, 71), (1.5, .5, 67), (2, 2, 69)], .6); s.play(mallet, [(2, 1, [57, 64])], .4); s.play(bass, [(0, 1, 38), (1, 1, 40), (2, 2, 33)], .4); trill(s, 4); return s.mix(.14, 1.0)
    s = Song(104, 14, 1.2)
    for o in (0, 4, 8):
        s.play(mallet, [(o + b, l, m) for b, l, m in mel], .55, -.15); s.play(bass, [(o, .8, 33), (o + 1.5, .5, 45), (o + 2, .8, 38), (o + 3, .8, 40)], .4)
        s.play(mallet, [(o + 2.5, .5, [60, 64]), (o + 3, .5, [62, 66])], .3, .2)
    for i in range(28): s.hit(i * .5 + .25, tick(.5, 2400 if i % 3 else 5000), .35, .5 if i % 2 else -.5)
    trill(s, 7.25); trill(s, 11.75); s.play(mallet, [(12, 2, 81)], .5); return s.mix(.14, 1.0)

@show('defender', 5.4, key='D major', bpm=152, line='a cheap action-hero riff: overdriven guitar, floor toms and one big cymbal')
def defender(part):
    def gtr(m, d): return sat(pluck(m, d, 1.2, 1.3) * 3.0, 3.0) * .4
    riff = [(0, .5, [50, 57]), (.75, .5, [50, 57]), (1.5, .5, [53, 60]), (2, 1.5, [55, 62]), (4, .5, [57, 64]), (4.75, .5, [55, 62]), (5.5, .5, [53, 60]), (6, 1.5, [50, 57])]
    top = [(0, 1.5, 74), (1.5, .5, 77), (2, 2, 79), (4, 1, 81), (5, 1, 79), (6, 2, 74)]
    tom = lambda s, b, m: s.hit(b, conga(m, .2, .2), 1.0, (m - 45) / 20)
    if part == 'motif': s = Song(152, 3.4, .4); s.play(gtr, riff[:4], .6); tom(s, 0, 40); s.hit(2, kick(), .6); s.hit(2, crash(.9), .2); return s.mix(.12, .7)
    if part == 'outro':
        s = Song(152, 8, .9); s.play(gtr, riff[:4] + [(4, .5, [55, 62]), (4.5, .5, [57, 64]), (5, 3, [50, 57, 62])], .55)
        for b, m in ((3, 52), (3.33, 48), (3.66, 45), (4, 40)): tom(s, b, m)
        s.drums(kick(), [0, 2, 5], .7); s.hit(5, crash(1.6), .35); return s.mix(.15, 1.0)
    s = Song(152, 20, 1.2)
    for b, m in enumerate([52, 52, 48, 48, 45, 45, 40, 40]): tom(s, b * .5, m)
    for o in (4, 12): s.play(gtr, [(o + b, l, m) for b, l, m in riff], .5, -.2); s.drums(kick(), [o, o + 1.5, o + 2, o + 4, o + 5.5, o + 6], .65); s.drums(snare(), [o + 1, o + 3, o + 5, o + 7], .5); s.hit(o, crash(1.4), .25)
    s.play(brass, [(12 + b, l, m) for b, l, m in top], .32, .2); s.drums(hat(), [4 + i * .5 for i in range(32)], .1, .3); return s.mix(.14, .9)

@show('quiz', 5.6, key='G major', bpm=136, line='game show bounce: marimba, rubber bass, a snare roll and a winning ding')
def quiz(part):
    mel = [(0, .5, 74), (.5, .5, 79), (1, .5, 74), (1.5, .5, 83), (2.5, .25, 81), (2.75, .25, 79), (3, 1, 81), (4, .5, 72), (4.5, .5, 76), (5, .5, 79), (5.5, .5, 78), (6, 1.5, 79)]
    ding = lambda s, b: s.play(mallet, [(b, 1, 98)], .35, wood=False)
    if part == 'motif': s = Song(136, 2.6, .4); s.play(mallet, mel[:4], .65); ding(s, 2); return s.mix(.14, .8)
    def bounce(s, off, bars):
        s.play(bass, run(off, 1, [31, 38, 31, 38, 36, 43, 38, 33][:bars * 4] if bars <= 2 else [31, 38, 31, 38, 36, 43, 38, 33] * 2, .45), .45)
        s.play(organ, [(off + i + .5, .25, [59, 62, 67] if (i // 4) % 2 == 0 else [60, 64, 67]) for i in range(bars * 4)], .1, .3)
        s.drums(kick(), [off + i for i in range(0, bars * 4, 2)], .55); s.drums(clap(), [off + i for i in range(1, bars * 4, 2)], .3)
    if part == 'outro':
        s = Song(136, 7, .9); s.hit(0, snare_roll(.8), .5); s.play(mallet, [(2, .5, 74), (2.5, .5, 79), (3, .5, 83), (3.5, 1.5, 86)], .6); s.play(organ, [(3.5, 2, [55, 59, 62, 67])], .2); s.play(bass, [(3.5, 1.5, 31)], .5); s.hit(3.5, crash(1.4), .25); ding(s, 4.5); return s.mix(.16, 1.0)
    s = Song(136, 18, 1.2); s.hit(0, snare_roll(.85), .45); bounce(s, 2, 3)
    s.play(mallet, [(b + 2, l, m) for b, l, m in mel], .6, -.1); s.play(mallet, [(b + 10, l, m) for b, l, m in mel[:7]], .6, -.1)
    s.play(mallet, [(14, .5, 83), (14.5, .5, 84), (15, .5, 86), (16, 1, 91)], .6); ding(s, 16); ding(s, 16.5); return s.mix(.15, .9)

@show('pivot', 5.6, key='B minor', bpm=120, line='tech-launch arpeggio over a soft four-on-the-floor that glitches and stalls')
def pivot(part):
    arp = [59, 66, 71, 74, 66, 71, 74, 78]; arp2 = [55, 62, 67, 71, 62, 67, 71, 74]
    def syn(m, d): return lead('bell', m, d) * .9
    top = [(0, 1.5, 78), (1.5, .5, 81), (2, 2, 74)]
    if part == 'motif': s = Song(120, 2.2, .4); s.play(syn, run(0, .25, arp[:6]), .5); s.play(syn, [(1.5, .7, 85)], .5); return s.mix(.2, .9)
    if part == 'outro':
        s = Song(120, 6, .9); s.play(syn, run(0, .25, arp2), .4); s.play(syn, run(2, .25, arp[:4]), .4); s.play(strings, [(3, 2.6, [47, 62, 66, 73])], .5, att=.2)
        for i in range(5): s.hit(5 + i * .09 * (1 + i * .25), tick(.9, 1800 - 250 * i), .7)
        s.drums(kick(), [0, 1, 2, 3], .45); return s.mix(.2, 1.2)
    s = Song(120, 16, 1.2)
    for k, a in enumerate([arp, arp, arp2, arp, arp2, arp, arp]): s.play(syn, run(k * 2, .25, a), .34, -.25 + .5 * (k % 2))
    s.play(strings, [(0, 4, [47, 62, 66]), (4, 4, [43, 59, 62]), (8, 6, [47, 62, 69])], .32, att=.6, bright=2600)
    s.drums(kick(46, .6), range(4, 14), .5); s.drums(clap(), [5, 7, 9, 11, 13], .25); s.drums(hat(), [4.5 + i for i in range(10)], .14, .3)
    s.play(lambda m, d: lead('glide', m, d), [(b + 8, l, m) for b, l, m in top], .35, .1)
    for i in range(7): s.hit(14 + i * .09 * (1 + i * .2), square(83 - i * 3, .05), .3)
    return s.mix(.2, 1.1)

@show('wisdom', 5.8, key='A major', bpm=150, line='porch waltz-time: fingerpicked guitar and a whistled tune, unhurried')
def wisdom(part):
    pick = lambda s, off, root, a, b: s.play(lambda m, d: pluck(m, d, .7, 1.6), [(off, 2, root), (off + 1, 1, a), (off + 2, 1, b), (off + 3, 1.5, root + 7), (off + 4, 1, a), (off + 5, 1, b)], .42, -.15)
    A_, D_, E_ = (45, 61, 64), (50, 62, 66), (52, 59, 68)
    mel = [(0, 2, 76), (2, 1, 73), (3, 2, 81), (5, 1, 80), (6, 3, 78), (9, 1.5, 76), (10.5, 1.5, 71)]
    if part == 'motif': s = Song(150, 3.6, .4); s.play(whistle, [(0, 1, 76), (1, .66, 73), (1.66, 2, 81)], .45); return s.mix(.18, .9)
    if part == 'outro':
        s = Song(150, 8, 1.0); pick(s, 0, *E_); s.play(whistle, [(0, 1.5, 78), (1.5, 1.5, 76), (3, 1, 71), (4, 2.5, 69)], .42, .1); s.play(lambda m, d: pluck(m, d, .7, 2.0), [(6, 2, [45, 57, 61, 64, 69])], .35); return s.mix(.18, 1.1)
    s = Song(150, 24, 1.2)
    for i, c in enumerate([A_, A_, D_, E_]): pick(s, i * 6, *c)
    s.play(whistle, [(b + 6, l, m) for b, l, m in mel], .42, .15); s.play(whistle, [(18, 2, 76), (20, 1, 78), (21, 3, 81)], .42, .15)
    for i in range(8): s.hit(i * 3, kick(52, .3, .1), .22); s.hit(i * 3 + 2, shaker(), .3, .4)
    return s.mix(.18, 1.0)

@show('laststop', 5.8, key='F sharp minor', bpm=84, line='slow train: wheels on the joints, muted keys and a tired two-note door call of our own')
def laststop(part):
    def wheels(s, off, bars, g=1.0):
        for i in range(bars * 2):
            o = off + i * 2
            for d, v in ((0, 1), (.25, .7), (1, .85), (1.25, .55)): s.hit(o + d, conga(33, .05, .5), .55 * v * g); s.hit(o + d, tick(.5, 1300), .5 * v * g, .3)
    door = lambda s, b: (s.play(mallet, [(b, .5, 73)], .36, -.2, wood=False), s.play(mallet, [(b + .5, 1, 80)], .36, .2, wood=False))
    mel = [(0, 1, 66), (1, .5, 69), (1.5, 1.5, 68), (3, 1, 64), (4, 2.5, 61)]
    if part == 'motif': s = Song(84, 1.8, .5); door(s, 0); wheels(s, 0, 1, .5); return s.mix(.2, 1.0)
    if part == 'outro':
        s = Song(84, 5, 1.0); wheels(s, 0, 1, .8); s.play(rhodes, [(0, 1.5, [57, 61, 64]), (1.5, 1.5, [56, 59, 64]), (3, 2, [54, 57, 61, 68])], .3); s.play(bass, [(0, 1.4, 33), (1.5, 1.4, 28), (3, 2, 30)], .45); door(s, 3.5); return s.mix(.22, 1.3)
    s = Song(84, 12, 1.3); door(s, 0); wheels(s, 1, 3)
    s.play(rhodes, [(2, 2, [57, 61, 64]), (4, 2, [57, 62, 66]), (6, 2, [56, 59, 64]), (8, 3.5, [54, 57, 61])], .22, -.2)
    s.play(bass, [(2, 1.8, 30), (4, 1.8, 26), (6, 1.8, 28), (8, 3, 30)], .45); s.play(lambda m, d: lead('keys', m, d), [(b + 4, l, m) for b, l, m in mel], .42, .2); door(s, 10)
    return s.mix(.22, 1.3)

# ------------------------------------------------------------------ ad stings: four kinds
def sting_jingle():
    s = Song(140, 3, .5); s.play(mallet, run(0, .33, [72, 76, 79, 84]), .6); s.play(organ, [(1.33, 1.2, [60, 64, 67])], .2); s.hit(1.33, shaker(), .5); return s.mix(.14, .8)
def sting_bargain():
    s = Song(150, 3, .4); s.play(square, [(0, .25, 67), (.25, .25, 67), (.5, .5, 74), (1.25, .25, 73), (1.5, 1, 79)], .25); s.drums(clap(), [0, .5, 1.5], .35); s.play(bass, [(0, .5, 31), (1.5, 1, 43)], .45); return s.mix(.1, .6)
def sting_corporate():
    s = Song(100, 2.4, .7); s.play(strings, [(0, 2.2, [53, 60, 64, 69])], .45, att=.3); s.play(mallet, [(.5, 1, 81), (1, 1, 84)], .35, wood=False); return s.mix(.25, 1.2)
def sting_local():
    s = Song(100, 2.6, .5, swing=.64); s.play(rhodes, [(0, .4, [55, 59, 62, 65]), (1, 1.2, [55, 60, 64, 69])], .36); s.play(bass, [(0, .5, 31), (.5, .4, 33), (1, 1.2, 36)], .45); s.drums(snap(), [.5, 1], .6); return s.mix(.15, .8)
STINGS = {'jingle': sting_jingle, 'bargain': sting_bargain, 'corporate': sting_corporate, 'local': sting_local}

# ------------------------------------------------------------------ effects made here
def stereo(x): return np.stack([x, x], 1)
def fx_rimshot():
    s = Song(150, 3, .6); s.hit(0, conga(50, .09, .3), 1.1); s.hit(.5, conga(43, .12, .3), 1.1); s.hit(1.4, kick(), .8); s.hit(1.4, snare(), .8); s.hit(1.4, crash(.9), .5); return s.mix(.1, .6)
def fx_scratch():
    n, t = T(.75); src = np.sin(TAU * 220 * t * 1) * 0
    v = np.interp(t, [0, .12, .2, .34, .42, .55, .75], [0, 2.6, -2.2, 2.0, -2.6, 1.2, 0]); pos = np.cumsum(v) / SR
    mt = np.arange(int(2 * SR)) / SR; mat = sum(np.sin(TAU * f * mt + k) / k for k, f in enumerate((180, 367, 551, 742, 910), 1)) + noise(len(mt)) * .5
    x = np.interp((pos + .5) * SR % len(mt), np.arange(len(mt)), mat) * np.clip(np.abs(v), 0, 1)
    return stereo(filt(x, 'band', [250, 6000]))
def fx_trombone():
    n, t = T(2.1); y = np.zeros(n)
    for start, dur, m, bend in ((0, .36, 58, 0), (.42, .36, 57, 0), (.84, .36, 56, 0), (1.26, .8, 55, -2.2)):
        nn, tt = T(dur); p = m - 1.2 * np.exp(-tt / .04) + bend * np.clip((tt - .2) / .5, 0, 1) + .35 * np.sin(TAU * 5.5 * tt) * (bend != 0) * np.clip((tt - .15) / .2, 0, 1)
        x = osc(saw(m), hz(p)); wah = 450 + 1300 * np.clip(tt / .09, 0, 1) * np.exp(-tt / .4)
        x = sweep(np.stack([x, x], 1), wah, 2.2, wrap=False)[:, 0]; i = int(start * SR); y[i:i + nn] += fades(x, .02, .05)[:n - i]
    return stereo(y)
def fx_siren():
    n, t = T(4.0); d = (t - 2.0); v = 16.0; dist = np.sqrt((v * d) ** 2 + 9 ** 2); dop = 343 / (343 + v * (v * d) / dist)
    f = (650 + 550 * np.abs(((t * .45) % 1) * 2 - 1)) * dop; ph = TAU * np.cumsum(f) / SR
    x = sat(np.sin(ph) + .5 * np.sin(2 * ph) + .25 * np.sin(3 * ph), 2.0)
    x = filt(x, 'low', 2600) * (9 / dist) ** 1.1 + filt(noise(n), 'band', [200, 900]) * .05 * (9 / dist)
    a = np.clip((d * 0.9 + 1) / 2, 0, 1) * np.pi / 2; y = np.stack([x * np.cos(a), x * np.sin(a)], 1)
    return fades(y + .2 * room(np.pad(y, ((0, SR), (0, 0))), .8)[:n], .4, .6)
def fx_subway():
    n, t = T(4.2); e = np.sin(np.pi * t / 4.2) ** 1.5
    x = filt(filt(noise(n), 'low', 160, 4), 'high', 30) * 3 + filt(noise(n), 'band', [250, 900]) * .25
    for k in range(9):
        for d, g in ((0, 1), (.09, .7)):
            i = int((.35 + k * .41 + d) * SR); h = conga(34, .06, .6); x[i:i + len(h)] += h[:n - i] * g * .9
    sq = np.sin(TAU * 2380 * t + 3 * np.sin(TAU * 6 * t)) * np.clip(1 - np.abs(t - 2.6) / .35, 0, 1) * .03
    return stereo((x + sq) * e)
def fx_buzzer():
    n, t = T(.75); x = sum(np.sign(np.sin(TAU * f * t)) for f in (116, 123)) * .5
    return stereo(fades(filt(x, 'low', 2400) * env(t, .65, .005, .08), .002, .02))
def fx_gavel():
    s = Song(120, 1.6, .5)
    def knock():
        n, t = T(.3); return fades((sum(a * np.sin(TAU * f * t) * np.exp(-t / d) for f, a, d in ((187, 1, .045), (412, .6, .03), (873, .35, .018), (1710, .2, .01))) + filt(noise(n), 'band', [800, 3500]) * np.exp(-t / .006) * .6), .0004, .02)
    s.hit(0, knock(), 1.0); s.hit(.56, knock(), 1.15); return s.mix(.22, .5)
def fx_airhorn():
    n, t = T(1.3); y = np.zeros(n)
    for start, dur in ((0, .14), (.19, .14), (.38, .8)):
        nn, tt = T(dur); x = sum(osc(saw(int(m)), np.full(nn, hz(m)) * (1 - .05 * np.exp(-tt / .02))) for m in (70.0, 74.3, 77.1)) ; i = int(start * SR); y[i:i + nn] += fades(sat(x * env(tt, dur - .03, .008, .03), 1.6), .004, .02)
    return stereo(filt(y, 'band', [350, 5000]))
def fx_gong():
    y = gong(40, 3.0); return stereo(y) + .25 * room(np.pad(stereo(y), ((0, SR), (0, 0))), 1.6)[:len(y)]
SYNTH = {'rimshot': fx_rimshot, 'scratch': fx_scratch, 'trombone': fx_trombone, 'siren': fx_siren, 'subway': fx_subway, 'buzzer': fx_buzzer, 'gavel': fx_gavel, 'airhorn': fx_airhorn, 'gong': fx_gong}
# CC0 recordings: (start, length) cut out of the file
CC0 = {'laugh': (0, 2.8), 'chuckle': (0, 1.75), 'groan': (0, 2.6), 'applause': (0, 3.2), 'door': (0, 2.4), 'click': (0, .55), 'hangup': (0, 1.56),
       'paper': (0, 1.6), 'sip': (0, 2.4), 'dog': (0, 1.45), 'register': (0, 2.0)}
def fx_cc0(name):
    start, ln = CC0[name]
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{HERE}/cc0/{name}.mp3', '-ss', str(start), '-t', str(ln), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
    loud = np.abs(x).max(1) > np.abs(x).max() * .02; i0 = max(0, int(np.argmax(loud)) - int(.02 * SR))
    return fades(filt(x[i0:], 'high', 60), .004, .12)

# ------------------------------------------------------------------ level and write
def kweight(x):
    """ITU-R BS.1770 K weighting"""
    G, Q, fc = 3.999843853973347, .7071752369554196, 1681.974450955533; A = 10 ** (G / 40); w = TAU * fc / SR; al = np.sin(w) / (2 * Q); c = np.cos(w); r = 2 * np.sqrt(A) * al
    b = [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r)]; a = [(A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]
    y = lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)
    Q, fc = .5003270373238773, 38.13547087602444; w = TAU * fc / SR; al = np.sin(w) / (2 * Q); c = np.cos(w)
    a = [1 + al, -2 * c, 1 - al]; return lfilter([1, -2, 1], [1, a[1] / a[0], a[2] / a[0]], y, axis=0)
def short_lufs(x, win=3.0):
    """loudest window of the K-weighted mono signal (the whole sound when it is shorter than the window)"""
    y = kweight(x) ** 2; k = min(int(win * SR), len(y)); c = np.cumsum(np.r_[0, y]); m = (c[k:] - c[:-k]) / k
    return -0.691 + 10 * np.log10(m.max() + 1e-12)
def level(x, target, win, ceil=-2.0):
    if x.ndim == 2: x = x.mean(1)
    x = x.astype(float) * db(target - short_lufs(x, win))
    pk = db(ceil)
    if np.abs(x).max() > pk:      # short look-ahead limiter, then the loudness once more (never above the ceiling)
        for _ in range(2):
            g = np.minimum(1, pk / np.maximum(np.abs(x), 1e-9)); w = int(.004 * SR); g = minimum_filter1d(g, 2 * w + 1); x = x * np.minimum(g, gaussian_filter1d(g, w / 3, truncate=3))
            x = x * db(target - short_lufs(x, win)); x = np.clip(x, -pk * 1.02, pk * 1.02)
    return np.clip(x, -pk, pk)
# targets: a theme alone sits 2 LU under the voice (recorded lines are about -16 LUFS), the rest a little further down
TARGET = {'theme': (-18, 3.0), 'outro': (-19, 3.0), 'motif': (-19, 1.0), 'sting': (-19, 1.0), 'fx': (-19, .4)}
index = {}
def write(name, x, kind, trim=0.0, **meta):
    t, win = TARGET[kind]; x = level(x, t + trim, win)
    end = np.nonzero(np.abs(x) > db(-55))[0]; x = fades(x[:min(len(x), (end[-1] if len(end) else len(x)) + int(.05 * SR))], .002, .03)
    wav = f'{OUT}/.tmp.wav'; wavfile.write(wav, SR, x.astype(np.float32))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', f'{OUT}/{name}.mp3'], check=True); os.remove(wav)
    d = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{OUT}/{name}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    tp = np.abs(resample_poly(d, 4, 1)).max()
    index[name] = dict(kind=kind, sec=round(len(d) / SR, 2), lufs=round(float(short_lufs(d, win)), 1), peak=round(float(20 * np.log10(tp + 1e-9)), 1), bytes=os.path.getsize(f'{OUT}/{name}.mp3'), **meta)

# recorded laughs and the like are peaky: trimmed so that they sit beside the voice, not over it
TRIM = {'laugh': -1, 'applause': -1, 'siren': -2, 'subway': -1, 'click': -2, 'paper': -3, 'sip': -3, 'door': -2, 'airhorn': -2, 'gong': -1}
for name, s in SHOWS.items():
    write(f'theme-{name}', s['make']('theme'), 'theme', lead=s['lead'], key=s['key'], bpm=s['bpm'], line=s['line'])
    write(f'outro-{name}', s['make']('outro'), 'outro')
    write(f'motif-{name}', s['make']('motif'), 'motif')
    print(name, flush=True)
for name, f in STINGS.items(): write(f'sting-{name}', f(), 'sting')
for name, f in SYNTH.items(): write(f'fx-{name}', f(), 'fx', TRIM.get(name, 0))
for name in CC0: write(f'fx-{name}', fx_cc0(name), 'fx', TRIM.get(name, 0))
json.dump(index, open(f'{OUT}/index.json', 'w'), indent=0)
for n, i in index.items(): print(f"{n:22} {i['sec']:6.2f}s {i['lufs']:6.1f} LUFS {i['peak']:6.1f} dBTP {i['bytes']:7}")
print(len(index), 'files', sum(i['bytes'] for i in index.values()), 'bytes')
