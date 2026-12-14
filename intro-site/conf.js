/*
 * 자신감 섹션(어두운 카드 3장)의 움직임. 화면에 보일 때만 돕니다.
 * 1) 문장 다듬기: 원문을 보여 주고, 다듬은 문장을 한 글자씩 씁니다.
 * 2) 수정 기록: 선 그래프가 조금씩 흐르고 '고친 문장' 숫자가 굴러가며 늘어납니다.
 * 3) 점 구체: 점으로 된 구가 천천히 돌고, 피드백 태그가 차례로 뜹니다.
 */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(devicePixelRatio || 1, 2);
  const whenVisible = (el, on, off) => new IntersectionObserver(([en]) => (en.isIntersecting ? on() : off()), { threshold: 0.2 }).observe(el);

  function roll(el, val) {
    if (reduce) { el.textContent = val; return; }
    const prev = el.firstElementChild;
    if (prev) { prev.className = 'out'; setTimeout(() => prev.parentNode && prev.parentNode.removeChild(prev), 460); }
    const n = document.createElement('span'); n.className = 'in'; n.textContent = val; el.appendChild(n);
  }

  /* 1. 문장 다듬기 */
  const PAIRS = [
    ['2.3 선행연구 비교 기준', '비교 기준은 방법, 참여 맥락, 자료, 시기, 분석 단위로 정하였음.', '비교 기준은 방법, 참여 맥락, 자료의 세 가지로 정했다.'],
    ['3.1 연구 참여자', '참여자는 대학원생들이며 인터뷰를 하였고 그것을 분석함.', '대학원생 12명을 면담하고, 그 내용을 주제별로 분석했다.'],
    ['4.2 분석 결과', '결과적으로 피드백이 많을수록 수정이 많아지는 경향이 보여짐.', '피드백 수가 많을수록 수정 횟수도 함께 늘었다.'],
  ].map(row => row.map(window.MT || (s => s))); // 일본어 화면이면 사전으로(lang.js·i18n.js)
  document.querySelectorAll('[data-typer]').forEach(box => {
    const k = box.querySelector('[data-kicker]'), src = box.querySelector('[data-src]'), out = box.querySelector('[data-typed]');
    let i = 0, timer = 0;
    const play = () => {
      const [kick, a, b] = PAIRS[i % PAIRS.length]; i++;
      k.textContent = kick; src.textContent = a; out.textContent = '';
      if (reduce) { out.textContent = b; return; }
      let c = 0;
      const step = () => { out.textContent = b.slice(0, ++c); timer = setTimeout(c < b.length ? step : play, c < b.length ? 55 : 2600); };
      timer = setTimeout(step, 700);
    };
    whenVisible(box, () => { clearTimeout(timer); play(); }, () => clearTimeout(timer));
  });

  /* 2. 수정 기록 그래프 */
  document.querySelectorAll('[data-chart]').forEach(box => {
    const svg = box.querySelector('svg'), line = svg.querySelector('.ph-line'), area = svg.querySelector('.ph-area'), bars = svg.querySelector('.ph-bars');
    const num = box.querySelector('[data-count]');
    const NS = 'http://www.w3.org/2000/svg';
    svg.insertAdjacentHTML('afterbegin', '<defs><linearGradient id="phGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4d94ff" stop-opacity=".35"/><stop offset="1" stop-color="#4d94ff" stop-opacity="0"/></linearGradient></defs>');
    // 쌓이는 수정 기록: 누적 값이라 작은 굴곡은 있어도 오른쪽으로 갈수록 올라갑니다(전에는 내려가는 그래프였음).
    // 새 값이 들어올 때마다 보이는 구간의 최소·최대로 다시 맞춰 늘 오르는 모양을 유지합니다.
    const N = 40;
    let pts = [], v = 20;
    for (let n = 0; n < N; n++) { v += 1.2 + (Math.sin(n * 1.7) + Math.cos(n * 0.6)) * 1.5; pts.push(v); }
    for (let n = 0; n < 22; n++) { const r = document.createElementNS(NS, 'rect'); const h = 3 + Math.abs(Math.sin(n * 2.1)) * 12; r.setAttribute('x', n * 9.2 + 1); r.setAttribute('y', 96 - h); r.setAttribute('width', 4); r.setAttribute('height', h); bars.appendChild(r); }
    const draw = () => {
      const lo = Math.min(...pts), hi = Math.max(...pts), span = hi - lo || 1;
      const d = pts.map((y, n) => `${n ? 'L' : 'M'}${(n / (N - 1)) * 200} ${(100 - (18 + ((y - lo) / span) * 62) - 20).toFixed(2)}`).join('');
      line.setAttribute('d', d);
      area.setAttribute('d', d + 'L200 96L0 96Z');
    };
    draw();
    let count = +num.dataset.count, timer = 0;
    num.innerHTML = `<span>${count}</span>`;
    const tick = () => {
      pts.shift(); pts.push(pts[pts.length - 1] + 1.2 + (Math.random() - 0.35) * 3); draw();
      if (Math.random() < 0.7) roll(num, ++count);
      timer = setTimeout(tick, 1300);
    };
    if (!reduce) whenVisible(box, () => { clearTimeout(timer); timer = setTimeout(tick, 600); }, () => clearTimeout(timer));
  });

  /* 3. 점 구체 */
  document.querySelectorAll('[data-orb]').forEach(cv => {
    const host = cv.parentElement, ctx = cv.getContext('2d');
    const tags = [...host.querySelectorAll('.orb-tag')], pins = [...host.querySelectorAll('.orb-pin')];
    let w = 0, h = 0, raf = 0, t0 = 0, vis = false;
    const size = () => { const b = cv.getBoundingClientRect(); w = b.width; h = b.height; cv.width = w * DPR; cv.height = h * DPR; };
    const pts = [];
    const M = 1400, golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < M; i++) { const y = 1 - (i / (M - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i; pts.push([Math.cos(th) * r, y, Math.sin(th) * r]); }
    const frame = now => {
      if (!t0) t0 = now;
      const t = reduce ? 0 : (now - t0) / 1000;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const R = Math.min(w, h) * 0.5, cx = w * 0.5, cy = h * 0.47;
      const a = t * 0.12, ca = Math.cos(a), sa = Math.sin(a), tilt = 0.32, ct = Math.cos(tilt), st = Math.sin(tilt);
      for (const [x0, y0, z0] of pts) {
        const x = x0 * ca + z0 * sa, z1 = -x0 * sa + z0 * ca;
        const y = y0 * ct - z1 * st, z = y0 * st + z1 * ct;
        if (z < -0.15) continue;
        const light = Math.max(0, 0.35 + 0.65 * (x * -0.4 + y * -0.5 + z * 0.75));
        const s = (0.8 + z * 1.1) * (R / 160);
        ctx.fillStyle = `rgba(200,210,230,${0.06 + light * 0.42})`;
        ctx.beginPath(); ctx.arc(cx + x * R, cy + y * R, Math.max(0.5, s), 0, 6.283); ctx.fill();
      }
      if (vis && !reduce) raf = requestAnimationFrame(frame);
    };
    let tagTimer = 0, step = 0;
    const cycle = () => {
      step = (step + 1) % 4;
      tags.forEach((g, i) => g.classList.toggle('on', step > i && step < 3 + i));
      pins.forEach((g, i) => g.classList.toggle('on', step > i && step < 3 + i));
      tagTimer = setTimeout(cycle, step === 0 ? 700 : 1500);
    };
    new ResizeObserver(() => { size(); if (!vis || reduce) frame(performance.now()); }).observe(cv);
    whenVisible(host, () => {
      vis = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
      clearTimeout(tagTimer); if (reduce) { tags.forEach(g => g.classList.add('on')); pins.forEach(g => g.classList.add('on')); } else tagTimer = setTimeout(cycle, 500);
    }, () => { vis = false; cancelAnimationFrame(raf); clearTimeout(tagTimer); });
  });
})();
