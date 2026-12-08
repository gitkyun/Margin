"""(2026-12-09: 인자 3=fps, 4=흰색 기준 추가) intro-desk 영상 속 아이맥 흰 화면의 네 모서리를 프레임마다 찾습니다.
마지막 프레임(정면)에서 시작해 앞 프레임으로 거슬러 가며, 직전 위치 근처의 '거의 흰색' 덩어리 중 가장 큰 것을 고르고
x+y, x−y 극값으로 네 모서리(왼위·오위·오아래·왼아래)를 구합니다. 결과는 1920×1080 기준 좌표."""
import json, subprocess, sys
import numpy as np
from scipy import ndimage

VIDEO, OUT = sys.argv[1], sys.argv[2]
FPS = float(sys.argv[3]) if len(sys.argv) > 3 else 30
TH = int(sys.argv[4]) if len(sys.argv) > 4 else 232
SW, SH = 960, 540
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', VIDEO, '-vf', f'scale={SW}:{SH}', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], capture_output=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, SH, SW, 3).astype(np.int16)
n = len(F); k = 1920 / SW

def white_mask(img):
    mx = img.max(axis=2); mn = img.min(axis=2)
    return (mn >= TH) & (mx - mn <= 14)

res = [None] * n
box = None  # 직전 덩어리의 경계(x0,y0,x1,y1)
for f in range(n - 1, -1, -1):
    m = white_mask(F[f])
    if box is not None:
        x0, y0, x1, y1 = box; pw = (x1 - x0) * 0.35 + 12; ph = (y1 - y0) * 0.35 + 12
        roi = np.zeros_like(m); roi[max(0, int(y0 - ph)):int(y1 + ph), max(0, int(x0 - pw)):int(x1 + pw)] = True
        m &= roi
    lab, num = ndimage.label(m)
    if num == 0: break
    sizes = ndimage.sum(m, lab, range(1, num + 1))
    i = int(np.argmax(sizes)) + 1
    if sizes[i - 1] < 40: break
    ys, xs = np.nonzero(lab == i)
    s, d = xs + ys, xs - ys
    tl = (xs[s.argmin()], ys[s.argmin()]); br = (xs[s.argmax()], ys[s.argmax()])
    tr = (xs[d.argmax()], ys[d.argmax()]); bl = (xs[d.argmin()], ys[d.argmin()])
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    res[f] = {'f': f, 't': round(f / FPS, 4), 'area': int(sizes[i - 1]),
              'q': [[round(float(p[0]) * k, 1), round(float(p[1]) * k, 1)] for p in (tl, tr, br, bl)]}
got = [r for r in res if r]
json.dump(got, open(OUT, 'w'))
print('frames', n, 'tracked', len(got), 'first', got[0]['f'] if got else None)
