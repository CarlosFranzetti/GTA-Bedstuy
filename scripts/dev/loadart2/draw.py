"""LOADART2: a small vector kit (numpy + OpenCV) for hand-placed illustration. Coordinates are 1920 x 1080; it draws at twice that and shrinks at the end.
Points are written "x,y x,y! ...": a smooth curve runs through them, "!" marks a sharp corner."""
import cv2, numpy as np
S = 2; W, H = 1920, 1080
def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def pts(s):
    if not isinstance(s, str): return [(float(p[0]), float(p[1])) for p in s], [len(p) > 2 and bool(p[2]) for p in s]
    P, C = [], []
    for t in s.split(): c = t.endswith('!'); x, y = t.rstrip('!').split(','); P.append((float(x), float(y))); C.append(c)
    return P, C
def curve(s, closed=True, n=14):
    P, C = pts(s); k = len(P); P = np.array(P); out = []
    for i in range(k if closed else k - 1):
        a, b = P[i], P[(i + 1) % k]
        p0 = a if C[i] or (not closed and i == 0) else P[i - 1]; p3 = b if C[(i + 1) % k] or (not closed and i + 2 >= k) else P[(i + 2) % k]
        d = np.linalg.norm(b - a) + 1e-6                                            # tangents limited by the segment, so tight corners do not loop
        m0 = (b - p0) / 2; m1 = (p3 - a) / 2
        m0 = m0 * min(1, d / (np.linalg.norm(m0) + 1e-6)); m1 = m1 * min(1, d / (np.linalg.norm(m1) + 1e-6))
        t = np.linspace(0, 1, n, endpoint=False)[:, None]; t2, t3 = t * t, t ** 3
        out.append((2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b + (t3 - t2) * m1)
    if not closed: out.append(P[-1:])
    return np.concatenate(out)
class Art:
    def __init__(s, bg): s.a = np.zeros((H * S, W * S, 3), np.uint8); s.a[:] = rgb(bg); s.T = None; s.clip = None
    def mask(s, *polys):
        m = np.zeros(s.a.shape[:2], np.uint8)
        q = [np.round((s.T(p) if s.T else p) * S * 16).astype(np.int32) for p in polys]
        cv2.fillPoly(m, q, 255, cv2.LINE_AA, 4); return m
    def put(s, m, c, alpha=1.0):
        if s.clip is not None: m = np.minimum(m, s.clip)
        ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
        if not len(ys): return
        y0, y1, x0, x1 = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1
        k = m[y0:y1, x0:x1, None].astype(np.float32) / 255 * alpha; r = s.a[y0:y1, x0:x1]
        r[:] = (r * (1 - k) + np.array(rgb(c) if isinstance(c, str) else c, np.float32) * k + 0.5).astype(np.uint8)
    def shape(s, p, c, alpha=1.0): m = s.mask(curve(p)); s.put(m, c, alpha); return m
    def poly(s, p, c, alpha=1.0): m = s.mask(np.array(p, float)); s.put(m, c, alpha); return m
    def rect(s, x, y, w, h, c, alpha=1.0): return s.poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], c, alpha)
    def disc(s, x, y, r, c, ry=None, alpha=1.0):
        t = np.linspace(0, 2 * np.pi, 160, endpoint=False); return s.poly(np.stack([x + np.cos(t) * r, y + np.sin(t) * (ry or r)], 1), c, alpha)
    def ink(s, p, w, c='#140b14', w0=0.12, w1=0.12, peak=0.5, alpha=1.0, closed=False):
        """a brush line: thin at the ends (w0, w1 as shares of w), fullest at `peak`"""
        q = curve(p, closed); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); t = d / (d[-1] + 1e-6)
        k = np.where(t < peak, w0 + (1 - w0) * np.sin(np.pi / 2 * t / max(peak, 1e-3)), w1 + (1 - w1) * np.sin(np.pi / 2 * (1 - t) / max(1 - peak, 1e-3)))
        g = np.gradient(q, axis=0); g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-6; nrm = np.stack([-g[:, 1], g[:, 0]], 1) * (k * w / 2)[:, None]
        m = np.zeros(s.a.shape[:2], np.uint8); L, R = q + nrm, q - nrm
        if s.T: L, R = s.T(L), s.T(R)
        for i in range(len(q) - 1): cv2.fillConvexPoly(m, np.round(np.array([L[i], L[i + 1], R[i + 1], R[i]]) * S * 16).astype(np.int32), 255, cv2.LINE_AA, 4)
        s.put(m, c, alpha); return m
    def line(s, x0, y0, x1, y1, w, c, alpha=1.0):
        d = np.array([x1 - x0, y1 - y0], float); d /= np.linalg.norm(d) + 1e-6; n = np.array([-d[1], d[0]]) * w / 2; a, b = np.array([x0, y0]), np.array([x1, y1])
        return s.poly([a + n, b + n, b - n, a - n], c, alpha)
    def glow(s, m, c, r, k=1.0):
        g = cv2.GaussianBlur(cv2.resize(m, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA).astype(np.float32) / 255, (0, 0), r * S / 4); g = cv2.resize(g, (W * S, H * S))[..., None]
        q = np.array(rgb(c), np.float32) / 255 * np.clip(g * k, 0, 1); b = s.a.astype(np.float32) / 255; s.a = ((1 - (1 - b) * (1 - q)) * 255).astype(np.uint8)
    def save(s, path, grain=5, seed=3, q=88):
        b = cv2.resize(s.a, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32); r = np.random.default_rng(seed)
        g = cv2.GaussianBlur(r.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 0.8); g /= g.std(); b += (g * grain * (0.5 + 0.5 * b.mean(2) / 255))[..., None]
        b = np.clip(b, 0, 255).astype(np.uint8)[..., ::-1]
        while True:
            cv2.imwrite(path, b, [cv2.IMWRITE_JPEG_QUALITY, q])
            import os
            if os.path.getsize(path) < 490000 or q < 50: break
            q -= 3
        print(path, os.path.getsize(path), 'quality', q)
