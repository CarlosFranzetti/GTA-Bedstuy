#!/usr/bin/env python3
"""The radio review page: python3 scripts/dev/radiodeck/build.py <deck dir> <out dir> [plan.json]
<deck dir> is the output of scripts/dev/review/build.py; if it is empty or missing it is built (sound is stitched once, there).
Card ids are the deck's own where the deck has the card, so one vote means the same thing on both pages. Never rename one."""
import json, os, re, shutil, subprocess, sys, tempfile
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
deck, out = (os.path.abspath(a) for a in sys.argv[1:3])
tmp = tempfile.mkdtemp(); plan_f = os.path.abspath(sys.argv[3]) if len(sys.argv) > 3 else tmp + '/plan.json'
os.chdir(ROOT)
if not os.path.exists(plan_f): subprocess.run(['node', 'scripts/dev/review/plan.mjs', plan_f], check=True)
if not os.path.exists(deck + '/items.json'): subprocess.run(['python3', 'scripts/dev/review/build.py', plan_f, deck], check=True)
js = f"""import {{build}} from 'vite';import {{resolve}} from 'node:path';
await build({{configFile:false,root:{json.dumps(ROOT)},logLevel:'error',resolve:{{alias:{{'@':resolve({json.dumps(ROOT)},'src')}}}},define:{{'import.meta.env.VITE_HOSTED':'"1"'}},
build:{{ssr:resolve({json.dumps(ROOT)},'scripts/dev/radiodeck/entry.ts'),outDir:{json.dumps(tmp)},emptyOutDir:false,copyPublicDir:false,rollupOptions:{{output:{{entryFileNames:'radio.mjs'}}}}}}}});
await build({{configFile:false,root:{json.dumps(ROOT)},logLevel:'error',resolve:{{alias:{{'@':resolve({json.dumps(ROOT)},'src')}}}},define:{{'import.meta.env.VITE_HOSTED':'"1"'}},
build:{{ssr:resolve({json.dumps(ROOT)},'scripts/dev/radiodeck/sample-entry.ts'),outDir:{json.dumps(tmp)},emptyOutDir:false,copyPublicDir:false,rollupOptions:{{output:{{entryFileNames:'samples.mjs'}}}}}}}});
import {{readFileSync}} from 'node:fs';
const j=(f)=>JSON.parse(readFileSync(resolve({json.dumps(ROOT)},f),'utf8'));
const d=(await import({json.dumps(tmp + '/radio.mjs')})).data();
d.samples=(await (await import({json.dumps(tmp + '/samples.mjs')})).samples({{...j('public/voice/manifest.json').entries,...j('public/voice/manifest-talk.json').entries}},j('public/voice/themes/index.json'))).out;
process.stdout.write(JSON.stringify(d));process.exit(0);"""
open('scripts/dev/radiodeck/.tmp.mjs', 'w').write(js)
try: game = json.loads(subprocess.run(['node', 'scripts/dev/radiodeck/.tmp.mjs'], check=True, capture_output=True, text=True).stdout)
finally: os.remove('scripts/dev/radiodeck/.tmp.mjs')
plan = json.load(open(plan_f)); items = {i['id']: i for i in json.load(open(deck + '/items.json'))}
cast = {c['id']: c for c in plan['cast']}
shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
for p in ('skits', 'ads', 'radio-voices', 'stations', 'new-writing'): shutil.copy(f'{deck}/pack-{p}.mp3', f'{out}/pack-{p}.mp3')
def pack(name, data):
    with open(f'{out}/{name}', 'ab') as b: off = b.tell(); b.write(data)
    return [name, off, len(data)]
def clip(i): return items.get(i, {}).get('audio')

# title music: only the pick
f, o, n = items['theme:title-a']['audio']
with open(f'{deck}/{f}', 'rb') as b: b.seek(o); title = pack('pack-title.mp3', b.read(n))

clean = lambda t: re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]|\*', '', t)).strip()
name = lambda w: cast.get(w, {}).get('name', w)
# ---- shows, adverts, breaks: every one the game has a script for
shows = []
for s in plan['shows']:
    L = s['lines']; rec = sum(1 for l in L if l['keys']); par = [l for l in L if l.get('parodyOf')]
    airs = s['id'] not in game['held'] and rec > 0 and rec >= len(L) * (1 if par else game['recordedMin'])
    kind = 'break' if '-break-' in s['id'] else 'ad' if s['kind'] == 'ad' else 'show'
    cid = 'show:' + s['id']
    shows.append({'id': cid, 'group': kind, 'title': s['title'], 'audio': clip(cid), 'rec': rec, 'n': len(L), 'airs': airs, 'held': s['id'] in game['held'], 'parody': bool(par),
        'who': ', '.join(dict.fromkeys(name(l['who']) for l in L)),
        'lines': [[name(l['who']), clean(l['text']), 1 if l['keys'] else 0, 1 if l.get('parodyOf') else 0] for l in L]})
