#!/usr/bin/env python3
"""VOICEBAKE renderer. usage: python render-hosts.py <work-dir> <host> [<host>...]
Reads <work>/jobs.json; writes <work>/raw/<key>.wav one clip at a time; skips clips that exist (resumable: kill and re-run any time).
Buck: Chatterbox built-in voice (no reference recording), exaggeration 0.45, cfg 0.4, seed 11 (as in the sample the owner heard).
Abernathy: Kokoro blend 60 percent bm_fable + 40 percent bm_lewis, speed 0.88, en-gb. Candace: Kokoro af_alloy, speed 1.08, en-us.
Kokoro models: VOICE_MODELS/kokoro (default <work>/../voices/models). Nothing is sent anywhere; text stays on this machine."""
import sys, os, json, re, time
work = sys.argv[1]; hosts = sys.argv[2:]
jobs = [j for j in json.load(open(os.path.join(work, 'jobs.json'))) if j['who'] in hosts]
os.makedirs(os.path.join(work, 'raw'), exist_ok=True)
rp = lambda k: os.path.join(work, 'raw', re.sub(r'[^a-zA-Z0-9_.-]', '_', k) + '.wav')
todo = [j for j in jobs if not os.path.exists(rp(j['key']))]
# Chatterbox is slow on a CPU (tens of seconds of compute per second of speech): do the commercial breaks first (short, heard often, whole lines
# finish soon), then the shows in order. ORDER=plan keeps the plan's order.
if os.environ.get('ORDER', 'ads-first') == 'ads-first':
    todo.sort(key=lambda j: 0 if j['show'].startswith('wbsy-break') else 1)
print(f'{len(jobs)} jobs, {len(todo)} to render', flush=True)
import soundfile as sf
if 'buck' in hosts:
    import torch
    torch.set_num_threads(int(os.environ.get('THREADS', '3')))
    from chatterbox.tts import ChatterboxTTS
    m = ChatterboxTTS.from_pretrained(device='cpu')
    for i, j in enumerate(todo):
        t0 = time.time(); torch.manual_seed(11)
        w = m.generate(j['text'], exaggeration=0.45, cfg_weight=0.4); a = w.squeeze().numpy()
        sf.write(rp(j['key']) + '.part.wav', a, m.sr); os.replace(rp(j['key']) + '.part.wav', rp(j['key']))
        print(i + 1, len(todo), round((time.time() - t0) / (len(a) / m.sr), 1), 's/s', flush=True)
else:
    from kokoro_onnx import Kokoro
    models = os.environ.get('VOICE_MODELS', os.path.join(work, '..', 'voices', 'models')) + '/kokoro'
    k = Kokoro(models + '/kokoro-v1.0.int8.onnx', models + '/voices-v1.0.bin')
    CFG = {'abernathy': (sum(w * k.get_voice_style(n) for n, w in [('bm_fable', .6), ('bm_lewis', .4)]), 0.88, 'en-gb'),
           'candace': ('af_alloy', 1.08, 'en-us')}
    for i, j in enumerate(todo):
        v, sp, lang = CFG[j['who']]
        a, sr = k.create(j['text'], voice=v, speed=sp, lang=lang)
        sf.write(rp(j['key']) + '.part.wav', a, sr); os.replace(rp(j['key']) + '.part.wav', rp(j['key']))
        print(i + 1, len(todo), flush=True)
