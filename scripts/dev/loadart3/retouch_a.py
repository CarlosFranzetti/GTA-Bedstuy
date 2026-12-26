"""hand retouch of the raw portrait before the paint: python retouch_a.py Fa.png FaR.png
warms and dims the oncoming lamps; a clean shadow line where the model's cap cuts jaggedly into the forehead"""
import sys, cv2, numpy as np
im = cv2.imread(sys.argv[1])[:, :, :3].astype('f')/255; h, w = im.shape[:2]
b = np.zeros((h, w), 'f'); b[470:645, 80:570] = 1; b = cv2.GaussianBlur(b, (0, 0), 8)
l = im.mean(2); k = np.clip((l-.55)/.25, 0, 1)*b; k = cv2.GaussianBlur(cv2.dilate(k, np.ones((13, 13))), (0, 0), 5)[..., None]
yy, xx = np.mgrid[0:h, 0:w]; g = (np.where(xx < 340, .93, .74)-.22*np.clip((yy-520)/90, 0, 1))[..., None]
im = im*(1-k)+k*im*g*np.array([.50, .76, 1.0])
m = np.zeros((h, w), 'f'); cv2.fillPoly(m, [np.array([(880, 192), (925, 180), (965, 173), (1005, 170), (1045, 172), (1082, 181), (1106, 200), (1112, 170), (1060, 140), (980, 140), (900, 165)])], 1.0)
m = cv2.GaussianBlur(m, (0, 0), 2.2)[..., None]*.92; im = im*(1-m)+m*np.array([.075, .085, .125])
s = np.zeros((h, w), 'f'); cv2.polylines(s, [np.array([(880, 196), (925, 185), (965, 178), (1005, 175), (1045, 178), (1082, 187), (1106, 206)])], False, 1.0, 14); s = cv2.GaussianBlur(s, (0, 0), 7)[..., None]
im *= 1-.4*s*np.array([1.1, 1, .85]); cv2.imwrite(sys.argv[2], np.clip(im*255, 0, 255).astype('u1'))
