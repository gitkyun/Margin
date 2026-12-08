"""추적한 네 모서리에 홈 화면 이미지를 원근 변형으로 합성해 미리 봅니다."""
import json, subprocess, sys
import numpy as np
from PIL import Image

VIDEO, TRACK, SCREEN, OUT = sys.argv[1:5]
tr = {r['f']: r for r in json.load(open(TRACK))}
scr = Image.open(SCREEN).convert('RGB')
sw, sh = scr.size

def coeffs(dst, src):
    # dst(영상 좌표)의 점을 src(화면 이미지 좌표)로 보내는 8계수 (PIL은 출력→입력 방향)
    A, B = [], []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        B += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()

frames = [int(x) for x in sys.argv[5].split(',')]
tiles = []
for f in frames:
    img = subprocess.run(['ffmpeg', '-v', 'error', '-i', VIDEO, '-vf', f'select=eq(n\\,{f})', '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True).stdout
    from io import BytesIO
    fr = Image.open(BytesIO(img)).convert('RGB')
    if f in tr:
        q = tr[f]['q']
        try: c = coeffs(q, [(0, 0), (sw, 0), (sw, sh), (0, sh)])
        except Exception: c = None
    if f in tr and c:
        warped = scr.transform(fr.size, Image.PERSPECTIVE, c, Image.BICUBIC)
        mask = Image.new('L', (sw, sh), 255).transform(fr.size, Image.PERSPECTIVE, c, Image.BILINEAR)
        fr.paste(warped, (0, 0), mask)
    tiles.append(fr.resize((640, 360)))
cols = 4; rows = (len(tiles) + cols - 1) // cols
sheet = Image.new('RGB', (640 * cols, 360 * rows), 'black')
for i, t in enumerate(tiles): sheet.paste(t, ((i % cols) * 640, (i // cols) * 360))
sheet.save(OUT, quality=80)
print('ok')
