"""Takes the small printed marks off the clothes (rule: no lettering or logos on clothes). Writes *_fix.png beside the maker's file."""
import cv2, numpy as np, sys, os
from PIL import Image
R = os.environ.get('LOADART3', '/tmp/claude-0/s/790617274491/scratchpad/loadart3')+'/rb/'
JOBS = {'Adults/Male_Adult_17/Textures/m022_body_color': [(1050, 1000, 1185, 1075)]}
for k, rs in JOBS.items():
    a = np.array(Image.open(R+k+'.tga').convert('RGB')); s = a.shape[0]/2048; m = np.zeros(a.shape[:2], 'u1')
    for r in rs:
        x0, y0, x1, y1 = [int(v*s) for v in r]; g = a[y0:y1, x0:x1].astype(int); lum = g.mean(2); sat = g.max(2)-g.min(2)
        m[y0:y1, x0:x1] = ((lum > 55) & (sat < 70))*255
    m = cv2.dilate(m, np.ones((7, 7))); a = cv2.inpaint(a, m, 5, cv2.INPAINT_TELEA)
    Image.fromarray(a).save(R+k+'_fix.png'); print(k, int((m > 0).sum()))
    for kind in ('normal', 'specular'):
        q = R+k.replace('color', kind); n = np.array(Image.open(q+'.tga').convert('RGB')); mm = cv2.resize(m, n.shape[1::-1], interpolation=0)
        Image.fromarray(cv2.inpaint(n, mm, 5, cv2.INPAINT_TELEA)).save(q+'_fix.png')
