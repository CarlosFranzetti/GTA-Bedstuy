import json,sys
def load(p): return json.load(open(p))
runs=[('PICFIX before (no wait)','docs/swarm/tasks/picfix/stream-before.json'),('PICFIX after (waited on title)','docs/swarm/tasks/picfix/stream-after.json')]+[(a.split('=')[0],a.split('=')[1]) for a in sys.argv[1:]]
for name,p in runs:
    d=load(p); med=d['jsMs']['median']; js=[x[1] for x in d['all']] if 'all' in d else [w['jsMs'] for w in d['worst']]
    over=lambda k: sum(1 for v in js if v>k*med)
    print(f"\n== {name}: frames {d['frames']} metres {d['metres']} errors {len(d['errors'])} median {med} ms  p95 {d['jsMs']['p95']} ({d['jsMs']['p95']/med:.1f}x) p99 {d['jsMs']['p99']} ({d['jsMs']['p99']/med:.1f}x) max {d['jsMs']['max']} ({d['jsMs']['max']/med:.0f}x)")
    print(f"   frames over 50x {over(50)}  30x {over(30)}  10x {over(10)}  5x {over(5)}   sum over 5x: {sum(v-5*med for v in js if v>5*med)/med:.0f} medians")
    print('   partMax', {k:(v, round(v/med,1)) for k,v in d['partMaxMs'].items()})
    print('   partMedian', d['partMedianMs'])
    print('   forge', d.get('forge'), 'carWarm', d.get('carWarm'))
    print('   newPeople frames', sum(1 for w in d['worst'] if any('buildMhPedModel' in x for x in w['inclusive'])))
    for w in d['worst'][:10]:
        print('    ', w['frame'], w['jsMs'], f"{w['jsMs']/med:.0f}x", w['parts'], [x for x in w['inclusive'][3:14]][:9])
