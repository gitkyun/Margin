"""daily-film.mp4 속 휴대폰 위치를 프레임마다 찾습니다(마지막 프레임에서 거꾸로 추적).
마지막 프레임의 휴대폰을 본(template)으로 삼아, 앞 프레임으로 갈수록 크기·위치를 조금씩 바꿔 가며
정규화 상관(NCC)이 가장 높은 곳을 고릅니다. 결과: 프레임 시간, 상자(1920×1080 기준), 점수."""
import json, subprocess, sys
import numpy as np

VIDEO, OUT = sys.argv[1], sys.argv[2]
SW, SH, FPS = 640, 360, 30
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', VIDEO, '-vf', f'scale={SW}:{SH},format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
frames = np.frombuffer(raw, np.uint8).reshape(-1, SH, SW).astype(np.float32)
n = len(frames)
k = SW / 1920
# 마지막 프레임의 휴대폰(1920 기준 x 768~1155, y 161~963)
box = np.array([768, 161, 387, 802], np.float32) * k
tpl0 = frames[-1][int(box[1]):int(box[1] + box[3]), int(box[0]):int(box[0] + box[2])]

def resize(img, w, h):
    ys = (np.arange(h) + 0.5) * img.shape[0] / h - 0.5
    xs = (np.arange(w) + 0.5) * img.shape[1] / w - 0.5
    y0 = np.clip(np.floor(ys).astype(int), 0, img.shape[0] - 1); y1 = np.clip(y0 + 1, 0, img.shape[0] - 1)
    x0 = np.clip(np.floor(xs).astype(int), 0, img.shape[1] - 1); x1 = np.clip(x0 + 1, 0, img.shape[1] - 1)
    fy = np.clip(ys - y0, 0, 1)[:, None]; fx = np.clip(xs - x0, 0, 1)[None, :]
    a = img[y0][:, x0]; b = img[y0][:, x1]; c = img[y1][:, x0]; d = img[y1][:, x1]
    return a * (1 - fy) * (1 - fx) + b * (1 - fy) * fx + c * fy * (1 - fx) + d * fy * fx

def ncc(win, t):
    th, tw = t.shape
    if win.shape[0] < th or win.shape[1] < tw:
        return -1, 0, 0
    v = np.lib.stride_tricks.sliding_window_view(win, (th, tw))
    tz = t - t.mean(); tn = np.sqrt((tz ** 2).sum()) + 1e-6
    m = v.mean(axis=(2, 3), keepdims=True)
    vz = v - m
    num = np.einsum('ijkl,kl->ij', vz, tz)
    den = np.sqrt((vz ** 2).sum(axis=(2, 3))) * tn + 1e-6
    r = num / den
    i, j = np.unravel_index(np.argmax(r), r.shape)
    return float(r[i, j]), int(i), int(j)

res = [{'f': n - 1, 't': (n - 1) / FPS, 'x': float(box[0] / k), 'y': float(box[1] / k), 'w': float(box[2] / k), 'h': float(box[3] / k), 'score': 1.0}]
cur = box.copy()
for f in range(n - 2, -1, -1):
    best = (-2, None)
    for s in (0.9, 0.94, 0.97, 1.0, 1.02):
        w, h = cur[2] * s, cur[3] * s
        if w < 10:
            continue
        t = resize(tpl0, max(6, int(round(w))), max(12, int(round(h))))
        pad = max(8, int(w * 0.35))
        x0 = int(max(0, cur[0] + (cur[2] - w) / 2 - pad)); y0 = int(max(0, cur[1] + (cur[3] - h) / 2 - pad))
        x1 = int(min(SW, x0 + t.shape[1] + 2 * pad)); y1 = int(min(SH, y0 + t.shape[0] + 2 * pad))
        sc, i, j = ncc(frames[f][y0:y1, x0:x1], t)
        if sc > best[0]:
            best = (sc, np.array([x0 + j, y0 + i, t.shape[1], t.shape[0]], np.float32))
    sc, nb = best
    if nb is None or sc < 0.35:
        break
    cur = nb
    res.append({'f': f, 't': f / FPS, 'x': float(cur[0] / k), 'y': float(cur[1] / k), 'w': float(cur[2] / k), 'h': float(cur[3] / k), 'score': round(sc, 3)})
res.reverse()
json.dump(res, open(OUT, 'w'), indent=1)
print('frames', n, 'tracked', len(res), 'from t=', res[0]['t'], 'min score', min(r['score'] for r in res))
