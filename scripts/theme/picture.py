"""THEME: a spectrogram and level strip of a mix (and its stems) so that a person who cannot hear it can at least look. picture.py out.png wav..."""
import sys, numpy as np, soundfile as sf, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fs = sys.argv[2:]; fig, ax = plt.subplots(len(fs), 1, figsize=(15, 2.6 * len(fs)), squeeze=False)
for a, f in zip(ax[:, 0], fs):
    x, sr = sf.read(f); x = x.mean(1); N = 4096; h = 1536; P = np.array([np.abs(np.fft.rfft(x[i:i + N] * np.hanning(N))) ** 2 for i in range(0, len(x) - N, h)]).T; fr = np.fft.rfftfreq(N, 1 / sr); e = np.geomspace(30, 18000, 161)
    Q = np.array([P[max(0, np.searchsorted(fr, a0) - 1):max(1, np.searchsorted(fr, b0)) + 1].mean(0) for a0, b0 in zip(e, e[1:])]); D = 10 * np.log10(Q + 1e-9); a.imshow(D, origin='lower', aspect='auto', extent=(0, len(x) / sr, 0, 160), vmin=D.max() - 75, vmax=D.max(), cmap='magma')
    t = [50, 100, 200, 500, 1000, 2000, 5000, 10000]; a.set_yticks([np.searchsorted(e, q) for q in t], t); a.set_title(f.split('/')[-1], fontsize=9)
plt.tight_layout(); plt.savefig(sys.argv[1], dpi=70)
