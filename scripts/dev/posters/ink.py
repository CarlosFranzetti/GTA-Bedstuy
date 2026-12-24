"""SCREENS seat: turns the render passes of a poster figure (figures.mjs) into an inked, flat-coloured cut-out with alpha.
   python3 ink.py <passes dir> <name> <out.png> [--config figures.json]
Three flat tones per colour, rim light, brush-like contour whose weight grows on the shadow side, spotted blacks. Everything is computed from our own render."""
import sys, json, numpy as np, cv2

def rd(p): 
    im = cv2.imread(p, cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
    return im[..., [2, 1, 0, 3]] if im.shape[2] == 4 else im[..., ::-1]
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s)
def smooth(m, s, t=0.5): return blur(m.astype(np.float32), s) > t
def step(a, t, w=0.03): return np.clip((a - t) / w + 0.5, 0, 1)
def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255
def dil(m, r): return cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))) > 0

def ink(d, n, c):
    col = rd(f'{d}/{n}.color.png'); lit = rd(f'{d}/{n}.lit.png'); nor = rd(f'{d}/{n}.normal.png'); idd = rd(f'{d}/{n}.id.png')
    H, W = col.shape[:2]; k = H / 2600
    a0 = col[..., 3] > 0.5
    A = smooth(a0, 7 * k) | (cv2.erode(a0.astype(np.uint8), np.ones((3, 3))) > 0) & smooth(a0, 3 * k)
    # flat colours: edge-keeping blur, then a little saturation
    rgb = col[..., :3].copy(); bg = ~a0
    fill = cv2.inpaint((rgb * 255).astype(np.uint8), (dil(bg, 1) & dil(A, 6)).astype(np.uint8), 5, cv2.INPAINT_TELEA) if (A & bg).any() else (rgb * 255).astype(np.uint8)
    f = fill
    for _ in range(3): f = cv2.bilateralFilter(f, 0, 26, 9 * k)
    f = cv2.pyrMeanShiftFiltering(f, int(16 * k) + 2, 20, maxLevel=2)
    f = f.astype(np.float32) / 255
    g = f.mean(2, keepdims=True); f = np.clip(g + (f - g) * c.get('sat', 1.18), 0, 1)
    key, amb, rim = [blur(np.where(a0, lit[..., i], 0), 1.5 * k) / np.maximum(blur(a0.astype(np.float32), 1.5 * k), 1e-3) for i in range(3)]
    n3 = nor[..., :3] * 2 - 1
    t = c.get('tones', [0.16, 0.5]); 
    sh = step(blur(key, 4 * k), t[0]); hi = step(blur(key, 6 * k), t[1])
    warm, cool, rimc, inkc = (hexc(c.get(q, v)) for q, v in (('light', '#ffe2b0'), ('shade', '#5a3a78'), ('rimc', '#ff9a4a'), ('ink', '#120a1c')))
    base = f * 0.93
    dark = np.clip(f * (0.30 + 0.85 * cool), 0, 1)
    lite = np.clip(f * (0.80 + 0.42 * warm) + 0.05 * warm, 0, 1)
    out = dark + (base - dark) * sh[..., None]; out = out + (lite - out) * hi[..., None]
    raw = (np.round(idd[..., 0] * 32) == 31) & a0; raws = blur(raw.astype(np.float32), 0.8 * k)[..., None]
    rawc = rgb * (0.62 + 0.38 * step(blur(key, 14 * k), 0.12)[..., None])
    # spotted blacks: undersides and folds that neither the key nor the rim reaches
    deep = (blur(key, 5 * k) < 0.06) & (blur(amb, 5 * k) < c.get('black', 0.36)) & (rim < 0.25)
    deep = smooth(deep, 5 * k)
    out[deep] = inkc
    r = step(blur(rim * (1 - sh), 2.5 * k), c.get('rimt', 0.42))[..., None] * c.get('rima', 0.95)
    out = out * (1 - r) + np.clip(rimc * 0.75 + f * 0.45, 0, 1) * r
    part = np.round(idd[..., 0] * 32); depth = np.where(a0, 0.5 + (np.round(idd[..., 1] * 255) + idd[..., 2]) / 255 * 7.5, 9)
    def grad(x): return np.hypot(cv2.Sobel(x, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(x, cv2.CV_32F, 0, 1, ksize=3)) / 4
    e_d = grad(cv2.medianBlur(depth.astype(np.float32), 5)) > 0.012
    e_n = sum(grad(blur(n3[..., i], 1.2 * k)) for i in range(3)) > c.get('crease', 0.34)
    lum = f.mean(2); e_c = grad(blur(lum, 1.6 * k)) > c.get('cline', 0.05)
    part_e = grad(cv2.medianBlur(part.astype(np.uint8), 5).astype(np.float32)) > 0.1
    inner = A & cv2.erode(A.astype(np.uint8), np.ones((3, 3)), iterations=2).astype(bool)
    heavy = blur((1 - np.clip(key * 1.6, 0, 1)), 14 * k)
    def line(e, w0, w1):
        d_ = cv2.distanceTransform((~(e & inner)).astype(np.uint8), cv2.DIST_L2, 5); return 1 - np.clip(d_ - (w0 + (w1 - w0) * heavy) * k, 0, 1.4 * k) / (1.4 * k)
    L = np.maximum.reduce([line(e_d, 2.4, 5.5), line(e_n, 0.6, 2.0), line(e_c, 0.4, 1.4), line(part_e, 2.0, 4.0)])
    L = np.clip((blur(L, 1.6 * k) - 0.35) / 0.3, 0, 1)
    out = out * (1 - L[..., None]) + inkc * L[..., None]
    out = out * (1 - raws) + rawc * raws   # hand-placed eyes and brows stay as drawn
    # outer contour, drawn outside the figure
    do = cv2.distanceTransform((~A).astype(np.uint8), cv2.DIST_L2, 5); w = (5 + 9 * blur(heavy * a0, 10 * k) / np.maximum(blur(a0.astype(np.float32), 10 * k), 0.05)) * k * c.get('contour', 1)
    al = 1 - np.clip(do - w, 0, 1.5) / 1.5
    out = np.where(A[..., None], out, inkc)
    return np.dstack([out, al])

if __name__ == '__main__':
    d, n, o = sys.argv[1:4]; cfgs = json.load(open(sys.argv[4] if len(sys.argv) > 4 else __file__.replace('ink.py', 'figures.json')))
    c = next((x for x in cfgs if x['name'] == n), {})
    im = ink(d, n, c.get('ink', {})); cv2.imwrite(o, (np.clip(im[..., [2, 1, 0, 3]], 0, 1) * 255).astype(np.uint8))
