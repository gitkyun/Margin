#!/usr/bin/env python3
"""체크리스트 표시 도구: mark.py <checklist.md> <spec.txt>
spec 줄 형식: `<ID 또는 ID-범위> <x|!|?|~|-> [메모]`  예) `PB-024..PB-028 x`, `PB-213 ! PUB-05`
"""
import re, sys
path, spec = sys.argv[1], sys.argv[2]
lines = open(path, encoding='utf-8').read().split('\n')
idx = {}
for i, l in enumerate(lines):
    m = re.match(r'- \[.\] ([A-Z]{2}-\d{3})', l)
    if m: idx[m.group(1)] = i
def ids(tok):
    if '..' in tok:
        a, b = tok.split('..'); p = a[:3]
        return [f"{p}{n:03d}" for n in range(int(a[3:]), int(b[3:]) + 1)]
    return tok.split(',')
n = 0
for raw in open(spec, encoding='utf-8'):
    raw = raw.strip()
    if not raw or raw.startswith('#'): continue
    tok, mark, *note = raw.split(' ', 2)
    for i in ids(tok):
        if i not in idx: print('없는 ID', i); continue
        l = lines[idx[i]]
        l = re.sub(r'^- \[.\]', f'- [{mark}]', l)
        l = re.sub(r' ⟦.*⟧$', '', l)
        if note: l += f' ⟦{note[0]}⟧'
        lines[idx[i]] = l; n += 1
open(path, 'w', encoding='utf-8').write('\n'.join(lines))
print(n, '줄 표시')
