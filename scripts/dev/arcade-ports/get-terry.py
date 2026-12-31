#!/usr/bin/env python3
"""GET TERRY for the arcade cabinet: the owner's one-file game split into style, markup and script, unchanged in play.

Usage: scripts/dev/arcade-ports/get-terry.py <his get-terry repo> [--photo]

His Terry is a real photograph of a person. Photos of people do not go into this repository or a build without the owner saying the
person agrees, so by default the head is a pixel head drawn here. --photo keeps his photograph as he has it."""
import pathlib, re, sys

src = (pathlib.Path(sys.argv[1]) / 'index.html').read_text(encoding='utf-8')
out = pathlib.Path(__file__).resolve().parents[3] / 'arcade' / 'games' / 'terry'
style = re.search(r'<style>\n(.*?)</style>', src, re.S).group(1)
script = re.search(r'<script>\n(.*?)</script>', src, re.S).group(1)

# a stand-in head of our own, 18 x 20 cells: cap, hair, eyes, moustache; nobody in particular
HEAD = """var FACE_SRC = (function () {
  var rows = ['.....cccccccc.....', '...cccccccccccc...', '..cccccccccccccc..', '..cccccccccccccc..', '.cccccccccccccccc.',
    '.dddddddddddddddd.', '.hsssssssssssssh..', '.hsshhhsssshhhssh.', 'ssssweesssseewssss', 'sssssssssssssssss.',
    '.sssssssnnsssssss.', '.sssssssnnsssssss.', '.ssssssnnnnssssss.', '.sssshhhhhhhhssss.', '.sssssmmmmmmsssss.',
    '..sssssssssssss...', '..ssssssssssssss..', '...ssssssssssss...', '....ssssssssss....', '......ssssss......'];
  var pal = { c: '#8b8f9a', d: '#61656f', h: '#3a2a22', s: '#c08a68', w: '#f4f6ff', e: '#241a16', n: '#a8765a', m: '#7a2f2a' };
  var c = document.createElement('canvas'); c.width = 144; c.height = 160;
  var g = c.getContext('2d');
  rows.forEach(function (r, y) { for (var x = 0; x < 18; x++) if (pal[r.charAt(x)]) { g.fillStyle = pal[r.charAt(x)]; g.fillRect(x * 8, y * 8, 8, 8); } });
  return c.toDataURL();
})();"""
if '--photo' not in sys.argv:
    script, n = re.subn(r"var FACE_SRC = 'data:image/jpeg;base64,[^']*';", lambda _: HEAD, script)
    assert n == 1, 'the face was not found'
    script = re.sub(r'// Terry is the actual photograph.*?\n(?=var FACE_SP)', '// Terry: a stand-in head drawn here (see scripts/dev/arcade-ports/get-terry.py).\n', script, flags=re.S)

(out / 'get-terry.js').write_text("/* GET TERRY (TERRY CATCH), by Los Fiesta (Carlos Franzetti). Made from his index.html by scripts/dev/arcade-ports/get-terry.py. */\n" + script, encoding='utf-8')
(out / 'get-terry.css').write_text(style, encoding='utf-8')
for f in ('get-terry.js', 'get-terry.css'):
    print(f, (out / f).stat().st_size, 'bytes')
