/*
 * 세부 페이지 UI 목업 움직임 (mock.css·padding.css와 짝, vendor/motion.js 필요)
 *
 * 구조
 *  - .dm-stage[data-mock="이름"] 하나가 목업 하나입니다. 안의 .dm-scene.pd는 패딩(마진 디자인 시스템) 실제 부품으로 그린 화면 조각입니다.
 *  - fit: 장면을 설계 폭(data-aw, 무대가 560px보다 좁으면 data-aw-m)으로 그리고 무대 폭에 맞춰 키웁니다. 동작 줄이기에서도 실행합니다.
 *  - 화면에 들어오면 SCRIPTS[이름].seq가 만든 타임라인(Motion animate(sequence))을 반복 재생합니다.
 *    B.go(요소, 키프레임, {duration, at, next}): at이 없으면 앞 줄 끝에서, next가 있으면 그만큼만 기다린 뒤 다음 줄이 시작합니다.
 *  - 사용자가 목업 안을 누르면(세그먼트, 체크박스 등) 자동 재생을 멈추고 끝난 상태에서 직접 만져 볼 수 있습니다. 오른쪽 아래 ↻로 다시 재생합니다.
 *  - 탭 안의 목업(.tab-media)은 그 탭이 열릴 때 처음부터 재생합니다.
 */
