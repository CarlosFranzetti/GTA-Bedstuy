"""test sheet: python cast.py who=Adults/Male_Adult_17 out=x.png [cam=face|full]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
sc = reset(); p = Person(arg('who'))
if arg('pose'): exec(arg('pose'))
world('venice_sunset', 1.0, float(arg('rot', 0)))
e = (p.head_of('LEye')+p.head_of('REye'))/2
if arg('cam', 'face') == 'face': camera(e+Vector((.35, -1.0, .02)), e+Vector((0, 0, -.05)), 85)
else: camera((1.2, -4, 1.3), (0, 0, .9), 50)
render(arg('out'), 640, 640, int(arg('s', 24)))
