#!/usr/bin/env python3
"""The owner's votes as a file the seats read: python3 scripts/dev/review/votes.py <rows.json>  ->  docs/swarm/REVIEW-VOTES.md
rows.json: the documents of collection "marks" of the review deck (db_query as_file), a list or one JSON object per line."""
import collections, json, sys
raw = open(sys.argv[1]).read().strip()
try: rows = json.loads(raw); rows = rows.get('documents', rows.get('docs', rows)) if isinstance(rows, dict) else rows
except json.JSONDecodeError: rows = [json.loads(l) for l in raw.splitlines() if l.startswith('{')]
rows = [r.get('data', r) for r in rows]; rows = [r for r in rows if r.get('id') and (r.get('vote') or r.get('note'))]
by = collections.defaultdict(list)
for r in rows: by[r.get('kind') or 'Other'].append(r)
o = ['# The owner\'s votes (review deck)', '', f"{sum(r.get('vote') == 'up' for r in rows)} keep, {sum(r.get('vote') == 'down' for r in rows)} change, {sum(bool(r.get('note')) for r in rows)} notes. His words, unedited. CHANGE comes first in each group.",
     'Read this before you touch a voice, skit, station, person, vehicle or building. Card ids: `scripts/dev/review/build.py`.']
for k, rs in by.items():
    o += ['', f'## {k}', '']
    for r in sorted(rs, key=lambda r: (r.get('vote') != 'down', r['id'])):
        o.append(f"- {dict(up='KEEP', down='CHANGE').get(r.get('vote'), 'NOTE')}: {r['title']} (`{r['id']}`)" + (''.join('\n  > ' + l for l in r['note'].splitlines()) if r.get('note') else ''))
open('docs/swarm/REVIEW-VOTES.md', 'w').write('\n'.join(o) + '\n'); print(len(rows), 'votes')
