/*
 * 마진 소개 페이지 장면 연출
 * 각 장면(section[data-scene])은 화면에 고정된 stage를 갖고,
 * 스크롤 진행도 p(0~1)에 따라 아래 SCENES 함수가 요소를 움직입니다.
 * 타이밍을 바꾸려면 seg(p, 시작, 끝)의 숫자를 고치면 됩니다.
 */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const eo = t => 1 - Math.pow(1 - t, 3);
  const eio = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BLUR = reduce ? 0 : 1;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  let W = innerWidth, H = innerHeight, mobile = W < 768, GNB = 64;
  // 다음 프레임에 장면을 다시 계산해야 하는지(영상이 새 프레임을 그렸거나 크기가 바뀜). 가만히 있을 때는 계산을 건너뜁니다.
  let frameDirty = true;
  // 장면별 크기 재기 함수. 휴대폰 주소창이 접히고 펴질 때(폭은 그대로)는 부르지 않습니다.
  const resizers = [];
  const onResize = fn => resizers.push(fn);

  /* ---------------- 미디어 불러오기 ---------------- */
  const VIDEO_EXT = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;
  const coarseTouch = matchMedia('(pointer: coarse)').matches;
  let deferredIdle = null;
  function markVideoReady(v) {
    const ok = () => { if (v.readyState >= 2) { v.classList.add('ready'); frameDirty = true; } };
    ['loadeddata', 'canplay', 'playing', 'seeked'].forEach(ev => v.addEventListener(ev, ok));
    ok();
  }
  function loadMedia() {
    const M = window.MARGIN_MEDIA || {};
    $$('.slot[data-media]').forEach(slot => {
      const id = slot.dataset.media;
      const m = M[id] || {};
      // small이 있으면 화면이 작을 때(긴 변 × 픽셀 배율 < 3000) 그것을 씁니다. 4K 스크롤 재생은 작은 기기에 무겁습니다.
      const big = Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1) >= 3000;
      const src = ((m.small && !big ? m.small : m.src) || '').trim();
      if (!src) {
        const label = document.createElement('span');
        label.className = 'slot-label';
        label.innerHTML = `<b>${id}</b><span>${m.hint || ''}</span>`;
        slot.appendChild(label);
        return;
      }
      slot.classList.add('has-media');
      if (m.fit === 'contain') slot.dataset.contain = '';
      if (VIDEO_EXT.test(src)) {
        const url = (window.MARGIN_VIDEO_BASE || '') + src; // 배포에서는 R2 주소(media.js), 로컬에서는 media/ 폴더
        const v = document.createElement('video');
        v.muted = true; v.playsInline = true; v.preload = 'auto';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        v.setAttribute('aria-hidden', 'true');
        if (m.poster) v.poster = m.poster;
        markVideoReady(v);
        if (m.scrub) {
          slot.dataset.scrub = '1';
          // 스크롤 재생은 임의 위치로 자주 이동하므로 로컬 Blob으로 받아 둡니다.
          // 한꺼번에 받으면 첫 장면 영상이 늦어지므로 페이지 순서대로 하나씩 받습니다.
          blobQueue.push({ id, v, url, slot, started: false, blobDone: false });
        } else {
          v.loop = true; v.autoplay = !reduce; autoVideos.push(v);
          // 모바일 터치 기기에서는 첫 화면 대기 영상(6MB)이 스크롤 영상(14MB)의 5G 대역폭을 뺏지 않게 뒤로 미룹니다(바닥 포스터가 바로 보임).
          if (id === 'introIdle' && coarseTouch && W < 768) deferredIdle = { v, url };
          else v.src = url;
        }
        slot.appendChild(v);
      } else {
        const img = document.createElement('img');
        img.src = src; img.alt = (window.MT || (s => s))(m.alt || ''); img.decoding = 'async';
        slot.appendChild(img);
      }
    });
    pumpBlobs();
    // 아직 차례가 오지 않은(!j.started) 뒤쪽 영상 장면에 3화면 안으로 다가가면 먼저 스트리밍으로 붙여 둡니다.
    // 이미 1순위로 Blob을 받고 있는 장면(j.started, 예: 첫 화면 introFilm)은 중복 다운로드를 막기 위해 스트리밍을 겹쳐 열지 않고
    // Blob 완료 즉시 로컬 메모리로 연결합니다(iOS Safari 5G 대역폭 분산·탐색 끊김 방지).
    if ('IntersectionObserver' in window) {
      const near = new IntersectionObserver(es => es.forEach(en => {
        if (!en.isIntersecting) return;
        near.unobserve(en.target);
        const j = blobQueue.find(q => q.slot === en.target);
        if (j && !j.started && !j.v.getAttribute('src')) { j.v.src = j.url; j.v.load(); }
      }), { rootMargin: '300% 0px' });
      blobQueue.forEach(j => near.observe(j.slot));
    }
    // iOS Safari는 터치 제스처 전까지 스크럽용 <video> 디코딩을 미루는 경우가 있어 첫 터치에 무음 1회 프라이밍합니다.
    if (coarseTouch) {
      const primeTouch = () => {
        let pending = false;
        blobQueue.forEach(j => {
          if (j.v._primed) return;
          if (!j.v.getAttribute('src') || j.v.readyState < 1) { pending = true; return; }
          j.v._primed = true;
          const p = j.v.play();
          if (p && p.then) p.then(() => { j.v.pause(); frameDirty = true; }).catch(() => { j.v._primed = false; });
          else j.v.pause();
        });
        if (!pending) removeEventListener('touchstart', primeTouch);
      };
      addEventListener('touchstart', primeTouch, { passive: true });
    }
  }
  const autoVideos = [];
  const blobQueue = [];
  let blobBusy = false;
  function pumpBlobs() {
    if (blobBusy) return;
    const job = blobQueue.find(j => !j.started);
    if (!job) return;
    blobBusy = true; job.started = true;
    fetch(job.url).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(b => {
        job.blobDone = true;
        const blobUrl = URL.createObjectURL(b);
        const want = job.v._target != null ? job.v._target : job.v.currentTime;
        job.v.src = blobUrl;
        job.v.load();
        if (want > 0.01) {
          job.v.addEventListener('loadedmetadata', () => {
            try { job.v.currentTime = Math.min(want, Math.max(0, job.v.duration - 0.05)); } catch (_) {}
            frameDirty = true;
          }, { once: true });
        }
        if (job.id === 'introFilm' && deferredIdle && !deferredIdle.v.getAttribute('src')) {
          deferredIdle.v.src = deferredIdle.url;
          if (!reduce && scrollY < 10) deferredIdle.v.play().catch(() => {});
        }
      })
      .catch(() => {
        if (!job.v.getAttribute('src')) { job.v.src = job.url; job.v.load(); }
        if (job.id === 'introFilm' && deferredIdle && !deferredIdle.v.getAttribute('src')) deferredIdle.v.src = deferredIdle.url;
      })
      .finally(() => { blobBusy = false; pumpBlobs(); });
  }

  // 스크롤에 맞춰 영상 위치를 옮깁니다.
  function scrub(slot, t) {
    const v = slot && (slot._v || (slot._v = slot.querySelector('video')));
    if (!v || !v.duration || isNaN(v.duration)) return;
    if (!v._hooked) {
      v._hooked = true;
      // 실제로 화면에 그려진 프레임 시간을 기록합니다(Safari 15.4+, Chrome). 스크롤 위치와 화면이 어긋나는지 판단하는 데 씁니다.
      if (v.requestVideoFrameCallback) {
        // 아직 한 프레임도 그리지 않았음(-1): 아래 다시 이동 검사가 첫 프레임을 그리게 합니다.
        v._shownT = -1;
        const cb = (now, md) => { v._shownT = md.mediaTime; frameDirty = true; v.requestVideoFrameCallback(cb); };
        v.requestVideoFrameCallback(cb);
      }
      // 이동이 끝나면 그사이 바뀐 목표로 한 번에 이동합니다.
      // (이동 중에 다시 이동시키면 디코더가 매번 처음부터 다시 풀어 스크롤하는 동안 화면이 멈춰 보였음)
      // 비교 기준은 마지막으로 보낸 값(_sent)입니다. currentTime은 브라우저가 프레임 단위로 맞춰 다를 수 있어 무한 반복될 수 있었음
      v.addEventListener('seeked', () => {
        frameDirty = true;
        if (v._target != null && Math.abs(v._target - v._sent) > 1 / 40) seekTo(v, v._target);
      });
      // 영상 주소가 바뀌면(스트리밍 → 받아 둔 파일) 보낸 값과 그린 프레임을 다시 셈
      v.addEventListener('emptied', () => { v._sent = null; if (v._shownT != null) v._shownT = -1; });
    }
    const target = clamp(t) * (v.duration - 0.05);
    v._target = target;
    if (v.seeking) return;
    const sent = v._sent == null ? v.currentTime : v._sent;
    if (Math.abs(sent - target) > 1 / 40) { seekTo(v, target); return; }
    // 위치 값은 맞는데 그려진 프레임이 옛것이면(숨겼다 다시 보일 때, 첫 프레임 전 등) 0.3초에 한 번 다시 이동시켜 새로 그리게 합니다.
    const shown = v._shownT == null ? v.currentTime : v._shownT, now = performance.now();
    if (Math.abs(shown - target) > 0.15) {
      if (now - (v._kick || 0) > 300) { v._kick = now; seekTo(v, target + 0.001); }
      // 스크롤이 멈춰 장면 계산이 쉬는 동안에도 0.3초 뒤 한 번 더 확인하게 합니다(멈춘 화면 방지)
      else if (!v._kt) v._kt = setTimeout(() => { v._kt = 0; frameDirty = true; }, 320);
    }
  }
  const seekTo = (v, t) => { v._sent = t; v.currentTime = t; };
  // 영상이 실제로 보여 주는 시간(그려진 프레임 기준)
  const shownTime = v => (v ? Math.max(0, v._shownT == null ? v.currentTime : v._shownT) : 0);

  /* ---------------- 단어 나누기 · 흐림 등장 ---------------- */
  function splitWords(el) {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const parts = (window.MARGIN_WORDS || (t => t.split(/(\s+)/).filter(Boolean)))(n.textContent); // 일본어는 띄어쓰기 대신 낱말로(lang.js)
          const frag = document.createDocumentFragment();
          parts.forEach(part => {
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.textContent = part; s.style.setProperty('--wi', i++);
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    el._w = $$('.w', el);
  }
  // t: 0(안 보임) → 1(모두 보임). 단어가 앞에서부터 차례로 선명해집니다.
  function blurIn(el, t, spread = 0.55) {
    const ws = el._w; if (!ws) return;
    const n = ws.length, d = 1 - spread;
    ws.forEach((w, i) => {
      const k = eo(clamp((t - (n > 1 ? (i / (n - 1)) * spread : 0)) / d));
      w.style.opacity = k;
      w.style.filter = BLUR && k < 1 ? `blur(${(1 - k) * 12}px)` : 'none';
      w.style.transform = k < 1 ? `translateY(${(1 - k) * 10}px)` : 'none';
    });
  }
  // 덩어리 하나를 흐림과 함께 보이거나 숨깁니다.
  function fade(el, k, dy = 0, blur = 10) {
    if (!el) return;
    el.style.opacity = k;
    el.style.filter = BLUR && k < 1 && blur ? `blur(${(1 - k) * blur}px)` : 'none';
    if (dy) el.style.translate = `0 ${(1 - k) * dy}px`;
    // 완전히 사라진 요소는 누르기·초점 이동 대상에서 뺍니다(투명한 링크가 아래 화면의 클릭을 가로채던 문제)
    const vis = k > 0 ? '' : 'hidden';
    if (el.style.visibility !== vis) el.style.visibility = vis;
  }
  // 장면 끝 '자세히 보기' 버튼: 보이지 않을 때는 클릭·키보드 초점 대상에서 뺍니다.
  function setMore(el, k) {
    if (!el) return;
    const a = k <= 0.001 ? 0 : k;
    fade(el, a, reduce ? 0 : 12, 0);
    const on = a > 0.05;
    el.style.pointerEvents = on ? 'auto' : 'none';
    el.style.visibility = on ? 'visible' : 'hidden';
  }

  // 보이지 않는 층(투명·숨김)의 반복 영상은 멈춥니다. 화면 안에 있어도 가려져 있으면 디코딩만 하던 문제
  function holdVideos(el, hold) {
    if (!el || el._hold === hold) return;
    el._hold = hold;
    if (hold) el.dataset.hold = ''; else delete el.dataset.hold;
    el.querySelectorAll('video').forEach(v => {
      if (!v.loop) return;
      if (hold) v.pause(); else if (!reduce && v._inView) v.play().catch(() => {});
    });
  }

  // 아코디언 항목 펼침 상태(눌러서 이동하는 단추의 aria-expanded도 함께)
  function setAcc(items, on) {
    items.forEach((li, i) => {
      li.classList.toggle('on', i === on);
      const b = li.querySelector('.acc-btn');
      if (b) b.setAttribute('aria-expanded', String(i === on));
    });
  }

  /* ---------------- 장면 ---------------- */
  const SCENES = {

    /* 01 첫 화면 영상 → 모니터 화면이 켜지며 테두리 없이 빠져나옴 → 연구 기록 한곳에 */
    intro(root, e) {
      // 아이맥 화면의 네 모서리 [프레임, 왼위x,y, 오위x,y, 오아래x,y, 왼아래x,y] (1920×1080 기준, 24fps, 61~144프레임, 5프레임 평균)
      // 2026-12-09 intro-film-v3(Group 1에서 정면 모니터로 도는 영상)에서 도구/아이맥-화면-추적-v3.py로 추적
      // tools: 생성-준비/아이맥-추적 참고. 마지막 행이 정면 모니터(아래 SCREEN)와 같습니다.
      const IMAC = [[61,660.7,211.3,781.3,214.7,827.3,546.7,718.7,640.0],[62,660.0,211.0,789.0,214.0,834.5,547.5,718.0,641.0],[63,659.2,210.4,795.6,213.2,841.2,548.0,717.2,642.0],[64,657.6,209.6,808.4,212.0,854.0,548.8,715.6,644.0],[65,656.0,208.4,820.4,210.8,866.4,550.0,714.0,646.0],[66,653.6,207.2,834.8,209.6,880.8,551.2,711.6,648.4],[67,650.8,206.0,847.6,208.4,894.0,552.0,709.2,650.8],[68,648.0,204.8,860.8,207.2,906.8,553.2,706.4,653.2],[69,645.2,203.6,874.0,206.0,919.6,554.4,703.6,655.6],[70,641.6,202.4,889.6,204.8,934.8,556.0,700.0,658.4],[71,638.0,201.2,903.2,203.2,948.4,557.2,696.4,660.8],[72,634.8,199.6,917.2,202.0,962.0,558.4,692.4,663.2],[73,631.2,198.4,930.8,200.8,975.6,559.6,688.8,665.6],[74,626.4,196.8,946.8,199.2,991.2,561.6,684.0,668.4],[75,622.0,195.2,960.8,197.6,1004.8,563.2,679.2,670.8],[76,617.6,193.6,975.2,196.4,1018.4,565.2,674.4,673.2],[77,612.8,192.4,988.8,194.8,1032.0,567.2,669.6,675.6],[78,606.8,190.8,1005.2,193.6,1048.0,569.6,663.2,678.4],[79,601.6,189.2,1019.6,192.4,1062.0,571.6,657.2,680.8],[80,596.4,187.6,1034.4,191.2,1076.4,573.6,651.2,683.2],[81,590.8,186.4,1048.8,189.6,1090.8,575.6,645.2,685.6],[82,584.0,184.4,1066.0,188.0,1106.8,578.8,637.6,688.4],[83,578.4,182.8,1080.8,186.0,1121.2,581.2,630.8,690.8],[84,572.4,181.2,1095.6,184.4,1135.6,584.0,624.0,693.2],[85,566.0,179.6,1110.4,182.8,1149.2,586.8,617.2,695.2],[86,558.8,177.6,1127.2,181.2,1164.8,590.0,608.4,697.6],[87,552.4,176.0,1141.6,179.6,1178.8,592.4,600.8,699.6],[88,546.0,174.0,1156.0,178.0,1192.4,595.2,593.2,701.6],[89,539.6,172.4,1170.0,176.0,1205.6,597.6,585.6,703.2],[90,532.0,170.4,1186.0,174.0,1220.8,600.8,576.4,705.6],[91,525.6,168.4,1200.0,172.0,1234.0,603.6,568.8,707.2],[92,519.2,166.8,1214.0,170.0,1246.8,606.4,561.2,708.8],[93,512.4,165.2,1227.6,168.0,1259.2,609.6,553.6,710.4],[94,504.8,162.8,1242.8,166.0,1273.2,613.6,544.4,712.4],[95,498.4,160.8,1255.6,164.0,1285.2,616.8,536.8,713.6],[96,492.0,159.2,1268.0,162.0,1296.8,620.4,529.2,715.2],[97,485.6,157.2,1280.0,160.0,1308.4,624.0,521.6,716.4],[98,478.4,155.2,1293.6,158.0,1321.2,628.0,512.8,717.6],[99,472.4,153.6,1305.2,156.0,1332.0,631.6,505.6,718.8],[100,466.8,152.0,1316.4,154.0,1342.8,635.2,498.4,720.0],[101,461.2,150.0,1327.6,152.4,1352.8,638.4,491.6,720.8],[102,454.8,148.0,1340.4,150.8,1364.0,642.4,483.6,722.0],[103,449.6,146.0,1351.2,149.2,1373.6,646.0,477.2,722.8],[104,444.8,144.0,1361.6,147.6,1382.8,649.2,470.8,723.2],[105,439.6,142.4,1372.0,146.0,1391.6,652.8,464.8,723.6],[106,434.0,140.4,1383.2,144.0,1401.6,657.2,458.0,724.4],[107,429.6,138.8,1392.4,142.0,1409.6,660.8,452.4,724.8],[108,425.6,137.2,1401.2,140.0,1417.2,664.4,446.8,725.2],[109,421.6,135.6,1409.6,138.4,1424.8,668.0,441.6,725.6],[110,417.6,133.6,1418.8,136.8,1432.8,672.0,436.0,726.0],[111,414.0,132.4,1426.4,135.2,1439.6,675.2,431.2,726.0],[112,410.8,130.8,1433.6,133.6,1446.4,678.4,426.8,726.0],[113,407.6,129.2,1440.8,132.0,1452.8,681.2,422.8,726.0],[114,404.0,127.6,1448.4,130.0,1459.2,684.8,418.4,726.0],[115,401.2,126.4,1454.8,128.0,1464.4,687.6,414.8,726.0],[116,398.8,124.8,1460.8,126.4,1469.2,690.4,411.2,726.0],[117,396.4,123.6,1466.4,124.8,1473.6,693.2,408.0,726.0],[118,393.6,122.4,1472.4,123.2,1478.4,696.4,404.4,726.0],[119,391.6,121.2,1477.2,121.6,1482.4,698.8,401.6,726.0],[120,389.6,120.0,1481.6,120.4,1486.4,701.2,398.8,726.0],[121,387.6,118.8,1485.6,118.8,1490.0,703.6,396.4,726.0],[122,385.6,117.6,1490.0,117.2,1493.6,706.0,394.0,726.0],[123,384.4,116.4,1493.2,116.0,1496.4,708.0,392.0,726.0],[124,382.8,115.6,1496.4,114.8,1498.8,710.0,390.0,725.6],[125,381.6,114.4,1499.2,113.6,1500.8,711.6,388.4,725.2],[126,380.4,113.6,1502.0,112.4,1503.2,713.2,386.8,724.8],[127,379.6,112.4,1504.0,111.6,1504.8,714.8,385.2,724.4],[128,378.4,111.6,1506.0,110.8,1506.4,716.0,384.0,724.0],[129,377.6,110.8,1507.6,110.0,1508.0,717.2,383.2,724.0],[130,376.8,110.0,1509.2,109.2,1509.6,718.4,382.0,724.0],[131,376.4,109.2,1510.8,108.8,1510.4,719.6,381.2,724.0],[132,375.6,108.8,1511.6,108.0,1511.2,720.4,380.8,724.0],[133,375.2,108.4,1512.4,107.2,1511.6,721.2,380.0,724.0],[134,374.8,108.0,1513.2,106.8,1512.4,721.6,379.2,724.0],[135,374.4,108.0,1514.0,106.4,1512.8,722.0,378.8,724.0],[136,374.0,108.0,1514.4,106.0,1513.2,722.0,378.4,724.0],[137,374.0,108.0,1515.2,106.0,1513.6,722.0,378.0,724.0],[138,374.0,108.0,1515.6,106.0,1514.0,722.0,378.0,724.0],[139,374.8,107.6,1514.8,106.0,1512.8,722.0,378.8,724.0],[140,375.6,107.2,1513.2,105.6,1511.6,722.0,379.6,724.0],[141,376.8,106.8,1511.6,105.2,1510.0,722.0,380.8,724.0],[142,379.3,106.0,1508.0,104.0,1506.7,722.0,383.3,724.0],[143,379.3,106.0,1508.0,104.0,1506.7,722.0,383.3,724.0],[144,379.3,106.0,1508.0,104.0,1506.7,722.0,383.3,724.0]];
      const FPS = 24; // intro-film-v3 프레임 수/초
      const IW = 1826, IH = 1000; // 붙일 화면 요소 크기(intro-film-v3 정면 화면 비율 1126:617, 빠져나온 화면과 같은 자르기)
      const imacImg = e.imac && e.imac.querySelector('img');
      const homeSrc = ((window.MARGIN_MEDIA || {}).deskHome || {}).src || '';
      if (imacImg && homeSrc) imacImg.src = homeSrc; else if (e.imac) e.imac.remove();
      // 사각형(0,0)-(IW,IH)을 네 점으로 보내는 원근 행렬(CSS matrix3d)
      const quad = q => {
        const [x0, y0, x1, y1, x2, y2, x3, y3] = q;
        const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
        const den = dx1 * dy2 - dx2 * dy1 || 1e-6;
        const g = (dx3 * dy2 - dx2 * dy3) / den, h = (dx1 * dy3 - dx3 * dy1) / den;
        const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, ee = y3 - y0 + h * y3;
        return `matrix3d(${a / IW},${d / IW},0,${g / IW},${b / IH},${ee / IH},0,${h / IH},0,0,1,0,${x0},${y0},0,1)`;
      };

      const screens = $$('.slot', e.screen);
      const accItems = $$('.acc-item', e.acc);
      const heading = $('h2', e.asset);
      // 영상 마지막 장면에서 모니터 화면이 차지하는 비율(1280×720 기준 x 330~949, y 121~455).
      // 같은 구도의 영상으로 바꾸면 그대로 두고, 구도가 달라지면 이 네 값을 고칩니다.
      const SCREEN = { x: 381.3 / 1920, y: 105 / 1080, w: 1126 / 1920, h: 617 / 1080 }; // intro-film-v3 마지막 프레임의 화면(추적표 마지막 행)
      let lastScreen = -1, lastAcc = -1;
      const setRect = (el, x, y, w, h, r) => {
        el.style.left = x + 'px'; el.style.top = y + 'px';
        el.style.width = w + 'px'; el.style.height = h + 'px';
        el.style.borderRadius = r + 'px';
      };

      let deskBox = '';
      return p => {
        const gnb = GNB; // 상단 바 높이(CSS --gnb-h, 데스크톱 64 · 휴대폰 56)
        // A. 카드 → 전체 화면 (0~0.05)
        const a = eio(seg(p, 0, 0.05));
        const inset = 16;
        const fx = lerp(inset, 0, a), fy = lerp(gnb, 0, a);
        const fw = W - 2 * fx, fh = H - fy - lerp(mobile ? 16 : 24, 0, a);
        setRect(e.frame, fx, fy, fw, fh, lerp(mobile ? 30 : 40, 0, a));

        // 0. 맨 위 대기 루프: 스크롤을 시작하면 스크롤 영상(같은 장면)으로 넘어감
        if (e.idle) { const k = eo(seg(p, 0, 0.025)); e.idle.style.opacity = 1 - k; e.idle.style.visibility = k >= 1 ? 'hidden' : 'visible'; holdVideos(e.idle, k >= 1); }
        // C. 영상을 스크롤로 재생 (0.03~0.40). 끝에서 모니터가 정면을 봅니다.
        scrub(e.film, seg(p, 0.03, 0.4));

        // 영상이 화면을 덮는 방식(cover) 그대로 모니터 화면 위치를 계산
        const v = e.film.querySelector('video');
        const vr = v && v.videoWidth ? v.videoWidth / v.videoHeight : 16 / 9;
        const vw = Math.max(fw, fh * vr), vh = vw / vr;
        const vx = fx + (fw - vw) / 2, vy = fy + (fh - vh) / 2;
        const r0 = { x: vx + SCREEN.x * vw, y: vy + SCREEN.y * vh, w: SCREEN.w * vw, h: SCREEN.h * vh };
        // 다음 장면에서 화면이 놓일 자리
        const ar = r0.w / r0.h;
        // 작은 화면에서는 아래 설명과 위 메뉴 사이에 예시를 맞춥니다.
        const room = H - GNB - 390;
        const tw = mobile ? Math.min(W - 40, Math.max(1, room) * ar) : Math.min(W * 0.56, H * 0.62 * ar);
        const th = tw / ar;
        const tcx = mobile ? W / 2 : W * 0.655, tcy = mobile ? GNB + 10 + room / 2 : H * 0.5;

        // C-2. 아이맥 화면: 영상이 실제로 그린 프레임 시간에 맞춰 네 모서리를 보간하고 원근으로 붙임
        if (e.imac && e.imac.isConnected) {
          const fi = shownTime(v) * FPS, i0 = IMAC[0][0];
          if (fi < i0) e.imac.style.opacity = 0;
          else {
            const k = Math.min(IMAC.length - 1, fi - i0), a0 = IMAC[Math.floor(k)], a1 = IMAC[Math.min(IMAC.length - 1, Math.floor(k) + 1)], u = k - Math.floor(k);
            const q = [];
            for (let n = 1; n <= 8; n++) {
              const val = lerp(a0[n], a1[n], u) / 1920 * vw;
              q.push(n % 2 ? val + (vx - fx) : (lerp(a0[n], a1[n], u) / 1080 * vh) + (vy - fy));
            }
            e.imac.style.transform = quad(q);
            e.imac.style.opacity = clamp((fi - i0) / 8); // 화면이 보이기 시작할 때 살짝 켜지듯
          }
        }
        // D. 화면 넘김 (0.405~): 이미 같은 화면이 붙어 있으므로 바로 바꿔 끼움
        // 영상이 아직 마지막 장면(정면 모니터)을 그리지 못했으면 화면을 띄우지 않습니다.
        // (스크롤은 끝인데 영상은 앞 프레임에 머무는 경우, 화면만 엉뚱한 자리에 떠 보이던 문제 방지)
        const filmReady = !v || !v.duration || shownTime(v) >= v.duration - 0.3;
        const on = (p >= 0.405 ? 1 : 0) * (p < 0.5 && !filmReady ? 0 : 1);
        if (e.imac && e.imac.isConnected) e.imac.style.visibility = on ? 'hidden' : 'visible';
        // E. 테두리 없이 화면만 빠져나와 자리로 이동, 뒤에 그림자 (0.48~0.60)
        const m = eio(seg(p, 0.48, 0.6));
        // 화면 상자는 도착 자리 크기로 고정하고, 움직임은 transform으로만 줍니다(매 프레임 레이아웃·화면 밀림 없음).
        // 모니터 화면과 도착 자리는 가로세로 비율이 같아 한 배율로 줄이고 늘릴 수 있습니다.
        const tx = tcx - tw / 2, ty = tcy - th / 2;
        const box = `${tx}|${ty}|${tw}|${th}`;
        if (box !== deskBox) { deskBox = box; setRect(e.desk, tx, ty, tw, th, 0); }
        const dw = lerp(r0.w, tw, m), ds = dw / tw;
        e.desk.style.transform = `translate(${lerp(r0.x, tx, m) - tx}px, ${lerp(r0.y, ty, m) - ty}px) scale(${ds})`;
        e.desk.style.borderRadius = lerp(0, 14, m) / ds + 'px';
        e.desk.style.opacity = mobile && room < 90 ? on * (1 - m) : on;
        e.desk.style.visibility = on > 0 ? 'visible' : 'hidden';
        e.screen.style.filter = 'none';
        // 그림자는 미리 그려 둔 층의 투명도만 바꿉니다(큰 흐림 그림자를 매 프레임 다시 그리지 않음)
        e.desk.style.setProperty('--sh', m);
        // 영상은 화면이 빠져나오는 동안 흰 배경으로 사라짐
        const out = eo(seg(p, 0.5, 0.6));
        e.frame.style.opacity = 1 - out;
        e.frame.style.visibility = out >= 1 ? 'hidden' : 'visible';

        // F. 연구 기록 한곳에 + 아코디언 (0.60~)
        const ao = seg(p, 0.59, 0.61);
        e.asset.style.opacity = ao;
        e.asset.style.visibility = ao > 0 ? 'visible' : 'hidden';
        blurIn(heading, seg(p, 0.6, 0.67));
        accItems.forEach((li, i) => fade(li, eo(seg(p, 0.63 + i * 0.012, 0.67 + i * 0.012)), 16, 0));
        const acc = p < 0.66 ? -1 : p < 0.77 ? 0 : p < 0.88 ? 1 : 2;
        if (acc !== lastAcc) { setAcc(accItems, acc); lastAcc = acc; }
        const scr = acc < 0 ? 0 : acc + 1;
        if (scr !== lastScreen) { screens.forEach((sl, i) => sl.classList.toggle('on', i === scr)); lastScreen = scr; }
        fade(e.toast, acc === 1 ? 1 : 0, 0, 0);
        e.toast.style.transform = `translateY(${acc === 1 ? 0 : 20}px)`;

        return p < 0.55 ? 'dark' : 'light';
      };
    },

    /* 04 매일 하는 원고 수정도 → 이제는 마진으로
       흰 바탕의 책상 사진(daily-still, 영상 첫 프레임)이 제목 아래에 절반 크기로 떠오르고(제목과 겹치지 않게),
       제목이 사라지는 동안 화면 가득 커진 뒤, 스크롤을 내리면 영상(daily-film)으로 바뀝니다.
       사진이 영상 첫 프레임이라 0.35초 겹침 동안 장면이 그대로 이어집니다.
       영상은 도서관을 지나 책상 위 휴대폰으로 내려가 멈추고, 그 위로 흰 화면이 덮입니다.
       영상 속 휴대폰은 AI라 글자가 깨지므로, 손이 휴대폰을 놓은 뒤(4.85초~)부터 우리 목업이 그 위치를 프레임마다 따라가며 덮습니다.
       영상: daily-film-v4(ElevenLabs 생성 → Topaz 업스케일, 124장 24fps 5.17초, 16:9로 자르고 흰 바탕을 255로 맞춤). */
    daily(root, e) {
      // 영상 속 휴대폰 추적표 [영상 초, 가운데 x, 가운데 y, 바깥 테두리 높이] (1920×1080 기준, 24fps 매 프레임, 4.58초~끝). tools/track_phone.py로 만듦
      const TRACK = [[4.583,935.7,588.2,121.5],[4.625,936.1,587.0,125.8],[4.667,936.6,585.8,130.0],[4.708,937.1,585.2,134.3],[4.75,937.6,584.0,138.8],[4.792,938.1,582.8,144.0],[4.833,939.0,581.0,147.6],[4.875,939.0,581.0,157.0],[4.917,940.0,581.0,163.5],[4.958,941.0,578.0,170.3],[5.0,938.0,578.0,183.2],[5.042,939.0,578.0,196.9],[5.083,940.0,575.0,203.0],[5.125,940.0,575.0,211.5]];
      const P0 = 0.28, PH = 0.75;      // 영상 스크롤 구간(사진이 화면 가득 커진 뒤 ~ 멈춤)
      // 영상 끝(5.1초)에서 멈춘 뒤 배경 책상과 목업이 같은 광학 배율로 매끄럽게 확대되며 흰 화면으로 넘어가고,
      // p=0.96에서 다음 장면(할 일) 휴대폰 자리에 완전히 안착해 맞물림 시 튀지 않습니다.
      const HOLD = 5.1, F0 = PH, F1 = 0.89, M1 = 0.96;
      const XF = 0.35, ON = 4.85;      // 사진→영상 겹침(영상 초), 목업이 나타나기 시작하는 영상 초(손이 휴대폰을 놓은 뒤, 116프레임)
      const COVER = 1.03;              // 목업을 영상 속 휴대폰보다 3% 크게(테두리가 비치지 않게)
      let pw = 0, ph = 0;
      const measure = () => { pw = e.phone.offsetWidth; ph = e.phone.offsetHeight; };
      measure(); onResize(measure);
      return p => {
        blurIn(e.t1, seg(p, 0, 0.07));
        const out1 = eo(seg(p, 0.16, 0.22));
        e.t1.style.opacity = 1 - out1;
        e.t1.style.filter = BLUR && out1 ? `blur(${out1 * 10}px)` : 'none';
        // 영상 시간(초). 스크롤 재생과 같은 식으로 계산합니다.
        const fv = e.film.querySelector('video');
        const dur = fv && fv.duration ? fv.duration : 5.17;
        const vt = seg(p, P0, PH) * Math.min(HOLD, dur - 0.05);
        // 사진: 화면 60% 높이에 절반 크기로 떠오름(0.8배 → 1배) → 제목이 사라지며 화면 가득 커짐 → 영상이 움직이기 시작하면 영상으로 겹쳐 넘어감
        // 사진 상자는 영상과 같은 크기(화면을 덮는 16:9)로 두고, 작을 때는 사진 전체가 화면 폭 안에 들어오게 줄임(세로 화면에서 양옆이 잘린 모서리가 보이지 않게)
        const s = Math.max(W / 1920, H / 1080), vw = 1920 * s, vh = 1080 * s, vx = (W - vw) / 2, vy = (H - vh) / 2;
        const o = eo(seg(p, 0.06, 0.16)), g = eio(seg(p, 0.17, 0.27)), cross = eo(clamp(vt / XF));
        const k0 = Math.min(0.5, (W * 0.92) / vw);
        Object.assign(e.obj.style, { left: vx + 'px', top: vy + 'px', width: vw + 'px', height: vh + 'px', right: 'auto', bottom: 'auto', transformOrigin: '50% 50%' });
        e.obj.style.opacity = o * (1 - cross);
        e.obj.style.transform = `translateY(${lerp(H * 0.1, 0, g)}px) scale(${lerp(k0, 1, g) * lerp(0.8, 1, o)})`;
        e.obj.style.filter = BLUR && o < 1 ? `blur(${(1 - o) * 8}px)` : 'none';
        e.obj.style.visibility = o > 0 && cross < 1 ? 'visible' : 'hidden';
        const veilOp = eio(seg(p, F0 + 0.01, F1));
        e.veil.style.opacity = veilOp;
        scrub(e.film, seg(p, P0, PH) * Math.min(1, HOLD / (dur - 0.05)));
        blurIn(e.t2, seg(p, 0.31, 0.38));
        // 흐린 판(흰 알약)은 글자와 함께 나타나고 사라짐(글자보다 먼저 판만 얼룩처럼 떠 있지 않게)
        e.t2.style.opacity = eo(seg(p, 0.3, 0.36)) * (1 - eo(seg(p, 0.5, 0.55)));
        // 우리 휴대폰: 추적표를 보간해 영상 속 휴대폰 위에 그대로 겹침.
        // 영상 탐색이 약간 늦더라도 PH 이후에는 HOLD로 부드럽게 수렴시켜 휴대폰이 늦게 튀어나오지 않게 합니다.
        const rawFt = fv && fv.duration && !(fv._shownT < 0) ? shownTime(fv) : vt;
        const ft = p <= PH ? rawFt : Math.max(rawFt, lerp(Math.min(rawFt, HOLD), HOLD, seg(p, PH, PH + 0.04)));
        let kf = TRACK[0];
        if (ft >= TRACK[TRACK.length - 1][0]) kf = TRACK[TRACK.length - 1];
        else for (let n = 1; n < TRACK.length; n++) if (TRACK[n][0] >= ft) {
          const a = TRACK[n - 1], b = TRACK[n], u = clamp((ft - a[0]) / (b[0] - a[0]));
          kf = [ft, lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)]; break;
        }
        const tcx0 = vx + kf[1] * s, tcy0 = vy + kf[2] * s, sv = (kf[3] * s) / (ph || 1) * COVER;
        // 지수형 광학 확대(sv * (ts/sv)^move)와 완만한 감속(1-(1-u)^2.15)으로 영상 하강 속도와 이어지게 커집니다.
        const u = seg(p, F0, M1);
        const move = 1 - Math.pow(1 - u, 2.15);
        const tcx = W / 2, tcy = mobile ? H * 0.34 : H * 0.52, ts = mobile ? 0.72 : 1.12;
        const sc = sv > 0 ? sv * Math.pow(ts / sv, move) : ts;
        const pcx = lerp(tcx0, tcx, move), pcy = lerp(tcy0, tcy, move);
        // 배경 영상도 휴대폰 중심(tcx0, tcy0) 기준으로 같은 배율로 함께 확대되며 흰 화면 뒤로 자연스럽게 사라집니다.
        const z = sv > 0 ? sc / sv : 1;
        e.film.style.filter = 'none';
        if (move > 0 && veilOp < 1) {
          e.film.style.transformOrigin = '0 0';
          e.film.style.transform = `translate(${pcx - tcx0 * z}px, ${pcy - tcy0 * z}px) scale(${z})`;
        } else {
          e.film.style.transform = 'none';
        }
        e.film.style.opacity = g >= 1 && veilOp < 1 ? 1 : 0;
        e.phone.style.transform = `translate(${pcx - pw / 2}px, ${pcy - ph / 2}px) scale(${sc})`;
        e.phone.style.opacity = eo(clamp((ft - ON) / 0.2));
        if (e.phoneShadow) e.phoneShadow.style.opacity = move;
        return 'light';
      };
    },

    /* 05 할 일 · 다음 미팅 */
    todo(root, e) {
      const lis = $$('li', e.steps);
      const screens = $$('.screen .slot', e.phone);
      let pw = 0, ph = 0, last = -1;
      const measure = () => { pw = e.phone.offsetWidth; ph = e.phone.offsetHeight; };
      measure(); onResize(measure);
      return p => {
        const k = eio(seg(p, 0.06, 0.2));
        const cx = mobile ? W * 0.5 : lerp(W * 0.5, W * 0.33, k);
        const cy = mobile ? H * 0.34 : H * 0.52;
        const s = mobile ? 0.72 : lerp(1.12, 1, k);
        e.phone.style.transform = `translate(${cx - pw / 2}px, ${cy - ph / 2}px) scale(${s})`;
        e.phone.style.opacity = 1;
        lis.forEach((li, i) => fade(li, eo(seg(p, 0.08 + i * 0.03, 0.16 + i * 0.03)), 24, 0));
        const act = p < 0.56 ? 0 : 1;
        if (act !== last) {
          lis.forEach((li, i) => li.classList.toggle('on', i === act));
          screens.forEach((sc, i) => sc.classList.toggle('on', i === act));
          last = act;
        }
        // 작은 이미지가 휴대폰 안으로 날아듦
        const f = eio(seg(p, 0.44, 0.6));
        const fx = lerp(cx + pw * (mobile ? 0.5 : 0.9), cx, f), fy = lerp(cy - ph * 0.42, cy - ph * 0.1, f);
        e.thumb.style.transform = `translate(${fx - 48}px, ${fy - 48}px) rotate(${lerp(-14, 0, f)}deg) scale(${lerp(1.1, 0.4, f)})`;
        e.thumb.style.opacity = seg(p, 0.4, 0.46) * (1 - seg(p, 0.56, 0.6));
        setMore(e.more, eo(seg(p, 0.6, 0.66)) * (1 - eo(seg(p, 0.93, 0.99))));
        return 'light';
      };
    },

    /* 06 원고 버전과 교수 검토 */
    review(root, e) {
      const lines = $$('.type-line', e.type);
      const texts = lines.map(l => l.dataset.type);
      const total = texts.reduce((n, t) => n + t.length, 0);
      const cards = $$('.vcard', e.stream);
      // 카드가 흘러가는 기본 자리(가로 %, 세로 %)
      const base = [[18, 62], [34, 74], [52, 60], [68, 76], [82, 58], [44, 92]];
      let lastN = -1;
      const render = n => {
        let left = n;
        lines.forEach((l, i) => {
          const t = texts[i], k = clamp(left, 0, t.length); left -= t.length;
          const typing = k > 0 && k < t.length || (k === t.length && left === 0 && n < total);
          l.innerHTML = `<span class="typed">${t.slice(0, k)}</span>${typing ? '<span class="caret"></span>' : ''}<span class="rest">${t.slice(k)}</span>`;
          l.classList.toggle('done', n >= total);
        });
      };
      return p => {
        const n = Math.round(eo(seg(p, 0.02, 0.22)) * total);
        if (n !== lastN) { render(n); lastN = n; }
        fade(e.typeSub, eo(seg(p, 0.2, 0.25)), 10, 0);
        const up = eio(seg(p, 0.24, 0.36));
        e.type.style.transform = `translateY(calc(-50% - ${up * (mobile ? 26 : 30)}vh))`;
        e.type.style.opacity = 1 - eo(seg(p, 0.47, 0.52));
        const ob = Math.sin(p * 40) * 6;
        e.typeObj.style.opacity = eo(seg(p, 0, 0.05)) * (1 - seg(p, 0.22, 0.28));
        e.typeObj.style.transform = `translate(${lerp(-40, 0, seg(p, 0, 0.2))}px, ${ob}px) rotate(-12deg)`;

        const flow = seg(p, 0.26, 0.58);
        // 카드는 아래에서 올라와 제목 아래에 멈춥니다. 화면이 낮아 제목 아래 경계에 닿는 카드는 흐리게 해 글자를 가리지 않게 합니다.
        const edge = H * 0.5 - up * (mobile ? 0.26 : 0.3) * H + e.type.offsetHeight / 2 + 12;
        cards.forEach((c, i) => {
          const [bx, by] = base[i];
          const x = bx / 100 * W - 84 - flow * W * 0.12 - i * 6;
          const y = by / 100 * H + lerp(H * 0.5, -H * 0.12, eo(flow)) + (i % 2) * 30;
          c.style.transform = `translate(${x}px, ${y}px) rotate(${(i % 3 - 1) * 3}deg)`;
          const clear = clamp((y - edge) / 100, 0, 1);
          c.style.opacity = eo(seg(p, 0.26 + i * 0.012, 0.32 + i * 0.012)) * (1 - seg(p, 0.47, 0.52)) * clear;
        });

        const d1 = eo(seg(p, 0.52, 0.6)), d2 = eo(seg(p, 0.72, 0.78));
        e.dash.style.opacity = d1 * (1 - d2);
        e.dash.style.transform = `translateY(${(1 - d1) * 80 - d2 * 80}px)`;
        const c1 = eo(seg(p, 0.78, 0.86));
        e.cal.style.opacity = c1;
        e.cal.style.transform = `translateY(${(1 - c1) * 80}px)`;
        setMore(e.more, eo(seg(p, 0.83, 0.88)) * (1 - eo(seg(p, 0.96, 1))));
        return 'light';
      };
    },

    /* 07 연구 단계별 지도 방식: 세로 스크롤을 가로 이동으로 */
    modes(root, e) {
      const title = $('.modes-title', root);
      return p => {
        fade(title, eo(seg(p, 0, 0.1)), 20, 0);
        const max = Math.max(0, e.track.scrollWidth - W + (mobile ? 24 : W * 0.11));
        e.track.style.transform = `translateX(${-eio(seg(p, 0.06, 0.96)) * max + (1 - eo(seg(p, 0, 0.12))) * 200}px)`;
        e.track.style.opacity = eo(seg(p, 0, 0.1));
        return 'light';
      };
    },

    /* 08 마진 플로우: 음성 파형 → 기록 → 피드백 → 할 일 → 원고. 입자가 흩어졌다 다시 모이며 모양이 바뀝니다. */
    thread(root, e) {
      // 카드 한 장이 녹음 → 받아쓴 글 → 피드백 → 할 일 → 원고로 모양을 바꿉니다(토스식 실제 화면 조각).
      // 같은 줄이 형광펜을 받고, 체크박스가 되고, 원고 문단으로 들어가서 "모아서 다음 연구가 되는" 흐름을 보여 줘요.
      const h2 = $('h2', e.head);
      const caps = $$('li', e.caps), labels = $$('span', e.line);
      const wrap = e.card, card = $('.tcard', wrap);
      const tags = $$('[data-tag]', wrap), time = $('[data-time]', wrap);
      const waveEl = $('[data-wave]', wrap), rows = $$('[data-row]', wrap), doc = $('[data-doc]', wrap);
      const ins = $('ins', doc), glow = $('.tcard-glow', wrap), ghosts = $$('.tcard-ghost', wrap);
      const BARS = 44;
      const bars = Array.from({ length: BARS }, () => { const b = document.createElement('i'); waveEl.appendChild(b); return b; });
      const rnd = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
      const part = r => ({ who: $('.who', r), box: $('.box', r), say: $('.say', r), todo: $('.todo', r), mark: $('mark', r) });
      const R = rows.map(part);
      const CW = 600, CH = 372; // 카드 기준 크기
      const stg = $('.stage', root);
      let h2Rel = 0, capsRel = 0, rowH = 0;
      const size = () => {
        const st = stg ? stg.getBoundingClientRect().top : 0;
        h2Rel = h2.getBoundingClientRect().bottom - st;
        capsRel = e.caps.getBoundingClientRect().top - st;
        rows[1].style.height = ''; rowH = rows[1].offsetHeight;
        const top = h2Rel + 24, bottom = capsRel > top ? capsRel - 24 : H * 0.7;
        const sc = Math.min(1, (W * 0.9) / CW, Math.max(140, bottom - top) / CH);
        wrap.style.top = `${top}px`; wrap.style.height = `${Math.max(0, bottom - top)}px`;
        wrap.style.setProperty('--sc', sc.toFixed(3));
      };
      size(); onResize(size);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
      const HUES = ['#e8f1ff', '#eaf0ff', '#fff4d6', '#e6f7ee', '#e8f1ff'];
      return (p, now) => {
        const t = reduce ? 0 : now / 1000;
        blurIn(h2, seg(p, 0.01, 0.1));
        const f = clamp((p - 0.12) / 0.74) * 4;
        caps.forEach((li, i) => { const k = clamp(1.2 - Math.abs(f - i) * 2.4); li.style.opacity = eo(k) * seg(p, 0.06, 0.12); li.style.transform = `translateY(${(f - i) * -14}px)`; });
        labels.forEach((l, i) => { l.classList.toggle('on', Math.round(f) === i); l.classList.toggle('done', i < f); });

        // 카드 등장과 단계별 바탕 빛
        const show = eo(seg(p, 0.02, 0.1));
        wrap.style.opacity = show;
        card.style.translate = `0 ${(1 - show) * 36}px`;
        const step = Math.min(4, Math.round(f));
        // 지난 기록이 카드 뒤에 한 장씩 쌓임
        ghosts.forEach((g, i) => { const k = eo(seg(f, 0.7 + i * 1.2, 1.2 + i * 1.2)) * show; g.style.opacity = k * (i ? 0.45 : 0.7); g.style.translate = `0 ${-k * (i ? 34 : 18)}px`; });
        if (glow && glow.dataset.step !== String(step)) { glow.dataset.step = step; glow.style.background = `radial-gradient(closest-side, ${HUES[step]}, transparent)`; }

        // 머리 이름표: 지금 단계만
        tags.forEach((tg, i) => { const k = eo(clamp(1.15 - Math.abs(f - i) * 2.3)); tg.style.opacity = k; tg.style.translate = `0 ${(f - i) * -10}px`; });
        if (time) { const s = 12 * 60 + 4 + Math.floor(t); time.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; time.style.opacity = eo(clamp(1 - f * 1.6)); }

        // 0 음성: 파형이 움직이다 줄 높이로 눌리며 사라짐
        const w = 1 - eo(seg(f, 0.3, 0.85));
        waveEl.style.opacity = w;
        if (w > 0) bars.forEach((b, j) => {
          const amp = Math.abs(Math.sin(j * 0.55 + t * 2.4) * Math.cos(j * 0.21 - t * 1.5)) * (0.55 + 0.45 * rnd(j));
          b.style.transform = `scaleY(${(0.08 + 0.92 * amp) * (0.15 + 0.85 * w)})`;
        });

        // 1 받아쓴 글: 세 줄이 차례로 올라옴
        // 2 피드백: 교수님 말씀 두 줄에 형광펜, 내 말은 흐려짐
        // 3 할 일: 내 말 줄은 접히고, 말씀 두 줄이 체크박스 할 일로 바뀌어 차례로 체크
        // 4 원고: 할 일이 위로 빠지고 원고 문단이 들어오며 고친 곳에 밑줄
        const hl = eo(seg(f, 1.35, 1.85));
        // 할 일이 먼저 빠지고(앞) 원고가 들어옴(뒤): 두 글이 겹쳐 보이지 않게
        const out4 = eo(seg(f, 3.3, 3.5)), k4 = eo(seg(f, 3.5, 3.8));
        rows.forEach((r, i) => {
          const a = eo(seg(f, 0.45 + i * 0.12, 0.95 + i * 0.12));
          const P = R[i];
          let op = a * (1 - out4);
          if (i === 1) {
            op *= 1 - 0.62 * hl;
            const c = eo(seg(f, 2.25, 2.7));
            r.style.height = rowH ? `${(1 - c) * rowH}px` : '';
            op *= 1 - c;
          }
          r.style.opacity = op;
          r.style.translate = `0 ${(1 - a) * 18 - out4 * 14}px`;
          if (P.mark) P.mark.style.backgroundSize = `${hl * 100}% 100%`;
          if (P.box) {
            // 원래 문장이 먼저 빠지고(앞 절반) 할 일이 들어옴(뒤 절반): 두 문장이 겹쳐 보이지 않게
            const out = eo(seg(f, 2.3, 2.55)), inn = eo(seg(f, 2.55, 2.85));
            P.who.style.opacity = 1 - out; P.who.style.maxWidth = `${(1 - out) * 64}px`; P.who.style.paddingInline = `${(1 - out) * 10}px`;
            P.box.style.opacity = inn; P.box.style.scale = String(0.6 + 0.4 * inn); P.box.style.marginLeft = `${(inn - 1) * 36}px`; // 안 보일 때는 체크 칸과 간격(24+12)까지 접어 글 시작선을 맞춤
            P.say.style.opacity = 1 - out; P.say.style.filter = out > 0 && out < 1 ? `blur(${out * 4}px)` : 'none';
            P.todo.style.opacity = inn; P.todo.style.translate = `${(1 - inn) * 12}px 0`;
            const chk = eo(seg(f, 2.85 + (i ? 0.18 : 0), 3.05 + (i ? 0.18 : 0)));
            P.box.style.setProperty('--c', chk.toFixed(3));
            P.todo.classList.toggle('done', chk > 0.98);
          }
        });
        doc.style.opacity = k4;
        doc.style.translate = `0 ${(1 - k4) * 16}px`;
        if (ins) ins.style.backgroundSize = `${eo(seg(f, 3.65, 3.98)) * 100}% 2px, ${eo(seg(f, 3.65, 3.98)) * 100}% 100%`;
        setMore(e.more, eo(seg(p, 0.8, 0.86)) * (1 - eo(seg(p, 0.96, 1))));
        return 'light';
      };
    },

    /* 09 교수님께 */
    advisor(root, e) {
      const h2 = $('h2', e.copy), eb = $('.eyebrow', e.copy);
      const items = $$('.acc-item', e.acc);
      let bw = 0, bh = 0, last = -2;
      const measure = () => { bw = e.browser.offsetWidth; bh = e.browser.offsetHeight; };
      measure(); onResize(measure);
      return p => {
        fade(eb, eo(seg(p, 0, 0.05)), 0, 0);
        blurIn(h2, seg(p, 0.01, 0.1));
        items.forEach((li, i) => fade(li, eo(seg(p, 0.08 + i * 0.02, 0.14 + i * 0.02)), 16, 0));
        // 오른쪽 검토 화면: 아래에서 흐리게 → 제자리(투명도 + 크기)
        const r = eio(seg(p, 0.04, 0.24));
        const cx = mobile ? W / 2 : W * 0.655, cy = mobile ? GNB + 10 + (H - 464) / 2 : H * 0.5;
        const y = cy - bh / 2 + (1 - r) * H * 0.18;
        e.browser.style.opacity = r;
        e.browser.style.transform = `translate(${cx - W / 2 - bw / 2}px, ${y}px) scale(${lerp(0.9, 1, r)})`;
        const on = p < 0.12 ? -1 : p < 0.44 ? 0 : p < 0.7 ? 1 : 2;
        if (on !== last) { setAcc(items, on); last = on; }
        const m = eo(seg(p, 0.74, 0.8));
        e.modal.style.opacity = m;
        e.modal.style.transform = `translateY(${(1 - m) * 30}px) scale(${lerp(0.94, 1, m)})`;
        return 'light';
      };
    },

    /* 10 경계 없이 */
    bound(root, e) {
      const lis = $$('li', e.steps);
      let fs = 30;
      const measure = () => { fs = parseFloat(getComputedStyle(e.row).fontSize) || 30; };
      measure(); onResize(measure);
      // 영상 시간표(studio-film-2d-v005-4k/1440p, 13.6초 기준. 마진-브랜드필름-3D/scripts/render_2d_film.py 출력과 같음).
      // 방에 도착하기 직전부터 창이 천천히 켜지고(방 영상의 자세 그대로), 다음 방으로 가는 동안 같은 자세로 천천히 꺼집니다.
      // 스크롤 재생이라 켜짐·꺼짐의 체감 속도는 초가 아니라 구간별 스크롤 길이(vh)로 정해집니다.
      // 단계 글은 머무는 구간에 들어선 순간에만 시간 기반으로 나타납니다(0.8초, 배지·제목·설명·버튼 0.1초 간격).
      // [영상 시작 초, 끝 초, 스크롤 길이(vh), 보일 단계 글 번호(-1은 없음)]
      // 영상을 다시 뽑아 머무는 프레임이 바뀌면 초 값만 고치면 됩니다.
      const FILM = [
        [0.00, 0.30, 80, -1],    // 시작 전경 정지(밤, 앞 54vh 동안 영상이 서서히 나타남)
        [0.30, 1.10, 75, -1],    // 전경 → 방 1(위층 왼쪽)
        [1.10, 2.30, 95, 0],    // 방 1 머무름: 미팅 기록
        [2.30, 3.10, 75, -1],    // 방 1 꺼짐 → 방 2
        [3.10, 4.30, 95, 1],    // 방 2(위층 가운데): 할 일
        [4.30, 5.10, 75, -1],
        [5.10, 6.30, 95, 2],    // 방 3(위층 오른쪽): 원고 버전
        [6.30, 7.10, 75, -1],
        [7.10, 8.30, 95, 3],    // 방 4(아래층 오른쪽): 교수 검토
        [8.30, 9.10, 75, -1],
        [9.10, 10.30, 95, 4],   // 방 5(아래층 가운데): 다음 미팅
        [10.30, 11.30, 75, -1],  // 방 5 → 전경
        [11.30, 13.30, 95, -1], // 전경 전체가 밝아지며 라운지(아래층 왼쪽)가 켜짐
        [13.30, 13.55, 50, -1],  // 마지막 전경 정지
      ];
      const INTRO = 340; // 글자 → 막대 → 전체 화면까지(vh). 2026-12-09 토스 대비 늘어지는 구간을 줄이며 396 → 340
      const TOTAL = INTRO + FILM.reduce((s, f) => s + f[2], 0); // PC 기준 길이. 모바일도 같은 비율로 각 구간을 재생합니다.
      const filmAt = v => { // v: 영상 구간에 들어온 뒤 스크롤한 거리(vh)
        let acc = 0, prev = -1;
        for (const [a, b, len, step] of FILM) {
          if (v <= acc + len) {
            const t = clamp((v - acc) / len);
            // 방을 떠나기 시작한 앞 30%는 카메라가 아직 거의 서 있으므로 글을 남겨 둡니다.
            return { time: lerp(a, b, t), step: step >= 0 ? step : (t < 0.3 ? prev : -1) };
          }
          acc += len; prev = step;
        }
        const last = FILM[FILM.length - 1];
        return { time: last[1], step: -1 };
      };
      const FADE_IN = 48, SHADE = [FILM[0][2], FILM[0][2] + FILM[1][2]];
      const SHADE_OUT = [TOTAL - INTRO - FILM[FILM.length - 1][2] - FILM[FILM.length - 2][2], TOTAL - INTRO - FILM[FILM.length - 1][2]];
      let on = -2;
      return (P, time, ex = 0) => {
        // 앞부분(글자·막대)은 예전 좌표(INTRO가 p 0~0.44에 해당)를 그대로 씁니다.
        const p = P * TOTAL / (INTRO / 0.44), v = P * TOTAL - INTRO;
        // 글자가 아래에서 가운데로
        const r0 = eo(seg(p, 0, 0.04));
        e.row.style.transform = `translateY(calc(-50% + ${(1 - r0) * 34}vh))`;
        e.row.style.opacity = r0;
        // 막대 크기
        const a = eo(seg(p, 0.04, 0.08)), b = eio(seg(p, 0.08, 0.18)), c = eio(seg(p, 0.2, 0.3)), d = eio(seg(p, 0.36, 0.44));
        let w = lerp(0, 6, a), h = lerp(0, fs * 1.15, a);
        w = lerp(w, mobile ? 40 : Math.max(56, W * 0.045), b); h = lerp(h, H * 0.6, b);
        w = lerp(w, W * 0.68, c); h = lerp(h, H * 0.76, c);
        w = lerp(w, W, d); h = lerp(h, H, d);
        const rad = lerp(Math.min(w / 2, 40), 0, d);
        e.pill.style.width = w + 'px'; e.pill.style.height = h + 'px'; e.pill.style.borderRadius = rad + 'px';
        e.gap.style.width = (w ? w + 28 : 12) + 'px';
        const wo = eo(seg(p, 0.22, 0.3));
        [e.wl, e.wr].forEach(el => { el.style.opacity = 1 - wo; el.style.filter = BLUR && wo ? `blur(${wo * 8}px)` : 'none'; });
        e.inner.style.opacity = eo(seg(p, 0.24, 0.29)) * (1 - eo(seg(p, 0.4, 0.45)));
        // 전체 화면 뒤 어두운 실사
        e.film.style.opacity = eo(seg(v, 0, FADE_IN));
        // 왼쪽 그라데이션은 글이 나오는 방 구간에만 깔고, 마지막 전경에서는 걷어 건물이 온전히 보이게 합니다.
        e.shade.style.opacity = eo(seg(v, SHADE[0], SHADE[1])) * (1 - eo(seg(v, SHADE_OUT[0], SHADE_OUT[1])));
        const f = filmAt(Math.max(0, v));
        const vid = e.film.querySelector('video');
        if (vid && vid.duration) scrub(e.film, f.time / (vid.duration - 0.05));
        // 단계 글: 카메라가 멈춘 구간에서만 켭니다. 끝에서 카드가 줄어들 때는 모두 끕니다.
        const cur = ex > 0 ? -1 : f.step;
        if (cur !== on) {
          on = cur;
          lis.forEach((li, i) => li.classList.toggle('on', i === cur));
        }
        // 끝: 고정이 풀려 위로 넘어가는 동안 화면 폭의 80%까지 줄고 곡률 48px(토스 실측)
        const x = eo(seg(ex, 0, 0.35));
        if (x > 0) {
          const sc = lerp(1, mobile ? 0.9 : 0.8, x);
          e.card.style.transform = `scale(${sc})`;
          e.card.style.borderRadius = lerp(0, (mobile ? 28 : 48) / sc, x) + 'px';
        } else { e.card.style.transform = 'none'; e.card.style.borderRadius = '0px'; }
        // 카드가 줄어들기 시작하면 둘레가 흰 바탕이라 밝은 상단 바·진행 막대로
        return p > 0.4 && x <= 0.05 ? (d >= 1 && x === 0 ? 'night' : 'dark') : 'light';
      };
    },

    /* 11 마진이 바꾼 연구 일상: 계단식 네 장(토스 구성) → 위젯이 채워진 격자 → 창 영상이 전체 화면으로 → 밤 · 마스코트 */
    life(root, e) {
      const h2 = $('h2', e.head), body = $('.body', e.head);
      const cols = $$('.lcol', e.grid), wids = $$('.lw', e.grid);
      const STAIR = [84, 28, -28, -84];
      let gridH = 0, wH = 0, G = null;
      // 창 영상 카드가 놓인 자리: 크기가 바뀔 때만 변형을 잠시 끄고 기본 위치를 잽니다.
      // 매 프레임에는 격자·열의 변형 값으로 계산만 합니다(전에는 매 프레임 위치를 읽어 강제 레이아웃이 생겼음).
      const stg = $('.stage', root), spotCol = e.mainSpot.closest('.lcol'), spotCi = cols.indexOf(spotCol);
      const measure = () => {
        gridH = e.grid.offsetHeight; wH = wids[0] ? wids[0].offsetHeight : 120;
        if (spotCi < 0 || !stg) return;
        const gt = e.grid.style.transform, ct = spotCol.style.transform;
        e.grid.style.transform = 'none'; spotCol.style.transform = 'none';
        const sr = stg.getBoundingClientRect(), gr = e.grid.getBoundingClientRect(), pr = e.mainSpot.getBoundingClientRect();
        e.grid.style.transform = gt; spotCol.style.transform = ct;
        G = { gl: gr.left - sr.left, gt: gr.top - sr.top, gw: gr.width, gh: gr.height, sx: pr.left - gr.left, sy: pr.top - gr.top, sw: pr.width, sh: pr.height };
      };
      measure(); onResize(measure); addEventListener('load', measure);
      return (p, time, ex, en = 1) => {
        // 등장(제목·설명·카드 네 장)은 앞 장면이 위로 빠지는 동안 아래에서 올라오며 끝냄(토스 구성)
        const I = Math.max(p, 0.18 * seg(en, 0.3, 1));
        blurIn(h2, seg(I, 0, 0.06));
        fade(body, eo(seg(I, 0.03, 0.08)), 10, 0);
        const B = eio(seg(p, 0.16, 0.32));
        const head = eo(seg(p, 0.15, 0.24));
        e.head.style.opacity = 1 - head;
        e.head.style.transform = `translateY(${-head * 50}px)`;
        // 격자 위치: A는 카드 줄이 제목 아래, B는 위젯까지 화면 가운데
        const topA = H * (mobile ? 0.42 : 0.36) - (wH + 18), topB = (H - gridH) / 2;
        const gty = lerp(topA, topB, B), gs = lerp(1, 0.97, eio(seg(p, 0.36, 0.46)));
        e.grid.style.transform = `translate(-50%, ${gty}px) scale(${gs})`;
        const go = 1 - eo(seg(p, 0.38, 0.46));
        e.grid.style.opacity = go;
        e.grid.style.visibility = go > 0 ? '' : 'hidden';
        holdVideos(e.grid, go <= 0);
        cols.forEach((c, i) => {
          const k = eo(seg(I, 0.01 + i * 0.022, 0.11 + i * 0.022));
          c.style.transform = `translateY(${lerp(STAIR[i], STAIR[i] * 0.3, B) + (1 - k) * 160}px)`;
          c.style.opacity = Math.min(1, k * 1.6);
        });
        wids.forEach((w, j) => {
          const k = eo(seg(p, 0.19 + (j % 4) * 0.014 + (j > 3 ? 0.02 : 0), 0.27 + (j % 4) * 0.014 + (j > 3 ? 0.02 : 0)));
          w.style.opacity = k; w.style.transform = `translateY(${(1 - k) * 40}px) scale(${lerp(0.94, 1, k)})`;
        });
        // 둘째 카드(창 영상) → 전체 화면
        const C = eio(seg(p, 0.38, 0.52));
        let r;
        if (G) {
          const kc = eo(seg(I, 0.01 + spotCi * 0.022, 0.11 + spotCi * 0.022));
          const colTy = lerp(STAIR[spotCi], STAIR[spotCi] * 0.3, B) + (1 - kc) * 160;
          r = { left: G.gl + gs * (G.sx - G.gw / 2), top: G.gt + G.gh / 2 + gs * (G.sy + colTy - G.gh / 2) + gty, width: G.sw * gs, height: G.sh * gs };
        } else r = e.mainSpot.getBoundingClientRect();
        const ap = Math.min(1, eo(seg(I, 0.03, 0.13)) * 1.6);
        e.main.style.left = lerp(r.left, 0, C) + 'px';
        e.main.style.top = lerp(r.top, 0, C) + 'px';
        e.main.style.width = lerp(r.width, W, C) + 'px';
        e.main.style.height = (C >= 0.97 ? Math.ceil(lerp(r.height, H, C)) + 1 : lerp(r.height, H, C)) + 'px'; // 거의 다 커졌을 때 아래 1~2px 틈 방지
        e.main.style.borderRadius = lerp(32, 0, C) + 'px';
        e.main.style.opacity = C > 0 ? 1 : ap;
        scrub(e.film, seg(p, 0.4, 0.72));
        // 영상 1.9~4.1초(p 0.5~0.61)에 카메라가 창을 지나며 양옆 창틀이 세로 줄 두 개로 남으므로, 그 구간에 1.4배로 당겨 화면 밖으로 밀어냄
        e.film.style.transform = `scale(${lerp(1, 1.4, eio(seg(p, 0.5, 0.61))) * lerp(1, 1.06, seg(p, 0.62, 0.74))})`;
        // 밤 · 문구 · 마스코트(glyph-field.js의 stage 모드가 그림)
        e.night.style.opacity = eo(seg(p, 0.68, 0.78));
        blurIn(e.nightCopy, seg(p, 0.74, 0.86));
        e.field.style.opacity = eo(seg(p, 0.78, 0.92));
        e.field.style.transform = `translateY(${(1 - eo(seg(p, 0.78, 0.94))) * 60}px)`;
        // night: 어두운 화면이 무대를 다 덮음(휴대폰 주소창이 접힐 때 아래 틈과 상단 바를 어둡게)
        return p > 0.48 ? (C >= 1 ? 'night' : 'dark') : 'light';
      };
    }
  };

  /* ---------------- 카드 안 움직이는 UI ----------------
     .ui[data-steps] 안에서 단계(step)가 0→끝까지 오르고 다시 처음으로 돌아갑니다.
     data-at="n": n단계부터 .on · data-pick="n": n단계부터 .picked
     data-roll="값,값" + data-roll-at="단계,단계": 숫자가 굴러가며 바뀜 · data-bar / data-bar-at: 막대 길이(0~1) */
  function buildIso(svg) {
    const NS = 'http://www.w3.org/2000/svg', U = 25, CX = U * 0.866, CY = U * 0.5, CZ = U;
    const OX = 78, OY = 64;
    const P = (x, y, z) => [OX + (x - y) * CX, OY + (x + y) * CY - z * CZ];
    const poly = (pts, cls) => {
      const el = document.createElementNS(NS, 'path');
      el.setAttribute('d', 'M' + pts.map(q => P(...q).map(n => n.toFixed(1)).join(' ')).join('L') + 'Z');
      el.setAttribute('class', cls);
      return el;
    };
    const L = 10, D = 1.2, T = 0.32;
    svg.appendChild(poly([[0, D, 0], [L, D, 0], [L, D, -T], [0, D, -T]], 'plate-side'));
    svg.appendChild(poly([[L, 0, 0], [L, D, 0], [L, D, -T], [L, 0, -T]], 'plate-side'));
    svg.appendChild(poly([[0, 0, 0], [L, 0, 0], [L, D, 0], [0, D, 0]], 'plate-top'));
    for (let i = 0; i < L; i++) svg.appendChild(poly([[i + 0.1, 0.1, 0], [i + 0.9, 0.1, 0], [i + 0.9, D - 0.1, 0], [i + 0.1, D - 0.1, 0]], 'seat'));
    const blocks = [];
    for (let i = 0; i < L; i++) {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'blk');
      const a = i + 0.06, b = i + 0.94, y0 = 0.08, y1 = D - 0.08, h = 0.92;
      g.appendChild(poly([[a, y1, 0], [b, y1, 0], [b, y1, h], [a, y1, h]], 'l'));
      g.appendChild(poly([[b, y0, 0], [b, y1, 0], [b, y1, h], [b, y0, h]], 'r'));
      g.appendChild(poly([[a, y0, h], [b, y0, h], [b, y1, h], [a, y1, h]], 't'));
      // 블록 오른쪽 면에 새긴 숫자: 면의 기울기 그대로(글자 가로 = -y 방향, 세로 = -z 방향)
      const f = P(b, y1 - 0.12, 0.22);
      const tx = document.createElementNS(NS, 'text');
      tx.setAttribute('class', 'face-num');
      tx.setAttribute('font-size', '15');
      tx.setAttribute('transform', `matrix(${(CX / U).toFixed(3)},${(-CY / U).toFixed(3)},0,${(CZ / U).toFixed(3)},${f[0].toFixed(1)},${f[1].toFixed(1)})`);
      tx.textContent = String(i + 1);
      g.appendChild(tx);
      svg.appendChild(g);
      blocks.push(g);
    }
    return blocks;
  }

  function initUI() {
    $$('.ui[data-steps]').forEach(ui => {
      const S = +ui.dataset.steps, TICK = +(ui.dataset.tick || 800);
      const ats = $$('[data-at]', ui), picks = $$('[data-pick]', ui), rolls = $$('[data-roll]', ui), bars = $$('[data-bar]', ui);
      const isoSvg = $('[data-iso]', ui), blocks = isoSvg ? buildIso(isoSvg) : [];
      const pickVal = (vals, atts, step) => { let v = vals[0]; atts.forEach((a, i) => { if (step >= a) v = vals[i]; }); return v; };
      rolls.forEach(r => { r._v = r.dataset.roll.split(','); r._a = r.dataset.rollAt.split(',').map(Number); r._cur = null; });
      bars.forEach(b => { b._v = b.dataset.bar.split(',').map(Number); b._a = b.dataset.barAt.split(',').map(Number); });
      const setRoll = (r, val) => {
        if (r._cur === val) return;
        const first = r._cur === null;
        r._cur = val;
        if (first || reduce) { r.innerHTML = `<span>${val}</span>`; return; }
        const prev = r.firstElementChild;
        if (prev) { prev.className = 'out'; setTimeout(() => prev.parentNode && prev.parentNode.removeChild(prev), 460); }
        const n = document.createElement('span');
        n.className = 'in'; n.textContent = val;
        r.appendChild(n);
      };
      let step = 0, timer = 0;
      const apply = () => {
        ats.forEach(el => el.classList.toggle('on', step >= +el.dataset.at));
        picks.forEach(el => el.classList.toggle('picked', step >= +el.dataset.pick));
        rolls.forEach(r => setRoll(r, pickVal(r._v, r._a, step)));
        bars.forEach(b => { b.style.width = pickVal(b._v, b._a, step) * 100 + '%'; });
        if (blocks.length) { const n = +(rolls[0] ? rolls[0]._cur : 0); blocks.forEach((g, i) => g.classList.toggle('on', i < n)); }
      };
      const run = () => {
        step = step >= S ? 0 : step + 1;
        ui.classList.toggle('resetting', step === 0);
        apply();
        timer = setTimeout(run, step === 0 ? 650 : step === S - 1 ? 2600 : TICK);
      };
      if (reduce) { step = S - 1; apply(); return; }
      apply();
      new IntersectionObserver(([en]) => {
        clearTimeout(timer);
        if (en.isIntersecting) timer = setTimeout(run, 450);
      }, { threshold: 0.35 }).observe(ui);
    });
  }

  /* ---------------- 실행 ---------------- */
  // 진행 막대·메뉴 링크로 장면에 들어올 때 내려앉을 자리(장면 진행도). 0이면 장면 맨 처음(아직 아무것도 없는 화면)이라
  // 첫 내용이 자리 잡은 지점으로 보냅니다.
  const LAND = { daily: 0.14, todo: 0.28, review: 0.24, thread: 0.12, advisor: 0.2, bound: 0.04, life: 0.06 };
  // 장면 밝기와 상관없이 상단 바는 밝게 둘 장면(첫 화면 영상은 밝은 방이라 어두운 상단 바가 오히려 안 보임)
  const HEAD_LIGHT = { intro: true };
  // 머무는 자리: [내용이 자리 잡은 진행도 p, 그대로 멈춰 있을 길이(화면 수), 휴대폰에서 다를 때의 길이]. 2026-12-18
  // 빠르게 넘겨도 움직이는 장면을 놓치지 않게 합니다(토스 홈도 글을 읽는 장면에서만 스크롤을 늦춤).
  //  · 길이만큼 장면이 멈춘 채 스크롤됩니다. 그만큼 index.html의 --len·--phone-len도 늘려야 원래 움직임의 빠르기가 유지됩니다.
  //  · 컴퓨터: 이 자리 둘레에서 휠·트랙패드 속도를 줄입니다(site.js의 MARGIN_PACE).
  //  · 휴대폰·태블릿: 손가락 스크롤은 속도를 바꿀 수 없어, 빠르게 넘기면 이 자리마다 한 번씩 멈춥니다(style.css의 .scene-stop).
  //    손가락으로 한 번 미는 거리(약 450px)보다 자리 사이가 넓어야 건너뛰지 않습니다. 이미 본 자리는 다시 멈추지 않습니다.
  const HOLDS = {
    intro: [[0.72, 0, 0.25], [0.83, 0, 0.25], [0.94, 0, 0.25]],                // 아코디언 세 단계
    daily: [[0.16, 0.25], [0.42, 0]],                                          // 제목 · 이제는 마진으로
    todo: [[0.3, 0], [0.75, 0]],
    review: [[0.43, 0.25], [0.66, 0.2], [0.91, 0.25]],                         // 원고 카드 · 교수님 답 · 다음 미팅
    thread: [[0.12, 0.35], [0.3235, 0.35], [0.5, 0.35], [0.712, 0.35], [0.9, 0.35]], // 음성 · 기록 · 피드백 · 할 일 · 원고
    advisor: [[0.32, 0, 0.15], [0.57, 0, 0.15], [0.88, 0, 0.15]],
    bound: [[0.171, 0], [0.364, 0], [0.478, 0], [0.592, 0], [0.706, 0], [0.82, 0]], // 검은 판 문구 · 방 다섯(FILM에서 머무는 구간의 가운데)
    life: [[0.12, 0.25], [0.35, 0.25], [0.93, 0.25]],                          // 카드 네 장 · 채워진 격자 · 밤 문구
  };
  let metaGen = 0;
  function init() {
    loadMedia();
    $$('[data-words]').forEach(splitWords);

    // 아코디언 본문을 감싸 높이 애니메이션이 되게 합니다.
    $$('.acc-body').forEach(b => {
      const inner = document.createElement('div');
      inner.className = 'acc-inner';
      while (b.firstChild) inner.appendChild(b.firstChild);
      b.appendChild(inner);
    });

    const scenes = $$('[data-scene]').map(el => {
      const els = {};
      $$('[data-el]', el).forEach(n => { els[n.dataset.el] = n; });
      const fn = SCENES[el.dataset.scene];
      const overlap = parseFloat(getComputedStyle(el).marginTop) < 0;
      return { el, update: fn ? fn(el, els) : () => {}, top: 0, len: 1, tone: 'light', overlap, stage: $('.stage', el), prevStage: null, edge: null, animated: !reduce && el.dataset.scene === 'thread', land: LAND[el.dataset.scene] || 0, holds: HOLDS[el.dataset.scene] || [], stops: [], headLight: !!HEAD_LIGHT[el.dataset.scene] };
    });
    scenes.forEach((s, i) => { if (s.overlap && i > 0) s.prevStage = scenes[i - 1].stage; });
    // 스크롤 진행도(q) ↔ 장면 진행도(p). 머무는 길이만큼 p가 멈춥니다. 길이 단위는 화면 수.
    const extra = h => (mobile && h[2] != null ? h[2] : h[1]);
    const held = s => s.holds.reduce((n, h) => n + extra(h), 0);
    const toP = (s, q) => {
      const base = s.len / H - held(s);
      if (!s.holds.length || base <= 0) return q;
      let x = q * s.len / H;
      for (const h of s.holds) { const at = h[0] * base; if (x <= at) break; x -= Math.min(extra(h), x - at); }
      return clamp(x / base);
    };
    const toY = (s, p) => { // 장면 진행도 p가 되는 스크롤 위치(머무는 자리는 그 가운데)
      const base = s.len / H - held(s);
      if (base <= 0) return s.top + s.len * p;
      let x = p * base;
      for (const h of s.holds) { if (h[0] < p) x += extra(h); else if (h[0] === p) x += extra(h) / 2; }
      return s.top + x * H;
    };
    // 휴대폰·태블릿: 머무는 자리마다 멈춤 표식을 둡니다(동작 줄이기에서는 두지 않음)
    let touching = false, stillAt = 0;
    if (coarseTouch && !reduce) {
      document.documentElement.classList.add('has-stops');
      scenes.forEach(s => { s.stops = s.holds.map(h => { const i = document.createElement('i'); i._p = h[0]; i.className = 'scene-stop'; i.setAttribute('aria-hidden', 'true'); s.el.appendChild(i); return i; }); });
      ['touchstart', 'touchend', 'touchcancel'].forEach(t => addEventListener(t, ev => { touching = ev.touches.length > 0; }, { passive: true }));
    }
    // 이미 지나온 표식은 지워, 위로 돌아가거나 다시 볼 때는 멈추지 않게 합니다. 미끄러지는 중에는 건드리지 않고 화면이 멈춘 뒤에만 지웁니다.
    const pruneStops = y => scenes.forEach(s => { s.stops = s.stops.filter(i => { if (s.top + i.offsetTop > y - H * 0.4) return true; i.remove(); return false; }); });
    // 컴퓨터: 머무는 자리 둘레(앞뒤 0.2화면)에서 휠 이동량을 줄입니다. site.js의 Lenis가 휠마다 물어봅니다.
    window.MARGIN_PACE = () => {
      const y = scrollY;
      for (const s of scenes) {
        if (y < s.top - H || y > s.top + s.len + H) continue;
        for (const h of s.holds) if (Math.abs(y - toY(s, h[0])) < (0.2 + extra(h) / 2) * H) return 0.6;
      }
      return 1;
    };

    // 왼쪽 진행 막대: 페이지 전체 진행이 선으로 차고, 장면마다 점, 장면이 바뀌면 이름이 잠깐 뜸
    const rail = $('[data-rail]'), railFill = $('[data-fill]', rail), railLabel = $('[data-label]', rail);
    const railTargets = $$('[data-rail-label]').map((sec, i) => {
      if (!sec.id) sec.id = 'scene-' + (i + 1);
      const a = document.createElement('a');
      a.href = '#' + sec.id; a.setAttribute('aria-label', sec.dataset.railLabel);
      rail.appendChild(a);
      return { sec, a, label: sec.dataset.railLabel };
    });
    let railOn = -1, railTimer = 0;
    initUI();
    // 링크 대상 요소 → 내려앉을 스크롤 위치(장면이면 첫 내용이 보이는 자리). site.js의 같은 페이지 링크 처리에서 씁니다.
    const landY = el => {
      const s = el && scenes.find(x => x.el === el);
      return s ? Math.round(toY(s, s.land)) : null; // 장면 안의 표식(#s-record 등)은 표식 자리 그대로
    };
    window.MARGIN_LAND = landY;

    const footer = $('#footer');
    const root = document.documentElement;
    const stageProbe = $('.stage');
    const coarse = matchMedia('(pointer: coarse)').matches;
    let footerTop = Infinity, layoutDirty = true;
    const measure = () => {
      W = innerWidth; mobile = W < 768;
      // 장면 무대는 100svh입니다. 휴대폰에서 innerHeight(주소창에 따라 바뀜) 대신 무대 높이를 기준으로 삼아 진행도가 튀지 않게 합니다.
      H = (stageProbe && stageProbe.offsetHeight) || innerHeight;
      GNB = parseFloat(getComputedStyle(root).getPropertyValue('--gnb-h')) || 64;
      resizers.forEach(f => f());
      scenes.forEach(s => {
        s.top = s.el.getBoundingClientRect().top + scrollY;
        s.len = Math.max(1, s.el.offsetHeight - H);
        s.stops.forEach(i => { i.style.top = Math.round(toY(s, i._p) - s.top) + 'px'; });
        // 장면 안의 링크 자리(#s-record 등)도 장면 진행도에 맞춤
        $$('.anchor-mark[data-at]', s.el).forEach(m => { m.style.top = Math.round(toY(s, +m.dataset.at) - s.top) + 'px'; });
      });
      footerTop = footer ? footer.getBoundingClientRect().top + scrollY : Infinity; // 매 프레임 읽지 않도록 여기서만 잼
      const maxY = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      railTargets.forEach(r => {
        r.top = r.sec.getBoundingClientRect().top + scrollY; r.bottom = r.top + r.sec.offsetHeight;
        r.pos = clamp(r.top / maxY);
      });
      rail._max = maxY;
      layoutDirty = true;
    };
    measure();
    let lastRW = innerWidth;
    addEventListener('resize', () => {
      // 휴대폰 주소창이 접히고 펴질 때(폭은 그대로)는 다시 재지 않습니다. 무대·장면 길이는 그대로입니다.
      if (coarse && innerWidth === lastRW) return;
      lastRW = innerWidth; measure();
    });
    addEventListener('load', measure);
    addEventListener('pageshow', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    const mainEl = $('main');
    if (mainEl && 'ResizeObserver' in window) {
      let lastMainH = mainEl.offsetHeight;
      new ResizeObserver(() => {
        const h = mainEl.offsetHeight;
        if (Math.abs(h - lastMainH) > 2) { lastMainH = h; measure(); }
      }).observe(mainEl);
    }

    // 아코디언 제목을 단추로 바꿈: 누르면 그 항목이 펼쳐지는 자리로 스크롤합니다.
    const go = y => (window.lenis ? window.lenis.scrollTo(y, { duration: 0.58 }) : scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }));
    [['intro', [0.7, 0.81, 0.92]], ['advisor', [0.28, 0.57, 0.84]]].forEach(([name, ps]) => {
      const s = scenes.find(x => x.el.dataset.scene === name);
      if (!s) return;
      $$('.acc-item', s.el).forEach((li, i) => {
        const h3 = $('h3', li);
        if (!h3 || ps[i] == null || $('.acc-btn', h3)) return;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'acc-btn'; b.setAttribute('aria-expanded', String(li.classList.contains('on')));
        while (h3.firstChild) b.appendChild(h3.firstChild);
        h3.appendChild(b);
        b.addEventListener('click', () => go(toY(s, ps[i])));
      });
    });
    // 03 카드: 카드 아무 곳이나 눌러도 아래 링크로 이동(카드 안 목업 단추는 그대로 동작)
    $$('.card').forEach(c => {
      const a = $('.card-link', c);
      if (!a) return;
      c.addEventListener('click', ev => {
        if (ev.target.closest('a, button, input, label, [role="checkbox"], [role="radio"], .ds-row') || String(getSelection()).trim()) return;
        a.click();
      });
    });

    // 일반 흐름 등장
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.2 });
    $$('[data-reveal]').forEach(el => {
      el.style.setProperty('--i', [...el.parentElement.children].filter(c => c.hasAttribute('data-reveal')).indexOf(el));
      io.observe(el);
    });

    // 자동 재생 영상은 보일 때만 재생
    const vio = new IntersectionObserver(entries => {
      entries.forEach(en => { const v = en.target; v._inView = en.isIntersecting; if (en.isIntersecting && !reduce && !v.closest('[data-hold]')) v.play().catch(() => {}); else v.pause(); });
    });
    autoVideos.forEach(v => vio.observe(v));
    // 늦게 불러온 영상도 범위 밖 장면의 끝 상태(처음/마지막 프레임)를 다시 그리게 합니다.
    $$('.slot[data-scrub] video').forEach(v => v.addEventListener('loadedmetadata', () => { v.pause(); frameDirty = true; metaGen++; }));
    // 탭을 다시 보면 멈춰 있던 프레임을 새로 그림
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { frameDirty = true; layoutDirty = true; } });

    const gnb = $('[data-gnb]');
    let lastTickY = -1, lastMeta = 0;
    const tick = time => {
      // 부드러운 스크롤(Lenis)을 같은 프레임 맨 앞에서 진행시켜, 장면이 늘 이번 프레임의 스크롤 위치로 그려지게 합니다.
      if (window.lenis && !window.lenis.options.autoRaf) window.lenis.raf(time);
      const y = scrollY;
      if (metaGen !== lastMeta) { lastMeta = metaGen; scenes.forEach(s => { s.edge = null; }); }
      // 스크롤도, 영상 프레임도, 크기도 그대로면 장면 계산을 건너뜁니다(시간으로 움직이는 장면만 계속 그림).
      const moved = y !== lastTickY || frameDirty || layoutDirty;
      if (y !== lastTickY || touching) stillAt = time; else if (stillAt && time - stillAt > 400) { stillAt = 0; pruneStops(y); }
      frameDirty = false; layoutDirty = false; lastTickY = y;
      let tone = 'light', night = false, headTone = 'light';
      const mid = y + H / 2, head = y + GNB / 2;
      scenes.forEach(s => {
        if (s.overlap && s.stage) {
          // 실제 화면 기준 위치(getBoundingClientRect().top)로 맞물림을 판정해 s.top 어긋남·Safari 주소창/즐겨찾기 바 변화에도 두 휴대폰이 겹치지 않게 합니다.
          const on = s.el.getBoundingClientRect().top <= 0.5;
          const vis = on ? 'visible' : 'hidden';
          if (s.stage.style.visibility !== vis) s.stage.style.visibility = vis;
          if (s.prevStage) {
            const pvis = on ? 'hidden' : 'visible';
            if (s.prevStage.style.visibility !== pvis) s.prevStage.style.visibility = pvis;
          }
        }
        if (y > s.top - H && y < s.top + s.len + H) {
          s.edge = 0;
          if (moved || s.animated) s.tone = s.update(toP(s, clamp((y - s.top) / s.len)), time, clamp((y - s.top - s.len) / H), clamp((y - s.top + H) / H)) || 'light';
          const t = s.tone === 'night' ? 'dark' : s.tone;
          if (mid >= s.top && mid < s.top + s.len + H) tone = t;
          // 상단 바는 화면 가운데가 아니라 상단 바 바로 아래에 있는 무대의 밝기를 따름(장면이 바뀌는 반 화면 동안 어긋나지 않게)
          if (head >= s.top && head < s.top + s.len + H) headTone = s.headLight ? 'light' : t;
          // night: 어두운 화면이 무대를 다 덮음. 고정된 동안 휴대폰 주소창 아래 틈도 어둡게
          if (s.tone === 'night' && y >= s.top && y <= s.top + s.len) night = true;
        } else {
          // 범위를 벗어난 장면은 끝 상태(위쪽에 남으면 마지막, 아래쪽이면 처음)로 한 번 정리합니다.
          // 빠른 스크롤·Home/End·앵커 이동 뒤 중간 상태로 남아 있다가 되돌아올 때 잠깐 보이던 문제 방지
          const edge = y <= s.top - H ? -1 : 1;
          if (s.edge !== edge) { s.edge = edge; const k = edge < 0 ? 0 : 1; s.tone = s.update(k, time, k, k) || 'light'; }
        }
      });
      if (moved) {
        if (mid >= footerTop) tone = 'dark';
        rail.classList.toggle('away', y < scenes[0].len * 0.6 || y + H * 0.6 >= footerTop);
        if (document.body.dataset.tone !== tone) document.body.dataset.tone = tone;
        // 상단 바: 어두운 화면이 무대를 다 덮었거나 어두운 하단이 상단 바 아래로 오면 어두운 판(토스 dark 값)
        if (gnb) gnb.classList.toggle('tone-dark', headTone === 'dark' || y + GNB >= footerTop);
        // 휴대폰 주소창이 접혀 무대(100svh) 아래로 생기는 틈을 어두운 장면·어두운 하단에서는 어둡게
        root.classList.toggle('strip-dark', night || y + H >= footerTop);

        railFill.style.setProperty('--p', clamp(y / (rail._max || 1)));
        let on = -1;
        railTargets.forEach((r, i) => {
          const a = mid >= r.top && mid < r.bottom; if (a) on = i;
          if (r.a.classList.contains('on') !== a) { r.a.classList.toggle('on', a); r.a.toggleAttribute('aria-current', a); if (a) r.a.setAttribute('aria-current', 'location'); }
          r.a.classList.toggle('done', mid >= r.bottom);
        });
        if (on !== railOn) {
          railOn = on;
          if (on >= 0) {
            railLabel.textContent = railTargets[on].label;
            railLabel.style.setProperty('--y', railTargets[on].pos * 100 + '%');
            rail.classList.add('show'); clearTimeout(railTimer);
            railTimer = setTimeout(() => rail.classList.remove('show'), 1600);
          }
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target && landY(target) != null) {
      const fix = () => {
        const s = scenes.find(x => x.el === target);
        if (!s || Math.abs(scrollY - s.top) > 8) return; // 이미 사용자가 움직였으면 그대로 둠
        const y2 = landY(target);
        if (window.lenis) window.lenis.scrollTo(y2, { immediate: true, force: true }); else scrollTo(0, y2);
      };
      requestAnimationFrame(fix);
      addEventListener('load', () => { measure(); fix(); }, { once: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
