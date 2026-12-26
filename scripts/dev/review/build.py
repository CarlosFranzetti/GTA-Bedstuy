#!/usr/bin/env python3
"""Builds the owner's review page: python3 scripts/dev/review/build.py <plan.json> <out dir>
New cards: one line each in new-cards.txt. Closed questions: decided.txt. Notes: docs/swarm/tasks/DECK2.md.
Cards: talk shows and ads (stitched from the recorded clips the game plays), stations, voices, people, vehicles, places.
Card ids are the keys his votes are saved under: never rename one, only add. Sound: ffmpeg. Pictures: Pillow."""
import base64, collections, json, math, os, re, shutil, subprocess, sys, tempfile
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')); os.chdir(ROOT)
plan = json.load(open(sys.argv[1])); out = sys.argv[2]
shutil.rmtree(out + '/a', ignore_errors=True); shutil.rmtree(out + '/i', ignore_errors=True)
os.makedirs(out + '/a'); os.makedirs(out + '/i')
talk = json.load(open('public/voice/manifest-talk.json'))['entries']; bank = json.load(open('public/voice/manifest.json'))['entries']
cast = {c['id']: c for c in plan['cast']}; items = []; tmp = tempfile.mkdtemp()
name = lambda w: cast.get(w, {}).get('name', w)

def stitch(entries, gaps, dest):
    """cut the clips out of the banks and join them with silences"""
    args, filt = [], []
    for i, (e, g) in enumerate(zip(entries, gaps)):
        f = f'{tmp}/{i}.mp3'
        with open('public/voice/' + e['file'], 'rb') as b: b.seek(e['off']); open(f, 'wb').write(b.read(e['len']))
        args += ['-i', f]; filt.append(f'[{i}:a]aresample=24000,apad=pad_dur={g}[c{i}]')
    filt.append(''.join(f'[c{i}]' for i in range(len(entries))) + f'concat=n={len(entries)}:v=0:a=1[o]')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *args, '-filter_complex', ';'.join(filt), '-map', '[o]', '-ac', '1', '-b:a', '32k', f'{out}/a/{dest}'], check=True)
    return round(sum(e['dur'] for e in entries) + sum(gaps))

def add(id, kind, title, **k): items.append({'id': id, 'kind': kind, 'title': title, **k})

# ---- shows: the longest fully recorded stretch of each
for s in plan['shows']:
    ok = [bool(l['keys']) and all(k in talk for k in l['keys']) for l in s['lines']]
    runs, st = [], None
    for i, o in enumerate(ok + [False]):
        if o and st is None: st = i
        if not o and st is not None: runs.append((sum(talk[k]['dur'] for l in s['lines'][st:i] for k in l['keys']), st, i)); st = None
    if not runs: continue
    d, a, b = max(runs)
    ad = s['kind'] == 'ad'
    if (d < 18 and not ad) or (ad and not all(ok)): continue
    lines = s['lines'][a:b]; ent, gaps = [], []
    for n, l in enumerate(lines):
        for j, k in enumerate(l['keys']):
            ent.append(talk[k]); last = j == len(l['keys']) - 1
            gaps.append(0.12 if not last else (0.28 if n + 1 < len(lines) and lines[n + 1]['who'] != l['who'] else 0.4))
    f = f"{s['id']}.mp3"; sec = stitch(ent, gaps, f)
    clean = lambda t: re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]|\*', '', t)).strip()
    add('show:' + s['id'], 'Skits' if not ad else 'Ads', s['title'], audio='a/' + f, sec=sec,
        sub=('All of it' if all(ok) else f'{b - a} of {len(ok)} lines: the rest is not recorded yet') + '. ' + ', '.join(dict.fromkeys(name(l['who']) for l in lines)),
        lines=[{'w': name(l['who']), 't': clean(l['text'])} for l in lines])

