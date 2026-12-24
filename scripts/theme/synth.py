"""THEME: a small offline synthesiser. Everything is computed here: no samples are read. The one outside sound is a synthetic voice (Kokoro, Apache-2.0),
whose words are re-sung on our own notes with the WORLD vocoder. All buffers are CIRCULAR (one loop long): tails wrap, so the loop has no seam to hide."""
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly, lfilter
from scipy.ndimage import minimum_filter1d, gaussian_filter1d
SR = 44100
rng = np.random.default_rng(1224)
hz = lambda m: 440.0 * 2 ** ((np.asarray(m, float) - 69) / 12)
db = lambda x: 10 ** (x / 20)
TAU = 2 * np.pi

def put(buf, sig, pos, gain=1.0, pan=0.0):
    """add a mono or stereo sound at sample pos, wrapping round the loop; pan -1..1 equal power"""
    n = len(buf); sig = np.asarray(sig)
    if sig.ndim == 1:
        a = (pan + 1) * np.pi / 4; sig = np.stack([sig * np.cos(a), sig * np.sin(a)], 1) * np.sqrt(2)
    p = int(round(pos)) % n; i = 0
    while i < len(sig):
        k = min(n - p, len(sig) - i); buf[p:p + k] += gain * sig[i:i + k]; i += k; p = 0

def fades(x, a=.002, r=.004):
    x = x.copy(); na, nr = max(1, int(a * SR)), max(1, int(r * SR)); na = min(na, len(x) // 2); nr = min(nr, len(x) // 2)
    sh = (lambda v: v if x.ndim == 1 else v[:, None])
    x[:na] *= sh(np.sin(np.linspace(0, np.pi / 2, na)) ** 2); x[-nr:] *= sh(np.cos(np.linspace(0, np.pi / 2, nr)) ** 2); return x

def filt(x, kind, fc, order=2): return sosfilt(butter(order, fc, kind, fs=SR, output='sos'), x, axis=0)
def cfilt(x, H):
    """circular linear filter given a magnitude response function (zero phase)"""
    n = len(x); f = np.fft.rfftfreq(n, 1 / SR); h = H(f).astype(np.float32); return np.stack([np.fft.irfft(np.fft.rfft(x[:, c].astype(np.float32)) * h, n) for c in range(x.shape[1])], 1)
def hp(fc, o=2): return lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * o))
def lp(fc, o=2): return lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o))
def bell(fc, g, w=1.0): return lambda f: db(g * np.exp(-.5 * (np.log2(np.maximum(f, 1) / fc) / (w / 2)) ** 2))
def shelf(fc, g, hi=True): return lambda f: db(g / (1 + (np.maximum(f, 1) / fc) ** (-3 if hi else 3)))
def eq(x, *hs): return cfilt(x, lambda f: np.prod([h(f) for h in hs], 0))
def sat(x, d): return np.tanh(d * x) / np.tanh(d)

def table(amps):
    ph = np.arange(4096) / 4096 * TAU; t = np.zeros(4097)
    for k, a in enumerate(amps, 1): t[:4096] += a * np.sin(k * ph)
    t[4096] = t[0]; return t
def osc(tab, f, ph0=0.0):
    """wavetable oscillator with a per-sample frequency"""
    p = (ph0 + np.cumsum(f) / SR) % 1 * 4096; i = p.astype(int); fr = p - i; return tab[i] * (1 - fr) + tab[i + 1] * fr
_saw = {}
def saw(m):
    k = int(round(m))
    if k not in _saw: n = min(80, int(15000 / hz(k + 1))); _saw[k] = table([1 / j * np.cos(j / n * np.pi / 2.2) for j in range(1, n + 1)]) * .6
    return _saw[k]

