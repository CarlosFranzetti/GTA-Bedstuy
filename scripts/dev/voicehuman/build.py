import os,sys,soundfile as sf,numpy as np,mix,scripts
SHOW={'mercer':'mercer-morning','flip':'flip-brownstone'}
def rk(it): x,sr=sf.read('kk/'+it['id']+'.wav',dtype='float32'); assert sr==24000; return x
for v in sys.argv[1:]:
    show,ver=v.split('-')
    if ver=='now': p,m=mix.nowitems(SHOW[show],{'mercer':79,'flip':80.5}[show])
    elif ver=='A': p,m=mix.perf(SHOW[show],scripts.MERCER_A if show=='mercer' else scripts.FLIP_A,rk)
    else:
        def rt(it):
            if it['id'][0] in 'bcp' and len(it['id'])==3: x,sr=sf.read('raw/'+it['id']+'.wav',dtype='float32'); assert sr==24000; return x
            return rk(it)
        items=[]
        for it in getattr(scripts,f'{show.upper()}_{ver}'):
            i=it.get('id','')
            if len(i)==3 and i[0]=='p' and not os.path.exists('raw/'+i+'.wav'): print('MISSING take',i,'in',v); continue
            if len(i)==3 and i[0] in 'bc' and not os.path.exists('raw/'+i+'.wav'):
                print('MISSING take',i,'in',v)
                if ver=='C':   # fall back on today's voice for that stretch
                    fb={'b09':['a20','a21','a22','a23'],'b11':['a24','a25','a26','a27']}.get(i,[])
                    items+=[dict(x) for x in scripts.MERCER_A if x.get('id') in fb]
                continue
            items.append(it)
        p,m=mix.perf(SHOW[show],items,rt)
    mix.write(v,p,m)
