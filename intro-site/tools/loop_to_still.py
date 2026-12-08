"""반복 영상을 기준 이미지(스크롤 영상 첫 프레임)에서 시작해 같은 이미지로 끝나게 보정합니다.

python3 -I 도구/loop_to_still.py <영상> <기준이미지> <출력.mp4> <s> <tx> <ty> [이음 프레임 수=14]

- s, tx, ty: 영상 픽셀 (u,v) → 3840×2160 기준 좌표 (s*u+tx, s*v+ty)
- 영상이 덮지 못하는 가장자리는 기준 이미지로 채우고 40px 안쪽으로 섞습니다.
- 색: 첫 프레임의 움직이지 않는 영역에서 채널별 a*x+b를 구해 전체 프레임에 적용합니다.
- 처음 N프레임은 기준 이미지 → 영상, 마지막 N프레임은 영상 → 기준 이미지로 섞습니다(smoothstep).
  첫 프레임 = 기준 이미지, 마지막 다음 프레임(반복의 처음) = 기준 이미지라 이음매가 생기지 않습니다.
"""
import subprocess, sys
import numpy as np
from PIL import Image, ImageFilter

src, ref_path, out, s, tx, ty = sys.argv[1:7]
s, tx, ty = float(s), float(tx), float(ty)
N_BLEND = int(sys.argv[7]) if len(sys.argv) > 7 else 14
W, H, FEATHER = 3840, 2160, 40

ref_img = Image.open(ref_path).convert('RGB').resize((W, H), Image.LANCZOS)
R = np.asarray(ref_img).astype(np.float32)

probe = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-count_frames', '-show_entries',
                        'stream=width,height,nb_read_frames,r_frame_rate', '-of', 'csv=p=0', src],
                       capture_output=True, text=True).stdout.strip().split(',')
vw, vh = int(probe[0]), int(probe[1])
fps = probe[2]
n = int(probe[3])

# 영상이 덮는 영역과 가장자리 섞기 가중치
x0, x1 = tx, tx + s * vw
y0, y1 = ty, ty + s * vh
xs = np.arange(W) + 0.5
ys = np.arange(H) + 0.5
wx = np.clip(np.minimum(xs - x0, x1 - xs) / FEATHER, 0, 1)
wy = np.clip(np.minimum(ys - y0, y1 - ys) / FEATHER, 0, 1)
cover = (wy[:, None] * wx[None, :])[..., None]

def warp(fr):
    return np.asarray(fr.transform((W, H), Image.AFFINE, (1 / s, 0, -tx / s, 0, 1 / s, -ty / s), Image.BICUBIC)).astype(np.float32)

dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', fps, '-i', '-',
                        '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
                       stdin=subprocess.PIPE)

gain = None
smooth = lambda t: t * t * (3 - 2 * t)
for i in range(n):
    buf = dec.stdout.read(vw * vh * 3)
    fr = Image.frombuffer('RGB', (vw, vh), buf, 'raw', 'RGB', 0, 1)
    V = warp(fr)
    if gain is None:
        # 움직이지 않는 영역(창밖 나무·사람·가장자리 제외)에서 색 맞춤
        # 밝기 단계별 대응(분위수 맞춤): 어두운 머리카락부터 흰 벽까지 같은 곡선으로 맞춤
        m = np.ones((H, W), bool)
        m[:60], m[-60:], m[:, :120], m[:, -120:] = 0, 0, 0, 0
        m[:1000, :1900] = 0          # 창밖 나무(움직임) 제외
        q = np.linspace(0, 100, 257)
        gain = []
        for c in range(3):
            vq = np.percentile(V[..., c][m], q)
            rq = np.percentile(R[..., c][m], q)
            vq = np.maximum.accumulate(vq + np.arange(257) * 1e-4)
            gain.append((vq, rq))
        print('color lut sample (영상→기준)', [(round(float(np.interp(x, *gain[0])), 1)) for x in (20, 60, 120, 200, 240)], flush=True)
    for c in range(3):
        V[..., c] = np.interp(V[..., c], gain[c][0], gain[c][1])
    V = V * cover + R * (1 - cover)
    # 처음·끝을 기준 이미지로 잇기
    if i < N_BLEND:
        w = smooth(i / N_BLEND)            # i=0 → 0(기준 이미지)
        V = V * w + R * (1 - w)
    elif i >= n - N_BLEND:
        w = smooth((n - i) / N_BLEND)      # i=n → 0, 반복의 처음(기준 이미지)으로 이어짐
        V = V * w + R * (1 - w)
    enc.stdin.write(V.clip(0, 255).round().astype(np.uint8).tobytes())
    if i % 20 == 0:
        print('frame', i, '/', n, flush=True)
enc.stdin.close(); enc.wait(); dec.wait()
print('done', out)
