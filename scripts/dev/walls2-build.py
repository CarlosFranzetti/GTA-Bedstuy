#!/usr/bin/env python3
"""WALLS2: Poly Haven 2K JPGs (CC0) to the facade sheet's colour / normal / rough files at 1k and 512.
The wall shader divides the photo by its own tile average and multiplies by the lot colour (lotTone.ts), so only the RELATIVE
picture matters: large blotches (which would show the tile) are flattened, hue spread is cut, contrast is set per set.
Usage: python3 -I scripts/dev/walls2-build.py <folder with <id>/<id>_{color,normal,rough}_2k.jpg> <repo root>"""
import sys, os
import numpy as np
from PIL import Image
SRC, ROOT = sys.argv[1], sys.argv[2]
# set, source id, hue kept, contrast (std of relative luminance), mean grey, blotch flattening
SETS = [('stone_brownstone', 'old_sandstone_02', 0.35, 0.12, 150, 0.7), ('brick_whitewashed', 'whitewashed_brick', 0.35, 0.12, 165, 0.9)]
# tried and left out: white_sandstone_blocks_02 (reads as rough old brick, not ashlar), painted_worn_brick (joints lost in paint chips, tile shows)
def blur(a, s):  # periodic gaussian, so the tile stays seamless
    fy, fx = np.fft.fftfreq(a.shape[0]), np.fft.rfftfreq(a.shape[1])
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (fy[:, None] ** 2 + fx[None] ** 2)), a.shape)
for name, sid, hue, std, mean, flat in SETS:
    out = f'{ROOT}/src/assets/textures/cc0/{name}'; os.makedirs(out, exist_ok=True)
    p = lambda k: Image.open(f'{SRC}/{sid}/{sid}_{k}_2k.jpg')
    c = np.asarray(p('color').convert('RGB')).astype(float)
    lum = c.mean(2); rel = lum / (blur(lum, 200) * flat + lum.mean() * (1 - flat))
    rel = rel / rel.mean(); rel = np.clip(1 + (rel - 1) * std / rel.std(), 0.3, 1.5)
    tint = c / np.maximum(lum, 8)[..., None]; tint = tint / tint.mean((0, 1)); tint = 1 + (tint - 1) * hue
    img = Image.fromarray(np.clip(rel[..., None] * tint * mean, 0, 255).astype(np.uint8))
    for side, tag, q in ((1024, '1k', 84), (512, '512', 80)):
        r = lambda im: im.resize((side, side), Image.LANCZOS)
        r(img).save(f'{out}/color_{tag}.jpg', quality=q, optimize=True)
        r(p('normal').convert('RGB')).save(f'{out}/normal_{tag}.jpg', quality=q, optimize=True)
        r(p('rough').convert('L')).save(f'{out}/rough_{tag}.jpg', quality=q, optimize=True)
    print(name, {f: os.path.getsize(f'{out}/{f}') for f in sorted(os.listdir(out)) if f.endswith('jpg')})
