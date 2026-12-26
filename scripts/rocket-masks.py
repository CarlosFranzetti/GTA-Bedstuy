#!/usr/bin/env python3
"""RP-LOOKS: garment masks for the first seven Rocketbox people, from their own colour pictures and simple picture regions.
   python3 -I scripts/rocket-masks.py public/rocket public/rocketlooks
One 512 PNG a texture; a class at each corner of the RGB cube (docs/swarm/tasks/RP-LOOKS.md). looks.json: mean linear colour a class."""
import sys, json, struct, io, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
N = 512
KEEP, SKIN, HAIR, TOP, LAYER, BOTTOM, SHOES, ACC = 'keep skin hair top layer bottom shoes accent'.split()
RGB = dict(keep=(0, 0, 0), skin=(1, 0, 0), hair=(1, 1, 0), top=(1, 0, 1), layer=(1, 1, 1), bottom=(0, 0, 1), shoes=(0, 1, 1), accent=(0, 1, 0))
def images(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n
    r = {}
    for m in j['materials']:
        i = j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
        v = j['bufferViews'][j['images'][i]['bufferView']]; s = o + v.get('byteOffset', 0)
        r[m['name']] = Image.open(io.BytesIO(b[s:s + v['byteLength']])).convert('RGB').resize((N, N), Image.LANCZOS)
    return r
Y, X = np.mgrid[0:N, 0:N] / N
def hsv(im):
    h = np.asarray(im.convert('HSV')).astype(float); return h[..., 0] * 360 / 255, h[..., 1] / 255, h[..., 2] / 255
side = lambda a: np.minimum(X, 1 - X) < a
def body(name, im):
    h, s, v = hsv(nd_blur(im)); warm = ((h < 42) | (h > 352)) & (s > .22) & (v > .3)
    c = np.full((N, N), KEEP, dtype=object)
    if name == 'Female_Adult_01':
        pink = (h > 325) | (h < 6); c[:] = TOP; c[(Y > .555) & side(.31)] = BOTTOM
        c[(Y < .28) & (side(.315)) & ~side(.12)] = SHOES
        c[warm & ~((h > 340) | (h < 8)) & (Y < .53)] = SKIN
        c[(Y < .28) & side(.25) & (s > .15) & (v > .45)] = SKIN; c[(X < .3) & (X > .035) & (Y > .29) & (Y < .5) & ~((h > 325) & (h < 359))] = SKIN; c[(X > .7) & (X < .965) & (Y > .29) & (Y < .5) & ~((h > 325) & (h < 359))] = SKIN
    elif name == 'Female_Adult_03':
        c[:] = SKIN; pur = (h > 270) & (h < 330) & (s > .3); c[pur] = TOP; c[(Y > .53) & (X > .31) & (X < .69)] = TOP
        c[(Y > .55) & side(.31)] = BOTTOM; c[(Y < .27) & ~side(.16) & side(.32) & (v < .33)] = SHOES
    elif name == 'Female_Adult_05':
        c[:] = LAYER; blue = (h > 190) & (h < 250) & (v > .4) & ~side(.3); c[blue] = TOP; c[(Y > .76) & ~side(.27)] = TOP
        c[(Y > .555) & side(.31)] = BOTTOM; c[(Y > .57) & (Y < .635) & side(.31) & ((h < 60) | (s < .2) | (v < .2))] = KEEP
        c[(Y < .28) & side(.315)] = SHOES; c[(Y < .28) & side(.33) & warm & (v > .5) & (s > .28)] = SKIN; c[(Y < .28) & side(.13)] = SKIN
    elif name == 'Male_Adult_01':
        c[:] = TOP; c[(Y < .26) & side(.31)] = BOTTOM; c[(Y > .255) & (Y < .45) & side(.31)] = SKIN; c[(Y > .6) & side(.31)] = SKIN
        c[(Y > .43) & (Y < .62) & side(.31) & warm & (s > .33) & (v > .5) & ~((Y > .46) & (Y < .58))] = SKIN
        c[(Y > .7) & ~side(.2) & side(.325 + .0) & ~(warm & (s > .3) & (v > .5))] = SHOES; c[(Y > .86) & (X > .2) & (X < .8) & ~(warm & (s > .3) & (v > .5)) & ((X < .42) | (X > .58))] = SHOES
    elif name == 'Male_Adult_05':
        c[:] = LAYER; green = (h > 65) & (h < 160); c[(Y < .42) & side(.29)] = BOTTOM; c[(Y > .42) & (Y < .83) & side(.29)] = TOP
        c[green & (Y > .4) & (X > .44) & (X < .56)] = TOP; c[(Y > .8) & (X > .36) & (X < .64)] = TOP
        c[(Y > .83) & side(.24)] = SKIN; c[(Y > .7) & ~side(.2) & side(.275) & ~green] = SHOES; c[(Y > .84) & ~side(.2) & side(.42)] = SHOES; c[(Y > .7) & side(.26) & warm & (v > .62)] = SKIN; c[(Y > .74) & (Y < .84) & (X < .06)] = KEEP
    elif name == 'Male_Adult_08':
        c[:] = TOP; c[(Y < .42) & side(.29)] = BOTTOM; c[(Y > .72) & side(.31) & (warm | (Y > .74))] = SKIN; c[(Y > .7) & ~side(.23) & side(.40) & (v < .4)] = SHOES
        c[(s < .12) & (v > .5) & (Y > .88)] = KEEP; c[(v < .16) & (Y > .42) & (Y < .58) & ~side(.4)] = KEEP
    elif name == 'Male_Adult_12':
        c[:] = LAYER; c[(Y < .42) & side(.30)] = BOTTOM; c[(Y < .115) & ~side(.29)] = TOP; c[(Y > .83) & side(.24)] = SKIN
        q = (Y > .6) & (Y < .935) & ~side(.23) & side(.42) & ((s < .22) | (v > .5)); q = nd.binary_closing(nd.binary_opening(q, iterations=3), iterations=6); c[q] = SHOES
    vv = np.asarray(im.convert('L')).astype(float)
    c[vv < 5] = KEEP
    return c
def nd_blur(im):
    a = np.asarray(im).astype(float); return Image.fromarray(np.stack([nd.median_filter(a[..., k], 5) for k in range(3)], -1).astype(np.uint8))
def head(name, im):
    """soft hair weight by how far a texel is from the skin of the same head, plus regions"""
    a = np.asarray(im).astype(float) / 255; b = np.stack([nd.gaussian_filter(a[..., k], 1.2) for k in range(3)], -1)
    f = (Y > .45) & (Y < .56) & (X > .36) & (X < .44) if name != 'Male_Adult_05' else (Y > .2) & (Y < .26) & (X > .42) & (X < .58)
    sk = np.median(b[f], 0); L = b @ [.3, .59, .11]; Ls = sk @ [.3, .59, .11]
    h, s, v = hsv(Image.fromarray((b * 255).astype(np.uint8))); hs = np.median(h[f])
    d = np.clip((Ls * .74 - L) / (Ls * .22), 0, 1)
    if name == 'Female_Adult_01':
        q = np.minimum(X, 1 - X); line = np.interp(q, [0, .12, .22, .27, .32, .40, .5], [.42, .40, .30, .26, .20, .135, .12])
        d = nd.gaussian_filter((Y < line).astype(float), 7); d = np.maximum(d, ((Y > .62) & (Y > .87 - (X - .5) * .5) & (X > .46)).astype(float))
    if name == 'Male_Adult_12': d = np.clip((Ls * .82 - L) / (Ls * .3), 0, 1); d = nd.gaussian_filter(d, 2); d[Y > .46] = 0
    if name == 'Male_Adult_08': d = np.maximum(d, np.clip((Ls * .86 - nd.gaussian_filter(L, 4)) / (Ls * .2), 0, 1) * (Y < .3)); d[(Y > .5)] = 0
    face = (X > .32) & (X < .68) & (Y > .2 if name not in ('Female_Adult_03',) else Y > .27) & (Y < .62)
    if name in ('Female_Adult_03', 'Female_Adult_05'): face = (X > .4) & (X < .64) & (Y > .24) & (Y < .5) & ((X - .4) > (.36 - Y) * 1.2)
    if name == 'Female_Adult_05': d[(X > .38) & (X < .52) & (Y > .2) & (Y < .32)] = 0
    if name == 'Male_Adult_01': face = (X > .4) & (X < .62) & (Y > .2) & (Y < .6); d[(Y > .52)] = 0
    d[face] = 0
    if name == 'Male_Adult_05':
        be = np.clip((.36 - s) / .14, 0, 1) * (Y > .39) * (Y < .6) * (X > .27) * (X < .73); be[(Y < .47) & (X > .42) & (X < .58) & (Y < .4)] = 0
        d[Y > .6] = 0; d = np.maximum(np.where((Y > .27) & (X > .3) & (X < .7), 0, d), nd.gaussian_filter(be, 2))
    if name.startswith('Female') and name != 'Female_Adult_01': d[(Y > .62) & (X > .2)] = 0; 
    if name == 'Female_Adult_03': d[(Y > .6) & (X > .2) & (L < .25)] = 1
    keep = ((Y > .6) & (X < .175)) | ((Y > .82) & (X < .37)) | ((L < .02) & (Y > .5))
    return d, keep
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
index = json.load(open(SRC + '/index.json')); res = {}; sheet = []
for e in index:
    im = images(SRC + '/' + e['file']); stem = e['file'][:-4]; ref = {}; px = {}
    c = body(e['name'], im['body'])
    m = np.zeros((N, N, 3));
    for k, t in RGB.items(): m[c == k] = t
    a = lin(np.asarray(im['body']).astype(float) / 255)
    for k in RGB:
        if k != KEEP and (c == k).sum() > 300: ref[k] = np.median(a[c == k], 0) * .5 + a[c == k].mean(0) * .5
    m = np.clip(nd.gaussian_filter(m, (.6, .6, 0)), 0, 1); Image.fromarray((m * 255).astype(np.uint8)).save(f'{OUT}/{stem}-body.png', optimize=True)
    d, keep = head(e['name'], im['head']); ah = lin(np.asarray(im['head']).astype(float) / 255)
    mh = np.zeros((N, N, 3)); mh[..., 0] = 1; mh[..., 1] = d; mh[keep] = 0
    fs = (d < .05) & ~keep & (Y > .22) & (Y < .55) & (X > .36) & (X < .64)
    ref['headSkin'] = np.median(ah[fs], 0); hh = (d > .9) & ~keep; ref['hair'] = np.median(ah[hh], 0) * .5 + ah[hh].mean(0) * .5
    Image.fromarray((mh * 255).astype(np.uint8)).save(f'{OUT}/{stem}-head.png', optimize=True)
    res[e['name']] = {k: [round(float(x), 5) for x in v] for k, v in ref.items()}
    sheet.append((im, m, mh))
json.dump(res, open(OUT + '/looks.json', 'w'), indent=1)
if len(sys.argv) > 3:
    W = Image.new('RGB', (7 * 280, 4 * 280))
    for i, (im, m, mh) in enumerate(sheet):
        for r, x in enumerate([im['body'], Image.fromarray((m * 255).astype(np.uint8)), im['head'], Image.fromarray((mh * 255).astype(np.uint8))]): W.paste(x.resize((280, 280)), (i * 280, r * 280))
    W.save(sys.argv[3])
