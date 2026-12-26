"""python strength.py raw.png light.jpg strong.jpg out.jpg : whole pictures above, a close crop of each below"""
import sys
from PIL import Image, ImageDraw, ImageFont
import os
f = ImageFont.truetype(os.path.join(os.path.dirname(__file__), 'label.ttf'), 34) if os.path.exists(os.path.join(os.path.dirname(__file__), 'label.ttf')) else ImageFont.load_default(34)
im = Image.new('RGB', (2400, 1500), (18, 18, 20)); d = ImageDraw.Draw(im)
for i, (p, t) in enumerate(zip(sys.argv[1:4], ('Raw 3D render', 'Light paint', 'Strong paint'))):
    a = Image.open(p).convert('RGB'); x = i*800; im.paste(a.resize((790, 444), 1), (x+5, 60)); im.paste(a.crop((640, 60, 1240, 800)).resize((790, 974), 1), (x+5, 514)); d.text((x+14, 10), t, fill=(235, 230, 220), font=f)
q = 92
while True:
    im.save(sys.argv[4], quality=q, optimize=True)
    if os.path.getsize(sys.argv[4]) < 600e3: break
    q -= 3