# ---- the neighbourhood, drawn flat -----------------------------------------------------------------------------------------------------
def tower(a, x, y, s, c, dark, lit=None):
    """a rooftop water tower; (x, y) is the foot's centre, s its size in pixels of tank width"""
    h = s * 1.0; base = y - s * 0.95
    for k in (-0.4, -0.14, 0.14, 0.4): a.line(x + k * s * 1.08, y, x + k * s * 0.95, base, s * 0.055, dark)
    for q in ((-0.42, 0.4), (0.4, -0.42)): a.line(x + q[0] * s, y - s * 0.05, x + q[1] * s, base, s * 0.03, dark)
    a.line(x - s * 0.44, y - s * .48, x + s * .44, y - s * .48, s * .04, dark); a.rect(x - s * .54, base - s * .05, s * 1.08, s * .09, dark)
    a.poly([(x - s * .5, base - s * .05), (x - s * .46, base - h), (x + s * .46, base - h), (x + s * .5, base - s * .05)], c)
    if lit: a.poly([(x - s * .5, base - s * .05), (x - s * .46, base - h), (x - s * .2, base - h), (x - s * .22, base - s * .05)], lit)
    a.poly([(x + s * .16, base - s * .05), (x + s * .15, base - h), (x + s * .46, base - h), (x + s * .5, base - s * .05)], dark)
    for k in (0.2, 0.45, 0.7, .9): a.rect(x - s * .5, base - h * k, s, s * .022, dark)
    a.poly([(x - s * .56, base - h), (x, base - h - s * .42), (x + s * .56, base - h)], c); a.poly([(x + s * .05, base - h), (x, base - h - s * .42), (x + s * .56, base - h)], dark)
def house(a, x, base, w, floors, fh, c, dark, win, lit=None, rnd=None, trim=None, door=False, glow=None, stoop=False):
    """a row house front seen square on: cornice with brackets, lintels, sashes; `lit` colours a few windows"""
    h = floors * fh + fh * .35; y = base - h; trim = trim or dark; a.rect(x, y, w, h, c); a.rect(x, y - fh * .06, w, fh * .26, trim); a.rect(x - w * .02, y - fh * .1, w * 1.04, fh * .09, trim)
    n = max(5, int(w / fh * 4))
    for i in range(n): a.rect(x + (i + .25) * w / n, y + fh * .12, w / n * .4, fh * .2, dark)
    for f in range(floors):
        for k in range(3):
            ww, wh = w * .17, fh * .56; wx = x + w * (.13 + .285 * k); wy = y + fh * .5 + f * fh; ground = f == floors - 1
            if door and ground and k == 0:
                a.rect(wx - ww * .15, wy - fh * .08, ww * 1.3, base - wy + fh * .08, dark); a.rect(wx, wy + fh * .03, ww, fh * .13, glow or win); continue
            g = lit if lit and rnd is not None and rnd.random() < .3 else win
            a.rect(wx - ww * .14, wy - fh * .09, ww * 1.28, fh * .09, trim); a.rect(wx - ww * .1, wy + wh, ww * 1.2, fh * .05, trim)
            a.rect(wx, wy, ww, wh, g); a.rect(wx, wy + wh * .48, ww, fh * .03, dark)
            if g == win: a.poly([(wx, wy), (wx + ww, wy), (wx + ww, wy + wh * .16), (wx, wy + wh * .3)], dark)
