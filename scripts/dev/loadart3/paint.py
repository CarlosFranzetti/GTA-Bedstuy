"""Paints over a render: python paint.py in.png out.png strength(0..1) grade [mask prefix]
Strokes are real stamps with bristle marks, laid big to small along the form (the picture's own structure tensor); the face
keeps fine strokes. Then grouped darks, a few sharpened edges, ink only in the deepest creases, and the colour grade."""
import cv2, numpy as np, sys, os, json
src, dst, K, grade = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]
pre = sys.argv[5] if len(sys.argv) > 5 else src[:-4]
rng = np.random.default_rng(5)
I = cv2.imread(src, -1); I = I[..., :3].astype('f')/(65535 if I.dtype == np.uint16 else 255)
H, W = I.shape[:2]; U = min(H, W)/1080
def G(a, s): return cv2.GaussianBlur(a, (0, 0), max(s*U, .01))
def lum(a): return a @ np.array([.114, .587, .299], 'f')
def ss(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
# masks: person and faces
P = np.zeros((H, W), 'f'); F = np.zeros((H, W), 'f'); yy, xx = np.mgrid[0:H, 0:W].astype('f')
if os.path.exists(pre+'-mask.png'):
    m = cv2.imread(pre+'-mask.png', -1)[..., 3].astype('f'); P = cv2.resize(m/m.max(), (W, H), interpolation=cv2.INTER_LINEAR)
    for cx, cy, r in json.load(open(pre+'.json')):
        d = np.hypot((xx-cx*W)/(r*H*1.05), (yy-(cy+.12*r)*H)/(r*H*1.35)); F = np.maximum(F, 1-ss(d, .85, 1.5))
F *= G(P, 3)
# ---- tone: group the darks before painting, so the strokes carry simplified shadows
def group(a, k):
    L = lum(a)[..., None]; big = G(a, 14); D = 1-ss(lum(G(a, 5)), .06, .24)[..., None]
    a = a*(1-D*k)+(big*.55+a*.45)*D*k
    return a
A = group(I, .55+.4*K)
# ---- flow along the form
g = lum(G(A, 1.6)); gx = cv2.Scharr(g, cv2.CV_32F, 1, 0); gy = cv2.Scharr(g, cv2.CV_32F, 0, 1)
s = 9; Jx, Jy, Jm = G(gx*gx, s), G(gy*gy, s), G(gx*gy, s)
s = 30; w = 1e-4; Jx += w*0+.12*G(gx*gx, s); Jy += .12*G(gy*gy, s); Jm += .12*G(gx*gy, s)
TH = .5*np.arctan2(2*Jm, Jx-Jy)+np.pi/2                      # tangent of the edge
# where the picture is plain, strokes follow a slow diagonal hand
coh = np.sqrt((Jx-Jy)**2+4*Jm**2)/(Jx+Jy+1e-6); en = ss(np.sqrt(Jx+Jy), .01, .06)
hand = -.85+.5*np.sin(xx/W*3+yy/H*2); c2 = np.cos(2*TH)*coh*en+np.cos(2*hand)*(1-coh*en)*.6; s2 = np.sin(2*TH)*coh*en+np.sin(2*hand)*(1-coh*en)*.6
TH = .5*np.arctan2(s2, c2)
# ---- brushes: a few bristle stamps, long axis along x
def brush(L, w):
    y, x = np.mgrid[-w:w+1, -L:L+1].astype('f'); v = y/w; u = x/L
    br = cv2.GaussianBlur(rng.random((2*w+1, 1)).astype('f'), (0, 0), .7 if w > 4 else .01); br = np.repeat((br-br.min())/(np.ptp(br)+1e-6), 2*L+1, 1)
    grain = cv2.GaussianBlur(rng.random((2*w+1, 2*L+1)).astype('f'), (0, 0), sigmaX=L*.25, sigmaY=.6); grain = (grain-grain.min())/np.ptp(grain)
    edge = 1-ss(np.abs(v)+.12*(br-.5), .72, 1.0); start = ss(u, -1, -.86+.1*br[..., :1]*0); tail = 1-ss(u+.55*(1-br)*.9, .45, 1.0)
    return np.clip(edge*start*tail*(.72+.4*grain), 0, 1).astype('f'), (br-.5+.6*(grain-.5)).astype('f')
C = G(A, 3.0); hgt = np.zeros((H, W), 'f')
def layer(C, w, L, src, thr, dens, op, where=None, jit=.02):
    global hgt
    w = max(2, int(round(w*U))); L = max(4, int(round(L*U))); B = [brush(L, w) for _ in range(6)]; R = int(np.hypot(L, w))+2
    step = max(2, int(w*dens)); ys, xs = np.mgrid[0:H:step, 0:W:step]; ys = ys.ravel()+rng.integers(0, step, ys.size); xs = xs.ravel()+rng.integers(0, step, xs.size)
    ok = (ys < H) & (xs < W); ys, xs = ys[ok], xs[ok]
    err = cv2.boxFilter(np.abs(C-src).max(2), -1, (2*w+1, 2*w+1)); keep = err[ys, xs] > thr*(.6+.8*rng.random(ys.size))
    if where is not None: keep &= where[ys, xs] > rng.random(ys.size)
    ys, xs = ys[keep], xs[keep]; o = rng.permutation(ys.size); ys, xs = ys[o], xs[o]
    Cp = cv2.copyMakeBorder(C, R, R, R, R, cv2.BORDER_REFLECT); hp = np.zeros((H+2*R, W+2*R), 'f')
    col = src[ys, xs]*(1+rng.normal(0, jit, (ys.size, 1)))+rng.normal(0, jit*.25, (ys.size, 3)); th = TH[ys, xs]+rng.normal(0, .10, ys.size)
    fl = rng.random(ys.size) < .5; ln = rng.uniform(.65, 1.1, ys.size)
    for i in range(ys.size):
        a, h = B[i % 6]; t = np.degrees(th[i])+(180 if fl[i] else 0)
        M = cv2.getRotationMatrix2D((L, w), -t, 1.0); M[:, 0] *= 1; M[0, 2] += R-L; M[1, 2] += R-w
        a = cv2.warpAffine(a, M, (2*R+1, 2*R+1)); h = cv2.warpAffine(h, M, (2*R+1, 2*R+1))
        y, x = ys[i], xs[i]; q = Cp[y:y+2*R+1, x:x+2*R+1]; al = (a*op)[..., None]; q += (col[i].astype('f')*(1+.05*h[..., None])-q)*al
        z = hp[y:y+2*R+1, x:x+2*R+1]; z += (h-z)*a
    hgt = hgt*.6+hp[R:R+H, R:R+W]*.8
    print('layer', w, L, ys.size); return Cp[R:R+H, R:R+W].copy()
back = 1-np.clip(P, 0, 1); body = np.clip(P-F, 0, 1); fine = np.clip(F, 0, 1)
C = layer(C, 26, 74, G(A, 9), .010, .75, .85, back*.9+.05)
C = layer(C, 14, 46, G(A, 5), .018, .8, .85, back*.75+body)
C = layer(C, 8, 28, G(A, 2.6), .022, .8, .85, back*.45+body+fine)
C = layer(C, 4.5, 17, G(A, 1.4), .026, .9, .8, back*.30+body*.9+fine)
C = layer(C, 2.6, 11, G(A, .7), .028, .95, .8, back*.12+body*.6+fine)
# ---- how much of the render shows through: most on the face
keep = (.62-.42*K)*body+(.40-.30*K)*back+(.80-.38*K)*fine
keep = np.clip(keep, 0, 1)[..., None]
O = C*(1-keep)+A*keep
# fine detail of the render laid back over paint (skin, brows, stitching), and a few edges cut sharp
hi = A-G(A, 2.2); O = O+hi*((.55-.25*K)*body+(.85-.35*K)*fine+(.18-.1*K)*back)[..., None]
edge = ss(np.sqrt(Jx+Jy), .10, .35)*G(P, 2); us = O-G(O, 1.6); O = O+us*(edge*.9+.25)[..., None]
# raised paint: light rakes across the bristle marks, less on the face
rel = G(hgt, .6)-G(hgt, 2.4); O = O*(1+(rel*(.10+.30*K)*(1-.55*fine))[..., None])
# ink only in deep creases of the figure
l = lum(O); dog = G(l, 1.1)-G(l, 3.2); ink = ss(-dog, .012, .05)*(1-ss(G(l, 3), .10, .30))*(P*.9+.15); O = O*(1-(ink*(.25+.45*K))[..., None])
# ---- grade
O = np.clip(O, 0, 1); L = lum(O)[..., None]; GR = dict(
    sun=dict(sat=.86, sh=(.105, .070, .062), hi=(.80, .95, 1.06), ct=1.12, lift=.012),
    night=dict(sat=.84, sh=(.105, .072, .048), hi=(.82, .96, 1.06), ct=1.14, lift=.010),
    warm=dict(sat=.88, sh=(.062, .050, .070), hi=(.84, .95, 1.05), ct=1.10, lift=.012))[grade]
O = L+(O-L)*GR['sat']; O = O*(1+(np.array(GR['hi'], 'f')-1)*ss(L, .3, .9)); O = O+np.array(GR['sh'], 'f')*(1-ss(L, 0, .28))*.32
O = np.clip(O, 0, 1); O = O+(O*O*(3-2*O)-O)*(GR['ct']-1)*3; O = O+GR['lift']*(1-O)
v = 1-.32*ss(np.hypot((xx-W*.5)/W, (yy-H*.48)/H), .38, .80); O = O*v[..., None]
can = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype('f'), (0, 0), .8); O = O*(1+.012*can[..., None])
cv2.imwrite(dst, (np.clip(O, 0, 1)*255+.5).astype('u1'), [cv2.IMWRITE_JPEG_QUALITY, 90, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
