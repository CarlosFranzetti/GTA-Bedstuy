"""THEME: three original title tracks, rendered offline. Every chord, bass line, drum pattern, word and note below was written for this game.
  python scripts/theme/song.py <a|b|c> <out.wav> <words dir from voices.py> [--stems dir]    (no voice model is loaded here)
The WAV is exactly one loop long. encode.sh adds the safety margins and makes the mp3."""
import sys, subprocess, re, os, resource, json
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from synth import *
which, out, words = sys.argv[1:4]; stems = sys.argv[sys.argv.index('--stems') + 1] if '--stems' in sys.argv else None
S = Singer(words, which)

# ------------------------------------------------------------------ the three songs
# chord: (bass root, guitar voicing, keys voicing)
A = dict(name='Stoop Gold', bpm=112, bars=40, swing=.56, key='D major',
  chords=[(31, [59, 62, 66, 69], [55, 59, 62, 66, 69]), (30, [57, 62, 64, 66], [54, 57, 62, 64, 69]), (28, [55, 59, 62, 66], [52, 59, 62, 66, 67]), (35, [57, 61, 62, 66], [54, 57, 61, 62, 66])],
  gtr=[(0, 1.6, 0, 1), (2, 0, 0, .5), (3, .8, 1, .75), (6, 1.3, 0, .9), (8, 0, 0, .5), (9, 0, 0, .35), (10, .8, 1, .8), (12, 0, 0, .5), (13, 1.5, 1, .95), (15, 0, 0, .4)],
  keys=[(0, 5), (6, 3), (13, 2.5)],
  bass=[[(0, 0, 2.6, 1), (3, 12, .8, .7), (5, 0, .5, .35), (6, 0, 1.4, .85), (8, 7, 1.6, .8), (10, 12, .9, .8), (11, 9, .7, .5), (13, 7, .9, .7), (14, 99, 1.6, .85)],
        [(0, 0, 3.4, 1), (4, 0, .5, .4), (6, 12, 1, .8), (7, 0, .7, .5), (9, 0, 1.4, .8), (11, 12, .8, .75), (12, 10, .8, .5), (13, 7, .8, .7), (14, 5, .8, .6), (15, 99, .8, .8)]],
  kick=[0, 4, 8, 12], kickx=[(7, 14, .5)], clap=[4, 12], ghost=[(7, .25), (15, .3)], conga=[(3, 57, .5), (6, 62, .7), (7, 62, .4), (10, 57, .6), (11, 62, .8), (14, 57, .55)],
  growl=.35, depth=(10.5, 12), rel=.34, voice='af_heart', fmt=1.04,
  hook=[(0, 2, 'meet', 69), (3, 2, 'me', 71), (6, 1.4, 'on', 74), (8, 1, 'the', 71), (10, 5, 'stoop', [(0, 74), (.4, 71)]),
        (18, .9, 'stoop', 69), (19, .9, 'stoop', 69), (22, 2.4, 'stoop', 66), (26, 1, 'me', 69), (28, 1.6, 'meet', 64), (30, 1.6, 'me', 66),
        (32, 3, 'light', 71), (36, 2, 'still', 69), (39, 5, 'gold', [(0, 66), (.45, 64)]), (45, .9, 'gold', 69), (47, .9, 'gold', 69),
        (48, .9, 'gold', 66), (50, .9, 'gold', 66), (52, 2, 'gold', 69), (56, 2, 'light', 73), (59, 1, 'gold', 71), (61, 2.6, 'gold', [(0, 69), (.5, 66)])],
  chop=[(0, .9, 'stoop', 78), (2, .6, 'me', 74), (3, 1.2, 'me', 76), (6, .7, 'gold', 78), (7, .7, 'gold', 78), (10, 1.6, 'gold', 74), (13, .7, 'stoop', 76), (14, .7, 'stoop', 73),
        (16, .9, 'me', 74), (19, 1.5, 'light', 69), (22, .7, 'light', 71), (24, .7, 'me', 74), (25, .7, 'me', 74), (26, 1.8, 'gold', 78), (30, .7, 'meet', 76), (31, .7, 'meet', 76),
        (32, .9, 'stoop', 74), (34, .6, 'me', 71), (35, 1.2, 'me', 74), (38, .7, 'gold', 76), (39, .7, 'gold', 74), (42, 1.6, 'gold', 71), (45, .7, 'stoop', 74), (46, .7, 'stoop', 71),
        (48, 1.6, 'light', 73), (51, .7, 'light', 71), (54, 1.6, 'gold', 69), (57, .7, 'me', 66), (58, .7, 'me', 69), (60, .5, 'gold', 73), (61, .5, 'gold', 73), (62, .5, 'gold', 74), (63, .5, 'gold', 76)],
  # bar: kick clap hats openhat shaker conga bass gtr keys strings hook chop
  plan=[(0, 'K H G R P B'), (2, 'K C H S G R P B'), (4, 'K C H O S G R B V'), (12, 'K C H O S X G R B P T'), (16, 'K C H O S G R B V X T Q'), (24, 'G R T V L'), (28, 'H S G R T P U'), (32, 'K C H O S G R B V P T Q'), (38, 'K H S G R B P')],
  cut=[(0, 640), (1.5, 850), (3.7, 5200), (4, 7800), (12, 5200), (16, 9500), (23.5, 9000), (24, 2600), (26, 900), (28, 700), (31.6, 7000), (32, 11000), (37, 11000), (39.5, 760)], q=1.7,
  mix=dict(kick=.62, clap=.33, hats=.20, ohat=.17, shaker=.16, conga=.22, bass=.40, gtr=.34, keys=.15, strings=.42, hook=.50, chop=.30))

