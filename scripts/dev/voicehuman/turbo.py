# resumable Chatterbox Turbo batch: turbo.py jobs.json   (jobs: id, text, ref|null, seed, temp)
import sys,time,glob,json,os,torch,soundfile as sf
torch.set_num_threads(3)
S='/tmp/claude-0/s/790617274491/scratchpad'
V=S+'/voices'
from chatterbox.tts_turbo import ChatterboxTurboTTS
m=ChatterboxTurboTTS.from_local(glob.glob(V+'/hf/hub/models--ResembleAI--chatterbox-turbo/snapshots/*')[0],'cpu')
builtin=m.conds; conds={}
while True:
    jobs=json.load(open(sys.argv[1]))   # re-read so the list can be reordered while it runs
    todo=[j for j in jobs if not os.path.exists(S+'/vh/raw/'+j['id']+'.wav')]
    if not todo: break
    if os.path.exists(S+'/release-lock'): time.sleep(30); continue
    j=todo[0]; r=j.get('ref'); t=time.time()
    if r not in conds:
        if r: m.prepare_conditionals(S+'/vh/'+r+'.wav'); conds[r]=m.conds
        else: conds[r]=builtin
    m.conds=conds[r]
    torch.manual_seed(j.get('seed',11))
    w=m.generate(j['text'],temperature=j.get('temp',0.8)).squeeze().numpy()
    sf.write(S+'/vh/raw/'+j['id']+'.wav',w,m.sr)
    print(j['id'],round(len(w)/m.sr,1),'audio',round(time.time()-t),'compute',flush=True)
print('DONE',flush=True)
