"""hand retouch of the raw DJ picture: python retouch_c.py Fc.png FcR.png : paints the stray bulb out, clears hair specks from the forehead"""
import sys, cv2, numpy as np
im = cv2.imread(sys.argv[1])[:, :, :3]; h, w = im.shape[:2]
m = np.zeros((h, w), 'u1'); cv2.ellipse(m, (1896, 52), (62, 78), 0, 0, 360, 255, -1); im = cv2.inpaint(im, m, 9, cv2.INPAINT_TELEA).astype('f')
k = np.zeros((h, w), 'f'); cv2.ellipse(k, (832, 183), (74, 34), 6, 0, 360, 1.0, -1); k = cv2.GaussianBlur(k, (0, 0), 9)[..., None]
s = cv2.GaussianBlur(cv2.medianBlur(cv2.dilate(im.astype('u1'), np.ones((5, 5))), 21), (0, 0), 4).astype('f'); g = np.random.default_rng(2).normal(0, 2.2, (h, w, 1))
cv2.imwrite(sys.argv[2], np.clip(im*(1-.85*k)+.85*k*(s*.95+g), 0, 255).astype('u1'))