B = dict(name='Nobody Owns The Block', bpm=118, bars=44, swing=.62, key='C minor',
  chords=[(36, [58, 62, 63, 67], [51, 55, 58, 62]), (36, [58, 62, 63, 67], [51, 55, 58, 62]), (29, [56, 60, 63, 67], [53, 56, 60, 63]), (32, [55, 60, 63, 67], [51, 55, 60, 63]), ],
  turn=(31, [53, 59, 63, 70], [53, 59, 63, 70]),  # second half of the fourth bar
  gtr=[(0, .8, 0, 1), (3, .7, 1, .9), (5, 0, 0, .5), (7, .7, 1, .85), (9, 0, 0, .4), (10, 1.7, 0, .95), (13, 0, 0, .5), (15, .6, 1, .7)],
  keys=[(0, 1), (3, .9), (7, .9), (10, 1.8)],
  bass=[[(0, 0, 1.5, 1), (3, 0, .8, .9), (5, 12, .6, .7), (7, 0, .9, .9), (9, 10, .7, .7), (10, 12, 1.2, .9), (13, 7, .8, .8), (15, 99, .8, .8)],
        [(0, 0, 1.5, 1), (2, 0, .5, .5), (3, 12, .8, .9), (7, 0, .9, .95), (8, 0, .6, .5), (11, 3, .9, .8), (13, 5, .8, .85), (14, 7, .7, .7), (15, 99, .8, .8)]],
  kick=[0, 4, 8, 12], kickx=[(3, 15, .7), (1, 7, .5)], clap=[4, 12], ghost=[(3, .3), (9, .35), (15, .4)], conga=[(1, 55, .5), (3, 60, .8), (6, 55, .5), (7, 60, .6), (9, 55, .6), (11, 60, .85), (13, 55, .5), (15, 60, .7)],
  growl=1.1, depth=(12, 13), rel=.30, voice='am_fenrir', fmt=1.0,
  hook=[(0, 1.3, 'no', 60), (2, .8, 'no', 60), (3, 1.2, 'no', 60), (6, 1.2, 'bo', 63), (8, 1.6, 'dy', 58), (11, 1.2, 'no', 60), (13, .9, 'bo', 63), (14, 1, 'dy', 65),
        (16, 3, 'owns', [(0, 67), (.6, 65)]), (20, 1.4, 'this', 63), (22, 4, 'block', 60), (27, .8, 'block', 60), (29, .8, 'block', 58), (31, .8, 'block', 60),
        (32, 1.3, 'no', 56), (34, .8, 'no', 56), (35, 1.2, 'no', 60), (38, 1.2, 'bo', 63), (40, 1.6, 'dy', 60), (44, 1.8, 'no', 65), (46, 1.6, 'body', 63),
        (48, 2.6, 'owns', 63), (51, .8, 'owns', 63), (53, .8, 'owns', 62), (55, 1.2, 'this', 60), (57, 2, 'block', 59), (60, .7, 'block', 62), (61, .7, 'block', 62), (63, .7, 'block', 59)],
  chop=[(0, .8, 'owns', 72), (3, .8, 'owns', 75), (5, .6, 'no', 72), (7, 1.3, 'dy', 79), (10, .7, 'no', 75), (11, .7, 'no', 75), (13, 1.4, 'bo', 74), (15, .6, 'dy', 70),
        (16, .8, 'owns', 72), (19, .8, 'owns', 75), (21, .6, 'no', 72), (23, 1.3, 'dy', 77), (26, .7, 'block', 72), (27, .7, 'block', 72), (29, .7, 'block', 70), (31, .6, 'dy', 67),
        (32, .8, 'owns', 68), (35, .8, 'owns', 72), (37, .6, 'no', 68), (39, 1.3, 'dy', 75), (42, .7, 'no', 72), (43, .7, 'no', 72), (45, 1.4, 'bo', 70), (47, .6, 'dy', 67),
        (48, .8, 'owns', 72), (51, 1.2, 'dy', 75), (54, .7, 'no', 72), (56, .45, 'no', 71), (57, .45, 'no', 71), (58, .45, 'no', 74), (59, .45, 'no', 74), (60, .45, 'dy', 77), (61, .45, 'dy', 77), (62, .45, 'dy', 79), (63, .45, 'dy', 83)],
  plan=[(0, 'K C H X R G P B'), (2, 'K C H O S X R G P B'), (4, 'K C H O S X R G B V'), (16, 'K C H O S X R G B V P Q'), (24, 'X H S B V'), (26, 'K X H S B P'), (28, 'R G T P U'), (30, 'H S R G T P U'), (32, 'K C H O S X R G B V T Q'), (40, 'K C H O S X R G B P T')],
  cut=[(0, 850), (2, 1700), (3.7, 6000), (4, 8500), (15.5, 9000), (16, 5000), (18, 10500), (27.9, 9000), (28, 650), (31.7, 8500), (32, 12000), (40, 11000), (43.6, 900)], q=2.1,
  mix=dict(kick=.68, clap=.38, hats=.23, ohat=.17, shaker=.17, conga=.30, bass=.42, gtr=.32, keys=.24, strings=.34, hook=.50, chop=.27))

