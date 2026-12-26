# Kokoro renders for every K item of the lists named on the command line. Today's voices (bakedHosts.ts blends).
import sys,os,json,glob,soundfile as sf,numpy as np
import scripts
from kokoro_onnx import Kokoro
V='/tmp/claude-0/s/790617274491/scratchpad/voices/kok/'
k=Kokoro(V+'kokoro-v1.0.int8.onnx',V+'voices-v1.0.bin')
MIX={'buck':[('am_onyx',1)],'candace':[('af_bella',.4),('af_heart',.4),('af_sarah',.2)],'garrett':[('am_eric',1)],'hakim':[('am_adam',1)]}
for name in sys.argv[1:]:
    for it in getattr(scripts,name):
        if not it.get('text') or 'id' not in it: continue
        out='kk/'+it['id']+'.wav'
        if os.path.exists(out): continue
        sty=sum(k.get_voice_style(v)*w for v,w in MIX[it['who']])
        s,sr=k.create(it['text'],voice=sty,speed=it['speed'],lang='en-us')
        sf.write(out,s,sr); print(it['id'],round(len(s)/sr,2),flush=True)
