#!/usr/bin/env python3
"""The owner's votes as a file the seats read: python3 scripts/dev/review/votes.py <rows.json>  ->  docs/swarm/REVIEW-VOTES.md
rows.json: the documents of collection "marks" of the review deck (db_query as_file), a list or one JSON object per line.
The radio review page (scripts/dev/radiodeck): python3 scripts/dev/review/votes.py --radio <marks.json> <options.json>  ->  docs/swarm/RADIO-CHOICES.md
Either file may be empty (nothing saved in that collection)."""
import collections, json, sys
def read(path):
    raw = open(path).read().strip()
    try:
        rows = json.loads(raw) if raw else []
        if isinstance(rows, dict): rows = rows.get('documents', rows.get('docs', [rows]))
    except json.JSONDecodeError: rows = [json.loads(l) for l in raw.splitlines() if l.startswith('{')]
    return [r.get('data', r) for r in rows]

def marks(rows, title, how):
    rows = [r for r in rows if r.get('id') and (r.get('vote') or r.get('note'))]
    by = collections.defaultdict(list)
    for r in rows: by[r.get('kind') or 'Other'].append(r)
    o = [title, '', f"{sum(r.get('vote') == 'up' for r in rows)} keep, {sum(r.get('vote') == 'down' for r in rows)} change, {sum(bool(r.get('note')) for r in rows)} notes. His words, unedited. CHANGE comes first in each group.", how]
    for k, rs in by.items():
        o += ['', f'## {k}', '']
        for r in sorted(rs, key=lambda r: (r.get('vote') != 'down', r['id'])):
            o.append(f"- {dict(up='KEEP', down='CHANGE').get(r.get('vote'), 'NOTE')}: {r['title']} (`{r['id']}`)" + (''.join('\n  > ' + l for l in r['note'].splitlines()) if r.get('note') else ''))
    return o, len(rows)

if sys.argv[1] == '--radio':
    o, n = marks(read(sys.argv[2]), "# The owner's radio choices (radio review page)", 'Card ids are shared with the review deck. Read this before you touch a station, show, host or announcer.')
    opts = {r['id']: r for r in read(sys.argv[3]) if r.get('id') and r.get('value') not in ('', None)}
    group = lambda head, pre: [f'', f'## {head}', ''] + [f"- {r['title']}: {r['label']} (`{i}` = {r['value']})" for i, r in sorted(opts.items()) if i.startswith(pre)] if any(i.startswith(pre) for i in opts) else []
    o += group('Keep, change or drop', 'station:') + group('Voices chosen', 'voice:') + group('Topics, more or less', 'topic:')
    rest = [r for i, r in opts.items() if ':' not in i]
    if rest: o += ['', '## Mix and player', ''] + [f"- {r['title']}: {r['label']} (`{r['id']}`)" for r in sorted(rest, key=lambda r: r['id'])]
    open('docs/swarm/RADIO-CHOICES.md', 'w').write('\n'.join(o) + '\n'); print(n, 'votes,', len(opts), 'choices')
else:
    o, n = marks(read(sys.argv[1]), "# The owner's votes (review deck)", 'Read this before you touch a voice, skit, station, person, vehicle or building. Card ids: `scripts/dev/review/build.py`.')
    open('docs/swarm/REVIEW-VOTES.md', 'w').write('\n'.join(o) + '\n'); print(n, 'votes')
