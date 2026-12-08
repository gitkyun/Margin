"""영상 속 휴대폰을 마지막 프레임부터 거꾸로 추적해 scenes.js의 TRACK 표를 만듭니다 (2026-12-08).

    python3 -I 도구/track_phone.py <영상.mp4> <마지막 프레임 휴대폰 상자 x0,y0,x1,y1(영상 원래 해상도)> <시작 프레임> [출력.json]

- 마지막 프레임의 휴대폰(바깥 테두리 상자 안쪽 3px, 배경 제외)을 본으로 삼아, 한 프레임씩 앞으로 가며 크기(0.80~1.03배)와 위치(±14px, 1/4 해상도)를 정규화 상관으로 찾습니다.
- 결과는 1920×1080 기준 [영상 초, 가운데 x, 가운데 y, 바깥 테두리 높이] 목록입니다. 위치는 7프레임, 높이는 로그로 5프레임 이동평균을 하고, 끝 8프레임(멈춘 구간)은 측정값 그대로 둡니다.
- 출력 표는 scenes.js daily 장면의 TRACK에 그대로 붙여 넣습니다.
"""
import json, subprocess, sys
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view
from PIL import Image

V = sys.argv[1]
BOX = [float(v) for v in sys.argv[2].split(",")]
START = int(sys.argv[3])
OUT = sys.argv[4] if len(sys.argv) > 4 else None

probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height,r_frame_rate",
                        "-of", "csv=p=0", V], capture_output=True, text=True, check=True).stdout.strip().split(",")
VW, VH = int(probe[0]), int(probe[1]); num, den = probe[2].split("/"); FPS = float(num) / float(den)
W, H = 960, 540; K = VW / W                     # 1/4(4K 기준) 해상도에서 추적
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", V, "-vf", f"scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"],
                     capture_output=True, check=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
N = len(fr)

x0, y0, x1, y1 = [v / K for v in BOX]
pad = -3   # 테두리 안쪽만 본으로(배경이 흰색→나무로 바뀌어도 크기를 잘못 잡지 않게)
T0 = Image.fromarray(fr[-1][int(y0) - pad:int(y1) + pad, int(x0) - pad:int(x1) + pad].astype(np.uint8))
th0 = (int(y1) + pad) - (int(y0) - pad)   # 본의 높이(안쪽). 결과 높이는 아래에서 바깥 테두리 기준으로 되돌림
OUTER = (y1 - y0) / th0


def search(img, tmpl, cx, cy, r):
    th, tw = tmpl.shape
    xa = int(max(0, cx - tw / 2 - r)); ya = int(max(0, cy - th / 2 - r))
    xb = int(min(W, cx + tw / 2 + r)); yb = int(min(H, cy + th / 2 + r))
    reg = img[ya:yb, xa:xb]
    if reg.shape[0] < th or reg.shape[1] < tw:
        return -1, cx, cy
    t = tmpl - tmpl.mean(); tn = np.sqrt((t * t).sum())
    win = sliding_window_view(reg, (th, tw))[::2, ::2]
    m = win.mean(axis=(2, 3)); sd = np.sqrt(((win - m[..., None, None]) ** 2).sum(axis=(2, 3))) + 1e-6
    c = np.tensordot(win, t, axes=([2, 3], [0, 1])) / (sd * tn)
    j = np.unravel_index(c.argmax(), c.shape)
    return float(c.max()), xa + j[1] * 2 + tw / 2, ya + j[0] * 2 + th / 2


raw_track = {}
cx, cy, h = (x0 + x1) / 2, (y0 + y1) / 2, th0
for n in range(N - 1, START - 1, -1):
    best = None
    for s in np.linspace(0.80, 1.03, 24):   # 빠르게 커지는 구간은 한 프레임에 10% 넘게 바뀜
        hh = h * s; k = hh / th0
        tm = np.asarray(T0.resize((max(8, round(T0.width * k)), max(8, round(T0.height * k))), Image.LANCZOS), np.float32)
        sc, px, py = search(fr[n], tm, cx, cy, 14)
        if best is None or sc > best[0]:
            best = (sc, px, py, hh)
    sc, cx, cy, h = best
    raw_track[n] = (sc, cx * K, cy * K, h * K * OUTER)

ns = sorted(raw_track)
a = np.array([raw_track[n][1:] for n in ns]) * (1920 / VW)


def smooth(v, k):
    p = k // 2; return np.convolve(np.pad(v, p, mode="edge"), np.ones(k) / k, "valid")


cxs, cys, hs = smooth(a[:, 0], 7), smooth(a[:, 1], 5), np.exp(smooth(np.log(a[:, 2]), 5))
cxs[-8:], cys[-8:], hs[-8:] = a[-8:, 0], a[-8:, 1], a[-8:, 2]
rows = [[round(n / FPS, 3), round(float(x), 1), round(float(y), 1), round(float(hh), 1)] for n, x, y, hh in zip(ns, cxs, cys, hs)]
for n in ns[::4]:
    print(n, "상관 %.3f" % raw_track[n][0])
print(json.dumps(rows, separators=(",", ":")))
if OUT:
    json.dump(rows, open(OUT, "w"))
