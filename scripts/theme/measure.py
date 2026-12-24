"""THEME: style measures of a dance track (tempo, swing, loudness, spectral balance over time, ducking, chop density).
Only aggregate signal statistics: no pitches, chords, notes or words are read, nothing is separated or saved.
  python -I scripts/theme/measure.py file.mp3 [start_sec] [dur_sec]"""
import subprocess, sys, re, json
import numpy as np
from scipy.signal import butter, sosfiltfilt, find_peaks
f = sys.argv[1]; st = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0; du = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0
SR = 44100
cut = ['-ss', str(st)] + (['-t', str(du)] if du else [])
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', *cut, '-i', f, '-map', '0:a', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2)
m = x.mean(1); s = (x[:, 0] - x[:, 1]) / 2; T = len(m) / SR
r = {'file': f.split('/')[-1][:40], 'from': st, 'seconds': round(T, 2)}
e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *cut, '-i', f, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
tail = e[e.rfind('Summary'):]
g = lambda k: float(re.search(k + r':\s+(-?[\d.]+)', tail).group(1))
r['lufs'] = g('I'); r['lra'] = g('LRA'); r['truePeak'] = g('Peak')
r['crest'] = round(20 * np.log10(np.abs(x).max() / np.sqrt((x ** 2).mean())), 1)
r['sideMinusMid_dB'] = round(10 * np.log10((s ** 2).mean() / (m ** 2).mean()), 1)
def band(lo, hi, y=m): return sosfiltfilt(butter(4, [lo, hi], 'band', fs=SR, output='sos'), y)
H = 256; FR = SR / H
def env(y, win=0.004):
    n = len(y) // H; p = (y[:n * H].reshape(n, H) ** 2).mean(1); return np.sqrt(p)
