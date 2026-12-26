"""hand retouch of the raw night picture: python retouch_b.py Fb.png FbR.png Fb-mask.png
the model's cropped hair ends in a hard line: stipple short hairs over it so it thins out into the skin, and take the olive shine off"""
import sys, cv2, numpy as np
im = cv2.imread(sys.argv[1])[:, :, :3].astype('f')/255; h, w = im.shape[:2]; g = np.random.default_rng(4)
C = np.array([(1163, 172), (1165, 146), (1172, 128), (1187, 116), (1208, 107), (1227, 103), (1253, 107), (1276, 115), (1292, 128), (1302, 147), (1310, 173)], 'f')
s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; t = np.linspace(0, s[-1], 700); L = np.c_[np.interp(t, s, C[:, 0]), np.interp(t, s, C[:, 1])]
k = np.exp(-np.linspace(-3, 3, 91)**2/2); k /= k.sum(); pad = np.pad(L, ((45, 45), (0, 0)), 'edge'); L = np.c_[np.convolve(pad[:, 0], k, 'valid'), np.convolve(pad[:, 1], k, 'valid')]
cen = np.array([1235, 200.]); N = cen-L; N /= np.linalg.norm(N, axis=1)[:, None]
hair = np.zeros((h, w), 'f'); cv2.fillPoly(hair, [np.r_[L, [[1335, 200], [1345, 60], [1140, 60], [1150, 190]]].astype('i')], 1); hair = cv2.GaussianBlur(hair, (0, 0), 1.6)[..., None]
M = cv2.imread(sys.argv[3], -1)[:, :, 3]; M = M.astype('f')/np.iinfo(M.dtype).max; hair *= cv2.GaussianBlur(cv2.resize(M, (w, h)), (0, 0), 1.2)[..., None]
grey = im.mean(2, keepdims=True); fine = cv2.GaussianBlur(g.normal(0, 1, (h, w)).astype('f'), (0, 0), .8)[..., None]*1.9
im = im*(1-hair)+hair*(im*.45+grey*.55*np.array([.92, .97, 1.08]))*.62*np.clip(1+.38*fine, .3, 2)
S = 4; x0, y0, x1, y1 = 1130, 60, 1350, 260; m = np.zeros(((y1-y0)*S, (x1-x0)*S), 'f')
for i in g.integers(0, len(L), 5200):
    d = g.gamma(1.5, 3.3)-4; p = L[i]+N[i]*d+g.normal(0, .5, 2); a = np.arctan2(N[i][1], N[i][0])+g.normal(0, .7); q = p+np.array([np.cos(a), np.sin(a)])*g.uniform(1.0, 2.6)
    f = lambda v: (int((v[0]-x0)*S), int((v[1]-y0)*S)); o = np.zeros_like(m[:1]); cv2.line(m, f(p), f(q), float(g.uniform(.45, .95)*np.clip(1.15-d/19, .25, 1)), 2, cv2.LINE_AA)
m = cv2.GaussianBlur(cv2.resize(m, (x1-x0, y1-y0), interpolation=cv2.INTER_AREA), (0, 0), .55)[..., None]*.82
R = im[y0:y1, x0:x1]; im[y0:y1, x0:x1] = R*(1-m)+m*np.array([.022, .026, .035]); cv2.imwrite(sys.argv[2], np.clip(im*255, 0, 255).astype('u1'))
