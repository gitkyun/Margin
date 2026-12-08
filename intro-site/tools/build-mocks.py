"""
세부 페이지 UI 목업 13개와 첫 페이지 카드 목업 3개를 페이지에 넣는 스크립트.

- 원본: 도구/mocks/<이름>.html (첫 줄 주석에 들어갈 페이지와 무대 클래스)
- 목업 안의 부품은 패딩(마진 디자인 시스템) 실제 마크업을 씁니다. 아래 짧은 표기를 실제 마크업으로 바꿉니다.
    {{i 이름 [크기] [line|fill|thick]}}   Montage 아이콘(앱 icons.tsx 이름표 그대로)
    {{cb on|off}}                          Montage 체크박스
    {{badge 톤 글자 [dot|live]}}           ContentBadge (active·cautionary·positive·neutral·negative)
    {{btn default|outline|ghost 글자 [아이콘]}}  Montage 버튼(기본 크기 40)
    {{gbtn 글자 [brand] [아이콘]}}          유리 버튼(작은 크기)
    {{av 글자 [brand|neutral] [크기]}}      아바타
    {{mascot 상태 크기 [working]}}          연구 도우미 캐릭터(AssistantMascot)
  글자에 빈칸이 있으면 밑줄(_)로 씁니다. 예: {{badge positive 반영}} {{btn default 할_일로_보내기 arrow-right}}
- 페이지의 <div ... data-mock="이름"> 덩어리를 통째로 바꿉니다.
사용: python3 build-mocks.py
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ICONS = json.load(open(os.path.join(HERE, 'padding-icons.json')))

BADGE = {'active': 'css-1l3x3e1', 'cautionary': 'css-ep30lf', 'positive': 'css-1kzuc74', 'neutral': 'css-hnf4su', 'negative': 'css-139sds8'}
BTN = {'default': 'css-zp29gv', 'outline': 'css-6w8uq9', 'ghost': 'css-lgs78r'}
MASCOT = {'idle': '01_idle', 'working': '05_working', 'thinking': '06_thinking', 'idea': '08_idea', 'chatting': '09_chatting', 'writing': '12_writing', 'completed': '13_completed'}
CHECK = ('<span data-role="checkbox-icon-wrapper"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" class="css-0">'
         '<path d="M19.6699 6.58096C20.1776 7.08864 20.1776 7.91175 19.6699 8.41943L10.6699 17.4194C10.1622 17.9271 9.33913 17.9271 8.83144 17.4194L4.33144 12.9194C3.82376 12.4118 3.82376 11.5886 4.33144 11.081C4.83913 10.5733 5.66224 10.5733 6.16992 11.081L9.75068 14.6617L17.8314 6.58096C18.3391 6.07327 19.1622 6.07327 19.6699 6.58096Z" fill="currentColor"></path></svg></span>')

def txt(s):
    return s.replace('_', ' ')

def icon(name, size='20', variant='line'):
    v = ICONS[name]
    svg = v.get(variant) or v['line']
    return svg.replace('width="24" height="24"', f'width="{size}" height="{size}" aria-hidden="true"', 1)

PREFIX = ''  # 페이지 깊이에 맞춘 상대 경로(index.html은 '', service/·lab/은 '../')

def expand(m):
    a = m.group(1).split()
    k = a[0]
    if k == 'i':
        return icon(a[1], a[2] if len(a) > 2 else '20', a[3] if len(a) > 3 else 'line')
    if k == 'cb':
        on = a[1] == 'on'
        return (f'<button type="button" role="checkbox" aria-checked="{str(on).lower()}" data-tight="false" data-component="checkbox" '
                f'class="{"css-d5xx59" if on else "css-1rc6b5s"}">{CHECK}<div data-component="with-interaction" role="presentation" class="css-15pv3kh"></div></button>')
    if k == 'badge':
        tone, label = a[1], txt(a[2])
        extra = a[3] if len(a) > 3 else ''
        dot = '<span class="ds-badge-dot" aria-hidden="true"></span>' if extra in ('dot', 'live') else ''
        live = ' data-live="true"' if extra == 'live' else ''
        return f'<span class="ds-badge {BADGE[tone]}" data-tone="{tone}" data-variant="soft" data-size="sm"{live}>{dot}<span data-role="content-badge-text">{label}</span></span>'
    if k == 'btn':
        var, label = a[1], txt(a[2])
        ic = icon(a[3]) if len(a) > 3 else ''
        tb = ' data-component="text-button" data-color="assistive"' if var == 'ghost' else ''
        return (f'<button type="button"{tb} data-slot="button" data-variant="{var}" data-size="default" class="{BTN[var]}">'
                f'<span>{label}</span>{ic}<div data-component="with-interaction" role="presentation" class="css-n78vlh"></div></button>')
    if k == 'gbtn':
        label = txt(a[1]); rest = a[2:]
        brand = 'brand' in rest
        ic = next((icon(x) for x in rest if x in ICONS), '')
        if brand:
            return f'<button type="button" data-slot="button" data-variant="glass-primary" data-size="sm" class="ds-glass-button" data-tint="brand">{ic}{label}</button>'
        return f'<button type="button" data-slot="button" data-variant="glass" data-size="sm" class="ds-glass-button">{ic}{label}</button>'
    if k == 'av':
        tone = a[2] if len(a) > 2 else 'brand'
        size = a[3] if len(a) > 3 else '24'
        return f'<span class="ds-avatar" data-tone="{tone}" aria-hidden="true" style="--_s: {size}px;">{a[1]}</span>'
    if k == 'mascot':
        st, size = a[1], a[2]
        working = ' is-working' if len(a) > 3 and a[3] == 'working' else ''
        return (f'<span class="margin-mascot{working}" style="--mascot-size: {size}px;" aria-hidden="true">'
                f'<img src="{PREFIX}assets/mascot/{MASCOT[st]}.webp" alt="" width="192" height="192" decoding="async" draggable="false" /></span>')
    raise ValueError('모르는 표기: ' + m.group(0))

def render(src):
    return re.sub(r'\{\{([^}]+)\}\}', expand, src)

def find_block(html, mock):
    m = re.search(r'<div class="[^"]*"[^>]*data-mock="' + re.escape(mock) + r'"[^>]*>', html)
    if not m:
        return None
    depth, i = 0, m.start()
    for t in re.finditer(r'<(/?)div\b[^>]*>', html[i:]):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return i, i + t.end()
    raise ValueError('닫는 태그를 못 찾음: ' + mock)

def main():
    pages = {}
    for fn in sorted(os.listdir(os.path.join(HERE, 'mocks'))):
        if not fn.endswith('.html'):
            continue
        name = fn[:-5]
        src = open(os.path.join(HERE, 'mocks', fn)).read()
        head = re.match(r'<!--\s*page:\s*(\S+)\s+stage:\s*"([^"]*)"\s*-->\s*', src)
        if not head:
            raise ValueError(fn + ': 첫 줄에 <!-- page: 경로 stage: "클래스" --> 가 필요합니다')
        page, cls = head.group(1), head.group(2)
        global PREFIX
        PREFIX = '../' * page.count('/')
        body = render(src[head.end():]).strip()
        block = f'<div class="{cls} dm-stage" data-mock="{name}">\n{body}\n</div>'
        pages.setdefault(page, []).append((name, block))
    for page, blocks in pages.items():
        path = os.path.join(ROOT, page)
        html = open(path).read()
        for name, block in blocks:
            span = find_block(html, name)
            if not span:
                print('자리 없음', page, name); continue
            html = html[:span[0]] + block + html[span[1]:]
        open(path, 'w').write(html)
        print(page, [n for n, _ in blocks])

if __name__ == '__main__':
    main()