# ------------------------------------------------------------------ instruments
_g = {}
def pluck(m, dur, bright=1.0, ring=1.0, palm=0.0):
    """electric guitar string: additive, with pick and pickup position combs and a decay that is faster for high partials"""
    key = (round(m, 2), round(dur, 3), round(bright, 2), ring, palm)
    if key in _g: return _g[key]
    f0 = hz(m); n = int((dur + .06) * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for k in range(1, min(28, int(9000 / f0)) + 1):
        a = abs(np.sin(np.pi * k * .13)) * abs(np.sin(np.pi * k * .22)) / k ** (1.25 - .45 * bright)
        tau = ring * (1.1 if not palm else .09) / (1 + .22 * k) * (110 / f0) ** .25
        x += a * np.exp(-t / tau) * np.sin(TAU * k * f0 * np.sqrt(1 + 9e-5 * k * k) * t + k * 1.7)
    x += filt(rng.standard_normal(n), 'band', [1800, 5200]) * np.exp(-t / .004) * .25 * bright
    rel = np.clip((dur + .05 - t) / .05, 0, 1) ** 1.5; _g[key] = fades(x * rel, .0008, .004); return _g[key]
def strum(notes, dur, up=False, bright=1.0, spread=.0065, vel=1.0):
    ns = list(notes)[::-1] if up else list(notes); n = int((dur + .12) * SR); out = np.zeros((n, 2))
    for i, m in enumerate(ns):
        s = pluck(m, dur, bright) * (1 - .07 * i); put(out, s[:n - int(i * spread * SR) - 1], i * spread * SR, vel, (i / max(1, len(ns) - 1) - .5) * .5)
    return out
def scratch(dur=.045, vel=1.0):
    n = int((dur + .02) * SR); t = np.arange(n) / SR; x = filt(rng.standard_normal(n), 'band', [700, 3600]) * np.exp(-t / .016); return fades(x, .001, .01) * vel * .5
def rhodes(m, dur, vel=.7):
    n = int((dur + .25) * SR); t = np.arange(n) / SR; f = hz(m)
    e = np.exp(-t / (1.6 * (220 / f) ** .4)); idx = 1.5 * vel * np.exp(-t / .5) + .25
    x = np.sin(TAU * f * t + idx * np.sin(TAU * f * t)) * e + .16 * vel * np.sin(TAU * f * 7.02 * t) * np.exp(-t / .07) + .25 * np.sin(TAU * f * 2 * t) * e * np.exp(-t / .8)
    return fades(x * np.clip((dur + .25 - t) / .25, 0, 1) ** 1.3, .002, .01) * vel
def strings(notes, dur, att=.05, rel=.25, bright=4200, vib=.004):
    n = int((dur + rel) * SR); t = np.arange(n) / SR; out = np.zeros((n, 2)); e = np.clip(t / att, 0, 1) ** .8 * np.clip((dur + rel - t) / rel, 0, 1) ** 1.5
    for m in notes:
        for v in range(6):
            d = (v - 2.5) * 5.5 / 100; f = hz(m + d) * (1 + vib * np.sin(TAU * (4.9 + .23 * v) * t + v * 1.9) * np.clip(t / .35, 0, 1)); a = (v / 5 - .5) * 1.5
            s = osc(saw(m), f, rng.random()); out[:, 0] += s * np.sqrt((1 - a) / 2); out[:, 1] += s * np.sqrt((1 + a) / 2)
    return fades(filt(out, 'low', bright) * e[:, None], .002, .01) * .16
def bass(m, dur, vel=1.0, frm=None, glide=.06, growl=.5):
    """fingered electric bass: a bright and a dull wavetable crossfaded by the pluck, plus the slide from the last note"""
    n = int((dur + .035) * SR); t = np.arange(n) / SR; f = np.full(n, hz(m))
    if frm is not None: f = hz(m + (frm - m) * np.exp(-t / (glide / 3)))
    nh = max(6, int(4500 / hz(m))); dull = table([1, .55, .22, .1, .04]); br = table([(.9 if k % 2 else .7) / k ** .8 * abs(np.sin(np.pi * k * .19)) * 2.0 for k in range(1, nh)])
    e = np.exp(-t / (.55 + .4 * vel)) * .8 + .2; b = np.exp(-t / .075) * (.35 + .65 * vel) + .12 * growl
    x = osc(dull, f) * .8 + osc(br, f) * b * .8 + filt(rng.standard_normal(n), 'band', [900, 3000]) * np.exp(-t / .006) * .1 * vel
    return fades(sat(x * e * vel, .9 + .8 * growl) * np.clip((dur + .03 - t) / .03, 0, 1), .002, .006)
def kick(lo=47, punch=1.0, dec=.19):
    n = int(.42 * SR); t = np.arange(n) / SR; f = lo + 95 * np.exp(-t / .028) + 420 * np.exp(-t / .0045)
    x = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-(t / dec) ** 1.35); c = filt(rng.standard_normal(n), 'band', [1500, 7000]) * np.exp(-t / .0035) * .5 * punch
    return fades(sat(x * 1.15 + c * .55, 1.6), .0004, .03)