C = dict(name='Block By Block', bpm=108, bars=40, swing=.55, key='E major with a borrowed C',
  chords=[(28, [59, 63, 66, 68], [52, 56, 59, 63, 66]), (36, [59, 62, 64, 66], [52, 55, 59, 62, 66]), (33, [59, 61, 64, 68], [49, 52, 56, 59, 64]), (33, [57, 60, 64, 66], [48, 52, 54, 57, 64])],
  gtr=[(0, 2.4, 0, .9), (4, 0, 0, .3), (6, 1.8, 1, .7), (10, 1.8, 0, .8), (12, 0, 0, .3), (14, 1.2, 1, .6)],
  keys=[(0, 7), (8, 6), (14, 2)],
  bass=[[(0, 0, 4.5, .95), (6, 0, 1.4, .7), (8, 7, 1.8, .75), (10, 12, 2.4, .8), (14, 99, 1.6, .7)], [(0, 0, 3.6, .95), (4, 12, .9, .6), (6, 0, 2.2, .75), (10, 7, 1.4, .7), (12, 0, 1.4, .7), (14, 99, 1.6, .75)]],
  kick=[0, 4, 8, 12], kickx=[], clap=[4, 12], ghost=[(15, .18)], conga=[(6, 64, .4), (7, 64, .3), (10, 59, .4), (14, 64, .4)],
  growl=.15, depth=(9.5, 9), rel=.42, voice='af_bella', fmt=1.0,
  hook=[(0, 4.5, 'gold', [(0, 68), (.35, 71)]), (5, 1, 'on', 68), (6, 1.8, 'the', 66), (8, 3, 'brown', 63), (11, 6.5, 'stones', [(0, 66), (.45, 64)]),
        (18, 2, 'ca', 67), (20, 1.9, 'ry', 66), (22, 2, 'me', 64), (24, 8, 'home', [(0, 71), (.3, 69), (.55, 66)]),
        (32, 3.6, 'block', [(0, 68), (.4, 69)]), (36, 2, 'by', 71), (38, 5, 'block', [(0, 73), (.5, 71)]), (44, .9, 'block', 71), (46, .9, 'block', 71),
        (48, 11, 'home', [(0, 72), (.25, 71), (.45, 69), (.7, 64)]), (60, 1, 'home', 66), (62, 1.4, 'home', 69)],
  chop=[(0, 1.4, 'ooh', 80), (3, .8, 'ooh', 78), (6, 1.8, 'home', 75), (10, .8, 'gold', 78), (11, .8, 'gold', 78), (14, 1.5, 'home', 71), (16, 1.4, 'ooh', 79), (19, .8, 'ooh', 78), (22, 1.8, 'home', 74), (26, .8, 'gold', 76), (27, .8, 'gold', 78), (30, 1.5, 'home', 71),
        (32, 1.4, 'ooh', 80), (35, .8, 'ooh', 76), (38, 1.8, 'home', 73), (42, .8, 'gold', 76), (43, .8, 'gold', 76), (46, 1.5, 'home', 71), (48, 1.4, 'ooh', 78), (51, .8, 'ooh', 76), (54, 1.8, 'home', 72), (58, .8, 'gold', 69), (59, .8, 'gold', 72), (62, .7, 'gold', 76), (63, .7, 'gold', 78)],
  plan=[(0, 'K R T P H'), (2, 'K C H S R G T P B'), (4, 'K C H O S R G B V'), (16, 'K C H O S X R G B V T Q'), (24, 'R T V L'), (28, 'H S R T V U L'), (32, 'K C H O S X R G B V T Q'), (38, 'K H S R G B P T')],
  cut=[(0, 900), (2, 1200), (4, 3200), (8, 7000), (16, 9500), (23.7, 9500), (25, 3000), (28, 1400), (31.7, 6500), (32, 11000), (37, 10500), (39.6, 950)], q=1.2,
  mix=dict(kick=.58, clap=.27, hats=.17, ohat=.15, shaker=.15, conga=.16, bass=.42, gtr=.24, keys=.22, strings=.50, hook=.52, chop=.27))