# spectral balance (percent of energy) and roll-off over 8 s windows
N = 8192; w = np.hanning(N); fr = np.fft.rfftfreq(N, 1 / SR)
nf = (len(m) - N) // (N // 2); P = np.array([np.abs(np.fft.rfft(m[i * N // 2:i * N // 2 + N] * w)) ** 2 for i in range(nf)])
B = {'sub<60': (20, 60), 'bass60-250': (60, 250), 'low250-500': (250, 500), 'mid500-2k': (500, 2000), 'pres2-5k': (2000, 5000), 'high>5k': (5000, 20000)}
tot = P.sum(); r['balance%'] = {k: round(100 * P[:, (fr >= a) & (fr < b)].sum() / tot, 1) for k, (a, b) in B.items()}
k8 = int(8 * SR / (N // 2)); roll = []
for i in range(0, nf - k8 // 2, k8):
    q = P[i:i + k8].mean(0) * (fr >= 200); c = np.cumsum(q); roll.append(int(fr[np.searchsorted(c, .85 * c[-1])]))
r['rolloff85_above200Hz_per8s'] = roll
sec = lambda lo, hi: [round(20 * np.log10(env(band(lo, hi))[int(i * FR):int((i + 8) * FR)].mean() + 1e-9), 1) for i in np.arange(0, T - 4, 8)]
r['kick40-110_dB_per8s'] = sec(40, 110); r['mid300-3k_dB_per8s'] = sec(300, 3000); r['air7k+_dB_per8s'] = sec(7000, 16000)
# tempo
lf = np.maximum(np.diff(env(band(40, 120))), 0); hf = np.maximum(np.diff(env(band(6000, 15000))), 0)
on = lf / lf.std() + hf / hf.std(); on = on - on.mean()
best = (0, 0)
for bpm in np.arange(85, 140, 0.02):
    per = 60 / bpm * FR; ph = np.exp(-2j * np.pi * np.arange(len(on)) / per); sc = abs((on * ph).sum()) + .5 * abs((on * ph ** 4).sum())
    if sc > best[0]: best = (sc, bpm)
bpm = best[1]; r['bpm'] = round(bpm, 2)
per = 60 / bpm * FR; t = np.arange(len(on))
ph0 = np.angle((np.maximum(np.diff(env(band(40, 120))), 0) * np.exp(-2j * np.pi * t / per)).sum()); off = (-ph0 / (2 * np.pi)) % 1
beat = (t / per - off) % 1
# the low band peaks late: move beat 0 to where the broadband kick attack (110 to 250 Hz) is steepest, within an eighth note
atk = np.maximum(np.diff(env(band(110, 250))), 0) ** 2; hh, _ = np.histogram(beat, 96, (0, 1), weights=atk); j = int(hh.argmax())
beat = (beat - (j + .5) / 96) % 1
# swing: where inside the beat do high-band onsets cluster?
bins = 48; h, _ = np.histogram((beat + 1 / 96) % 1, bins, (0, 1), weights=hf); h = h / h.max()
r['hatOnsetProfile48'] = [round(float(v), 2) for v in h]
pk = {}
for nm, c in (('e', .25), ('and', .5), ('a', .75)):
    z = (beat > c - .07) & (beat < c + .11); pk[nm] = round(float((beat[z] * hf[z] ** 2).sum() / (hf[z] ** 2).sum()), 3)
r['sixteenthPositions'] = pk
# ducking: averaged envelopes over the beat, mids and lows without the kick transient
for nm, a, b in (('mid300-3k', 300, 3000), ('bass110-250', 110, 250), ('air7k+', 7000, 16000)):
    en = env(band(a, b))[:len(beat)]; pr = np.array([en[(beat >= i / 24) & (beat < (i + 1) / 24)].mean() for i in range(24)])
    r['duck_' + nm] = {'depth_dB': round(20 * np.log10(pr.max() / pr.min()), 1), 'minAt': round(int(pr.argmin()) / 24, 2), 'maxAt': round(int(pr.argmax()) / 24, 2), 'profile_dB': [round(float(v), 1) for v in 20 * np.log10(pr / pr.max())]}
# chops: attacks and gate lengths of the voice band in the centre channel
en = env(band(500, 3500)); k = int(.012 * FR) + 1; en = np.convolve(en, np.ones(k) / k, 'same'); d = np.maximum(np.diff(np.log(en + 1e-4)), 0); d = np.convolve(d, np.ones(4), 'same')
p, _ = find_peaks(d, height=.35, distance=int(.07 * FR)); ioi = np.diff(p) / FR
r['midOnsetsPerSec'] = round(len(p) / T, 2); r['midOnsetsPerBar'] = round(len(p) / T * 240 / bpm, 1); r['midIOI_ms_p25_50_75'] = [int(v * 1000) for v in np.percentile(ioi, [25, 50, 75])] if len(ioi) else None
gate = []
for a_, b_ in zip(p, list(p[1:]) + [len(en) - 1]):
    seg = en[a_:b_ + 1]; j = int(seg.argmax()); below = np.where(seg[j:] < seg[j] * .4)[0]; gate.append((j + (below[0] if len(below) else len(seg) - j)) / FR)
r['midGate_ms_p25_50_75'] = [int(v * 1000) for v in np.percentile(gate, [25, 50, 75])] if gate else None
# section changes: novelty of the 8-band loudness between neighbouring 4-bar blocks
bar = 240 / bpm; nb = int(T / bar); bands = [(40, 110), (110, 300), (300, 1000), (1000, 4000), (6000, 15000)]
E = np.array([[20 * np.log10(env(band(a, b))[int(i * bar * FR):int((i + 1) * bar * FR)].mean() + 1e-6) for a, b in bands] for i in range(nb)])
nov = [float(np.abs(E[max(0, i - 2):i].mean(0) - E[i:i + 2].mean(0)).mean()) for i in range(2, nb - 1)]
r['bars'] = nb; r['sectionChangeAtBar'] = [(i + 2, round(v, 1)) for i, v in enumerate(nov) if v > 2.5 and v == max(nov[max(0, i - 2):i + 3])]
print(json.dumps(r, default=float, indent=None if '--one' in sys.argv else 1).replace('\n   ', ' '))