def clap(tail=.11):
    n = int(.45 * SR); t = np.arange(n) / SR; e = sum(np.where(t >= d, np.exp(-(t - d) / (.0065 if d < .03 else tail)), 0) * a for d, a in ((0, .7), (.0105, .8), (.0205, .75), (.031, 1)))
    L, R = (filt(rng.standard_normal(n), 'band', [950, 5200]) * e for _ in 'LR'); return fades(np.stack([L * .8 + R * .35, R * .8 + L * .35], 1), .0005, .05) * .8
def snare():
    n = int(.25 * SR); t = np.arange(n) / SR; b = np.sin(TAU * (182 * t + 1.6 * (1 - np.exp(-t / .012)))) * np.exp(-t / .055); return fades(b * .7 + filt(rng.standard_normal(n), 'high', 1700) * np.exp(-t / .07) * .45, .0005, .03)
def hat(dec=.03, tone=1.0):
    n = int((dec * 6 + .02) * SR); t = np.arange(n) / SR; x = sum(np.sign(np.sin(TAU * f * tone * t + i)) for i, f in enumerate((2043, 3047, 3691, 5229, 5389, 6991))) / 6
    x = filt(x * .55 + rng.standard_normal(n) * .5, 'high', 7200, 3); return fades(x * np.exp(-t / dec), .0006, .01)
def shaker(vel=1.0):
    n = int(.09 * SR); t = np.arange(n) / SR; return fades(filt(rng.standard_normal(n), 'band', [4800, 12500]) * np.minimum(t / .016, 1) * np.exp(-t / .028), .002, .01) * vel
def conga(m, dec=.12, slap=0.0):
    n = int(.35 * SR); t = np.arange(n) / SR; f = hz(m) * (1 + .12 * np.exp(-t / .012)); return fades(np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / dec) + filt(rng.standard_normal(n), 'band', [1200, 4200]) * np.exp(-t / .012) * (.15 + slap), .0008, .02)
def crash(dur=2.4):
    n = int(dur * SR); t = np.arange(n) / SR; return fades(np.stack([filt(rng.standard_normal(n), 'high', 4200) for _ in 'LR'], 1) * (np.exp(-t / (dur / 4.5)))[:, None], .001, .2) * .5
def riser(dur):
    n = int(dur * SR); x = np.stack([rng.standard_normal(n) for _ in 'LR'], 1); t = np.arange(n) / n; return fades(sweep(x, 300 * 24 ** t, 1.6, wrap=False) * (t ** 2)[:, None], .01, .01) * .6

# ------------------------------------------------------------------ moving parts
def sweep(x, fc, q=1.0, wrap=True, kind='low', step=48):
    """24 dB per octave resonant filter with a moving cutoff (fc: array as long as x); circular when wrap"""
    pre = int(1.5 * SR) if wrap else 0; y = np.concatenate([x[-pre:], x]) if pre else x; c = np.concatenate([fc[-pre:], fc]) if pre else fc
    out = np.empty(y.shape, np.float32); ch = y.shape[1]; z = [np.zeros((2, ch)), np.zeros((2, ch))]
    for i in range(0, len(y), step):
        w = TAU * min(max(c[i], 20), 19000) / SR; cw, sw = np.cos(w), np.sin(w); s = y[i:i + step]
        for j, qq in enumerate((q, .62)):
            al = sw / (2 * qq); a0 = 1 + al; b = np.array([(1 - cw) / 2, 1 - cw, (1 - cw) / 2]) if kind == 'low' else np.array([(1 + cw) / 2, -(1 + cw), (1 + cw) / 2])
            s, z[j] = lfilter(b / a0, [1, -2 * cw / a0, (1 - al) / a0], s, axis=0, zi=z[j])
        out[i:i + step] = s
    return out[pre:]
