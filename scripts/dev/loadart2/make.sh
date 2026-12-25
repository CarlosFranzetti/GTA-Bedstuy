#!/usr/bin/env bash
# LOADART2: draws the four pictures and the contact sheet. Needs numpy, Pillow and opencv-python-headless. No browser, no network.
cd "$(dirname "$0")"; O=../../../docs/swarm/teams/sheets
python3 a.py $O/loadart2-a.jpg; python3 b.py $O/loadart2-b.jpg; python3 c.py $O/loadart2-c.jpg; python3 d.py $O/loadart2-d.jpg ../../../public/fonts/Anton-Regular.woff2
python3 - $O <<'P'
import sys; from PIL import Image, ImageDraw, ImageFont
o=sys.argv[1]; s=Image.new('RGB',(1960,1220),'#111'); d=ImageDraw.Draw(s); f=ImageFont.truetype('../../../public/fonts/BarlowCondensed-SemiBold.woff2',34)
for i,(k,t) in enumerate((('a','A  Portrait close-up, two-tone shadow'),('b','B  Street scene at dusk'),('c','C  Night, neon, club'),('d','D  Screen-print poster'))):
    x,y=14+(i%2)*976,10+(i//2)*606; d.text((x+2,y),t,font=f,fill='#eee'); s.paste(Image.open(f'{o}/loadart2-{k}.jpg').resize((956,538),3),(x,y+46))
s.save(f'{o}/loadart2.jpg',quality=88)
P