writing = [{'id': i['id'], 'title': i['title'], 'audio': i['audio'], 'who': i['sub'].split('. Made with')[0], 'fault': 'faulty' in i['sub'],
    'lines': [l['t'] for l in i.get('lines', [])]} for i in items.values() if i['kind'] == 'New writing']

# ---- what was picked on 15 Dec, from the table in the lane's notes
picked = {m[1]: (m[2], m[3] == 'yes') for m in re.finditer(r'^\| (\w+) \| ([\w-]+) \| (yes|no) \|', open('docs/swarm/tasks/VOICEPICK.md').read(), re.M)}
picked.update(candace=('C4', True), buck=('B1', True), abernathy=('A2', True), marisol=('P-l2', True), rico=('P-l2', True))
VS = 'docs/swarm/voice-samples/'
def samp(path, parts=None):
    if parts:
        args = sum((['-i', p] for p in parts), []); dest = tmp + '/j.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *args, '-filter_complex', ''.join(f'[{i}:a]apad=pad_dur=0.5[c{i}];' for i in range(len(parts))) + ''.join(f'[c{i}]' for i in range(len(parts))) + f'concat=n={len(parts)}:v=0:a=1[o]', '-map', '[o]', '-ac', '1', '-b:a', '48k', dest], check=True); path = dest
    return pack('pack-samples.mp3', open(path, 'rb').read())
samples = {}
def opt(host, key, label, audio): samples.setdefault(host, []).append({'key': key, 'label': label, 'audio': audio})
RE = {'candace': {'C1': 'Lighter, brighter American woman', 'C2': 'Bright mix, quicker', 'C3': 'The old voice, raised a little', 'C4': 'Warm and smiling'},
      'buck': {'B1': 'Deepest, blunt', 'B2': 'Low and chesty', 'B3': 'Calmer, flatter and lower (short line only)', 'B4': 'Heavy and slow'},
      'abernathy': {'A1': 'Half American, low', 'A2': 'Mostly American, low', 'A3': 'The old voice, lowered', 'A4': 'Fully American, with more edge'}}
for h, o_ in RE.items():
    d = VS + '2026-11-29-buck-candace/'
    for k, label in o_.items(): opt(h, k, f'Retake {k}: {label}', samp(None, [p for p in (f'{d}{h}-a-{k}.mp3', f'{d}{h}-c-{k}.mp3') if os.path.exists(p)]))
    opt(h, 'old', 'The voice before the retakes', samp(None, [f'{d}{h}-a-now.mp3', f'{d}{h}-c-now.mp3']))
d = VS + '2026-11-29-other-hosts/'; other = json.load(open(d + 'choices.json'))['voices']; group = {}
for v in other:
    group[v['id']] = v.get('group', '')
    for k, label in (('A', 'Sample A: one plain voice'), ('B', 'Sample B: a mixed voice'), ('C', 'Sample C: another make, one timbre')):
        p = f"{d}{v['id']}-{k}.mp3"
        if os.path.exists(p): opt(v['id'], k, label, samp(p))
d = VS + '2026-11-29-accents-2/'
for h, acc, lv in (('boards', 'Russian', 1), ('marisol', 'Puerto Rican', 2), ('lou', 'Brazilian', 1), ('lucho', 'Colombian', 2), ('rico', 'Spanish', 2)):
    for key, fn, label in ((f'P-l{lv}', None, f'{acc} accent, built from sounds'), ('engine', f'{h}-engine-l1.mp3', f'{acc} accent, speaking-model try'),
                           ('engine-strong', f'{h}-engine-strong-l1.mp3', f'{acc} accent, speaking-model try, stronger')):
        if fn is None:
            c = [x for x in sorted(os.listdir(d)) if x.startswith(f'{h}-phonemes-') and x.endswith(f'-L{lv}.mp3')]; fn = c[0]
        if os.path.exists(d + fn): opt(h, key, label, samp(d + fn))