def curve(points, n, bar):
    """automation: [(bar, value)] joined in log scale and circular; bar = samples per bar"""
    xs = np.array([p[0] for p in points]) * bar; ys = np.log([p[1] for p in points]); return np.exp(np.interp(np.arange(n), np.r_[xs, n], np.r_[ys, ys[0]]))
def duck(n, hits, depth, rel, atk=.006):
    """volume pump: gain falls just before each hit and comes back over rel seconds. depth in dB at the bottom"""
    g = np.zeros(n); a = int(atk * SR); r = int(rel * SR); shape = np.r_[np.linspace(0, 1, a), 1 - (np.arange(r) / r) ** 1.6 * (3 - 2 * np.arange(r) / r) / 1.0]; shape = np.clip(shape, 0, 1)
    for h in hits:
        i = (np.arange(len(shape)) + int(h) - a) % n; g[i] = np.maximum(g[i], shape)
    return db(-depth * g).astype(np.float32)[:, None]
def room(x, dec, pre=.012, lo=250, hi=6500, seed=5):
    r = np.random.default_rng(seed); n = len(x); L = int(min(dec * 2.2, n / SR) * SR); t = np.arange(L) / SR
    ir = np.stack([filt(filt(r.standard_normal(L), 'high', lo), 'low', hi) for _ in 'LR'], 1) * np.exp(-t * 6.9 / dec)[:, None] * np.minimum(t / .008, 1)[:, None]; ir /= np.sqrt((ir ** 2).sum(0))
    ir = ir.astype(np.float32); return np.stack([np.fft.irfft(np.fft.rfft(np.roll(x[:, c].astype(np.float32), int(pre * SR))) * np.fft.rfft(ir[:, c], n), n) for c in range(2)], 1)
def echo(x, sec, fb=.42, taps=5, lo=350, hi=3800):
    y = np.zeros_like(x); s = x
    for k in range(1, taps + 1): s = eq(s[:, ::-1], hp(lo), lp(hi)) * (1 if k == 1 else fb); y += np.roll(s, int(k * sec * SR), 0)
    return y
def chorus(x, ms=7, depth=2.2, rate=.6, mix=.5):
    n = len(x); cyc = max(1, round(rate * n / SR)); t = np.arange(n); x = x.astype(np.float32); out = x.copy() * (1 - mix * .4)
    for c in range(2):
        d = (ms + depth * np.sin(TAU * cyc * t / n + c * 2.1)) / 1000 * SR; p = t - d; i = np.floor(p).astype(int); f = p - i; f = f.astype(np.float32); out[:, c] += mix * (x[i % n, c] * (1 - f) + x[(i + 1) % n, c] * f)
    return out
def comp(x, thr, ratio, atk=.008, rel=.12, makeup=0.0):
    """feed-forward compressor on the stereo sum, circular (the envelope is run twice round)"""
    k = 32; n = len(x); m = np.sqrt((x ** 2).mean(1)); p = int(np.ceil(n / k)); e = np.pad(m, (0, p * k - n)).reshape(p, k).max(1); e = 20 * np.log10(e + 1e-6)
    ga = np.exp(-k / SR / atk); gr = np.exp(-k / SR / rel); s = -90.0; o = np.empty(p)
    for _ in range(2):
        for i in range(p): s = e[i] + (s - e[i]) * (ga if e[i] > s else gr); o[i] = s
    red = np.maximum(o - thr, 0) * (1 / ratio - 1); return x * db(np.interp(np.arange(n) / k, np.arange(p), red) + makeup).astype(np.float32)[:, None]
