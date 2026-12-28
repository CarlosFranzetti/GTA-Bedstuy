"""The three shipped files of a picture: python export.py <id> <landscape.jpg> <upright.jpg> [wide-top 0..1]
public/art/painted/<id>.webp (1920x1080, 150 to 250 kB), <id>-p.webp (upright, about 90 kB), <id>-w.webp (1600x740, cut from the landscape)."""
import sys, os, io
from PIL import Image
O = os.path.dirname(os.path.abspath(__file__))+'/../../../public/art/painted'; os.makedirs(O, exist_ok=True)
HOME = dict(los='losfiesta', berserker='berserker', mcbibbims='rocket')  # the cameos' pictures live beside their bodies
if sys.argv[1] in HOME: O = os.path.dirname(os.path.abspath(__file__))+'/../../../cameo/'+HOME[sys.argv[1]]+'/painted'
def save(im, name, most):
    for q in range(84, 30, -3):
        b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
        if b.tell() <= most: break
    open(f'{O}/{name}.webp', 'wb').write(b.getvalue()); print(name, im.size, q, b.tell())
i, L, P = sys.argv[1:4]; top = float(sys.argv[4]) if len(sys.argv) > 4 else .3
a = Image.open(L).convert('RGB'); save(a, i, 240_000)
p = Image.open(P).convert('RGB')
b = io.BytesIO(); p.save(b, 'WEBP', quality=62, method=6)
if b.tell() > 100_000: p = p.resize((900, 1600), Image.LANCZOS)
save(p, i+'-p', 100_000)
h = round(a.width*740/1600); y = round((a.height-h)*top); save(a.crop((0, y, a.width, y+h)).resize((1600, 740), Image.LANCZOS), i+'-w', 170_000)
