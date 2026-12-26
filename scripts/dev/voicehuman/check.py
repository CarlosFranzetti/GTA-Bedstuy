# check.py name...: whisper base.en on each finished mp3; words of the timeline not heard by the recogniser.
import sys,json,re,glob,subprocess,difflib,numpy as np,torch
torch.set_num_threads(3)
from transformers import pipeline
S=glob.glob('/tmp/claude-0/s/790617274491/scratchpad/voices/hf/hub/models--openai--whisper-base.en/snapshots/*')[0]
asr=pipeline('automatic-speech-recognition',model=S,chunk_length_s=30,stride_length_s=4)
OUT='/home/user/GTA-Bedstuy/.claude/worktrees/agent-adcb5f369f9819808/docs/swarm/voice-samples/2026-12-26-human/'
NUM={'1':'one','2':'two','wbsy':'w b s y'}
def words(t):
    t=re.sub(r'\[[^\]]*\]','',t.lower().replace('-',' '))
    return [w for w in re.sub(r'[^a-z0-9 ]',' ',t).split()]
for name in sys.argv[1:]:
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',OUT+name+'.mp3','-ar','16000','-ac','1','-f','f32le','pipe:1'],capture_output=True,check=True).stdout,np.float32).copy()
    heard=words(asr({'raw':a,'sampling_rate':16000})['text'])
    want=[w for p in sorted(json.load(open(name+'.json')),key=lambda p:p['at']) for w in words(p['text'])]
    sm=difflib.SequenceMatcher(a=want,b=heard,autojunk=False)
    hit=sum(b.size for b in sm.get_matching_blocks())
    miss=[(' '.join(want[i1:i2]),' '.join(heard[j1:j2])) for tag,i1,i2,j1,j2 in sm.get_opcodes() if tag in('delete','replace')]
    print(name,f'{hit}/{len(want)}',json.dumps(miss),flush=True)