def limit(x, ceil_db=-1.3):
    pk = np.max([np.abs(resample_poly(np.concatenate([x[-512:, j], x[:, j], x[:512, j]]).astype(np.float32), 4, 1))[2048:2048 + 4 * len(x)].reshape(-1, 4).max(1) for j in (0, 1)], 0); c = db(ceil_db); g = np.minimum(1, c / np.maximum(pk, 1e-9))
    w = int(.003 * SR); g = minimum_filter1d(g, 2 * w + 1, mode='wrap'); return x * gaussian_filter1d(g, w / 3, mode='wrap', truncate=3).astype(np.float32)[:, None]

# ------------------------------------------------------------------ the voice
class Singer:
    """words from the synthetic voice, re-sung: WORLD splits each word into pitch, tone colour and breath; the pitch is replaced by our note."""
    def __init__(s, words, song): s.d, s.song, s.c = words, song, {}
    def word(s, w):
        import pyworld as pw, soundfile as sf
        if w not in s.c:
            x, sr = sf.read(f'{s.d}/{s.song}-{w}.wav'); e = np.convolve(np.abs(x), np.ones(240) / 240, 'same'); i = np.where(e > .035 * e.max())[0]; x = x[max(0, i[0] - 240):i[-1] + 480]; x = x / np.sqrt((x ** 2).mean()) * .12
            f0, t = pw.harvest(x, sr, f0_floor=70, f0_ceil=420); f0 = pw.stonemask(x, f0, t, sr); s.c[w] = (f0, pw.cheaptrick(x, f0, t, sr), pw.d4c(x, f0, t, sr), sr)
        return s.c[w]
    def sing(s, w, notes, dur, formant=1.0, vib=.12, breath=0.0, cents=0.0, scoop=.6):
        """notes: one midi note, or [(fraction, midi)] for a melisma. dur seconds. formant > 1 = smaller voice"""
        import pyworld as pw
        f0, sp, ap, sr = s.word(w); n = len(f0); fr = max(8, int(dur / .005)); v = f0 > 0; vi = np.where(v)[0]; a = vi[0] if len(vi) else 0; b = vi[-1] if len(vi) else n - 1
        # keep the consonants at their own speed, stretch or shorten only the vowel
        head = min(a + 9, fr // 2); tail = min(max(0, n - b + 5), fr // 4); mid = fr - head - tail; hi = max(head + 2, n - tail - 1)
        src = np.r_[np.arange(head), np.linspace(head, hi, max(1, mid)), np.linspace(hi, n - 1, max(1, tail))][:fr]; i0 = np.floor(src).astype(int).clip(0, n - 1); i1 = (i0 + 1).clip(0, n - 1); u = (src - i0)[:, None]
        S = np.exp(np.log(sp[i0]) * (1 - u) + np.log(sp[i1]) * u); A = ap[i0] * (1 - u) + ap[i1] * u; V = v[i0]
        if formant != 1.0:
            q = np.arange(S.shape[1]) / formant; j = np.floor(q).astype(int).clip(0, S.shape[1] - 2); z = (q - j).clip(0, 1); S = S[:, j] * (1 - z) + S[:, j + 1] * z; A = A[:, j] * (1 - z) + A[:, j + 1] * z
        t = np.arange(len(src)) * .005; nl = [(0, notes)] if np.isscalar(notes) else notes; p = np.empty(len(src)); 
        for fr0, m in nl: p[int(fr0 * len(src)):] = m
        p = gaussian_filter1d(p, 4.0, mode='nearest'); p = p - scoop * np.exp(-t / .035) + vib * np.sin(TAU * 5.4 * t) * np.clip((t - .22) / .25, 0, 1) + cents / 100
        A = np.clip(A + breath, 0, 1); y = pw.synthesize(np.where(V, hz(p), 0.0), S.copy(order='C'), A.copy(order='C'), sr, 5.0); y = resample_poly(y, 147, 80)
        return fades(y, .003, .012).astype(np.float32)
