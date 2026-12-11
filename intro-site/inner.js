/*
 * 마진 내부 페이지 공통 움직임
 *  - 미디어 자리 채우기(media.js), 상단 바 숨김, 지금 페이지 메뉴 표시
 *  - 한 글자씩 등장하는 제목 [data-chars], 아래에서 떠오르는 블록 .rv
 *  - 공유하기 [data-share] → "링크가 복사되었어요"
 *  - 탭 목록 [data-tabs] (5초마다 다음 탭, 누르면 멈춤)
 *  - 숫자 올라가기 [data-count], 접는 목록 .acc, 왼쪽 목차 [data-toc]
 *  - 스크롤에 따라 글자가 밝아지는 문단 [data-fill]
 *  - 소식 분류 버튼 [data-filter]
 */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const here = document.currentScript.src;
  const base = here.slice(0, here.lastIndexOf('/') + 1);
  const abs = p => (/^(https?:|data:|blob:|\/)/.test(p) ? p : base + p);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* 미디어 자리 */
  const VIDEO_EXT = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;
  const M = window.MARGIN_MEDIA || {};
  $$('.slot[data-media]').forEach(slot => {
    const id = slot.dataset.media, m = M[id] || {}, src = (m.src || '').trim();
    if (!src) {
      slot.insertAdjacentHTML('beforeend', `<span class="slot-label"><b>${id}</b><span>${m.hint || ''}</span></span>`);
      return;
    }
    slot.classList.add('has-media');
    if (m.fit === 'contain') slot.dataset.contain = '';
    let el;
    if (VIDEO_EXT.test(src)) {
      el = document.createElement('video');
      Object.assign(el, { muted: true, playsInline: true, loop: true, autoplay: !reduce, src: abs(src) });
      el.setAttribute('muted', ''); el.setAttribute('playsinline', ''); el.setAttribute('aria-hidden', 'true');
    } else {
      el = document.createElement('img');
      Object.assign(el, { src: abs(src), alt: (window.MT || (s => s))(m.alt || ''), decoding: 'async', loading: /Hero$|^newsTop$/.test(id) ? 'eager' : 'lazy' }); // 첫 화면 사진은 바로 불러옴(LCP)
    }
    slot.appendChild(el);
  });

  /* 지금 페이지 메뉴 표시 */
  // 배포 서버는 주소에서 .html을 뗌(/service/meeting): 비교 전에 양쪽을 같은 모양으로
  const strip = p => p.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  const page = strip(location.pathname).split('/').slice(-2).join('/');
  $$('.mega a, .gnb-nav a').forEach(a => {
    const u = new URL(a.href, location.href);
    if (!u.hash && strip(u.pathname).endsWith(page)) a.setAttribute('aria-current', 'page');
  });
  // 메뉴 단추(서비스·연구실)는 페이지 자체가 아니므로 'page' 대신 'true'
  const sec = document.body.dataset.section;
  if (sec) $$('.gnb-item').forEach(b => { if (b.textContent.trim() === sec) b.setAttribute('aria-current', b.tagName === 'A' ? 'page' : 'true'); });

  /* 한 글자씩: 글자를 span으로 나누되, 단어는 줄바꿈되지 않게 묶음 */
  $$('[data-chars]').forEach(el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          (window.MARGIN_WORDS || (t => t.split(/(\s+)/)))(n.textContent).forEach(part => { // 일본어는 띄어쓰기 대신 낱말로(lang.js)
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'wd';
            [...part].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', i++); s.textContent = c; w.appendChild(s); });
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el);
    $$('.wd', el).forEach(w => w.setAttribute('aria-hidden', 'true'));
  });

  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.25, rootMargin: '0px 0px -8% 0px' });
  $$('[data-chars], .rv, .stat').forEach(el => io.observe(el));

  /* 공유하기 */
  const toast = document.createElement('div'); toast.className = 'toast-msg'; toast.setAttribute('role', 'status'); document.body.appendChild(toast);
  let toastT = 0;
  const say = msg => { toast.textContent = msg; toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 1800); };
  $$('[data-share]').forEach(b => b.addEventListener('click', async () => {
    const url = location.href.split('#')[0] + (b.dataset.share ? '#' + b.dataset.share : '');
    try { await navigator.clipboard.writeText(url); say((window.MT || (s => s))('링크가 복사되었어요')); } catch { say((window.MT || (s => s))('주소창의 링크를 복사해 주세요')); }
  }));

  /* 탭 */
  $$('[data-tabs]').forEach((box, bi) => {
    const tabs = $$('.tab', box), shots = $$('.tab-media .slot', box);
    if (!tabs.length) return;
    const dur = 5200; let cur = 0, timer = 0, auto = !reduce, seen = false;
    box.style.setProperty('--dur', dur + 'ms');
    tabs.forEach((t, k) => {
      if (!t.id) t.id = `tab-${bi + 1}-${k + 1}`;
      const s = shots[k];
      if (s) {
        if (!s.id) s.id = `panel-${t.id}`;
        t.setAttribute('aria-controls', s.id);
        s.setAttribute('role', 'tabpanel');
        s.setAttribute('aria-labelledby', t.id);
      }
    });
    const sec = box.closest('[id]');
    const matchHash = () => {
      const h = decodeURIComponent(location.hash.slice(1));
      if (!h) return -1;
      const idx = tabs.findIndex(t => t.id === h || shots[tabs.indexOf(t)]?.id === h);
      if (idx >= 0) return idx;
      if (sec && sec.id === h) return 0;
      return -1;
    };
    const go = (i, user) => {
      cur = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === cur)); t.tabIndex = k === cur ? 0 : -1; });
      shots.forEach((s, k) => { const on = k === cur; s.classList.toggle('on', on); s.inert = !on; });
      // 진행 막대 애니메이션을 처음부터 다시
      const bar = $('.bar', tabs[cur]); if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
      if (user) { auto = false; box.classList.add('paused'); }
      clearTimeout(timer); if (auto && seen) timer = setTimeout(() => go(cur + 1), dur);
    };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => go(k, true));
      t.addEventListener('keydown', e => {
        let next = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = cur + 1;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = cur - 1;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) { e.preventDefault(); go(next, true); tabs[cur].focus(); }
      });
    });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(cur); else clearTimeout(timer); }, { threshold: 0.35 }).observe(box);
    if (!auto) box.classList.add('paused');
    const init = matchHash();
    go(init >= 0 ? init : 0, init > 0);
    // 주소의 #으로 들어오면 탭 단추 하나가 아니라 탭 영역 전체가 보이게 맞춤(위 사진·폰트가 늦게 들어와 위치가 밀리는 것까지)
    if (init >= 0) {
      const land = () => (sec || box).scrollIntoView({ block: 'start' });
      requestAnimationFrame(land);
      addEventListener('load', land, { once: true });
    }
    addEventListener('hashchange', () => {
      const idx = matchHash();
      if (idx >= 0) go(idx, true);
    });
  });

  /* 숫자 올라가기 */
  const fmt = n => n.toLocaleString('ko-KR');
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, unit = el.dataset.unit || '';
    const out = v => { el.innerHTML = `${fmt(v)}${unit ? `<small>${unit}</small>` : ''}`; };
    if (reduce) return out(to);
    const t0 = performance.now(), D = 1300;
    const step = t => { const k = clamp((t - t0) / D), e2 = 1 - Math.pow(1 - k, 4); out(Math.round(to * e2)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  $$('[data-count]').forEach(el => {
    const unit = el.dataset.unit ? `<small>${el.dataset.unit}</small>` : '';
    if (reduce) el.innerHTML = `${fmt(+el.dataset.count)}${unit}`;
    else { el.innerHTML = `0${unit}`; cio.observe(el); }
  });

  /* 접는 목록 */
  $$('.acc > button').forEach((b, idx) => {
    const acc = b.parentElement, panel = $('.acc-panel', acc);
    if (!panel) return;
    const id = panel.id || ('acc-' + (idx + 1) + '-' + Math.random().toString(36).slice(2, 6)); panel.id = id;
    const initOpen = acc.classList.contains('open');
    b.setAttribute('aria-controls', id); b.setAttribute('aria-expanded', String(initOpen));
    panel.inert = !initOpen;
    b.addEventListener('click', () => {
      const on = !acc.classList.contains('open');
      acc.classList.toggle('open', on);
      b.setAttribute('aria-expanded', String(on));
      panel.inert = !on;
    });
  });

  /* 스크롤에 따라 밝아지는 문단 */
  const fills = $$('[data-fill]').map(el => {
    const words = [];
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        (window.MARGIN_WORDS || (t => t.split(/(\s+)/)))(n.textContent).forEach(p => { if (!p) return; if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p)); else { const s = document.createElement('span'); s.className = 'fw'; s.textContent = p; words.push(s); frag.appendChild(s); } });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
    walk(el);
    return { el, words, lastN: -1 };
  });

  /* 왼쪽 목차 */
  const toc = $('[data-toc]');
  const tocLinks = toc ? $$('a', toc) : [];
  const tocSecs = tocLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);

  /* 스크롤 연동(상단 바 숨김·반투명은 site.js가 모든 페이지에서 처리) */
  if (fills.length || tocSecs.length) {
    let ticking = false, lastToc = -1;
    const onScroll = () => {
      ticking = false;
      const H = innerHeight;
      fills.forEach(f => {
        const r = f.el.getBoundingClientRect();
        const p = reduce ? 1 : clamp((H * 0.82 - r.top) / (r.height + H * 0.3));
        const n = Math.round(p * f.words.length);
        if (n === f.lastN) return;
        const from = Math.min(f.lastN < 0 ? 0 : f.lastN, n);
        const to = Math.max(f.lastN < 0 ? f.words.length : f.lastN, n);
        for (let i = from; i < to; i++) f.words[i].classList.toggle('lit', i < n);
        f.lastN = n;
      });
      if (tocSecs.length) {
        let on = 0;
        tocSecs.forEach((s, i) => { if (s.getBoundingClientRect().top < H * 0.4) on = i; });
        if (on !== lastToc) {
          lastToc = on;
          tocLinks.forEach((a, i) => {
            const active = i === on;
            a.classList.toggle('on', active);
            if (active) a.setAttribute('aria-current', 'location');
            else a.removeAttribute('aria-current');
          });
        }
      }
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
  }

  /* 소식 분류 */
  const chips = $$('[data-filter]');
  if (chips.length) {
    const cards = $$('.nr-top, .nr-card'), empty = $('.nr-empty');
    chips.forEach(c => c.addEventListener('click', () => {
      const f = c.dataset.filter;
      chips.forEach(x => x.setAttribute('aria-pressed', String(x === c)));
      let shown = 0;
      cards.forEach(card => {
        const on = f === 'all' || card.dataset.cat === f;
        card.hidden = !on; card.classList.remove('fadein');
        if (on) { void card.offsetWidth; card.style.animationDelay = shown * 40 + 'ms'; card.classList.add('fadein'); shown++; }
      });
      if (empty) empty.hidden = shown > 0;
    }));
  }
})();
