"""THEME, step 1 (the only step that loads a voice model): say each word once and save it. Run alone: python scripts/theme/voices.py <words dir> <kokoro.onnx> <voices.bin>"""
import sys, os, json, numpy as np, soundfile as sf, onnxruntime as o
from kokoro_onnx import Kokoro
d, model, vb = sys.argv[1:4]; os.makedirs(d, exist_ok=True); so = o.SessionOptions(); so.intra_op_num_threads = 2; so.enable_cpu_mem_arena = False
W = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'words.json'))); k = Kokoro.from_session(o.InferenceSession(model, so, providers=['CPUExecutionProvider']), vb)
for song, w in W.items():
    for name, ph in w['words'].items():
        x, sr = k.create(ph, voice=w['voice'], speed=.85, is_phonemes=True); sf.write(f"{d}/{song}-{name}.wav", np.asarray(x, np.float32), sr, subtype='FLOAT')
    x, sr = k.create(w['line'], voice=w['voice'], speed=.9, lang='en-us'); sf.write(f"{d}/{song}-line.wav", np.asarray(x, np.float32), sr, subtype='FLOAT')
print('ok', len(os.listdir(d)))
