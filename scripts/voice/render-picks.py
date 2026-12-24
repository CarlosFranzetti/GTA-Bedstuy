#!/usr/bin/env python3
"""VOICEPICK renderer (Kokoro hosts). usage: python render-picks.py <work-dir> <host> [<host>...]
Reads <work>/jobs.json and <work>/hosts.json (written by `bake-hosts.mjs plan`); writes <work>/raw/<key>.wav; skips clips that exist (resumable).
Recipe per host (bakedHosts.ts): Kokoro style blend, speed (scaled by the prosody speed over the host's cast speed), speech-sound language,
optionally a phoneme rule set (accents) and a pitch lift with formants kept (ffmpeg rubberband). Nothing is sent anywhere; text stays on this machine.
Env: SHARD='i/n' renders every n-th job (run several processes on a shared box); VOICE_MODELS (default <work>/../../voices/models), LEVELS='boards=2,marisol=1' overrides accent levels (used by pick-accent-levels)."""
import sys, os, json, re, time, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
import accent_rules
work = sys.argv[1]; hosts = sys.argv[2:]
H = json.load(open(os.path.join(work, 'hosts.json')))
jobs = [j for j in json.load(open(os.path.join(work, 'jobs.json'))) if j['who'] in hosts]
rawdir = os.environ.get('RAW', os.path.join(work, 'raw')); os.makedirs(rawdir, exist_ok=True)
rp = lambda k: os.path.join(rawdir, re.sub(r'[^a-zA-Z0-9_.-]', '_', k) + '.wav')
todo = [j for j in jobs if not os.path.exists(rp(j['key']))]
if os.environ.get('SHARD'):
    si, sn = map(int, os.environ['SHARD'].split('/')); todo = [j for n, j in enumerate(todo) if n % sn == si]
if os.environ.get('LIMIT'): todo = todo[:int(os.environ['LIMIT'])]
print(f'{len(jobs)} jobs, {len(todo)} to render', flush=True)
models = os.environ.get('VOICE_MODELS', os.path.join(work, '..', '..', 'voices', 'models')) + '/kokoro'
k = Kokoro(models + '/kokoro-v1.0.int8.onnx', models + '/voices-v1.0.bin')
voc = set(k.tokenizer.vocab)
levels = dict(x.split('=') for x in os.environ.get('LEVELS', '').split(',') if x)
def style(h):
    return h['blend'][0][0] if len(h['blend']) == 1 else sum(w * k.get_voice_style(n) for n, w in h['blend'])
styles = {w: style(H[w]) for w in hosts}
def lift(a, sr, st):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', 'pipe:0', '-af', f'rubberband=pitch={2 ** (st / 12):.5f}:formant=preserved:pitchq=quality', '-f', 'f32le', 'pipe:1'],
                       input=a.astype('float32').tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype='float32')
for i, j in enumerate(todo):
    h = H[j['who']]; sp = h['renderSpeed'] * (j['speed'] / j['base']); t0 = time.time()
    if h.get('phon'):
        lvl = int(levels.get(j['who'], h['phon']['level']))
        ph = accent_rules.apply(h['phon']['rule'], k.tokenizer.phonemize(j['text'], 'en-us'), lvl)
        ph = ''.join(c for c in ph if c in voc)
        a, sr = k.create(ph, voice=styles[j['who']], speed=sp, is_phonemes=True)
    else:
        a, sr = k.create(j['text'], voice=styles[j['who']], speed=sp, lang=h.get('lang', 'en-us'))
    if h.get('liftSemitones'): a = lift(a, sr, h['liftSemitones'])
    sf.write(rp(j['key']) + '.part.wav', a, sr); os.replace(rp(j['key']) + '.part.wav', rp(j['key']))
    print(i + 1, len(todo), round((time.time() - t0) / max(0.1, len(a) / sr), 2), 's/s', flush=True)
