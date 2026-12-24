import json,sys
for name,p in [a.split('=') for a in sys.argv[1:]]:
    d=json.load(open(p)); med=d['jsMs']['median']; js=[x[1] for x in d['all']]
    over=lambda k: sum(1 for v in js if v>k*med)
    print(f"\n== {name}: frames {d['frames']} m {d['metres']} errors {len(d['errors'])} median {med} ms p99 {d['jsMs']['p99']/med:.1f}x max {d['jsMs']['max']/med:.1f}x | over 30x {over(30)} 20x {over(20)} 10x {over(10)} 5x {over(5)} | sum over 5x {sum(v-5*med for v in js if v>5*med)/med:.0f} med")
    print('   partMax (medians)', {k:round(v/med,1) for k,v in d['partMaxMs'].items()})
    print('   forge', d.get('forge'))
    for w in d['worst'][:14]:
        print('    ', w['frame'], f"{w['jsMs']/med:.1f}x", {k:round(v/med,1) for k,v in w['parts'].items() if v>2*med}, 'gc', w.get('gcShare'), [x for x in w['inclusive'] if not any(t in x for t in('(anon)','obj.<','update:633','step:636','renderOnce','drawFrame','pipeline'))][:7])
