import sys,soundfile as sf,numpy as np,mix,scripts
SHOW={'mercer':'mercer-morning','flip':'flip-brownstone'}
def rk(it): x,sr=sf.read('kk/'+it['id']+'.wav',dtype='float32'); assert sr==24000; return x
for v in sys.argv[1:]:
    show,ver=v.split('-')
    if ver=='now': p,m=mix.nowitems(SHOW[show],{'mercer':79,'flip':80.5}[show])
    elif ver=='A': p,m=mix.perf(SHOW[show],scripts.MERCER_A if show=='mercer' else scripts.FLIP_A,rk)
    else:
        def rt(it):
            if it['id'][0] in 'bct' and len(it['id'])==3: x,sr=sf.read('raw/'+it['id']+'.wav',dtype='float32'); assert sr==24000; return x
            return rk(it)
        p,m=mix.perf(SHOW[show],getattr(scripts,f'{show.upper()}_{ver}'),rt)
    mix.write(v,p,m)
