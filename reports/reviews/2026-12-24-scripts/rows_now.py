"""Review check: which rows written so far could enter experiments 2 and 3, and how often their tags clash. A snapshot; rows are still being added."""
import json, glob, collections, itertools, os
B = [b for f in glob.glob(os.path.join(os.path.dirname(__file__), '../../../data/tricks/*.json')) for b in json.load(open(f, encoding='utf8')) if b.get('cause')]
tags = lambda b: {str(r.get('tag', r['form'])) for r in b['rules']}
clash = lambda a, b: bool(set(a.get('replaces', {})) & tags(b) or set(b.get('replaces', {})) & tags(a))
n = collections.Counter(); hit = collections.Counter()
for a, b in itertools.combinations(B, 2): k = a['cause'] == b['cause']; n[k] += 1; hit[k] += clash(a, b)
print(len(B), 'blocks with a cause:', dict(collections.Counter(b['cause'] for b in B)))
print(f"tag clashes: same cause {hit[True]} of {n[True]}, different cause {hit[False]} of {n[False]}, with itself {sum(clash(b, b) for b in B)} of {len(B)}")
print('set their own tick rate:', sum('rate' in b for b in B), ' rule sets used in demos:', dict(collections.Counter((b.get('demo') or {}).get('on') for b in B)))
vehicle = ('base-trackmania', 'base-car', 'base-kart', 'base-hover', 'base-plane', 'base-ball', 'base-2d')
ok = [b for b in B if 'rate' not in b and not b.get('body') and (b.get('demo') or {}).get('on') not in vehicle and b.get('exclusive') not in ('base',)]
print('left for experiment 3 (person body, no own tick rate):', len(ok), dict(collections.Counter(b['cause'] for b in ok)))
print('experiment 2 (source code, 2 rivals, control):', sum(b['badge'] == 'source code' and len(b.get('rivals', [])) >= 2 and 'control' in b.get('demo', {}) for b in B))
