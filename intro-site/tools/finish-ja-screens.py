"""일본어 화면 이미지를 마무리합니다(2026-12-12).

capture-app-ja.mjs가 찍은 캡처를 받아 media/screens/ja/ 에 넣습니다.
1. 휴대폰 두 장: 한국어 이미지 맨 위 상태 막대(9:41, 54pt × 3배 = 162px)를 그대로 붙임
2. advisor-screen: PDF 미리보기의 영문 더미 문구를 일본어 원고 첫 쪽으로 덮음(fix_advisor_images.py와 같은 자리)
3. advisor-modal: 교수 쪽 '응답을 보냈어요' 확인 카드를 일본어로 그림
글꼴은 앱과 같은 Pretendard JP(~/Library/Fonts)를 씁니다.
실행: python3 intro-site/tools/finish-ja-screens.py <캡처 폴더>
"""
import shutil
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

CAP = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parent.parent
SCR = ROOT / 'media' / 'screens'
OUT = SCR / 'ja'
OUT.mkdir(exist_ok=True)
FD = Path.home() / 'Library' / 'Fonts'


def font(weight, size):
    return ImageFont.truetype(str(FD / f'PretendardJP-{weight}.otf'), size)


INK, SUB, MUTE, LINE = (25, 31, 40), (78, 89, 104), (139, 149, 161), (229, 232, 235)
BLUE, GREEN, ORANGE = (0, 102, 255), (0, 166, 94), (238, 128, 0)

# ---------- 그대로 옮기는 캡처 ----------
for name in ['desk-home', 'desk-meeting', 'desk-writing', 'desk-send', 'toast-recap', 'review-dash']:
    shutil.copy2(CAP / f'{name}.png', OUT / f'{name}.png')

# 일정 카드: 한국어판처럼 네 모서리를 반지름 60px(화면 20px × 3배)로 둥글게 비웁니다(4배로 그려 줄여 매끈하게).
cal = Image.open(CAP / 'calendar-card.png').convert('RGBA')
big = Image.new('L', (cal.width * 4, cal.height * 4), 0)
ImageDraw.Draw(big).rounded_rectangle([0, 0, big.width - 1, big.height - 1], radius=240, fill=255)
cal.putalpha(big.resize(cal.size, Image.LANCZOS))
cal.save(OUT / 'calendar-card.png', optimize=True)

# ---------- 1. 휴대폰: 상태 막대 + 본문 ----------
for name in ['phone-t1', 'phone-t2']:
    ko = Image.open(SCR / f'{name}.png').convert('RGB')
    body = Image.open(CAP / f'_{name}-body.png').convert('RGB')
    bar = ko.crop((0, 0, ko.width, 162))
    im = Image.new('RGB', ko.size, (255, 255, 255))
    im.paste(bar, (0, 0))
    im.paste(body.crop((0, 0, ko.width, ko.height - 162)), (0, 162))
    im.save(OUT / f'{name}.png', optimize=True)

# ---------- 2. 교수 검토 화면 PDF 칸 ----------
im = Image.open(CAP / 'advisor-screen.png').convert('RGB')
d = ImageDraw.Draw(im)
d.rectangle([700, 1530, 2120, 1800], fill=(255, 255, 255))
x, y = 745, 1568
d.text((x, y), '2.3 先行研究の比較基準', font=font('Bold', 38), fill=INK)
body = font('Regular', 30)
lines = [
    '既存研究は、研究目的、データ収集の方法、分析の視点によって三つに分けられる。',
    '本研究はこの三つの基準で先行研究を整理し直し(表2-1)、各基準を選んだ理由を',
    '研究課題と結びつけて示す。特に、ミーティング後の記録整理を扱った研究は少なく、',
]
for i, t in enumerate(lines):
    d.text((x, y + 70 + i * 48), t, font=body, fill=SUB)
im.save(OUT / 'advisor-screen.png', optimize=True)

# ---------- 3. 교수 응답 확인 카드 ----------
W, H = 1120, 1060
card = Image.new('RGBA', (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(card)
d.rounded_rectangle([0, 0, W - 1, H - 1], radius=48, fill=(255, 255, 255, 255), outline=(232, 235, 239, 255), width=2)
cx, cy = 82, 96
d.ellipse([cx - 30, cy - 30, cx + 30, cy + 30], fill=GREEN)
d.line([(cx - 13, cy + 1), (cx - 3, cy + 11), (cx + 15, cy - 9)], fill=(255, 255, 255), width=7, joint='curve')
d.text((130, 70), '回答を学生に送りました', font=font('Bold', 46), fill=INK)
d.text((50, 160), '回答は学生のタスクにつながり、確認し直すときに履歴が残ります。', font=font('Regular', 30), fill=SUB)


def badge(x, y, text, color, bg):
    f = font('SemiBold', 26)
    w = d.textlength(text, font=f)
    d.rounded_rectangle([x, y, x + w + 36, y + 48], radius=24, fill=bg)
    d.text((x + 18, y + 9), text, font=f, fill=color)
    return w + 36


rows = [
    ('先行研究の比較表を補う', '追加修正が必要', ORANGE, (255, 243, 230), '研究目的に合った比較基準をもう1つ補ってください。', '学生のタスクとして届きました'),
    ('研究課題の具体化', '修正内容を確認', GREEN, (229, 248, 239), '研究対象がはっきりしました。このまま進めて大丈夫です。', '確認済み'),
]
y = 240
for title, b, bc, bbg, comment, state in rows:
    d.rounded_rectangle([50, y, W - 50, y + 270], radius=28, fill=(255, 255, 255), outline=LINE, width=2)
    d.text((90, y + 36), title, font=font('Bold', 34), fill=INK)
    tw = d.textlength(title, font=font('Bold', 34))
    badge(90 + tw + 20, y + 34, b, bc, bbg)
    d.rounded_rectangle([90, y + 104, W - 90, y + 196], radius=18, fill=(244, 246, 248))
    d.text((118, y + 131), comment, font=font('Regular', 29), fill=INK)
    d.text((90, y + 216), '→ ' + state, font=font('Medium', 26), fill=MUTE)
    y += 300
d.text((50, 868), 'この依頼に含まれる内容だけが公開されます。学生の個人記録は共有されません。', font=font('Regular', 27), fill=MUTE)
bx0, by0, bx1, by1 = W - 50 - 250, 940, W - 50, 1018
d.rounded_rectangle([bx0, by0, bx1, by1], radius=24, fill=BLUE)
f = font('SemiBold', 32)
t = '確認'
d.text(((bx0 + bx1) / 2 - d.textlength(t, font=f) / 2, by0 + 20), t, font=f, fill=(255, 255, 255))
t = '次の依頼を見る'
ox0 = bx0 - 20 - int(d.textlength(t, font=f) + 80)
d.rounded_rectangle([ox0, by0, bx0 - 20, by1], radius=24, fill=(255, 255, 255), outline=LINE, width=2)
d.text(((ox0 + bx0 - 20) / 2 - d.textlength(t, font=f) / 2, by0 + 20), t, font=f, fill=INK)
card.save(OUT / 'advisor-modal.png', optimize=True)
print('done', sorted(p.name for p in OUT.glob('*.png')))