# ---- voices
def pick(ents, n=3):
    seen, r = set(), []
    for e in sorted(ents, key=lambda e: abs(e['dur'] - 4.5)):
        if e['text'] not in seen: seen.add(e['text']); r.append(e)
        if len(r) == n: break
    return r
def voice(id, kind, title, sub, ents):
    p = pick(ents); f = re.sub(r'\W+', '-', id.lower()) + '.mp3'
    add(id, kind, title, audio='a/' + f, sec=stitch(p, [0.7] * len(p), f), sub=sub, lines=[{'w': '', 't': e['text']} for e in p])
by = collections.defaultdict(list)
for e in talk.values(): by[e['who']].append(e)
for w, es in sorted(by.items(), key=lambda x: -len(x[1])): voice('voice:' + w, 'Radio voices', name(w), cast.get(w, {}).get('persona', ''), es)
by2 = collections.defaultdict(list)
for e in bank.values(): by2[e['who']].append(e)
for s in plan['stations']:
    es = by2.get(s.get('dj') or '', [])
    k = {}
    if es:
        p = pick(es, 3); f = f"station-{s['id']}.mp3"; k = {'audio': 'a/' + f, 'sec': stitch(p, [0.7] * len(p), f), 'lines': [{'w': name(s['dj']), 't': e['text']} for e in p]}
    add('station:' + s['id'], 'Stations', s['name'], sub=s['genre'] + ('. Here you hear only the host; the music plays on the radio page.' if es else '. No host clip yet; the sound plays on the radio page.'), radio=True, **k)
for w, es in by2.items():
    if w in cast: voice('voice:' + w, 'Radio voices', name(w), cast[w]['persona'], es)
    elif re.fullmatch(r'g\d\d', w): voice('street:' + w, 'Street voices', f'Passer-by {int(w[1:]) + 1}', 'One of twelve voices shared by the people on the street.', es)
    else: voice('story:' + w, 'Story voices', w, 'A character in the missions.', es)
for f in sorted(os.listdir('docs/swarm/voice-samples/2026-12-15-picks')):
    w = f[:-4]
    if f.endswith('.mp3') and not any(i['id'] == 'voice:' + w for i in items):
        shutil.copy(f'docs/swarm/voice-samples/2026-12-15-picks/{f}', f'{out}/a/try-{f}'); add('try:' + w, 'Radio voices', name(w), audio=f'a/try-{f}', sub='A sample: not in the game yet. ' + cast.get(w, {}).get('persona', ''), lines=[])
wr = 'docs/swarm/voice-samples/2026-12-24-writers/clips.json'
if os.path.exists(wr):
    for c in json.load(open(wr)):
        shutil.copy(os.path.dirname(wr) + '/' + c['file'], f"{out}/a/wr-{c['file']}"); add('writers:' + c['file'][:-4], 'New writing', c['title'], audio=f"a/wr-{c['file']}", sub=f"{c['who']}. Made with {c['engine']}." + (' This take is faulty: the words come out wrong. It will be recorded again.' if 'line-09' in c['file'] else ''), lines=[{'w': '', 't': c['text']}])

# ---- pictures, cut from the sheets in docs/swarm/teams/sheets
SH = 'docs/swarm/teams/sheets/'
def pic(im, box, f, w=900):
    c = im.crop(tuple(int(v) for v in box)).convert('RGB')
    if c.width > w: c = c.resize((w, round(c.height * w / c.width)), Image.LANCZOS)
    f = f.rsplit('.', 1)[0] + '.webp'; c.save(f'{out}/i/{f}', quality=74, method=6); return 'i/' + f
