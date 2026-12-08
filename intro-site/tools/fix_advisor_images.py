"""교수 검토 장면 이미지 두 장을 고칩니다(2026-12-09).

1. advisor-screen.png: PDF 미리보기 칸의 영문 더미 문구(RMS / CLASSROOM DEMO ...)를 한국어 원고 첫 쪽으로 바꿈
2. advisor-modal.png: 학생용 '교수님께 보내기' 팝업 대신 교수 쪽 '응답을 보냈어요' 확인 카드를 그림

원본은 media/screens/_원본/ 에 그대로 남깁니다. 실행: python3 도구/fix_advisor_images.py
"""
import shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SCR = ROOT / 'media' / 'screens'
KEEP = SCR / '_원본'
KEEP.mkdir(exist_ok=True)
FD = Path.home() / 'Library' / 'Fonts'


def font(weight, size):
    return ImageFont.truetype(str(FD / f'Pretendard-{weight}.otf'), size)


INK, SUB, MUTE, LINE = (25, 31, 40), (78, 89, 104), (139, 149, 161), (229, 232, 235)
BLUE, GREEN, ORANGE = (0, 102, 255), (0, 166, 94), (238, 128, 0)

# ---------- 1. 검토 화면 PDF 칸 ----------
src = KEEP / 'advisor-screen.png'
if not src.exists():
    shutil.copy2(SCR / 'advisor-screen.png', src)
im = Image.open(src).convert('RGB')
d = ImageDraw.Draw(im)
# PDF 흰 종이 영역 안쪽(더미 글자 자리)만 흰색으로 덮고 한국어 원고를 씀
d.rectangle([700, 1530, 2120, 1800], fill=(255, 255, 255))
x, y = 745, 1568
d.text((x, y), '2.3 선행연구 비교 기준', font=font('Bold', 38), fill=INK)
body = font('Regular', 30)
lines = [
    '기존 연구는 연구 목적, 자료 수집 방식, 분석 관점에 따라 세 갈래로 나눌 수 있다.',
    '본 연구는 이 세 기준으로 선행연구를 다시 정리하고(표 2-1), 각 기준을 고른 이유를',
    '연구 질문과 연결해 밝힌다. 특히 대학원생의 미팅 이후 기록 정리 경험을 다룬 연구는',
]
for i, t in enumerate(lines):
    d.text((x, y + 70 + i * 48), t, font=body, fill=SUB)
im.save(SCR / 'advisor-screen.png', optimize=True)

# ---------- 2. 교수 응답 확인 카드 ----------
src = KEEP / 'advisor-modal.png'
if not src.exists():
    shutil.copy2(SCR / 'advisor-modal.png', src)
W, H = 1120, 1060
card = Image.new('RGBA', (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(card)
d.rounded_rectangle([0, 0, W - 1, H - 1], radius=48, fill=(255, 255, 255, 255), outline=(232, 235, 239, 255), width=2)
# 머리: 초록 확인 아이콘 + 제목
cx, cy = 82, 96
d.ellipse([cx - 30, cy - 30, cx + 30, cy + 30], fill=GREEN)
d.line([(cx - 13, cy + 1), (cx - 3, cy + 11), (cx + 15, cy - 9)], fill=(255, 255, 255), width=7, joint='curve')
d.text((130, 70), '응답을 학생에게 보냈어요', font=font('Bold', 46), fill=INK)
d.text((50, 160), '남긴 응답은 학생의 할 일로 이어지고, 다시 확인할 때 이력이 남아요.', font=font('Regular', 30), fill=SUB)


def badge(x, y, text, color, bg):
    f = font('SemiBold', 26)
    w = d.textlength(text, font=f)
    d.rounded_rectangle([x, y, x + w + 36, y + 48], radius=24, fill=bg)
    d.text((x + 18, y + 9), text, font=f, fill=color)
    return w + 36


rows = [
    ('선행연구 비교표 보완', '추가 수정 필요', ORANGE, (255, 243, 230), '연구 목적에 맞는 비교 기준을 하나 더 보완해 주세요.', '학생 할 일로 전달됨'),
    ('연구 질문 구체화', '수정 내용 확인', GREEN, (229, 248, 239), '연구 대상이 분명해졌어요. 이대로 진행해도 좋아요.', '확인 완료'),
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
# 아래: 안내 + 단추
d.text((50, 868), '이 요청에 담긴 내용만 공개돼요. 학생의 개인 기록은 공유되지 않아요.', font=font('Regular', 27), fill=MUTE)
bx0, by0, bx1, by1 = W - 50 - 250, 940, W - 50, 1018
d.rounded_rectangle([bx0, by0, bx1, by1], radius=24, fill=BLUE)
f = font('SemiBold', 32)
t = '확인'
d.text(((bx0 + bx1) / 2 - d.textlength(t, font=f) / 2, by0 + 20), t, font=f, fill=(255, 255, 255))
ox0 = bx0 - 20 - 300
d.rounded_rectangle([ox0, by0, bx0 - 20, by1], radius=24, fill=(255, 255, 255), outline=LINE, width=2)
t = '다음 요청 보기'
d.text(((ox0 + bx0 - 20) / 2 - d.textlength(t, font=f) / 2, by0 + 20), t, font=f, fill=INK)
card.save(SCR / 'advisor-modal.png', optimize=True)
print('done', (SCR / 'advisor-screen.png').stat().st_size, (SCR / 'advisor-modal.png').stat().st_size)
