"""
패딩(마진 디자인 시스템) 부품 CSS를 소개 페이지용으로 옮기는 스크립트.

입력: 배포된 패딩 사이트(/design-system.html#/frame/*)에서 실제로 쓰인 CSS 규칙을 뽑은 rules.json(라이트)·rules_dark.json(다크)
출력: ../padding.css — 모든 선택자를 .pd 아래로 가둠(소개 페이지 CSS와 섞이지 않게)
  - :root/html/body 규칙 → .pd 자신(변수·글꼴), [data-theme="dark"] → .pd[data-theme="dark"]
  - @layer는 앱의 쌓임 순서(properties→theme→base→components→utilities→margin→층 없음)대로 펼쳐 씀
  - 값은 손대지 않음(Montage 4.2.0 원본 + 마진 토큰)
사용: python3 build-padding-css.py <rules.json> <rules_dark.json> [keep.json]
  keep.json이 있으면 그 목록에 든 규칙 번호만 남김(소개 페이지에서 실제로 쓰는 것만)
"""
import json, re, sys, os

def split_sel(s):
    out, d, cur = [], 0, ''
    for ch in s:
        if ch == '(': d += 1
        if ch == ')': d -= 1
        if ch == ',' and d == 0: out.append(cur); cur = ''
        else: cur += ch
    out.append(cur)
    return [x.strip() for x in out if x.strip()]

def scope(part):
    m = re.match(r'^(:root|html|body)?((?:\[[^\]]+\])*)(.*)$', part, re.S)
    head, attrs, rest = m.group(1), m.group(2), m.group(3)
    if head or (attrs and (not rest or rest[0] in ' >+~')):
        return '.pd' + attrs + rest
    if part == '*':
        return '.pd, .pd *'
    return '.pd ' + part

DROP_ON_ROOT = {'background', 'background-color', 'margin', 'scrollbar-gutter', 'overflow', 'height', 'min-height'}

def clean_root_body(body):
    decls = [d.strip() for d in re.split(r';(?![^(]*\))', body) if d.strip()]
    keep = [d for d in decls if d.split(':', 1)[0].strip() not in DROP_ON_ROOT]
    return '; '.join(keep) + (';' if keep else '')

ORDER = ['properties', 'theme', 'base', 'components', 'utilities', 'margin']

def layer_of(wrap):
    for w in wrap:
        if w.startswith('@layer '):
            n = w[7:].strip()
            return ORDER.index(n) if n in ORDER else len(ORDER) - 1
    return len(ORDER)

def build(rows, keep=None):
    items = []
    for i, r in enumerate(rows):
        if keep is not None and i not in keep and 'kf' not in r:
            continue
        wrap = [w for w in r.get('wrap', []) if not w.startswith('@layer')]
        if 'kf' in r:
            items.append((layer_of(r.get('wrap', [])), i, wrap, r['kf']))
            continue
        parts = split_sel(r['sel'])
        scoped = [scope(p) for p in parts]
        body = r['body']
        if any(re.match(r'^(:root|html|body)\b', p) for p in parts):
            body = clean_root_body(body)
        if not body.strip():
            continue
        txt = ', '.join(scoped) + ' { ' + body + (' ' + r['nested'] if r.get('nested') else '') + ' }'
        items.append((layer_of(r.get('wrap', [])), i, wrap, txt))
    items.sort(key=lambda x: (x[0], x[1]))
    out = []
    for _, _, wrap, txt in items:
        for w in wrap: txt = w + ' { ' + txt + ' }'
        out.append(txt)
    return out

if __name__ == '__main__':
    light = json.load(open(sys.argv[1]))
    dark = json.load(open(sys.argv[2]))
    rows = light + dark
    keep = set(json.load(open(sys.argv[3]))) if len(sys.argv) > 3 else None
    css = build(rows, keep)
    head = ('/* 패딩(마진 디자인 시스템) 부품 CSS — 소개 페이지용 사본. 손으로 고치지 말고 도구/build-padding-css.py로 다시 만드세요.\n'
            ' * 값 출처: Wanted Montage 4.2.0(MIT) + 마진 패딩 토큰·부품(margin-research.pages.dev/design-system.html 공식 화면 시안).\n'
            ' * 모든 선택자는 .pd 안에서만 적용됩니다. */\n'
            '.pd p, .pd small, .pd h1, .pd h2, .pd h3, .pd h4, .pd ol, .pd ul, .pd li, .pd time { font-size: inherit; line-height: inherit; color: inherit; font-weight: inherit; letter-spacing: inherit; }\n')
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'padding.css')
    open(out, 'w').write(head + '\n'.join(css) + '\n')
    json.dump(rows, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'padding-rules.json'), 'w'))
    print('rules', len(css), 'bytes', os.path.getsize(out))
