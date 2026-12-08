"""daily 장면(책상 → 휴대폰)을 헤드리스 크롬으로 캡처해 확인합니다 (2026-12-08).

    python3 도구/cap_daily.py <출력 폴더> <가로> <세로> <픽셀 배율> [p값들 쉼표] [영상 프레임 번호들 쉼표]

- 서버(http://localhost:4804)가 켜져 있어야 합니다. 상단바·레일은 숨깁니다.
- p값은 장면 진행도(0~1), 영상 프레임 번호는 20fps 기준이며 scenes.js의 P0·P1로 스크롤 위치를 계산합니다.
- 화면에 그려진 영상 프레임이 맞춰질 때까지 기다린 뒤 찍습니다. 콘솔 오류를 함께 출력합니다.
"""
import os, sys
from playwright.sync_api import sync_playwright

OUT, VW, VH, DPR = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4])
PS = [float(x) for x in sys.argv[5].split(",")] if len(sys.argv) > 5 and sys.argv[5] else []
FR = [int(x) for x in sys.argv[6].split(",")] if len(sys.argv) > 6 and sys.argv[6] else []
P0, P1, FPS = 0.28, 0.92, 20
os.makedirs(OUT, exist_ok=True)
WAIT = """()=>new Promise(res=>{requestAnimationFrame(()=>requestAnimationFrame(()=>{
 const v=document.querySelector('[data-scene="daily"] [data-el="film"] video'); const t0=performance.now();
 const ok=()=>!v.seeking&&(v._target==null||Math.abs(v.currentTime-v._target)<0.03);
 const chk=()=>{ if(ok()||performance.now()-t0>3000){ let d=false; const f=()=>{if(!d){d=true;requestAnimationFrame(()=>setTimeout(res,60))}};
   if(v.requestVideoFrameCallback) v.requestVideoFrameCallback(f); setTimeout(f,300);} else setTimeout(chk,30)}; chk();}))})"""
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome", headless=True)
    pg = b.new_page(viewport={"width": VW, "height": VH}, device_scale_factor=DPR)
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto("http://localhost:4804/", wait_until="load")
    pg.add_style_tag(content="[data-gnb],[data-rail]{visibility:hidden!important}")
    pg.wait_for_function("""()=>{const v=document.querySelector('[data-scene="daily"] [data-el="film"] video');return v&&v.readyState>=2&&v.src.startsWith('blob:')}""", timeout=120000)
    top, ln, dur, w = pg.evaluate("""()=>{const s=document.querySelector('[data-scene="daily"]');const v=s.querySelector('video');
      return [s.getBoundingClientRect().top+scrollY, s.offsetHeight-innerHeight, v.duration, v.videoWidth]}""")
    span = dur - 0.05
    shots = [(f"p{p:.3f}", p) for p in PS] + [(f"f{n:03d}", P0 + (P1 - P0) * min((n + 0.5) / FPS, span) / span) for n in FR]
    for name, p in shots:
        pg.evaluate("y=>scrollTo(0,y)", top + p * ln); pg.evaluate(WAIT)
        pg.screenshot(path=os.path.join(OUT, name + ".png"))
    print(f"영상 폭 {w}, 길이 {dur:.3f}초, 캡처 {len(shots)}장, 오류 {errs}")
    b.close()
