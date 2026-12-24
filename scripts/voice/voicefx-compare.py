#!/usr/bin/env python3
"""VOICEBAKE: compares the game's Web Audio radio chain (rendered offline in Chromium) with the ffmpeg chain the owner heard.
usage: python voicefx-compare.py <fxdir> <samples-post-py-dir> clip-name...   (names like buck-a-current)
Prints per clip: LUFS dry / web / ffmpeg, level change, and octave-band level differences (web minus ffmpeg) after matching loudness."""
import sys, numpy as np, soundfile as sf, pyloudnorm as pln
from scipy.signal import resample_poly, welch
fx, post = sys.argv[1], sys.argv[2]; names = sys.argv[3:]
sys.path.insert(0, post)
import post as P
SR = 24000
def lw(p):
    a, sr = sf.read(p, dtype='float32'); a = a if a.ndim == 1 else a.mean(1)
    return resample_poly(a, 1, 2).astype('float32') if sr == 48000 else a
def lufs(a): return pln.Meter(SR).integrated_loudness(a)
EDGES = [90, 180, 355, 710, 1400, 2800, 5600, 11200]
def bands(a):
    f, p = welch(a, SR, nperseg=2048); out = []
    for lo, hi in zip(EDGES[:-1], EDGES[1:]): out.append(10 * np.log10(p[(f >= lo) & (f < hi)].sum() + 1e-12))
    return np.array(out)
rows = []
for n in names:
    dry = lw(f'{fx}/{n}.dry.wav'); web = lw(f'{fx}/{n}.radio.wav'); leg = lw(f'{fx}/{n}.legacy.wav')
    ff = P.radio(dry[: int(len(dry) - 0.6 * SR)] if False else dry)
    L = lambda a: lufs(a[: len(dry)])
    ld, lw_, lf, ll = L(dry), L(web), L(ff), L(leg)
    # match loudness before comparing the shape
    wb = bands(web * 10 ** ((ld - lw_) / 20)); fb = bands(ff * 10 ** ((ld - lf) / 20)); db = bands(dry); lb = bands(leg * 10 ** ((ld - ll) / 20))
    rows.append((n, ld, lw_, lf, ll, wb - fb, wb - db, lb - db, np.abs(web).max(), np.abs(leg).max()))
    print(f'{n:22s} LUFS dry {ld:6.1f}  web {lw_:6.1f} ({lw_-ld:+.1f})  ffmpeg {lf:6.1f} ({lf-ld:+.1f})  legacy {ll:6.1f} ({ll-ld:+.1f})  peak web {20*np.log10(np.abs(web).max()):.1f} legacy {20*np.log10(np.abs(leg).max()):.1f} dBFS')
print('octave bands Hz', EDGES)
m = np.mean([r[5] for r in rows], 0); print('web minus ffmpeg, mean dB per band (loudness matched):', np.round(m, 2), ' max abs per clip:', np.round(np.max(np.abs([r[5] for r in rows]), 0), 2))
print('web minus dry (loudness matched), mean:', np.round(np.mean([r[6] for r in rows], 0), 2))
print('legacy minus dry (loudness matched), mean:', np.round(np.mean([r[7] for r in rows], 0), 2))
print('mean level change web', round(np.mean([r[2]-r[1] for r in rows]), 2), 'dB; ffmpeg', round(np.mean([r[3]-r[1] for r in rows]), 2), 'dB; legacy', round(np.mean([r[4]-r[1] for r in rows]), 2))