NAMES = ['Pedro Martinez', 'Lana Porskaia', 'Adele Labos', 'Stavros Yanos', 'Akira Tonaka', 'Clem Ashby', 'Kyle Strand', 'Margo Ellison', 'Remy Okonkwo-Hale', 'Hollis Greer']
im = Image.open(SH + 'cast-lineup.png')
xs = [40, 285, 520, 742, 960, 1190, 1445, 1690, 1900, 2135, 2350]
who = ['Yellow jacket, messenger bag', 'Lime zip jacket, white hair', 'Orange cardigan, glasses', 'Navy jacket, grey moustache', 'Dark jacket, glasses', 'Long green coat, grey beard', 'Red cap, brown tee', 'Teal top, braids', 'Headphones, plum jumper', 'Cream polo, grey cap']
for i, w in enumerate(who): add(f'person:{i + 1}', 'People', NAMES[i], img=pic(im, (xs[i], 30, xs[i + 1] + 10, 750), f'person-{i + 1}.jpg'), sub=f'{w}. No voice yet. Cast sheet, 23 November.')
im = Image.open(SH + 'wardrobe-street-60.png'); add('person:street60', 'People', 'Sixty people as the street mixes them', img=pic(im, (0, 0, *im.size), 'street60.jpg', 1400), sub='Clothes as the game picks them.')
nice = dict(sedan='Sedan', suv='SUV', boxtruck='Box truck', cargovan='Cargo van', hatch='Hatchback', beater='Beater', bus='City bus', cop='Police car', cab='Yellow cab', pickup='Pickup', crossover='Crossover', minivan='Minivan', luxury='Luxury saloon', towcar='Town car', pony='Pony car', garbage='Garbage truck', ambulance='Ambulance', dollarvan='Dollar van', coupe911='Rear-engine coupe', exotic='Exotic', jdmcoupe='Tuner coupe', hothatch='Hot hatch', muscle='Muscle car', wedgetruck='Wedge truck', evsedan='Electric saloon', wagon='Wagon', bigsuv='Big SUV', minitruck='Mini truck', panelvan='Panel van', taxivan='Taxi van', limo='Limousine', classic='Classic', donk='Donk', copsuv='Police SUV', convertible='Convertible', stepvan='Step van', icecream='Ice cream truck', hearse='Hearse', livery='Livery car', schoolbus='School bus', towtruck='Tow truck', flatbed='Flatbed', foodtruck='Food truck', sweeper='Street sweeper', bucket='Bucket truck')
CARS = 'sedan suv boxtruck cargovan hatch beater bus cop cab pickup crossover minivan luxury towcar pony garbage ambulance dollarvan coupe911 exotic jdmcoupe hothatch muscle wedgetruck evsedan wagon bigsuv minitruck panelvan taxivan limo classic donk copsuv convertible stepvan icecream hearse livery schoolbus towtruck flatbed foodtruck sweeper bucket'.split()
json.dump([{'towcar': 'towncar'}.get(n, n) for n in CARS], open(out + '/cars.json', 'w'))  # for viewer/shoot-objects.mjs <deck> cars
im = Image.open(SH + 'deck-cars.jpg') if os.path.exists(SH + 'deck-cars.jpg') else Image.new('RGB', (2880, 300 * -(-len(CARS) // 6)))
for i, n in enumerate(CARS): x, y = i % 6 * 480, i // 6 * 300; add('car:' + n, 'Vehicles', nice[n], img=pic(im, (x, y, x + 480, y + 300), f'car-{n}.jpg'), sub='As it is in the game now.')
def tiles(sheet, date, spec):
    im = Image.open(SH + sheet)
    for i, (n, t) in enumerate(spec):
        if t: x, y = i % 2 * 512, i // 2 * 288; add('place:' + n, 'Buildings', t, img=pic(im, (x, y, x + 512, y + 288), f'place-{n}.jpg'), sub=f'In the game, low quality setting, {date}.')
tiles('realblocks2-sheet-1.jpg', '16 December', [('lowmoor', 'Lowmoor Branch Library'), ('church-brick', 'Brick church'), ('brownstones', None), ('towers-lawn', 'Brick towers on a lawn'), ('corner-shops', 'Corner row with shops'), (0, None)])
tiles('realblocks3-sheet-1.jpg', '16 December', [(0, None), (0, None), ('tolliver', 'Tolliver public school'), ('pennard', 'Pennard towers'), ('saltmarsh', 'Saltmarsh park'), ('plumtree', 'Plumtree brownstone row')])
tiles('realblocks3-sheet-2.jpg', '16 December', [('stoop-row', 'Brownstone row from the street'), ('under-el', 'Shops under the elevated line'), (0, None), ('copperpot', 'Copper Pot Kitchen row'), ('gantry', 'Elevated station stairs'), (0, None)])
tiles('realblocks3-sheet-3.jpg', '16 December', [(0, None), (0, None), ('quickstitch', 'Quick Stitch Cleaners row'), ('olivebranch', 'Olive Branch Pharmacy row'), (0, None), (0, None), ('twostep', 'Two Step Shoe Repair row'), (0, None)])
for f, t in [('ext-bar-dive', 'Dive bar, outside'), ('room-bar-dive', 'Dive bar, inside'), ('ext-club', 'Club, outside'), ('room-club', 'Club, inside'), ('room-afterhours', 'After-hours, inside'), ('ext-dispensary', 'Dispensary, outside'), ('room-dispensary', 'Dispensary, inside'), ('ext-gym', 'Gym, outside'), ('room-gym', 'Gym, inside')]:
    im = Image.open(f'{SH}venue-{f}.png'); add('venue:' + f, 'Buildings', t, img=pic(im, (0, 0, *im.size), f'venue-{f}.jpg'), sub='Built, not switched on in the game yet.')
# ---- the wave of 24 December: each entry is one cell of a sheet (sheet, x, y, w, h in the sheet's own pixels)
GAME, TEST = 'In the game, low quality setting, 24 December.', 'On a test page, 24 December. In the game the light is better.'
for n, t, sh, box, sub in [
    ('pistachio', 'Pistachio Arms', 'kosc-hero-building.jpg', (0, 0, 1280, 720), GAME),
    ('pistachio-yard', 'Pistachio Arms, back yard', 'kosc-hero-1.jpg', (0, 2217, 800, 2633), TEST + ' There is no way in on foot yet.'),
    ('pretzel', 'Pretzel Pipe Shop', 'kosc-hero-1.jpg', (0, 2633, 800, 3049), TEST),
    ('bobbin', 'Bobbin & Thimble Lofts', 'kosc-hero-1.jpg', (0, 3049, 800, 3466), TEST),
    ('honeycomb', 'Honeycomb Residence', 'kosc-hero-1.jpg', (0, 1350, 800, 1800), GAME),
    ('dekale', 'DeKale Market, Petiski Brasiski and the grill', 'dekalb-ingame-1.jpg', (0, 0, 800, 450), GAME),
    ('bravado', 'Bravado Market', 'dekalb-1.jpg', (0, 430, 960, 860), TEST),
    ('kush', 'Handy Kush Tush', 'dekalb-1.jpg', (0, 860, 960, 1290), TEST),
    ('trees', 'New street trees', 'trees3-1.jpg', (640, 1168, 1280, 1528), GAME)]:
    add('place:' + n, 'Buildings', t, img=pic(Image.open(SH + sh), box, f'place-{n}.jpg'), sub=sub)
im = Image.open(SH + 'kosc-south-1.jpg')  # 3 across, 640 x 400 tiles; the top strip carries a working label
for n, t, col, row in [('sparrowhawk', 'Sparrowhawk school and yard', 1, 0), ('tallowmere', 'Tallowmere Tower and hall', 2, 1), ('garnetwick', 'Garnetwick Corner', 0, 2), ('mossbell', 'Mossbell church', 2, 2), ('ferrous', 'Ferrous Court', 2, 3)]:
    add('place:' + n, 'Buildings', t, img=pic(im, (col * 640, row * 400 + 30, col * 640 + 640, row * 400 + 400), f'place-{n}.jpg'), sub=GAME)
# street props: one cell each of the sheet made by viewer/shoot-objects.mjs (4 across, 480 x 360)
im = Image.open(SH + 'objects-1.jpg'); REAL, GRID = 'On the real streets.', 'On the old grid map, which phones use.'
for k, (n, t, sub) in enumerate([('plane', 'London plane', REAL), ('locust', 'Honey locust', REAL), ('broadleaf', 'Oak, linden or maple', REAL), ('pear', 'Pear tree', REAL), ('conifer', 'Dawn redwood', REAL), ('hydrant', 'Fire hydrant', 'On both maps.'), ('lamp', 'Street lamp', REAL), ('bin', 'Litter bin', 'On both maps.'), ('signal', 'Traffic signal', REAL), ('mailbox', 'Mailbox', GRID), ('newsbox', 'Newspaper box', GRID), ('bikerack', 'Bike rack', GRID)]):
    x, y = k % 4 * 480, k // 4 * 360
    add('object:' + n, 'Objects', t, img=pic(im, (x, y, x + 480, y + 360), f'object-{n}.jpg'), sub=sub, model={'t': 'prop', 'v': n})
# ---- maps, places, story, title music, loading posters
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import maps
P = plan['places']
def webp(f):
    Image.open(f'{out}/{f}').convert('RGB').save(f'{out}/{f[:-4]}.webp', quality=62, method=6); return f[:-4] + '.webp'
def mapcard(i, title, sub, cx, cz, hw, hh, names):
    f = maps.draw(f'{out}/i/{i}.jpg', cx, cz, hw, hh, 1400, P, names, None, names == 'all'); pins = []
    for p in P:
        x, y = f(p['x'], p['z'])
        if 0 < x < 100 and 0 < y < 100: pins.append([p['id'], p['name'], x, y])
    add('map:' + i, 'Maps', title, img=webp(f'i/{i}.jpg'), sub=sub, pins=pins, at=f(70, -24))
xs, zs = [p['x'] for p in P], [p['z'] for p in P]
mapcard('whole', 'The whole neighbourhood', 'Every named place built so far. Press a dot to open its card. Your note here can be about anything on the map: what is missing, what is in the wrong spot.', (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2, (max(xs) - min(xs)) / 2 + 150, (max(zs) - min(zs)) / 2 + 150, True)
mapcard('home', 'Around your block', 'Kosciuszko, Throop and DeKalb. Press a dot to open its card.', 70, -30, 250, 170, 'all')
KIND = dict(avenue='shops on an avenue', stationhouse='police station', elstation='elevated station', depot='city depot', mural='mural wall', rowhouses='row houses', eatery='place to eat')
home = lambda p: math.hypot(p['x'] - 70, p['z'] + 24)
for p in sorted(P, key=home):
    maps.draw(f"{out}/i/loc-{p['id']}.jpg", p['x'], p['z'], 190, 110, 760, P, 'all', p['id'])
    m = round(home(p) / 10) * 10
    add('loc:' + p['id'], 'Locations', p['name'], img=webp(f"i/loc-{p['id']}.jpg"), sub='On your block.' if p['kind'] == 'kosc' else f"{KIND.get(p['kind'], p['kind']).capitalize()}, {'next to your block' if m < 90 else f'about {m} m from your block'}.", lines=[{'t': p['blurb']}])
if os.path.exists('docs/story/chapters.json'):
    for c in json.load(open('docs/story/chapters.json')):
        L = [{'t': t} for t in c['text'].split('\n') if t.strip()]
        if c.get('where'): L.append({'w': 'Where', 't': ', '.join(c['where'])})
        if c.get('who'): L.append({'w': 'Who', 't': ', '.join(c['who'])})
        if c.get('question'): L.append({'w': 'Question for you', 't': c['question']})
        add(c['id'], 'Story', c['title'], sub=c['part'] + '. On paper only: not in the game yet.', lines=L, story=True)
th = 'docs/swarm/voice-samples/2026-12-24-theme/clips.json'
if os.path.exists(th):
    for c in json.load(open(th)):
        add('theme:' + c['file'][:-4], 'Title music', c['title'], sub='Our own music, made for the title screen.', lines=[{'t': c['text']}])
POST = dict(horn=("Pedro sleeps on his cousin's couch. His uncle's horn sleeps on the roof.", 'It does not work. Yet.'), crate=('He moves sofas for a living. Then he passes a record shop.', 'The envelope said RENT.'), church=('Lana sells coats under a church, and can price anything.', 'The zip is from 2017. The store is a liar.'), el=('Stavros has a club, and a promise for everybody.', 'Maybe soon is a direction.'), laundromat=('Adele works while the city sleeps. Tuesday is wash day.', 'Nobody leaves before their clothes do.'), pipe=('Akira has a boxing gym, late rent and a plan.', 'Hit me twice. Properly. Then stop.'), corner=('Clem had this corner before the club did.', 'Watch your car: $0. Tell me a joke: $0.'), booth=('Pedro says he wants a residency. He wants one Sunday, on his own street.', 'He will not say so. He owes rent.'))
for n, (t, big) in POST.items():
    im = Image.open(f'{SH}posters/{n}.jpg'); add('poster:' + n, 'Loading screens', big, img=pic(im, (0, 0, *im.size), f'poster-{n}.jpg'), sub='Shown while the game loads. In order they tell the start of the story.', lines=[{'t': t}])
# ---- cards with a 3D model: what the viewer builds for each (scripts/dev/review/viewer/models.ts)
CAST = 'pedro lana adele stavros akira clem kyle margo remy hollis'.split()
for i in items:
    k, _, v = i['id'].partition(':')
    if k == 'car': i['model'] = {'t': 'car', 'v': {'towcar': 'towncar'}.get(v, v)}
    if k == 'person' and v.isdigit():
        i['model'] = {'t': 'cast', 'v': CAST[int(v) - 1]}
    if i['id'] == 'person:street60': i['model'] = {'t': 'street', 'v': 'mix'}; i['sub'] += ' Turn it around to meet eight of them and hear the voice each would get.'
# landmarks: a card gets a model only where the game really builds that place
ROWS = {p['id'] for p in P}
AT = dict(pistachio='pistachio-arms', pretzel='pretzel-pipe', bobbin='bobbin-lofts', honeycomb='honeycomb-residence', dekale='dekale-market,petiski-brasiski', bravado='bravado-market', kush='brake-down-kush',
    sparrowhawk='sparrowhawk-school', tallowmere='tallowmere-tower', garnetwick='garnetwick-corner', mossbell='mossbell-church', ferrous='ferrous-court', lowmoor='lowmoor-library', tolliver='tolliver-school', pennard='pennard-houses', saltmarsh='saltmarsh-green', plumtree='plumtree-row', gantry='gantry-station', copperpot='hollowell-arcade', quickstitch='cobbleford-row', olivebranch='wrenfield-parade', twostep='millstone-arcade')
AT.update({'church-brick': 'wintermere-church', 'towers-lawn': 'fernleigh-houses', 'corner-shops': 'copperline-parade', 'stoop-row': 'hawkridge-row', 'under-el': 'underhill-arcade', 'pistachio-yard': 'pistachio-arms'})
for i in items:
    k, _, v = i['id'].partition(':')
    if k == 'loc' and v in ROWS: i['model'] = {'t': 'place', 'v': v}
    if k == 'place' and v in AT:
        assert all(r in ROWS for r in AT[v].split(',')), v
        i['model'] = {'t': 'place', 'v': AT[v], **({'back': True} if v == 'pistachio-yard' else {})}
    if i['id'] == 'place:trees': i['model'] = {'t': 'prop', 'v': 'trees'}
# ---- new cards and closed questions, from their data files
import cards
batches = []
for batch, id, kind, title, file, crop, text, model in cards.new():
    slug = re.sub(r'[^\w-]+', '-', id)
    if batch not in batches: batches.append(batch)
    k = {'sub': text, 'batch': batches.index(batch), 'day': batch}
    if model:
        t, _, v = model.partition(':')
        if t != 'file' or os.path.exists(f'{out}/open-{v}.glb'): k['model'] = {'t': t, 'v': v}
        else: print('NO MODEL FILE for', id, '(viewer/open-models.mjs makes it)')
    if file.endswith('.mp3'):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', file, '-ac', '1', '-b:a', '64k', f'{out}/a/new-{slug}.mp3'], check=True); k['audio'] = f'a/new-{slug}.mp3'
    else: im = cards.picture(file, crop); k['img'] = pic(im, (0, 0, *im.size), f'new-{slug}.jpg', 1280)
    add(id, kind, title, **k)
closed = {id: (what, how, day) for id, what, how, day in cards.decided() if id != '-'}
for i in items:
    if i['id'] in closed: i['closed'] = True
json.dump([dict(id=i, what=w, how=h, day=d) for i, w, h, d in cards.decided()], open(out + '/decided.json', 'w'), ensure_ascii=False, indent=0)
# the long radio pieces are heard on the radio review page, which holds the same cards under the same ids
for i in items:
    if i['kind'] in ('Skits', 'Ads', 'New writing', 'Stations'): i.pop('audio', None); i['far'] = True
order = ['People', 'Clothes', 'Vehicles', 'Buildings', 'Objects', 'Loading screens', 'Tutorial', 'Locations', 'Maps', 'Story', 'Radio voices', 'Street voices', 'Story voices', 'Stations', 'Skits', 'Ads', 'New writing', 'Title music']
rank = {k: n for n, k in enumerate(dict.fromkeys(order + [i['kind'] for i in items]))}
items.sort(key=lambda i: (i.get('batch', 99), 0 if 'batch' in i else rank[i['kind']], i['kind'] == 'Skits' and not i['sub'].startswith('All of it'))); assert len({i['id'] for i in items}) == len(items)
# new pictures are files of their own, so the first card shows at once; older ones and all sound go in one pack a kind (start and length in items.json)
for f in os.listdir(out):
    if re.match(r'pack-|new-', f): os.remove(f'{out}/{f}')
for i in items:
    slug = i['kind'].lower().replace(' ', '-')
    if 'img' in i and 'batch' in i: f = os.path.basename(i['img']); shutil.copy(f"{out}/{i['img']}", f'{out}/{f}'); i['img'] = [f]
    for k, end in (('audio', 'mp3'), ('img', 'bin')):
        if isinstance(i.get(k), str):
            d = open(f'{out}/{i[k]}', 'rb').read(); f = f'pack-{slug}.{end}'
            with open(f'{out}/{f}', 'ab') as b: i[k] = [f, b.tell(), len(d)]; b.write(d)
# the site refuses a bundle of pictures under a plain name, so picture packs travel as base64 in JSON (offsets are of the decoded bytes)
for f in [f for f in os.listdir(out) if re.fullmatch(r'pack-.*\.bin', f)]:
    json.dump({'b64': base64.b64encode(open(f'{out}/{f}', 'rb').read()).decode()}, open(f'{out}/{f[:-4]}.json', 'w')); os.remove(f'{out}/{f}')
for i in items:
    if 'img' in i and i['img'][0].endswith('.bin'): i['img'][0] = i['img'][0][:-4] + '.json'
open(out + '/items.json', 'w').write('[\n' + ',\n'.join(json.dumps(i, ensure_ascii=False) for i in items) + '\n]\n')
shutil.copy('scripts/dev/review/index.html', out + '/index.html')
subprocess.run(['node', 'scripts/dev/review/viewer/build.mjs', out], check=True)
shutil.rmtree(out + '/a'); shutil.rmtree(out + '/i')
total = sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out) if f != 'cars.json'); print(collections.Counter(i['kind'] for i in items)); print({f: os.path.getsize(f'{out}/{f}') // 1000 for f in sorted(os.listdir(out))})
print('total', total, 'bytes'); assert total < 14_600_000, 'over the 14 MB the page may weigh'