d = VS + '2026-11-29-accents/'
for h, fn, key, label in (('cass', 'french-cass-kokoro-siwis', 'fr', 'French accent try'), ('mo', 'african-american-deep-mo-kokoro-onyx', 'deep1', 'Deep voice 1'),
        ('mo', 'african-american-deep-mo-kokoro-blend', 'deep2', 'Deep voice 2, mixed'), ('hakim', 'middle-eastern-yemeni-hakim-written-adam', 'me1', 'Written into the line'),
        ('hakim', 'middle-eastern-yemeni-hakim-piper-reza-persian', 'me2', 'Iranian-accented reader'), ('tommy', 'canadian-tommy-piper-jmk', 'ca1', 'Canadian reader'),
        ('tommy', 'canadian-tommy-written-fenrir', 'ca2', 'Canadian written into the line')):
    opt(h, key, label, samp(d + fn + '.mp3'))

# ---- hosts: everyone who speaks on the radio
live = {s['live']['stationId']: s for s in game['stations'] if s.get('live') and s['live']['speaks'] != 'own-show'}
djs = {s['dj']['name']: s for s in game['stations'] if s.get('dj')}
dj_ids = {s['dj'] for s in plan['stations'] if s.get('dj')}
talk_who = {l['who'] for s in plan['shows'] for l in s['lines']}
rec_lines = {}
for s in plan['shows']:
    for l in s['lines']:
        a = rec_lines.setdefault(l['who'], [0, 0]); a[0] += 1 if l['keys'] else 0; a[1] += 1
ids = list(dict.fromkeys([c['id'] for c in plan['cast'] if c['id'] in talk_who or c['id'] in dj_ids] + [v['id'] for v in other] + ['mo', 'hakim']))
live_ids = {s['live']['name']: s for s in live.values()}
hosts = []
for h in ids:
    nm = name(h) if h in cast else next((v['name'] for v in other if v['id'] == h), h)
    c = cast.get(h, {}); p = picked.get(h); r = rec_lines.get(h, [0, 0]); cid = 'voice:' + h; text = []
    persona = c.get('persona') or next((v['character'] for v in other if v['id'] == h), '')
    if h in dj_ids:
        g = 'dj'; st = next(s for s in plan['stations'] if s.get('dj') == h); sid = 'station:' + st['id']
        status = f"Announcer on {st['name']}. Recorded lines exist for this voice."; now = clip(cid) or clip(sid); now_key = 'A'
    elif nm in live_ids:
        g = 'live'; s = live_ids[nm]; status = f"Host on {s['name']}. Not recorded yet: in the game this host speaks with the browser's own voice."
        now = None; now_key = None; text = list(s['live']['idents'][:3]) + list(s['live']['links'][:2])
    elif h == 'mo': g = 'off'; status = 'His station left the dial. Not heard today.'; now = None; now_key = None
    elif r[1]:
        g = 'talk'; now = clip(cid)
        status = f"WBSY Talk. {r[0]} of {r[1]} script lines recorded." + ('' if r[0] == r[1] else ' Lines without a recording are not heard in the hosted game.' if r[0] else ' Not heard in the hosted game yet.')
        now_key = (p[0] if p and p[1] else None)
    else: g = 'off'; status = 'Belongs to a second talk show that is off until it is recorded. Not heard today.'; now = clip(cid); now_key = None
    if now_key and now_key.startswith('P-'): now_key = 'P-l' + now_key[-1]
    note = ''
    if p and not p[1]: note = 'On 15 December the pick for this voice was ' + ({'P-pt1': 'the built Brazilian accent', 'P-es2': 'the built Colombian accent'}.get(p[0], 'sample ' + p[0])) + '. It is not recorded.'
    hosts.append({'id': cid, 'host': h, 'name': nm, 'group': g, 'persona': persona, 'status': status, 'note': note, 'now': now, 'nowKey': now_key, 'text': text, 'opts': samples.get(h, [])})

# ---- stations
stations = []
for s in game['stations']:
    p = s.pop('dj', None); l = s.pop('live', None); dj = next((x.get('dj') for x in plan['stations'] if x['id'] == s['id']), None)
    ann = None
    if p: ann = {'host': dj, 'name': p['name'], 'about': ' '.join(p['personality']), 'clip': clip('station:' + s['id']), 'said': items.get('station:' + s['id'], {}).get('lines', [])}
    elif l and l['speaks'] != 'own-show': ann = {'host': next((h['host'] for h in hosts if h['name'] == l['name']), None), 'name': l['name'], 'about': ' '.join(l['personality']), 'clip': None, 'said': []}
    if ann: ann['said'] = [x['t'] for x in ann['said']]
    s['id2'] = 'station:' + s['id']; s['ann'] = ann; stations.append(s)

