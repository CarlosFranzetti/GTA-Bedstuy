"""THEME: check the finished mp3s. The loop join is played the way the browser plays it (loop points 0.25 s in, one loop apart) at decoder shifts of 0, 26 and 50 ms.
Also compares the average key (one of 24) with a reference file and prints only same or different, never the reference's key.
  check.py <mp3> <loop seconds> [reference start_sec]"""
import sys, subprocess, re, numpy as np
SR = 44100
def load(f, *a): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', *a, '-i', f, '-map', '0:a', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2)
f = sys.argv[1]; L = float(sys.argv[2]); x = load(f); t = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; t = t[t.rfind('Summary'):]
print(f.split('/')[-1], 'decoded', round(len(x) / SR, 3), 's; LUFS', re.search(r'I:\s+(\S+)', t)[1], 'true peak', re.search(r'Peak:\s+(\S+)', t)[1], 'range', re.search(r'LRA:\s+(\S+)', t)[1])
n = round(L * SR); m = SR // 4
for d in (0, 1105, 2205):
    y = np.concatenate([np.zeros((d, 2), np.float32), x]); a = y[m + n - 2000:m + n]; b = y[m:m + 2000]; same = y[m - 2000:m]; j = np.concatenate([a, b]); s = np.abs(np.diff(j.mean(1))); u = abs(float(y[m].mean() - y[m - 1].mean()))
    e = 10 * np.log10(((a - same) ** 2).mean() / (a ** 2).mean() + 1e-12); print(f'  shift {d / SR * 1000:4.0f} ms: step at the join {s[1999]:.4f} (same spot played straight through {u:.4f}), usual step near it {np.percentile(s, 95):.4f} (95th percentile), end of loop against the repeated end {e:.0f} dB')
def key(x):
    N = 16384; m = x.mean(1); c = np.zeros(12); w = np.hanning(N); fr = np.fft.rfftfreq(N, 1 / SR); k = (fr > 100) & (fr < 2000); pc = np.round(12 * np.log2(fr[k] / 440) + 69).astype(int) % 12
    for i in range(0, len(m) - N, N): v = np.abs(np.fft.rfft(m[i:i + N] * w))[k]; c += np.bincount(pc, v, 12) / v.sum()
    M = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]; m_ = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]
    r = [np.corrcoef(np.roll(p, i), c)[0, 1] for p in (M, m_) for i in range(12)]; return int(np.argmax(r)), c
nm = 'C C# D Eb E F F# G Ab A Bb B'.split(); k, c = key(x); print('  key by average pitch content:', nm[k % 12], 'major' if k < 12 else 'minor')
if len(sys.argv) > 4:
    k2, c2 = key(load(sys.argv[3], '-ss', sys.argv[4], '-t', '66')); rel = lambda q: q if q < 12 else (q + 3) % 12; print('  key against the reference:', 'SAME' if k == k2 else 'same notes, other centre' if rel(k) == rel(k2) else 'different')
