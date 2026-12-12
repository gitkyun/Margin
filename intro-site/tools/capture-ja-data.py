"""캡처용 예시 데이터를 일본어로 바꿉니다(2026-12-12, capture-app-ja.mjs 준비 2단계).

capture-desk-app.patch를 적용한 뒤 apps/home-preview/src/lib/demo.ts 안의 한국어 문자열을
capture-ja-data.json(한국어 → 일본어)대로 바꿉니다. 캡처가 끝나면 git checkout으로 되돌립니다.
실행: python3 intro-site/tools/capture-ja-data.py
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEMO = HERE.parent.parent / 'apps' / 'home-preview' / 'src' / 'lib' / 'demo.ts'
T = json.loads((HERE / 'capture-ja-data.json').read_text(encoding='utf-8'))
s = DEMO.read_text(encoding='utf-8')
for k in sorted(T, key=len, reverse=True):
    for q in '"`':
        s = s.replace(q + k + q, q + T[k] + q)
DEMO.write_text(s, encoding='utf-8')
left = [l.strip() for l in s.splitlines() if re.search('[가-힣]', l) and not l.strip().startswith('//')]
print('남은 한국어 줄', len(left))
for l in left[:10]:
    print(' ', l[:100])