# ---- TALKTHEMES: the new music and effects, and one whole-show sample per theme (mixed from the game's own schedule)
import numpy as np
TH = 'public/voice/themes/'; index = json.load(open(TH + 'index.json')); SR = 24000
dec_cache = {}
def dec(path, off=None, ln=None):
    k = (path, off)
    if k not in dec_cache:
        raw = open(path, 'rb').read(); raw = raw if off is None else raw[off:off + ln]
        dec_cache[k] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], input=raw, capture_output=True, check=True).stdout, np.float32)
    return dec_cache[k]
def mix(sample):
    y = np.zeros(int(sample['end'] * SR) + SR)
    for e in sample['events']:
        x = dec('public/voice/' + e['file'], e['off'], e['len']).astype(float) if e['kind'] == 'clip' else dec(TH + e['name'] + '.mp3').astype(float)
        if e['rate'] != 1: x = np.interp(np.arange(int(len(x) / e['rate'])) * e['rate'], np.arange(len(x)), x)
        i = int(e['at'] * SR); x = x[:len(y) - i]
        if e['gain']:
            t = e['at'] + np.arange(len(x)) / SR; ts = [p[2] for p in e['gain']]; vs = [p[1] for p in e['gain']]; x = x * np.interp(t, ts, vs)
        y[i:i + len(x)] += x
    peak = np.abs(y).max()
    if peak > .89: y *= .89 / peak
    f = tmp + '/s.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '40k', f], input=y.astype(np.float32).tobytes(), check=True)
    return pack('pack-show-samples.mp3', open(f, 'rb').read())
def one(n): return pack('pack-themes.mp3', open(f'{TH}{n}.mp3', 'rb').read())
smp = {s['theme']: s for s in game.pop('samples')}
music = []
for name_, i in ((k[6:], v) for k, v in index.items() if k.startswith('theme-')):
    s = smp.get(name_)
    music.append({'id': 'theme:show-' + name_, 'key': name_, 'line': i['line'], 'tune': i['key'] + ', ' + str(i['bpm']) + ' beats a minute', 'show': s['title'] if s else None,
        'sample': mix(s) if s else None, 'min': round(s['end'] / 60, 1) if s else 0, 'fx': sum(1 for e in s['events'] if e['kind'] == 'sound' and e['name'].startswith('fx-')) if s else 0,
        'theme': one('theme-' + name_), 'outro': one('outro-' + name_), 'motif': one('motif-' + name_)})
FXN = {'rimshot': 'Rimshot', 'scratch': 'Record scratch', 'trombone': 'Sad trombone', 'siren': 'Siren passing the studio', 'subway': 'Subway under the building', 'buzzer': 'Buzzer', 'gavel': 'Gavel', 'airhorn': 'Air horn', 'gong': 'Gong',
    'laugh': 'Crowd laugh', 'chuckle': 'Small laugh', 'groan': 'Crowd groan', 'applause': 'Small applause', 'door': 'Door', 'click': 'Phone line click', 'hangup': 'Caller hangs up', 'paper': 'Paper', 'sip': 'Coffee sip', 'dog': 'Dog', 'register': 'Cash register'}
effects = [{'id': 'fx:' + k, 'name': n, 'audio': one('fx-' + k)} for k, n in FXN.items()]
STN = {'jingle': 'Jingle (food and drink)', 'bargain': 'Bargain bin (cars, lottery, gadgets)', 'corporate': 'Corporate (banks, lawyers)', 'local': 'Neighbourhood (gym, school, records)'}
stings = [{'id': 'sting:' + k, 'name': n, 'audio': one('sting-' + k)} for k, n in STN.items()]
data = {'music': music, 'effects': effects, 'stings': stings, 'stations': stations, 'shows': shows, 'writing': writing, 'hosts': hosts, 'title': {'id': 'theme:title-a', 'title': items['theme:title-a']['title'], 'audio': title, 'text': items['theme:title-a']['lines'][0]['t']}}
s = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace(' — ', ', ').replace('—', ', ').replace('–', '-')
open(out + '/data.json', 'w').write(s.replace('},{', '},\n{'))
shutil.copy('scripts/dev/radiodeck/index.html', out + '/index.html')
files = {f: os.path.getsize(f'{out}/{f}') for f in sorted(os.listdir(out))}
print(len(music), 'themes', len(effects), 'effects', sum(1 for m in music if m['sample']), 'show samples', len(stations), 'stations', len(shows), 'shows', len(writing), 'writing', len(hosts), 'hosts', sum(len(h['opts']) for h in hosts), 'samples')
for f, n in files.items(): print(f'{n:>10}  {f}')
print(f'{sum(files.values()):>10}  total, {len(files)} files')