(() => {
  const stages = [...document.querySelectorAll('.dm-stage[data-mock]')];
  if (!stages.length) return;

  /* ---------- 배율 맞추기 (항상) ---------- */
  function fit(stage) {
    const sc = stage.querySelector('.dm-scene'); if (!sc) return;
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    const rawAw = +sc.dataset.aw || 520;
    const aw = +((w < Math.min(560, rawAw) && sc.dataset.awM) || rawAw);
    const ah = +sc.dataset.ah || 0;
    const z = ah ? Math.min(w / aw, h / ah) : w / aw;
    sc.style.left = ((w - aw * z) / 2).toFixed(1) + 'px';
    sc.style.setProperty('--aw', aw);
    sc.style.setProperty('--sh', (h / z).toFixed(2));
    sc.style.setProperty('--z', z.toFixed(4));
  }
  // 세그먼트 렌즈 자리(React에서는 부품이 재서 넣는 값)
  const segItems = seg => [...seg.querySelectorAll('.ds-segmented-item')];
  const segBox = (seg, i) => { const b = segItems(seg)[i]; return b ? { x: b.offsetLeft + 'px', w: b.offsetWidth + 'px' } : { x: '0px', w: '0px' }; };
  function segPlace(seg, i) {
    if (i == null) i = Math.max(0, segItems(seg).findIndex(b => b.getAttribute('aria-checked') === 'true'));
    const p = segBox(seg, i); seg.style.setProperty('--_x', p.x); seg.style.setProperty('--_w', p.w);
  }
  stages.forEach(s => { fit(s); s.querySelectorAll('.ds-segmented').forEach(seg => segPlace(seg)); });

  const M = window.Motion;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animateOn = !!M && !reduce;

  const E = [0.22, 0.8, 0.2, 1];      // 기본 감속
  const IO = [0.45, 0, 0.2, 1];       // 손가락 이동
  const BACK = [0.34, 1.45, 0.64, 1]; // 살짝 튀는 등장
  const CURSOR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 3.2l13.3 7.9-6 1.3 3.2 7-2.7 1.3-3.2-7.1-4.6 4.2z" fill="#191f28" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  const REPLAY = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 1 0 1.7-4M2.5 2.5v3h3"/></svg>';
  const vis = el => !!el && el.offsetParent !== null;
  // 동작 줄이기 모드에서는 애니메이션 대신 끝 상태만 즉시 적용
  function instantAnimate(target, props) {
    const els = Array.isArray(target) ? target : target ? [target] : [];
    els.forEach(el => {
      if (!el || !el.style) return;
      const tf = [];
      for (const [k, raw] of Object.entries(props)) {
        const v = Array.isArray(raw) ? raw[raw.length - 1] : raw;
        if (v == null) continue;
        if (k.startsWith('--')) el.style.setProperty(k, String(v));
        else if (k === 'x') tf.push(`translateX(${typeof v === 'number' ? v + 'px' : v})`);
        else if (k === 'y') tf.push(`translateY(${typeof v === 'number' ? v + 'px' : v})`);
        else if (k === 'scale') tf.push(`scale(${v})`);
        else el.style[k] = typeof v === 'number' && k !== 'opacity' ? v + 'px' : String(v);
      }
      if (tf.length) el.style.transform = tf.join(' ');
    });
  }
  // 체크박스(Montage 원본 마크업의 두 상태). row가 참이면 줄에 끝낸 표시(data-done)도 겁니다
  function checkEl(btn, on, row = true) {
    btn.setAttribute('aria-checked', String(on));
    btn.classList.toggle('css-d5xx59', on); btn.classList.toggle('css-1rc6b5s', !on);
    const r = row && btn.closest('.ds-row'); if (r) r.toggleAttribute('data-done', on);
  }

  /* ---------- 타임라인 만들기 ---------- */
  function builder(stage) {
    const scene = stage.querySelector('.dm-scene');
    let cur = scene.querySelector('.dm-cursor');
    if (!cur) { cur = document.createElement('div'); cur.className = 'dm-cursor'; cur.innerHTML = CURSOR; scene.appendChild(cur); }
    const rr = scene.getBoundingClientRect();
    const k = rr.width / (scene.offsetWidth || rr.width) || 1; // 장면 배율(탭 화면의 살짝 커진 상태 포함)
    const pos = (el, ax = 0.5, ay = 0.5) => { const b = el.getBoundingClientRect(); return { x: (b.left - rr.left + b.width * ax) / k, y: (b.top - rr.top + b.height * ay) / k }; };
    const cs = getComputedStyle(scene);
    const seq = [], mvs = new Map(), typed = new Map(), said = new Map(), flips = new Map();
    let t = 0, nocur = false;
    const list = el => (el == null ? [] : Array.isArray(el) ? el.filter(Boolean) : [el]);
    const B = {
      stage, scene, cur, pos, seq,
      q: s => scene.querySelector(s),
      qa: s => [...scene.querySelectorAll(s)],
      tok: name => cs.getPropertyValue(name).trim(),            // 토큰 값 읽기
      rgba: (name, a) => `rgba(${cs.getPropertyValue(name).trim()}, ${a})`, // --…-rgb 토큰 + 투명도
      color: el => getComputedStyle(el).color,
      get t() { return t; },
      to(v) { t = v; return B; },
      wait(d) { t += d; return B; },
      go(el, kf, o = {}) {
        const els = list(el); if (!els.length) return B;
        const { next, stag, ...rest } = o;
        const d = rest.duration ?? 0.5, at = rest.at ?? t;
        const opts = { ease: E, ...rest, duration: d, at };
        if (stag && els.length > 1) opts.delay = M.stagger(stag);
        seq.push([els.length === 1 ? els[0] : els, kf, opts]);
        t = at + (next ?? d + (stag ? stag * (els.length - 1) : 0));
        return B;
      },
      set(el, kf) { const els = list(el); if (els.length) seq.push([els.length === 1 ? els[0] : els, kf, { duration: 0.001, at: 0 }]); return B; },
      show(el, o = {}) { const { y = 12, x = 0, s = 0.98, ...r } = o; const kf = { opacity: [0, 1] }; if (y) kf.y = [y, 0]; if (x) kf.x = [x, 0]; if (s !== 1) kf.scale = [s, 1]; return B.go(el, kf, { duration: 0.5, ...r }); },
      pop(el, o = {}) { return B.go(el, { opacity: [0, 1], scale: [0.86, 1] }, { duration: 0.45, ease: BACK, ...o }); },
      hide(el, o = {}) { return B.go(el, { opacity: [1, 0] }, { duration: 0.3, ...o }); },
      // 접힘·펼침(높이 대신 max-height와 위아래 여백)
      fold(el, open, o = {}) {
        const { h = '6em', py = '0px', my = '0px', ...r } = o;
        const shut = { opacity: 0, maxHeight: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px' };
        const full = { opacity: 1, maxHeight: h, paddingTop: py, paddingBottom: py, marginTop: my, marginBottom: my };
        const a = open ? shut : full, b = open ? full : shut;
        return B.go(el, Object.fromEntries(Object.keys(a).map(key => [key, [a[key], b[key]]])), { duration: 0.45, ease: IO, ...r });
      },
      // 숫자
      num(el, a, b, o = {}) {
        let mv = mvs.get(el);
        if (!mv) { mv = M.motionValue(a); mv.on('change', v => { el.textContent = Math.round(v).toLocaleString('ko-KR'); }); mvs.set(el, mv); el.textContent = Math.round(a).toLocaleString('ko-KR'); seq.push([mv, [a, a], { duration: 0.001, at: 0 }]); }
        return B.go(mv, [a, b], { duration: 0.6, ease: 'easeOut', ...o });
      },
      // 시계(분:초)
      clock(el, a, b, o = {}) {
        const mv = M.motionValue(a); const put = v => { const s = Math.round(v); el.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
        mv.on('change', put); put(a); return B.go(mv, [a, b], { ease: 'linear', ...o });
      },
      // 글자가 왼쪽부터 드러남
      wipe(el, o = {}) { return B.go(el, { opacity: [1, 1], clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, { duration: 0.9, ease: 'linear', ...o }); },
      // 진짜 타자: 글자를 한 자씩(입력칸이면 value)
      typeText(el, o = {}) {
        const inp = el.tagName === 'INPUT';
        const full = el.dataset.full ?? (el.dataset.full = inp ? el.value : el.textContent);
        const put = v => { const s = full.slice(0, Math.round(v)); if (inp) el.value = s; else el.textContent = s; };
        let mv = typed.get(el);
        if (!mv) { mv = M.motionValue(full.length); mv.on('change', put); typed.set(el, mv); put(full.length); seq.push([mv, [0, 0], { duration: 0.001, at: 0 }]); }
        return B.go(mv, [0, full.length], { duration: Math.min(2.4, Math.max(0.5, full.length * 0.06)), ease: 'linear', ...o });
      },
      // 문구 바꾸기
      say(el, texts, i, o = {}) {
        let st = said.get(el);
        if (texts) texts = texts.map(window.MT || (s => s)); // 일본어 화면이면 사전으로(lang.js·i18n.js)
        if (!st) { st = { mv: M.motionValue(0), i: 0 }; st.mv.on('change', v => { el.textContent = texts[Math.round(v)]; }); said.set(el, st); el.textContent = texts[0]; seq.push([st.mv, [0, 0], { duration: 0.001, at: 0 }]); }
        if (i === st.i) return B;
        const from = st.i; st.i = i;
        return B.go(st.mv, [from, i], { duration: 0.001, next: 0, ...o });
      },
      // 상태 켜고 끄기: apply(참/거짓)를 그 시각에 부름. 0초에는 거짓으로 돌아가 반복해도 처음 상태에서 시작
      flip(el, apply, on, o = {}) {
        let st = flips.get(el);
        if (!st) { st = { mv: M.motionValue(0), v: 0 }; st.mv.on('change', v => apply(v >= 0.5)); apply(false); flips.set(el, st); seq.push([st.mv, [0, 0], { duration: 0.001, at: 0 }]); }
        const to = on ? 1 : 0; if (st.v === to) return B;
        const from = st.v; st.v = to;
        return B.go(st.mv, [from, to], { duration: 0.001, next: 0, ...o });
      },
      check(btn, on, o = {}) { const { row = true, ...r } = o; return B.flip(btn, v => checkEl(btn, v, row), on, r); },
      // 세그먼트: 처음 눌린 칸 정하기 · 바꾸기(렌즈가 미끄러지고 글자색이 바뀜)
      segStart(seg, i) {
        const items = segItems(seg), on = items.find(b => b.getAttribute('aria-checked') === 'true') || items[0], off = items.find(b => b !== on) || items[0];
        seg._c = { on: B.color(on), off: B.color(off) }; seg._i = i;
        const p = segBox(seg, i); B.set(seg, { '--_x': p.x, '--_w': p.w });
        items.forEach((b, j) => B.set(b, { color: j === i ? seg._c.on : seg._c.off }));
        return B;
      },
      segSwitch(seg, i, o = {}) {
        const items = segItems(seg), from = seg._i ?? 0, a = segBox(seg, from), b = segBox(seg, i), at = o.at ?? t;
        B.go(seg, { '--_x': [a.x, b.x], '--_w': [a.w, b.w] }, { duration: 0.38, ease: IO, at, next: 0 });
        items.forEach((el, j) => { if (j === i || j === from) B.go(el, { color: j === i ? [seg._c.off, seg._c.on] : [seg._c.on, seg._c.off] }, { duration: 0.25, at, next: 0 }); });
        seg._i = i; t = at + (o.next ?? 0.38); return B;
      },
      // 손가락(대상이 안 보이는 배치(휴대폰)에서는 손가락 연출을 건너뜀)
      curFrom(ax, ay, first) { nocur = !!first && !vis(first); if (nocur) return B; const p = { x: scene.offsetWidth * ax, y: scene.offsetHeight * ay }; return B.go(cur, { x: [p.x, p.x], y: [p.y, p.y], opacity: [0, 1], scale: [1, 1] }, { duration: 0.3 }); },
      curTo(el, o = {}) { if (nocur || !vis(el)) return B; const { ax = 0.5, ay = 0.5, ...r } = o; const p = pos(el, ax, ay); return B.go(cur, { x: p.x - 6, y: p.y - 3 }, { duration: 0.75, ease: IO, ...r }); },
      click(target, o = {}) { const at = t; if (!nocur) B.go(cur, { scale: [1, 0.8, 1] }, { duration: 0.3, at, next: 0 }); if (target) B.go(target, { scale: [1, 0.97, 1] }, { duration: 0.3, at, next: 0 }); t = at + 0.3 + (o.after ?? 0.1); return B; },
      curOut(o = {}) { if (nocur) return B; return B.go(cur, { opacity: [1, 0] }, { duration: 0.3, ...o }); },
    };
    return B;
  }

  /* ---------- 재생 · 멈춤 · 사용자 조작 ---------- */
  function start(stage) {
    const S = SCRIPTS[stage.dataset.mock]; if (!S) return;
    // 처음 한 번 원래 인라인 스타일을 적어 두고, 다시 만들 때마다 그 상태로 되돌림
    if (!stage._styles) stage._styles = [...stage.querySelectorAll('.dm-scene *')].map(el => [el, el.getAttribute('style')]);
    if (stage._ctl) { stage._ctl.cancel(); stage._styles.forEach(([el, st]) => (st == null ? el.removeAttribute('style') : el.setAttribute('style', st))); }
    const B = builder(stage);
    B.go(B.scene, { opacity: [0, 1] }, { duration: 0.45, at: 0, next: 0 });
    B.to(0.15);
    S.seq(B);
    stage._end = B.t;
    B.wait(S.hold ?? 2.6);
    B.go(B.scene, { opacity: [1, 0] }, { duration: 0.45 });
    stage._ctl = M.animate(B.seq, { repeat: Infinity, repeatDelay: 0.2 });
    if (!stage._bound) { stage._bound = true; S.bind?.(stage, api(stage)); }
  }
  const api = stage => ({
    stage, q: s => stage.querySelector(s), qa: s => [...stage.querySelectorAll(s)],
    animate: animateOn ? M.animate : instantAnimate,
    user() {
      if (!animateOn || stage.classList.contains('user')) return;
      stage.classList.add('user');
      const c = stage._ctl; if (c) { c.pause(); c.time = stage._end; }
      const cur = stage.querySelector('.dm-cursor'); if (cur) M.animate(cur, { opacity: 0 }, { duration: 0.2 });
    },
    seg(seg, i) { // 사용자가 세그먼트를 누름
      const items = segItems(seg);
      items.forEach((b, j) => {
        b.setAttribute('aria-checked', String(j === i));
        b.style.color = '';
        if (animateOn && seg._c) M.animate(b, { color: j === i ? seg._c.on : seg._c.off }, { duration: 0.2 });
      });
      const p = segBox(seg, i);
      if (animateOn) M.animate(seg, { '--_x': p.x, '--_w': p.w }, { duration: 0.3, ease: IO });
      else { seg.style.setProperty('--_x', p.x); seg.style.setProperty('--_w', p.w); }
    },
    check(btn, on, row = true) { checkEl(btn, on, row); },
  });
  function replay(stage) {
    stage.classList.remove('user');
    SCRIPTS[stage.dataset.mock]?.reset?.(stage, api(stage));
    if (animateOn) start(stage);
  }

  // 목업 안 빈 링크(#)가 남아 있더라도 맨 위로 튀지 않게 방어
  stages.forEach(stage => {
    stage.querySelectorAll('a[href="#"]').forEach(a => a.addEventListener('click', e => e.preventDefault()));
  });

  // 크기가 바뀌면(폭 변화 시에만) 배율과 손가락·날아가는 위치를 다시 계산
  let rt = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    clearTimeout(rt);
    rt = setTimeout(() => stages.forEach(s => {
      fit(s); s.querySelectorAll('.ds-segmented').forEach(seg => segPlace(seg));
      if (animateOn && s._ctl && !s.classList.contains('user')) { const playing = s._ctl.state !== 'paused'; start(s); if (!playing) s._ctl.pause(); }
    }), 200);
  });

  /* ================= 목업별 타임라인 ================= */
  const SCRIPTS = {
    /* ---------- 첫 페이지(index.html) 카드 3장 ---------- */
    /* 받은 피드백이 할 일로: 카톡 말풍선 → 할 일이 차례로 생기고 손가락이 둘을 끝냄 */
    homeTodo: {
      hold: 2.4,
      seq(B) {
        const msg = B.q('.h1-msg'), sheet = B.q('.h1-todo'), rows = B.qa('.h1-todo li'), n = B.q('.h1-n'), cbs = B.qa('.h1-todo [data-component="checkbox"]');
        B.num(n, 0, 0, { duration: 0.01, at: 0, next: 0 }).to(0.15);
        B.show(msg, { y: -10, s: 0.96, duration: 0.55, next: 0.35 });
        B.show(sheet, { y: 14, duration: 0.55, next: 0.25 });
        rows.forEach((r, i) => { B.show(r, { y: 8, s: 1, duration: 0.35, next: 0 }); B.num(n, i, i + 1, { duration: 0.3, next: 0.28 }); });
        B.wait(0.3);
        B.curFrom(0.85, 0.9, cbs[0]).curTo(cbs[0]).click(cbs[0], { after: 0 }).check(cbs[0], true).wait(0.35);
        B.curTo(cbs[1], { duration: 0.45 }).click(cbs[1], { after: 0 }).check(cbs[1], true).wait(0.3);
        B.curOut();
      },
      bind(stage, A) { A.qa('.h1-todo [data-component="checkbox"]').forEach(cb => cb.addEventListener('click', () => { A.user(); A.check(cb, cb.getAttribute('aria-checked') !== 'true'); })); },
      reset(stage, A) { A.qa('.h1-todo [data-component="checkbox"]').forEach(cb => A.check(cb, false)); },
    },

    /* 수정 전후: 고칠 말에 빨간 줄 → '수정 후'를 누르면 새 문장이 써지고 반영 표시 */
    homeDiff: {
      seq(B) {
        const sheet = B.q('.h2-sheet'), seg = B.q('.ds-segmented'), del = B.q('.h2-doc del'), ins = B.q('.h2-doc ins'), foot = B.q('.h2-foot');
        const ink = B.color(B.q('.h2-doc p:not(.mk-overline)')), clear = 'rgba(0, 0, 0, 0)';
        const v = B.stage._h2 = { ink, clear, delBg: getComputedStyle(del).backgroundColor, delInk: getComputedStyle(del).color, danger: B.tok('--danger') || getComputedStyle(del).color, insBg: getComputedStyle(ins).backgroundColor };
        B.set(del, { backgroundColor: clear, textDecorationColor: clear, color: ink }).set(ins, { backgroundColor: clear });
        B.segStart(seg, 0);
        B.typeText(ins, { duration: 0.001, at: 0, next: 0 }).to(0.15);
        B.show(sheet, { y: 18, duration: 0.6, next: 0.5 });
        B.go(del, { backgroundColor: [clear, v.delBg], textDecorationColor: [clear, v.danger], color: [ink, v.delInk] }, { duration: 0.5, next: 0.5 });
        const after = segItems(seg)[1];
        B.curFrom(0.55, 0.9, after).curTo(after).click(null, { after: 0 });
        B.segSwitch(seg, 1, { next: 0.1 });
        B.go(ins, { backgroundColor: [clear, v.insBg] }, { duration: 0.3, next: 0 });
        B.typeText(ins, { next: 0.2 });
        B.curOut({ next: 0 });
        B.show(foot, { y: 8, s: 1 });
      },
      bind(stage, A) {
        const seg = A.q('.ds-segmented'), del = A.q('.h2-doc del'), ins = A.q('.h2-doc ins');
        const ensureColors = () => {
          if (stage._h2) return stage._h2;
          const scene = stage.querySelector('.dm-scene');
          const cs = getComputedStyle(scene);
          return (stage._h2 = {
            ink: getComputedStyle(A.q('.h2-doc p:not(.mk-overline)')).color,
            clear: 'rgba(0, 0, 0, 0)',
            delBg: getComputedStyle(del).backgroundColor,
            delInk: getComputedStyle(del).color,
            danger: cs.getPropertyValue('--danger').trim() || getComputedStyle(del).color,
            insBg: getComputedStyle(ins).backgroundColor,
          });
        };
        segItems(seg).forEach((b, i) => b.addEventListener('click', () => {
          A.user(); A.seg(seg, i);
          const v = ensureColors();
          ins.style.display = i ? '' : 'none';
          A.animate(del, i ? { backgroundColor: v.delBg, textDecorationColor: v.danger, color: v.delInk } : { backgroundColor: v.clear, textDecorationColor: v.clear, color: v.ink }, { duration: 0.25 });
        }));
      },
      reset(stage, A) { segItems(A.q('.ds-segmented')).forEach((b, i) => b.setAttribute('aria-checked', String(i === 0))); A.q('.h2-doc ins').style.display = ''; },
    },

    /* 다음 미팅 준비: 가져갈 것이 차례로 챙겨지고 막대가 차오른 뒤 연구 도우미가 알려 줌 */
    homePrep: {
      seq(B) {
        const sheet = B.q('.h3-sheet'), rows = B.qa('.h3-sheet li'), cbs = B.qa('.h3-sheet [data-component="checkbox"]'), track = B.q('.h3-track'), n = B.q('.h3-n'), done = B.q('.h3-done');
        const k = 100 / cbs.length;
        B.set(track, { '--progress-indicator-transform': 'translateX(-100%)' });
        B.num(n, 0, 0, { duration: 0.01, at: 0, next: 0 }).to(0.15);
        B.show(sheet, { y: 16, duration: 0.6, next: 0.2 });
        B.go(rows, { opacity: [0, 1], y: [8, 0] }, { duration: 0.35, stag: 0.12, next: 0.75 });
        cbs.forEach((cb, i) => {
          const at = B.t;
          B.check(cb, true, { row: false, at });
          B.go(cb, { scale: [0.85, 1] }, { duration: 0.35, ease: BACK, at, next: 0 });
          B.num(n, i, i + 1, { duration: 0.3, at, next: 0 });
          B.go(track, { '--progress-indicator-transform': [`translateX(-${100 - i * k}%)`, `translateX(-${100 - (i + 1) * k}%)`] }, { duration: 0.4, at, next: 0 });
          B.to(at + 0.5);
        });
        B.wait(0.2).show(done, { y: 12, s: 0.95 });
      },
      bind(stage, A) {
        const cbs = A.qa('.h3-sheet [data-component="checkbox"]');
        cbs.forEach(cb => cb.addEventListener('click', () => {
          A.user(); A.check(cb, cb.getAttribute('aria-checked') !== 'true', false);
          const c = cbs.filter(x => x.getAttribute('aria-checked') === 'true').length;
          A.q('.h3-n').textContent = c;
          A.animate(A.q('.h3-track'), { '--progress-indicator-transform': `translateX(-${100 - c * 100 / cbs.length}%)` }, { duration: 0.35, ease: E });
        }));
      },
      reset(stage, A) { A.qa('.h3-sheet [data-component="checkbox"]').forEach(cb => A.check(cb, false, false)); },
    },


    /* 미팅 01 받아쓴 글: 말한 사람별로 받아쓰고, AI 다듬기로 군말을 덜고 용어를 바로잡음 */
    meet01: {
      seq(B) {
        const sheet = B.q('.m1-sheet'), lines = B.qa('.m1-lines li'), f = B.qa('.m1-f'), s = B.q('.m1-term s'), mk = B.q('.m1-term mark');
        const rec = B.q('.m1-rec'), chips = B.qa('.m1-chips li'), seg = B.q('.ds-segmented');
        B.set(f, { maxWidth: '6em' }).set(s, { maxWidth: '4em' }).set(mk, { maxWidth: '0em', opacity: 0 });
        B.segStart(seg, 1);
        B.clock(B.q('.mk-timer'), 3124, 3134, { duration: 10, at: 0, next: 0 });
        B.show(sheet, { y: 18, duration: 0.7, next: 0.25 });
        B.show(rec, { y: 14, next: 0.5 });
        lines.forEach(li => B.show(li, { y: 8, next: 0.55 }));
        B.wait(0.5);
        B.segSwitch(seg, 0, { next: 0.15 });
        B.go(f, { maxWidth: ['6em', '0em'], opacity: [1, 0] }, { duration: 0.5, stag: 0.12, next: 0.3 });
        B.show(chips[0], { x: 14, y: 0, next: 0.5 });
        B.go(s, { maxWidth: ['4em', '0em'], opacity: [1, 0] }, { duration: 0.4, next: 0 });
        B.go(mk, { maxWidth: ['0em', '4em'], opacity: [0, 1] }, { duration: 0.45, at: B.t + 0.12, next: 0.3 });
        B.show(chips[1], { x: 14, y: 0 });
      },
      bind(stage, A) {
        const seg = A.q('.ds-segmented');
        segItems(seg).forEach((b, i) => b.addEventListener('click', () => {
          A.user(); A.seg(seg, i);
          const raw = i === 1;
          A.animate(A.qa('.m1-f'), { maxWidth: raw ? '6em' : '0em', opacity: raw ? 1 : 0 }, { duration: 0.4, ease: E });
          A.animate(A.q('.m1-term s'), { maxWidth: raw ? '4em' : '0em', opacity: raw ? 1 : 0 }, { duration: 0.4, ease: E });
          A.animate(A.q('.m1-term mark'), { maxWidth: raw ? '0em' : '4em', opacity: raw ? 0 : 1 }, { duration: 0.4, ease: E });
        }));
      },
      reset(stage, A) { segItems(A.q('.ds-segmented')).forEach((b, i) => b.setAttribute('aria-checked', String(i === 0))); },
    },

    /* 미팅 02a 세 줄 요약: 미팅이 끝나면 요약 세 줄이 AI 반짝임 뒤에 차례로 */
    meet02a: {
      seq(B) {
        const phone = B.q('.dm-phone'), pop = B.q('.m2a-pop'), lis = B.qa('.m2a-sum li');
        B.go(phone, { opacity: [0, 1], y: [40, 0] }, { duration: 0.8, next: 0.3 });
        B.go(pop, { opacity: [0, 1], x: [-18, 0], scale: [0.95, 1] }, { duration: 0.5, ease: BACK, next: 0.3 });
        B.go(lis.map(li => li.querySelector('.dsx-ai-bar')), { opacity: [0, 1] }, { duration: 0.3, stag: 0.08, next: 0.9 });
        B.go(pop, { opacity: [1, 0], y: [0, -8] }, { duration: 0.35, next: 0 });
        lis.forEach(li => {
          B.go(li.querySelector('.dsx-ai-bar'), { opacity: [1, 0] }, { duration: 0.25, next: 0 });
          B.go(li.querySelector('.m2a-line'), { opacity: [0, 1], x: [-6, 0] }, { duration: 0.4, next: 0.45 });
        });
        B.show(B.q('.m2a-badges'), { y: 6, next: 0.25 });
        B.show(B.q('.m2a-rows'), { y: 10 });
      },
      bind(stage, A) {
        A.qa('.m2a-sum li').forEach(li => {
          const btn = li.querySelector('.m2a-btn') || li;
          btn.addEventListener('click', () => {
            A.user();
            const on = li.classList.toggle('open');
            if (btn.hasAttribute('aria-expanded')) btn.setAttribute('aria-expanded', String(on));
          });
        });
      },
      reset(stage, A) {
        A.qa('.m2a-sum li.open').forEach(li => {
          li.classList.remove('open');
          li.querySelector('.m2a-btn')?.setAttribute('aria-expanded', 'false');
        });
      },
    },

    /* 미팅 02b 피드백 정리: 흩어진 말이 원고의 절별 묶음으로 날아가 모임 */
    meet02b: {
      hold: 2.8,
      seq(B) {
        const qs = B.qa('.m2b-q'), card = B.q('.m2b-card'), items = B.qa('.m2b-i');
        const R = [-3, 2.5, -2, 3];
        if (vis(qs[0])) {
          qs.forEach((q, i) => B.go(q, { opacity: [0, 1], scale: [0.85, 1], rotate: [R[i], R[i]] }, { duration: 0.45, ease: BACK, at: 0.2 + i * 0.16, next: 0 }));
          B.to(1.2);
          B.show(card, { x: 20, y: 0, s: 1, duration: 0.6, next: 0.5 });
          [0, 2, 1, 3].forEach(qi => {
            const q = qs[qi], slot = items[+q.dataset.to], from = B.pos(q, 0, 0.5), to = B.pos(slot, 0, 0.5), at = B.t;
            B.go(q, { x: [0, to.x - from.x], y: [0, to.y - from.y], scale: [1, 0.9], rotate: [R[qi], 0] }, { duration: 0.75, ease: IO, at, next: 0 });
            B.go(q, { opacity: [1, 0] }, { duration: 0.2, at: at + 0.62, next: 0 });
            B.go(slot, { opacity: [0, 1] }, { duration: 0.3, at: at + 0.6, next: 0 });
            B.to(at + 0.42);
          });
        } else {
          B.show(card, { y: 10, s: 0.98, duration: 0.5, next: 0.2 });
          B.show(items.filter(vis), { y: 6, s: 1, duration: 0.35, stag: 0.14 });
        }
        B.wait(0.6);
      },
    },

    /* 미팅 02c 할 일로: 누르면 피드백이 할 일 목록으로 옮겨지고 마감까지 채워짐 */
    meet02c: {
      hold: 2.2,
      seq(B) {
        const fb = B.q('.m2c-fb'), todo = B.q('.m2c-todo'), btn = B.q('.m2c-foot [data-slot="button"]'), rows = B.qa('.m2c-todo li'), empty = B.q('.m2c-empty'), n = B.q('.m2c-n'), toast = B.q('.m2c-toast');
        const srcs = B.qa('.m2c-fb .mk-recap-text');
        let ghosts = B.qa('.m2c-fly');
        if (!ghosts.length) ghosts = srcs.map(d => { const g = document.createElement('div'); g.className = 'm2c-fly'; g.textContent = d.textContent; B.scene.appendChild(g); return g; });
        B.set(empty, { opacity: 1 });
        B.num(n, 0, 0, { duration: 0.01, at: 0, next: 0 }).to(0.15);
        B.show(fb, { y: 16, duration: 0.6, next: 0.15 });
        B.show(todo, { y: 16, duration: 0.6, next: 0.4 });
        B.curFrom(0.3, 0.9, btn).curTo(btn).click(btn, { after: 0.15 });
        if (!vis(btn)) B.wait(0.6);
        B.go(empty, { opacity: [1, 0] }, { duration: 0.25, next: 0 });
        const t0 = B.t, flying = vis(srcs[0]);
        rows.forEach((row, i) => {
          if (flying) {
            const g = ghosts[i], p0 = B.pos(srcs[i], 0, 0); g.style.left = p0.x - 12 + 'px'; g.style.top = p0.y - 6 + 'px';
            const from = B.pos(srcs[i], 0, 0.5), to = B.pos(row.querySelector('.ds-row-title'), 0, 0.5);
            B.go(g, { opacity: [0, 1, 1, 0], x: [0, to.x - from.x], y: [0, to.y - from.y] }, { duration: 0.75, ease: IO, at: t0 + i * 0.16, next: 0 });
          }
          B.go(row, { opacity: [0, 1], y: [8, 0] }, { duration: 0.35, at: t0 + i * 0.16 + (flying ? 0.58 : 0), next: 0 });
        });
        B.num(n, 0, 3, { at: t0 + 0.6, duration: 0.6, next: 0 });
        B.to(t0 + 1.3).curOut({ next: 0 });
        B.show(toast, { y: 14, s: 0.96, next: 1.8 });
        B.hide(toast);
      },
      bind(stage, A) {
        A.qa('.m2c-todo [data-component="checkbox"]').forEach(cb => cb.addEventListener('click', () => { A.user(); A.check(cb, cb.getAttribute('aria-checked') !== 'true'); }));
        A.q('.m2c-foot [data-slot="button"]').addEventListener('click', () => replay(stage));
      },
      reset(stage, A) { A.qa('.m2c-todo [data-component="checkbox"]').forEach(cb => A.check(cb, false)); },
    },

    /* 미팅 03 다음 미팅 준비: 고친 피드백이 '반영'으로 바뀌며 막대가 참 */
    meet03: {
      seq(B) {
        const phone = B.q('.dm-phone'), track = B.q('.m3-track'), n = B.q('.m3-n'), flips = B.qa('.m3-flip');
        B.set(track, { '--progress-indicator-transform': 'translateX(-100%)' });
        flips.forEach(li => { B.set(li.querySelector('.m3-left'), { opacity: 1 }); B.set(li.querySelector('.m3-right'), { opacity: 0, scale: 0.8 }); });
        B.num(n, 0, 0, { duration: 0.01, at: 0, next: 0 }).to(0.15);
        B.go(phone, { opacity: [0, 1], y: [40, 0] }, { duration: 0.8, next: 0.3 });
        B.show(B.q('.m3-next'), { y: 10, next: 0.15 });
        B.show(B.q('.m3-recap'), { y: 10, next: 0.6 });
        flips.forEach((li, i) => {
          const at = B.t;
          B.go(li.querySelector('.m3-left'), { opacity: [1, 0] }, { duration: 0.2, at, next: 0 });
          B.go(li.querySelector('.m3-right'), { opacity: [0, 1], scale: [0.8, 1] }, { duration: 0.4, ease: BACK, at: at + 0.1, next: 0 });
          B.num(n, i, i + 1, { duration: 0.3, at: at + 0.1, next: 0 });
          B.go(track, { '--progress-indicator-transform': [`translateX(-${100 - i * 25}%)`, `translateX(-${100 - (i + 1) * 25}%)`] }, { duration: 0.4, at: at + 0.1, next: 0 });
          B.to(at + 0.55);
        });
        B.show(B.q('.m3-pdf'), { x: 16, y: 0, s: 0.95 });
      },
      bind(stage, A) {
        const b = A.q('.m3-todo');
        b.addEventListener('click', () => {
          A.user();
          const done = b.getAttribute('aria-pressed') === 'true'; b.setAttribute('aria-pressed', String(!done));
          A.animate(b.querySelector('.m3-left'), { opacity: done ? 1 : 0 }, { duration: 0.2 });
          A.animate(b.querySelector('.m3-right'), { opacity: done ? 0 : 1, scale: done ? 0.8 : [0.8, 1] }, { duration: 0.35, ease: BACK });
          A.animate(A.q('.m3-track'), { '--progress-indicator-transform': done ? 'translateX(-25%)' : 'translateX(0%)' }, { duration: 0.4, ease: E });
          A.q('.m3-n').textContent = done ? '3' : '4';
        });
      },
      reset(stage, A) { const b = A.q('.m3-todo'); b.setAttribute('aria-pressed', 'false'); },
    },

    /* 원고 01 수정 전후: 지운 문장·새로 쓴 문장이 표시되고, 나란히 보기로 */
    manuTab1: {
      seq(B) {
        const sheet = B.q('.t1-sheet'), del = B.qa('.t1-inline del'), ins = B.qa('.t1-inline ins'), n = B.q('.t1-n'), foot = B.q('.t1-foot');
        const seg = B.q('.ds-segmented'), inl = B.q('.t1-inline'), side = B.q('.t1-side');
        const delBg = getComputedStyle(del[0]).backgroundColor, insBg = getComputedStyle(ins[0]).backgroundColor, ink = B.color(inl.querySelector('p:not(.mk-overline)')), clear = 'rgba(0, 0, 0, 0)';
        B.set(del, { backgroundColor: clear, textDecorationColor: clear, color: ink }).set(ins, { backgroundColor: clear, opacity: 0 }).set(inl, { opacity: 1 }).set(side, { opacity: 0 });
        B.segStart(seg, 0);
        B.num(n, 0, 0, { duration: 0.01, at: 0, next: 0 }).to(0.15);
        B.show(sheet, { y: 18, duration: 0.7, next: 0.5 });
        B.go(del, { backgroundColor: [clear, delBg], textDecorationColor: [clear, B.tok('--danger') || delBg], color: [ink, getComputedStyle(del[0]).color] }, { duration: 0.5, next: 0.2 });
        ins.forEach((el, i) => { B.go(el, { opacity: [0, 1], backgroundColor: [clear, insBg] }, { duration: 0.5, next: 0 }); B.num(n, i * 6, (i + 1) * 6, { duration: 0.5, next: 0.7 }); });
        B.show(foot, { y: 8, s: 1, next: 0.8 });
        B.curFrom(0.7, 0.96, segItems(seg)[1]).curTo(segItems(seg)[1]).click(null, { after: 0 });
        B.segSwitch(seg, 1, { next: 0 });
        B.go(inl, { opacity: [1, 0] }, { duration: 0.25, next: 0 });
        B.go(side, { opacity: [0, 1], y: [8, 0] }, { duration: 0.45, at: B.t + 0.12, next: 0.5 });
        B.curOut();
      },
      bind(stage, A) {
        const seg = A.q('.ds-segmented');
        segItems(seg).forEach((b, i) => b.addEventListener('click', () => {
          A.user(); A.seg(seg, i);
          A.animate(A.q('.t1-inline'), { opacity: i ? 0 : 1 }, { duration: 0.25 });
          A.animate(A.q('.t1-side'), { opacity: i ? 1 : 0, y: 0 }, { duration: 0.35 });
        }));
      },
      reset(stage, A) { segItems(A.q('.ds-segmented')).forEach((b, i) => b.setAttribute('aria-checked', String(i === 0))); },
    },

    /* 원고 02 보존 파일: 자동 저장 기록 하나에 이름을 붙여 남김 */
    manuTab2: {
      seq(B) {
        const list = B.q('.t2-list'), shelf = B.q('.t2-shelf'), row = B.q('.t2-target > .ds-row'), menu = B.q('.t2-menu'), hl = B.q('.t2-menu .is-hl');
        const name = B.q('.t2-name'), input = B.q('.t2-name input'), save = B.q('.t2-name .ds-glass-button'), keep = B.q('.t2-keep'), sub = B.q('.t2-sub');
        const fresh = B.q('.t2-new'), n = B.q('.t2-n');
        const hov = [B.rgba('--semantic-surface-brand-primary-rgb', 0), B.rgba('--semantic-surface-brand-primary-rgb', 0.06)];
        B.set(fresh, { opacity: 0, maxHeight: '0px' }).set(row, { backgroundColor: hov[0] });
        B.num(n, 2, 2, { duration: 0.01, at: 0, next: 0 }).to(0.15);
        B.say(sub, ['미팅 전날', '보존 · 미팅 전날 원고'], 0);
        B.show(list, { y: 18, duration: 0.65, next: 0.2 });
        B.show(shelf, { y: 18, duration: 0.65, next: 0.5 });
        B.curFrom(0.42, 0.9, row).curTo(row, { ax: 0.55 });
        B.go(row, { backgroundColor: hov }, { duration: 0.25, at: B.t - 0.2, next: 0.2 });
        B.click(null, { after: 0.05 });
        B.go(menu, { opacity: [0, 1], y: [-6, 0], scale: [0.96, 1] }, { duration: 0.3, next: 0.35 });
        B.curTo(hl, { ax: 0.4, duration: 0.5 }).click(hl, { after: 0.05 });
        B.go(menu, { opacity: [1, 0] }, { duration: 0.2, next: 0 });
        B.go(name, { opacity: [0, 1], scale: [0.97, 1] }, { duration: 0.3, next: 0.25 });
        B.typeText(input);
        B.wait(0.3);
        B.curTo(save, { duration: 0.5 }).click(save, { after: 0.05 });
        B.go(name, { opacity: [1, 0] }, { duration: 0.25, next: 0 });
        B.go(row, { backgroundColor: [hov[1], hov[0]] }, { duration: 0.4, next: 0 });
        B.say(sub, null, 1);
        B.go(keep, { opacity: [0, 1], scale: [0.6, 1] }, { duration: 0.4, ease: BACK, next: 0.25 });
        B.go(fresh, { opacity: [0, 1], maxHeight: ['0px', '80px'] }, { duration: 0.5, ease: IO, next: 0.15 });
        B.num(n, 2, 3, { duration: 0.3, next: 0.4 });
        B.curOut();
      },
    },

    /* 원고 03 연구 도우미: 고칠 문장을 고르면 방향 셋을 제안하고, 고른 것만 반영 */
    manuTab3: {
      seq(B) {
        const doc = B.q('.t3-doc'), sel = B.q('.t3-sel'), nw = B.q('.t3-new'), ai = B.q('.t3-ai'), toast = B.q('.t3-toast');
        const opts = B.qa('.t3-opt'), txts = B.qa('.t3-txt'), sks = B.qa('.t3-sk'), [think, idea] = B.qa('.t3-mascots > *');
        const line = B.tok('--line') || 'rgba(0,0,0,.1)', brand = B.tok('--brand') || '#0066ff';
        const ring = c => `inset 0 0 0 1px ${c}`, ring2 = c => `inset 0 0 0 2px ${c}`;
        const pick = [B.tok('--surface') || '#fff', B.rgba('--semantic-surface-brand-primary-rgb', 0.06)];
        B.set(sel, { opacity: 1, backgroundSize: '0% 100%' }).set(nw, { opacity: 0 }).set(txts, { opacity: 0 }).set(sks, { opacity: 1 });
        B.set(think, { opacity: 1 }).set(idea, { opacity: 0 }).set(opts, { boxShadow: ring(line), backgroundColor: pick[0] });
        B.show(doc, { y: 18, duration: 0.65, next: 0.5 });
        B.go(sel, { backgroundSize: ['0% 100%', '100% 100%'] }, { duration: 0.6, ease: IO, next: 0.3 });
        B.show(ai, { x: 18, y: 0, s: 1, duration: 0.6, next: 0.25 });
        B.show(opts, { y: 10, stag: 0.12 });
        B.wait(0.9);
        B.go(sks, { opacity: [1, 0] }, { duration: 0.3, stag: 0.1, next: 0.05 });
        B.go(txts, { opacity: [0, 1] }, { duration: 0.35, stag: 0.14, next: 0 });
        B.go(think, { opacity: [1, 0] }, { duration: 0.3, next: 0 }); B.go(idea, { opacity: [0, 1] }, { duration: 0.3 });
        B.wait(0.5);
        B.curFrom(0.8, 0.9, opts[1]).curTo(opts[1], { ax: 0.62, ay: 0.6 });
        B.click(opts[1], { after: 0 });
        B.go(opts[1], { boxShadow: [ring(line), ring2(brand)], backgroundColor: pick }, { duration: 0.25, next: 0.3 });
        if (vis(doc)) { B.go(sel, { opacity: [1, 0] }, { duration: 0.3, next: 0.1 }); B.wipe(nw, { duration: 1 }); } else B.wait(0.3);
        B.show(toast, { y: 12, s: 0.96, next: 0.3 });
        B.curOut();
      },
      bind(stage, A) {
        const opts = A.qa('.t3-opt'), nw = A.q('.t3-new'), sel = A.q('.t3-sel'), toast = A.q('.t3-toast');
        const cs = getComputedStyle(stage.querySelector('.dm-scene'));
        const line = cs.getPropertyValue('--line').trim(), brand = cs.getPropertyValue('--brand').trim(), surf = cs.getPropertyValue('--surface').trim(), tint = `rgba(${cs.getPropertyValue('--semantic-surface-brand-primary-rgb').trim()}, 0.06)`;
        const look = i => opts.forEach((o, j) => A.animate(o, { boxShadow: j === i ? `inset 0 0 0 2px ${brand}` : `inset 0 0 0 1px ${line}`, backgroundColor: j === i ? tint : surf }, { duration: 0.2 }));
        opts.forEach((o, i) => o.addEventListener('click', () => {
          A.user(); look(i); nw.textContent = o.dataset.text;
          A.animate(sel, { opacity: 0 }, { duration: 0.2 });
          A.animate(nw, { opacity: [1, 1], clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, { duration: 0.7, ease: 'linear' });
          A.animate(toast, { opacity: 1, y: 0, scale: 1 }, { duration: 0.3 });
        }));
        A.q('[data-act="undo"]').addEventListener('click', () => {
          A.user(); look(-1);
          A.animate(nw, { opacity: 0 }, { duration: 0.2 });
          A.animate(sel, { opacity: 1, backgroundSize: '100% 100%' }, { duration: 0.3 });
          A.animate(toast, { opacity: 0 }, { duration: 0.25 });
        });
      },
      reset(stage, A) { A.q('.t3-new').textContent = A.qa('.t3-opt')[1].dataset.text; },
    },

    /* 원고 넓은 화면: 다른 컴퓨터에서 쓰던 곳으로 가서 이어 씀 */
    manuWide: {
      seq(B) {
        const app = B.q('.w-app'), dev = B.q('.w-dev'), banner = B.q('.w-banner'), go = B.q('.w-banner [data-slot="button"]'), type = B.q('.w-type'), saveT = B.q('.w-save-t');
        const SAVE = ['저장됨 · 3분 전', '저장 중', '저장됨 · 방금'];
        B.say(saveT, SAVE, 0);
        B.show(app, { y: 24, duration: 0.8, next: 0.4 });
        B.show(dev, { x: -14, y: 0, next: 0.5 });
        B.show(banner, { y: 8, next: 0.6 });
        B.curFrom(0.62, 0.9, go).curTo(go).click(go, { after: 0.05 });
        B.fold(banner, false, { h: '100px', py: '10px', duration: 0.45, next: 0.25 });
        B.curOut({ next: 0.1 });
        B.say(saveT, SAVE, 1);
        B.typeText(type);
        B.wait(0.4);
        B.say(saveT, SAVE, 2);
        B.wait(0.3);
      },
      bind(stage, A) {
        const links = A.qa('.mk-chapters button, .mk-chapters a');
        links.forEach(el => el.addEventListener('click', e => {
          e.preventDefault();
          A.user();
          links.forEach(x => (x === el ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
        }));
      },
      reset(stage, A) { A.qa('.mk-chapters button, .mk-chapters a').forEach((x, i) => (i === 1 ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'))); },
    },

    /* 교수 01 링크로 바로: 학생이 전한 링크를 열고 로그인하면 검토 화면이 열림 */
    adv1: {
      seq(B) {
        const mail = B.q('.a1-mail'), btn = B.q('.a1-cta [data-slot="button"]'), win = B.q('.a1-win'), lis = B.qa('.mk-prof-recap li');
        B.show(mail, { y: 18, duration: 0.65, next: 0.6 });
        B.curFrom(0.3, 0.9, btn).curTo(btn).click(btn, { after: 0.05 });
        B.go(win, { opacity: [0, 1], scale: [0.92, 1], x: [-24, 0] }, { duration: 0.7, next: 0 });
        B.go(mail, { opacity: [1, 0.4] }, { duration: 0.5, at: B.t + 0.1, next: 0 });
        B.curOut({ at: B.t + 0.1, next: 0.55 });
        B.show(lis, { x: 10, y: 0, s: 1, stag: 0.18 });
      },
      bind(stage, A) { A.q('.a1-cta [data-slot="button"]').addEventListener('click', () => replay(stage)); },
    },

    /* 교수 02 바뀐 곳부터: 바뀐 문장만 남기고, 문장에 남긴 의견은 학생 할 일로 */
    adv2: {
      seq(B) {
        const win = B.q('.a2-win'), seg = B.q('.ds-segmented'), same = B.qa('.a2-same'), chg = B.qa('.a2-chg'), cmt = B.q('.a2-cmt'), typed = B.q('.a2-typed'), send = B.q('.a2-send .ds-glass-button'), toast = B.q('.a2-toast');
        const hl = [B.rgba('--semantic-surface-brand-primary-rgb', 0), B.rgba('--semantic-surface-brand-primary-rgb', 0.08)];
        B.segStart(seg, 0).set(same, { maxHeight: '6em', opacity: 1 }).set(same.slice(1), { marginTop: '10px' }).set(chg, { backgroundColor: hl[0], paddingLeft: '0px', paddingRight: '0px' });
        B.show(win, { y: 20, duration: 0.7, next: 0.6 });
        B.curFrom(0.86, 0.96, segItems(seg)[1]).curTo(segItems(seg)[1]).click(null, { after: 0 });
        B.segSwitch(seg, 1, { next: 0 });
        B.go(same, { maxHeight: ['6em', '0em'], opacity: [1, 0] }, { duration: 0.5, ease: IO, next: 0 });
        B.go(same.slice(1), { marginTop: ['10px', '0px'] }, { duration: 0.5, ease: IO, next: 0 });
        B.go(chg, { backgroundColor: hl, paddingLeft: ['0px', '8px'], paddingRight: ['0px', '8px'] }, { duration: 0.4, at: B.t + 0.3, next: 0.7 });
        B.show(cmt, { y: 12, next: 0.25 });
        B.typeText(typed);
        B.wait(0.3);
        B.curTo(send, { duration: 0.6 }).click(send, { after: 0.05 });
        B.go(cmt, { opacity: [1, 0], y: [0, 8], scale: [1, 0.97] }, { duration: 0.3, next: 0.05 });
        B.curOut({ next: 0 });
        B.show(toast, { y: 14, s: 0.96 });
      },
      bind(stage, A) {
        const seg = A.q('.ds-segmented');
        segItems(seg).forEach((b, i) => b.addEventListener('click', () => {
          A.user(); A.seg(seg, i);
          const only = i === 1, same = A.qa('.a2-same');
          const cs = getComputedStyle(stage.querySelector('.dm-scene')), rgb = cs.getPropertyValue('--semantic-surface-brand-primary-rgb').trim();
          A.animate(same, { maxHeight: only ? '0em' : '6em', opacity: only ? 0 : 1 }, { duration: 0.45, ease: IO });
          A.animate(same.slice(1), { marginTop: only ? '0px' : '10px' }, { duration: 0.45, ease: IO });
          A.animate(A.qa('.a2-chg'), { backgroundColor: `rgba(${rgb}, ${only ? 0.08 : 0})`, paddingLeft: only ? '8px' : '0px', paddingRight: only ? '8px' : '0px' }, { duration: 0.3 });
        }));
      },
      reset(stage, A) { segItems(A.q('.ds-segmented')).forEach((b, i) => b.setAttribute('aria-checked', String(i === 0))); },
    },

    /* 교수 03 한 학기 이력: 피드백과 반영이 시간 순서로 이어지고, 점에 올리면 내용이 보임 */
    adv3: {
      hold: 2.8,
      seq(B) {
        const sum = B.q('.a3-sum'), svg = B.q('.a3-map > svg'), nodes = B.qa('.a3-n'), mons = B.qa('.a3-mon'), labs = B.qa('.a3-lab'), tip = B.q('.a3-tip');
        const cs = ['.a3-c1', '.a3-c2', '.a3-c3'].map(s => B.q(s));
        cs.forEach(el => B.num(el, 0, 0, { duration: 0.01, at: 0, next: 0 }));
        B.set(nodes, { opacity: 0 }).set(labs, { opacity: 0 }).set(mons, { opacity: 0 }).set(tip, { opacity: 0 }).set(svg, { clipPath: 'inset(0 100% 0 0)' });
        B.to(0.15).show(sum, { y: 12, next: 0.1 });
        const t0 = B.t, W = 2.4;
        B.num(cs[0], 0, 24, { duration: 2.2, at: t0, next: 0 });
        B.num(cs[1], 0, 21, { duration: 2.2, at: t0 + 0.2, next: 0 });
        B.num(cs[2], 0, 4, { duration: 1.4, at: t0 + 0.4, next: 0 });
        B.show(labs, { x: -8, y: 0, at: t0, next: 0 });
        B.show(mons, { y: 6, stag: 0.15, at: t0 + 0.2, next: 0 });
        B.go(svg, { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, { duration: W, ease: 'linear', at: t0 + 0.2, next: 0 });
        nodes.forEach(nd => B.go(nd, { opacity: [0, 1], scale: [0.4, 1] }, { duration: 0.4, ease: BACK, at: t0 + 0.2 + W * (parseFloat(nd.style.left) / 100), next: 0 }));
        B.to(t0 + 0.2 + W + 0.5);
        const pick = nodes.find(nd => nd.style.left === '75%') || nodes[nodes.length - 3];
        fillTip(tip, pick);
        B.curFrom(0.62, 0.9, pick).curTo(pick, { ax: 0.6, ay: 0.7 });
        B.go(tip, { opacity: [0, 1], y: [6, 0] }, { duration: 0.3 });
      },
      bind(stage, A) {
        const tip = A.q('.a3-tip');
        const on = nd => { A.user(); fillTip(tip, nd); A.animate(tip, { opacity: 1, y: 0 }, { duration: 0.2 }); };
        const off = () => A.animate(tip, { opacity: 0 }, { duration: 0.2 });
        A.qa('.a3-n').forEach(nd => { nd.addEventListener('mouseenter', () => on(nd)); nd.addEventListener('focus', () => on(nd)); nd.addEventListener('mouseleave', off); nd.addEventListener('blur', off); });
      },
    },

    /* 교수 04 연구실 한 화면: 학생 원고를 상태별로 모으고, 새 요청이 들어오면 맨 위로 */
    adv4: {
      seq(B) {
        const cols = B.qa('.a4-col'), heads = B.qa('.a4-h'), fresh = B.q('.a4-new'), rec = B.q('.a4-rec');
        const cs = ['.a4-c1', '.a4-c2', '.a4-c3'].map(s => B.q(s));
        cs.forEach(el => B.num(el, 0, 0, { duration: 0.01, at: 0, next: 0 }));
        B.set(fresh, { opacity: 0, maxHeight: '0px' });
        B.to(0.15).show(cols, { y: 16, stag: 0.12, duration: 0.6 });
        const t0 = B.t - 0.3;
        B.num(cs[0], 0, 2, { at: t0, next: 0 }); B.num(cs[1], 0, 2, { at: t0 + 0.1, next: 0 }); B.num(cs[2], 0, 1, { at: t0 + 0.2, next: 0 });
        B.to(t0 + 1.3);
        B.go(fresh, { opacity: [0, 1], maxHeight: ['0px', '80px'] }, { duration: 0.55, ease: IO, next: 0.2 });
        B.num(cs[0], 2, 3, { duration: 0.3, next: 0 });
        B.go(cs[0], { scale: [1, 1.25, 1] }, { duration: 0.4, next: 0.8 });
        B.show(rec, { y: 8, next: 0.8 });
        B.curFrom(0.5, 0.9, heads[1]).curTo(heads[1], { ax: 0.3 }).click(null, { after: 0.05 });
        if (vis(heads[1])) B.go([cols[0], cols[2]], { opacity: [1, 0.4] }, { duration: 0.35, next: 0.4 });
        B.curOut();
      },
      bind(stage, A) {
        const cols = A.qa('.a4-col'), heads = A.qa('.a4-h');
        stage._focus ??= animateOn ? 1 : -1; // 자동 재생이 끝난 상태: '마감 임박'만 밝음
        heads.forEach((h, i) => h.addEventListener('click', () => {
          A.user();
          const f = stage._focus = stage._focus === i ? -1 : i;
          cols.forEach((c, j) => A.animate(c, { opacity: f < 0 || f === j ? 1 : 0.4 }, { duration: 0.3 }));
          heads.forEach((x, j) => x.setAttribute('aria-pressed', String(f === j)));
        }));
      },
      reset(stage, A) { stage._focus = animateOn ? 1 : -1; A.qa('.a4-h').forEach(x => x.setAttribute('aria-pressed', 'false')); },
    },
  };

  // 지도 이력의 말풍선: data-tip="날짜 · 출처|내용|결과"
  function fillTip(tip, node) {
    const [a = '', b = '', c = ''] = (node.dataset.tip || '').split('|');
    tip.querySelector('small').textContent = a; tip.querySelector('b').textContent = b;
    const sp = tip.querySelector('span'); sp.textContent = c; sp.classList.toggle('is-open', /남아|残って/.test(c));
    const mw = tip.parentElement.clientWidth, tw = tip.offsetWidth;
    tip.style.left = Math.min(Math.max(parseFloat(node.style.left) / 100 * mw, tw / 2 + 4), mw - tw / 2 - 4) + 'px';
    tip.style.top = node.style.top;
  }

  /* ---------- 스테이지 초기화 (동작 줄이기에서도 상호작용은 항상 바인딩) ---------- */
  stages.forEach(stage => {
    const root = stage.querySelector('.dm'); if (!root) return;
    if (!animateOn) {
      const S = SCRIPTS[stage.dataset.mock];
      if (S && !stage._bound) { stage._bound = true; S.bind?.(stage, api(stage)); }
      return;
    }
    root.classList.add('js');
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'dm-replay'; btn.setAttribute('aria-label', (window.MT || (s => s))('움직임 다시 보기')); btn.innerHTML = REPLAY;
    btn.addEventListener('click', () => replay(stage));
    stage.appendChild(btn);

    const inTab = !!stage.closest('.tab-media');
    let visible = false;
    const run = () => {
      if (inTab && !stage.classList.contains('on')) return;
      if (!stage._ctl) start(stage);
      else if (!stage.classList.contains('user')) stage._ctl.play();
    };
    M.inView(stage, () => { visible = true; run(); return () => { visible = false; stage._ctl?.pause(); }; }, { amount: 0.3 });
    if (inTab) {
      new MutationObserver(() => {
        if (stage.classList.contains('on')) { if (stage._ctl && !stage.classList.contains('user')) stage._ctl.time = 0; if (visible) run(); }
        else stage._ctl?.pause();
      }).observe(stage, { attributes: true, attributeFilter: ['class'] });
    }
  });
})();
