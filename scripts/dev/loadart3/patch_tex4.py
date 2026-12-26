"""LOADART4: our cast's colours on the Rocketbox clothes (writes *_fix.png beside the maker's file; the maker's prints go). python patch_tex4.py"""
import numpy as np, os
from PIL import Image
import cv2
R = os.environ.get('LOADART3', '/tmp/claude-0/s/790617274491/scratchpad/loadart3')+'/rb/'
def load(k): return np.array(Image.open(R+k+'.tga').convert('RGB'))
def hsv(a): return cv2.cvtColor(a, cv2.COLOR_RGB2HSV).astype('f')
def dye(a, mask, col, ref, gamma=.9):
    """recolour: keep the cloth's own light and shade, set its colour"""
    l = a.astype('f') @ np.array([.299, .587, .114], 'f'); k = np.power(np.clip(l/ref, 0, 3), gamma)[..., None]
    m = cv2.GaussianBlur(mask.astype('f'), (0, 0), 1.0)[..., None]
    return np.clip(a*(1-m)+m*np.clip(k*np.array(col, 'f'), 0, 255), 0, 255).astype('u1')
def rect(shape, *rs):
    s = shape[0]/700; m = np.zeros(shape[:2], 'u1')
    for x0, y0, x1, y1 in rs: m[int(y0*s):int(y1*s), int(x0*s):int(x1*s)] = 1
    return m.astype(bool)

# Pedro (Male_Adult_04): mustard jacket, cream tee with no print, dark indigo trousers
k = 'Adults/Male_Adult_04/Textures/m006_body_color'; a = load(k); h = hsv(a)
legs = rect(a.shape, (0, 0, 205, 300), (505, 0, 700, 300))
skin = (h[..., 0] < 22) & (h[..., 1] > 55) & (h[..., 2] > 80)
neutral = (h[..., 1] < 80) & (h[..., 2] < 110) & (h[..., 2] > 4)
jacket = neutral & ~legs & ~rect(a.shape, (150, 480, 232, 700), (470, 480, 560, 700))
teal = (h[..., 0] > 80) & (h[..., 1] > 110)
pink = rect(a.shape, (300, 260, 400, 420)) & (h[..., 0] > 130) & (h[..., 1] > 60)
tee = (teal | pink) & rect(a.shape, (200, 0, 500, 600))
lining = (h[..., 1] < 50) & (h[..., 2] >= 110) & rect(a.shape, (190, 220, 520, 420), (230, 560, 470, 700))
a = dye(a, jacket, (160, 120, 46), 38, .75)
a = dye(a, tee, (206, 198, 180), 105, .35)
a = dye(a, lining, (146, 104, 38), 160, .9)
a = dye(a, legs & ~skin, (30, 34, 46), 58, .9)
Image.fromarray(a).save(R+k+'_fix.png'); Image.fromarray(a).resize((700, 700)).save(R+'../la4/tx_pedro.png'); print(k)
# Lana (Female_Adult_01): black top, black jeans
k = 'Adults/Female_Adult_01/Textures/f001_body_color'
if os.path.exists(R+k+'.tga'):
    a = load(k); h = hsv(a)
    pinkm = ((h[..., 0] > 160) | (h[..., 0] < 6)) & (h[..., 1] > 40) & (h[..., 2] > 40) & ~rect(a.shape, (0, 0, 150, 150), (550, 0, 700, 150))
    jeans = (h[..., 0] > 90) & (h[..., 0] < 130) & (h[..., 1] > 40) & rect(a.shape, (0, 390, 210, 700), (490, 390, 700, 700))
    a = dye(a, pinkm, (30, 27, 31), 140, 1.0)        # LOADART5: a plain black top under the jacket (jacket.py)
    a = dye(a, jeans, (30, 30, 36), 80, 1.0)
    Image.fromarray(a).save(R+k+'_fix.png'); Image.fromarray(a).resize((700, 700)).save(R+'../la4/tx_lana.png'); print(k)