A['level'] = dict(kick=-19.5, tops=-28, bass=-20, music=-21, vox=-21)
B['level'] = dict(kick=-18.5, tops=-27, bass=-20, music=-22, vox=-21.5)
C['level'] = dict(kick=-21, tops=-30, bass=-21, music=-20.5, vox=-20.5)
P = dict(a=A, b=B, c=C)[which]

# ------------------------------------------------------------------ performance
bar = 240 / P['bpm'] * SR; st16 = bar / 16; n = int(round(bar * P['bars'])); bar = n / P['bars']; st16 = bar / 16
def at(b, s): e = int(s // 2) * 2; return b * bar + st16 * (e + ((s - e) * 2 * P['swing'] if s - e <= 1 else 0))
hum = lambda ms: rng.normal(0, ms / 1000) * SR
plan = [set(next(p for b0, p in reversed(P['plan']) if b0 <= b).split()) for b in range(P['bars'])]
starts = {b for b, _ in P['plan']}
bus = {k: np.zeros((n, 2), np.float32) for k in P['mix']}; fx = np.zeros((n, 2), np.float32); hits = []
K = kick(lo=52 if which != 'b' else 54, punch=1.2 if which == 'b' else .8, dec=.155 if which != 'c' else .18); CL = [clap(.12 if which != 'c' else .16) for _ in range(4)]; SN = snare(); CH = [hat(.026 + .006 * i, 1 + .01 * i) for i in range(4)]; OH = [hat(.1), hat(.115)]
def chord(b, s): c = P['chords'][b % 4]; return P['turn'] if 'turn' in P and b % 4 == 3 and s >= 8 else c
last = None
for b in range(P['bars']):
    pl = plan[b]; fill = (b + 1) in starts or b == P['bars'] - 1
    if 'K' in pl:
        ks = [(s, 1.0) for s in P['kick']] + [(s, v) for m, s, v in P['kickx'] if b % 4 == m]
        if fill: ks = [k for k in ks if k[0] < 12] + ([(14, .8)] if which == 'b' else [])
        for s, v in ks: put(bus['kick'], K, at(b, s), v); hits += [at(b, s)] if v > .6 else []
    elif which != 'c' or 'U' in pl: hits += [at(b, s) for s in P['kick']]   # the pump goes on when the drum is out
    if 'C' in pl:
        for s in P['clap']: put(bus['clap'], CL[(b + s) % 4], at(b, s) + hum(1), 1); put(bus['clap'], SN, at(b, s), .55)
        for s, v in P['ghost']: put(bus['clap'], SN, at(b, s) + hum(3), v * .6, .15)
    if 'H' in pl:
        for s in range(16): put(bus['hats'], CH[int(rng.integers(4))], at(b, s) + hum(1.5), (.95 if s % 4 == 2 else .62 if s % 2 == 0 else .5) * rng.uniform(.8, 1.1), .25)
    if 'O' in pl:
        for s in (2, 6, 10, 14): put(bus['ohat'], OH[s % 4 // 2 % 2], at(b, s), .9 if s != 14 else 1.0, .12)
    if 'S' in pl:
        for s in range(16): put(bus['shaker'], shaker((1, .45, .75, .55)[s % 4] * rng.uniform(.85, 1.1)), at(b, s) + hum(3) - 200, 1, -.4)
    if 'X' in pl:
        for s, m, v in P['conga']: put(bus['conga'], conga(m, .11 if m > 58 else .15, .5 if v > .75 else 0), at(b, s) + hum(4), v * rng.uniform(.85, 1.1), -.3 if m > 58 else .3)
    if 'B' in pl:
        for i, (s, iv, ln, v) in enumerate(P['bass'][b % 2]):
            r = chord(b, s)[0]
            if iv == 99:   # walk into the next bar's root
                nx = chord((b + 1) % P['bars'], 0)[0]; m = nx + (2 if nx < r else -2 if nx > r else 7); m = m if which != 'b' else nx + (1 if nx < r else -1 if nx > r else 10)
            else: m = r + iv
            m = m - 12 if m > 50 else m; slide = last is not None and rng.random() < .22 and abs(last - m) <= 12
            put(bus['bass'], bass(m, ln * st16 / SR * .92, v * rng.uniform(.92, 1.05), last if slide else None, growl=P['growl']), at(b, s) + hum(2.5) + .004 * SR); last = m
    if 'G' in pl:
        for s, ln, up, v in P['gtr']:
            p = at(b, s) + hum(2.5); v = v * rng.uniform(.88, 1.06)
            if ln: put(bus['gtr'], strum(chord(b, s)[1], ln * st16 / SR, up, .55 + .4 * v, vel=v), p)
            else: put(bus['gtr'], scratch(vel=v), p, 1, .1)
    if 'R' in pl:
        for s, ln in P['keys']:
            for i, m in enumerate(chord(b, s)[2]): put(bus['keys'], rhodes(m, ln * st16 / SR, .6 + .15 * (s == 0)), at(b, s) + hum(2) + i * 90, .8, (i - 2) * .18)
    if 'T' in pl:
        for h in range(2):
            c = chord(b, h * 8)[1]; top = [m + 12 for m in c[1:]]
            if h == 0 or chord(b, 0) is not chord(b, 8): put(bus['strings'], strings(c[:1] + top, (1 if chord(b, 0) is chord(b, 8) else .5) * bar / SR, .18 if which != 'b' else .03, .5, 5200), at(b, h * 8), .8)
    if 'U' in pl and (b + 1) in starts and 'K' in plan[(b + 1) % P['bars']]:
        for i in range(16): put(bus['clap'], SN, at(b, i), .15 + .035 * i)
    if b in starts and b not in (0,) and 'K' in pl: put(fx, crash(), at(b, 0), .30)
    if b == 0: put(fx, crash(), 0, .26)
    if (b + 1) in starts and b > 1: put(fx, riser(bar * (2 if 'U' in pl else 1) / SR), at(b + 1, 0) - bar * (2 if 'U' in pl else 1), .22 if 'U' in pl else .12)

# ------------------------------------------------------------------ voice as an instrument
cache = {}
def say(w, note, ln, **k):
    key = (w, str(note), round(ln, 2), tuple(sorted(k.items())))
    if key not in cache: cache[key] = S.sing(w, note, ln, **k)
    return cache[key]
def up(note, i): return note + i if np.isscalar(note) else [(a, m + i) for a, m in note]
def gate(x, ln): k = int(ln * SR); return fades(x[:k], .003, .010) if len(x) > k else x
for b in range(0, P['bars'], 1):
    pl = plan[b]; ph = b % 4 * 16
    if 'V' in pl:
        for i, (s, ln, w, m) in enumerate(P['hook']):
            if not ph <= s < ph + 16: continue
            sec = ln * st16 / SR; p = at(b, s - ph); long = 'L' in pl; f = P['fmt']
            lead = say(w, m, sec * (1.25 if long else 1), formant=f, vib=.18 if long else .08, breath=.04)
            if not long: lead = gate(lead, sec * .96)
            put(bus['hook'], lead, p, 1); 
            for sgn in (-1, 1): put(bus['hook'], gate(say(w, m, sec, formant=f * (1 + .03 * sgn), cents=9 * sgn, breath=.12), sec * .96), p + (.011 + .006 * sgn) * SR, .36, .85 * sgn)
            if b >= 16: put(bus['hook'], gate(say(w, up(m, 12 if P['voice'][1] == 'm' else -12), sec, formant=1.18 if P['voice'][1] == 'm' else .9, breath=.1), sec * .9), p, .30, -.2)
            if long:
                c = [x for x in chord(b, s - ph)[1]]; tone = (m if np.isscalar(m) else m[-1][1]); h = min((x + o for x in c for o in (0, 12) if x + o < tone - 2), key=lambda q: tone - q, default=tone - 5); put(bus['hook'], say(w, h, sec * 1.2, formant=.97, breath=.15), p + 400, .42, .4)
    if 'P' in pl or 'Q' in pl:
        for s, ln, w, m in P['chop']:
            if not ph <= s < ph + 16: continue
            if 'Q' in pl and s % 16 < 8 and b % 2 == 0: continue   # answer the hook, do not talk over it
            sec = ln * st16 / SR; o = 0 if P['voice'][1] == 'f' else 0
            put(bus['chop'], gate(say(w, m + o, max(.09, sec), formant=1.16 if P['voice'][1] == 'f' else 1.3, vib=0, scoop=.3), sec * .85), at(b, s - ph) + hum(1), 1.0, .45 * np.sin(s * 1.7))

# ------------------------------------------------------------------ mix
hits = sorted(set(int(h) for h in hits)); d1, d2 = P['depth']; pump = duck(n, hits, d1, P['rel']); pumpB = duck(n, hits, d2, P['rel'] * .8); soft = duck(n, hits, 5.5, P['rel'])
cut = curve(P['cut'], n, bar); beat = np.arange(n) / (bar / 4); cut = cut * 2 ** (.18 * np.sin(TAU * np.arange(n) * round(P['bars'] / 2) / n) + .22 * np.exp(-((beat % 1) * 4)) * (cut < 3500))
rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12)
def act(x):
    """level of a part while it plays: rms over 1 s windows, silent stretches left out"""
    e = np.sqrt(np.convolve((x ** 2).mean(1)[::64], np.ones(690) / 690, 'same')); return e[e > .25 * e.max()].mean() if e.max() > 0 else 1.0
def lev(k, hot=.12): x = bus.pop(k); x *= np.float32(hot / act(x)); return x   # frees the bus
def at_db(x, d): return x * np.float32(db(d) / act(x))
m = P['mix']; gtr = chorus(eq(lev('gtr'), hp(170), bell(900, -2), bell(2600, 4, 1.4), shelf(6000, 2)), depth=1.6, rate=.45, mix=.4); keys = chorus(eq(lev('keys'), hp(140), bell(320, -2), bell(1800, 2)), rate=.8); strg = eq(lev('strings'), hp(260), bell(3000, 2), lp(9000))
music = gtr * m['gtr'] + keys * m['keys'] + strg * m['strings']; music = music + .16 * room(music, 1.1, hi=5200, seed=3); music = sat(music * 3.2, .8) / 3.0
music = sweep(music, cut, P['q']); music = music * pump; del gtr, keys, strg
bs = eq(lev('bass'), hp(38, 2), bell(52, -3, 1), bell(110, 2.5), bell(230, -1), bell(850, 4, 1.8), lp(5200)); bs = sat(comp(bs, -20, 3.0, makeup=3) * 2, .7) / 1.7 * m['bass']; bs = bs.mean(1, keepdims=True).repeat(2, 1) * pumpB
bc = np.clip(curve([(b, max(260, c * .5)) for b, c in P['cut']], n, bar), 260, 9000); bs = sweep(bs, bc, .8)
v = eq(lev('hook'), hp(170 if P['voice'][1] == 'f' else 120), bell(380, -3), bell(3200, 5, 1.6), shelf(7500, 5)); v = comp(v, -24, 3.5, .004, .09, makeup=5)
c = eq(lev('chop'), hp(320), bell(1500, 2), bell(3600, 4, 1.6), shelf(7500, 4)); c = comp(sat(c * 2, .9) / 2, -24, 3, .003, .08, makeup=4)
cs = np.clip(curve([(b, max(1700, x * 1.6)) for b, x in P['cut']], n, bar), 1700, 16000); c = sweep(c, cs, 1.1)
v = v * m['hook']; c = c * m['chop']; send = v * .8 + c; e8 = bar / 16 * 3 / SR; wet = echo(send, e8, .38 if which != 'c' else .5) * (.20 if which != 'c' else .3) + room(send, 1.3 if which == 'a' else .8 if which == 'b' else 2.8, hi=7000) * (.17 if which != 'c' else .30)
vox = (v + c) * soft + wet * pump; del v, c, send, wet
dr = lev('kick', .2) * m['kick']; tops = lev('clap') * m['clap'] + lev('hats', .06) * m['hats'] * 2 + lev('ohat', .06) * m['ohat'] * 2 + lev('shaker', .05) * m['shaker'] * 2 + lev('conga') * m['conga']
tops = tops + .10 * room(tops, .55, hi=8500, seed=9); tops = comp(tops, -26, 2.2, .012, .1, makeup=3)
L_ = P['level']; kk = at_db(sat(dr * 1.6, .8), L_['kick']); tt = at_db(tops * soft ** .4, L_['tops'])
parts = dict(kick=kk, tops=tt, bass=at_db(bs, L_['bass']), music=at_db(music, L_['music']), vox=at_db(vox, L_['vox']), fx=at_db(eq(fx, hp(300)) * soft, -36))
lv = {k: round(float(20 * np.log10(act(v))), 1) for k, v in parts.items()}
if stems:
    os.makedirs(stems, exist_ok=True)
    for k, v in parts.items(): sf.write(f'{stems}/{which}-{k}.wav', v, SR)
mixd = np.zeros((n, 2), np.float32)
for k in list(parts): mixd += parts.pop(k)
quiet = np.interp(np.arange(n), np.arange(P['bars']) * bar + bar / 2, [0 if 'K' in p else 1 for p in plan], period=n); mixd *= db(-2.5 * quiet).astype(np.float32)[:, None]   # the drumless part sits a little lower
mixd = eq(mixd, hp(32, 3), shelf(62, -2.5, False), bell(300, -1.5, 1.4), bell(3300, 2.0, 2.2), shelf(8500, 2.0)); mixd = comp(mixd, -17, 1.8, .02, .16, makeup=1.5)
def lufs(x):
    sf.write(out, x, SR, subtype='FLOAT'); t = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', out, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; return float(re.search(r'I:\s+(-?[\d.]+)', t[t.rfind('Summary'):]).group(1))
target = -11.5; g = 1.0
for _ in range(4):
    y = limit(sat(mixd * g * 1.05, .55), -1.5); L = lufs(y); g *= db((target - L) * 1.0)
    if abs(L - target) < .15: break
print(P['name'], 'loop', n / SR, 's', n, 'samples; LUFS', L, 'gain', round(20 * np.log10(g), 1), 'nan', int(np.isnan(y).sum()), lv, 'MB', resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024)
