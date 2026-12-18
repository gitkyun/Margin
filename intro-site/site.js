/*
 * 모든 페이지 공통: 상단 바(+ 메가 메뉴)와 하단을 그립니다.
 * 토스 상단 바 구성을 따름: 서비스·연구실은 마우스를 올리면 그룹별 목록이 펼쳐지고,
 * 나머지는 바로 가는 링크입니다. 메뉴 내용은 아래 MENU만 고치면 됩니다.
 */
(() => {
  const here = document.currentScript.src;
  const base = here.slice(0, here.lastIndexOf('/') + 1); // site.js가 있는 폴더 = 사이트 뿌리
  const u = p => (/^(https?:|#|mailto:|\/)/.test(p) ? p : base + p);
  // 같은 주소(margin-research.pages.dev)의 서비스 앱으로 갑니다. 로그인해 둔 사람은 내 연구로, 처음 온 사람은 가입으로.
  const signedIn = (() => { try { return Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch { return false; } })();
  const APP = signedIn ? '/r' : '/signup';
  const PRIVACY = '/privacy'; // 서비스 앱의 '자료와 개인정보' 화면
  // 도입 문의 받는 주소. 실제 주소가 정해지면 여기 한 곳만 바꾸면 됩니다(lab/advisor.html의 문의 단추도 함께).
  const CONTACT = 'mailto:rlgus801@kookmin.ac.kr';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 화면 언어(lang.js). 일본어면 아래에서 그린 상단 바·하단을 i18n.js가 사전으로 바꿉니다.
  const T = window.MT || (s => s), ja = window.MARGIN_LANG === 'ja';
  const apply = el => window.MARGIN_I18N_APPLY && window.MARGIN_I18N_APPLY(el);
  const hasScenes = !!document.querySelector('[data-scene]');

  // 언어 이름은 그 언어로 적습니다(번역하지 않음, data-i18n-keep).
  const LANGS = [['ko', '한국어'], ['ja', '日本語']];

  const MENU = [
    { key: 'service', label: '서비스', groups: [
      { title: '미팅', items: [['미팅 기록', 'service/meeting.html'], ['녹음과 받아쓰기', 'service/meeting.html#s1'], ['미팅 요약', 'service/meeting.html#s2'], ['다음 미팅 준비', 'service/meeting.html#s3']] },
      { title: '피드백', items: [['피드백 정리', 'service/meeting.html#s2'], ['할 일', 'service/meeting.html#s2'], ['연구 도우미', 'service/manuscript.html#s3']] },
      { title: '원고', items: [['원고 버전', 'service/manuscript.html'], ['수정 전후 비교', 'service/manuscript.html#s1'], ['보존 파일', 'service/manuscript.html#s2']] },
      { title: '검토', items: [['교수 검토', 'lab/advisor.html'], ['검토 링크', 'lab/advisor.html#a1'], ['검토 이력', 'lab/advisor.html#a3']] },
    ] },
    { key: 'lab', label: '연구실', groups: [
      { title: '원고 검토', items: [['교수 검토 화면', 'lab/advisor.html'], ['바뀐 문장만 보기', 'lab/advisor.html#a2']] },
      { title: '연구실 활동', items: [['검토 결과', 'lab/advisor.html#a4'], ['공동 연구 미팅', 'service/meeting.html']] },
      { title: '함께 시작하기', items: [['연구실 도입 문의', CONTACT + '?subject=' + encodeURIComponent(T('연구실 도입 문의'))], ['학과 도입 문의', CONTACT + '?subject=' + encodeURIComponent(T('학과 도입 문의'))], ['기타 제휴 문의', CONTACT + '?subject=' + encodeURIComponent(T('제휴 문의'))]] },
    ] },
    { key: 'padding', label: '패딩', groups: [
      { title: '시작하기', items: [['패딩 시작하기', '/design-system#/overview'], ['업데이트', '/design-system#/updates']] },
      { title: '파운데이션', items: [['디자인 토큰', '/design-system#/foundations/tokens'], ['색', '/design-system#/foundations/color'], ['타이포그래피', '/design-system#/foundations/typography'], ['간격', '/design-system#/foundations/spacing']] },
      { title: '컴포넌트', items: [['버튼', '/design-system#/components/button'], ['배지', '/design-system#/components/badge'], ['대화상자', '/design-system#/components/dialog'], ['입력칸', '/design-system#/components/input']] },
      { title: '패턴과 화면', items: [['미팅 기록', '/design-system#/patterns/meeting-record'], ['검토 요청', '/design-system#/patterns/review-request'], ['화면 시안', '/design-system#/screens/home']] },
    ] },
    { label: '소식', href: 'newsroom.html' },
  ];

  // 같은 페이지 주소인지(배포 서버는 .html을 떼고 index.html은 /로 보냄)
  const norm = p => p.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/$/, '');

  /* ---------- 상단 바 ---------- */
  const gnb = document.querySelector('header[data-gnb]');
  let closeMenus = () => {};
  if (gnb) {
    const theme = document.body.dataset.theme === 'dark' ? ' dark' : '';
    gnb.className = 'gnb' + theme;
    gnb.innerHTML = `
      <div class="gnb-in">
        <a class="logo" href="${u('index.html')}" aria-label="마진 처음으로">
          <img src="${u('intro-assets/symbol-blue.svg')}" alt="" width="22" height="23" />
          <img src="${u('intro-assets/wordmark-blue.svg')}" alt="마진" width="58" height="18" />
        </a>
        <nav class="gnb-nav" aria-label="주요 메뉴">
          ${MENU.map((m, i) => m.groups
            ? `<button type="button" class="gnb-item" data-text="${m.label}" aria-expanded="false" aria-controls="mega-${m.key}" data-mega="${i}">${m.label}</button>`
            : `<a class="gnb-item" data-text="${m.label}" href="${u(m.href)}">${m.label}</a>`).join('')}
        </nav>
        <div class="gnb-side">
          <div class="gnb-lang-wrap">
            <button type="button" class="gnb-lang" aria-expanded="false" aria-controls="gnb-lang-menu" aria-label="${ja ? '언어 선택, 현재 일본어' : '언어 선택, 현재 한국어'}">${ja ? 'JPN' : 'KOR'} <i aria-hidden="true"></i></button>
            <ul class="gnb-lang-menu" id="gnb-lang-menu" hidden>
              ${LANGS.map(([code, name]) => `<li><button type="button" class="${code === (ja ? 'ja' : 'ko') ? 'on' : 'alt'}" data-lang="${code}" lang="${code}" data-i18n-keep${code === (ja ? 'ja' : 'ko') ? ' aria-current="true"' : ''}>${name}</button></li>`).join('')}
              <li><button type="button" class="off" aria-disabled="true"><span lang="en" data-i18n-keep>English</span> <small>준비 중</small></button></li>
            </ul>
          </div>
          <a class="gnb-cta" href="${APP}">시작하기</a>
          <button type="button" class="gnb-burger" aria-label="메뉴 열기" aria-expanded="false" aria-controls="mnav"><i></i><i></i></button>
        </div>
      </div>
      ${MENU.filter(m => m.groups).map(m => `
        <div class="mega" id="mega-${m.key}" hidden>
          <div class="mega-in">
            <div class="mega-grid">
              ${m.groups.map(g => `<div class="mega-col"><p>${g.title}</p><ul>${g.items.map(([t, h]) => `<li><a href="${u(h)}" data-text="${t}">${t}</a></li>`).join('')}</ul></div>`).join('')}
            </div>
          </div>
        </div>`).join('')}
      <div class="mnav" id="mnav" hidden>
        ${MENU.map(m => m.groups
          ? `<details><summary>${m.label}</summary>${m.groups.map(g => `<p>${g.title}</p>${g.items.map(([t, h]) => `<a href="${u(h)}">${t}</a>`).join('')}`).join('')}</details>`
          : `<a class="mnav-top" href="${u(m.href)}">${m.label}</a>`).join('')}
        <a class="mnav-top" href="${APP}">시작하기</a>
        <div class="mnav-lang" role="group" aria-label="언어">
          ${LANGS.map(([code, name]) => `<button type="button" data-lang="${code}" lang="${code}" data-i18n-keep aria-pressed="${code === (ja ? 'ja' : 'ko')}">${name}</button>`).join('')}
        </div>
      </div>`;
    apply(gnb);
    // 언어 바꾸기: 이 브라우저에 저장하고(서비스 앱과 같은 설정) 새로 불러옵니다.
    gnb.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => window.MARGIN_SET_LANG && window.MARGIN_SET_LANG(b.dataset.lang)));

    const desk = matchMedia('(min-width: 901px)');
    const btns = [...gnb.querySelectorAll('[data-mega]')];
    const panels = btns.map(b => gnb.querySelector('#' + b.getAttribute('aria-controls')));
    const links = k => [...panels[k].querySelectorAll('a')];
    let open = -1, openBy = '', openY = 0, closeT = 0;

    // 패널 열고 닫기. 닫을 때는 흐려지는 전환이 끝난 뒤 숨깁니다(바로 숨기면 전환이 잘림).
    const reveal = (el, on, stillClosed) => {
      clearTimeout(el._t);
      if (on) { el.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on'))); }
      else { el.classList.remove('on'); el._t = setTimeout(() => { if (stillClosed()) el.hidden = true; }, 300); }
    };
    let setLang = () => {};
    const show = (i, by = '') => {
      clearTimeout(closeT);
      if (open === i) return;
      const prev = open;
      open = i; openBy = by; openY = scrollY;
      btns.forEach((b, k) => b.setAttribute('aria-expanded', String(k === i)));
      panels.forEach((p, k) => { if (k === i || k === prev) reveal(p, k === i, () => open !== k); });
      gnb.classList.toggle('mega-open', i >= 0);
      if (i >= 0) setLang(false);
    };
    const hide = (delay = 140) => { clearTimeout(closeT); closeT = setTimeout(() => show(-1), delay); };
    // 상단 바에서 Tab 순서상 다음 항목(패널 마지막 링크에서 Tab을 누르면 여기로)
    const after = el => {
      const order = [...gnb.querySelectorAll('.gnb-nav > .gnb-item, .gnb-side button, .gnb-side a')].filter(x => x.offsetParent && !x.closest('[hidden]'));
      return order[order.indexOf(el) + 1];
    };

    btns.forEach((b, i) => {
      // 마우스만 올려서 열기(터치 태블릿은 누를 때 열림. 전에는 올림 + 누름이 겹쳐 열리자마자 닫혔음)
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(i, 'hover'); });
      b.addEventListener('click', e => {
        const key = e.detail === 0; // 키보드(Enter·Space)로 누름
        if (open === i) { if (openBy === 'hover' && !key) { openBy = 'click'; return; } show(-1); return; }
        show(i, key ? 'key' : 'click');
        if (key) links(i)[0]?.focus();
      });
      b.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); show(i, 'key'); links(i)[0]?.focus(); }
        else if (e.key === 'Tab' && !e.shiftKey && open === i) { e.preventDefault(); links(i)[0]?.focus(); }
      });
    });
    panels.forEach((p, k) => {
      p.addEventListener('mouseenter', () => clearTimeout(closeT));
      p.addEventListener('mouseleave', () => hide());
      p.addEventListener('click', e => { if (e.target.closest('a')) show(-1); });
      p.addEventListener('keydown', e => {
        const ls = links(k), at = ls.indexOf(document.activeElement);
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); show(-1); btns[k].focus(); }
        else if (e.key === 'Tab' && !e.shiftKey && at === ls.length - 1) { e.preventDefault(); show(-1); (after(btns[k]) || btns[k]).focus(); }
        else if (e.key === 'Tab' && e.shiftKey && at === 0) { e.preventDefault(); btns[k].focus(); }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); ls[(at + (e.key === 'ArrowDown' ? 1 : -1) + ls.length) % ls.length].focus(); }
      });
    });
    gnb.querySelector('.gnb-nav').addEventListener('mouseleave', () => hide());
    // 메뉴 사이를 대각선으로 지나갈 때 바로 닫히지 않게 조금 기다림
    gnb.querySelectorAll('.gnb-item:not([data-mega]), .logo, .gnb-side').forEach(el => el.addEventListener('mouseenter', () => hide(120)));
    document.addEventListener('pointerdown', e => { if (open >= 0 && !gnb.contains(e.target)) show(-1); });

    // 언어 선택(토스: KOR ▾ 아래 작은 흐린 판). 열고 닫는 단추(disclosure) 방식
    const langBtn = gnb.querySelector('.gnb-lang'), langMenu = gnb.querySelector('.gnb-lang-menu');
    const langOpen = () => langBtn.getAttribute('aria-expanded') === 'true';
    setLang = on => {
      if (on === langOpen()) return;
      langBtn.setAttribute('aria-expanded', String(on));
      reveal(langMenu, on, () => !langOpen());
    };
    langBtn.addEventListener('click', e => { e.stopPropagation(); show(-1); setLang(!langOpen()); });
    langMenu.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.getAttribute('aria-disabled') === 'true') return;
      setLang(false); langBtn.focus();
    });
    document.addEventListener('click', e => { if (langOpen() && !langMenu.contains(e.target)) setLang(false); });

    // 휴대폰 메뉴
    const burger = gnb.querySelector('.gnb-burger'), mnav = gnb.querySelector('.mnav');
    const setMnav = on => {
      if (on === !mnav.hidden) return;
      mnav.hidden = !on; burger.setAttribute('aria-expanded', String(on));
      burger.setAttribute('aria-label', T(on ? '메뉴 닫기' : '메뉴 열기')); document.body.classList.toggle('mnav-open', on);
      if (window.lenis) on ? window.lenis.stop() : window.lenis.start();
    };
    burger.addEventListener('click', () => setMnav(mnav.hidden));
    mnav.addEventListener('click', e => { if (e.target.closest('a')) setMnav(false); });
    // 데스크톱 폭으로 넓어지면(회전·창 크기) 휴대폰 메뉴를 닫아 스크롤이 잠긴 채 남지 않게
    desk.addEventListener('change', e => { if (e.matches) setMnav(false); else { show(-1); setLang(false); } });

    closeMenus = () => { show(-1); setLang(false); setMnav(false); };
    addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (!mnav.hidden) { setMnav(false); burger.focus(); }
      if (langOpen()) { const inside = langMenu.contains(document.activeElement); setLang(false); if (inside) langBtn.focus(); }
      if (open >= 0) { const b = btns[open], inside = gnb.contains(document.activeElement); show(-1); if (inside) b.focus(); }
    });
    gnb.addEventListener('focusout', e => { if (e.relatedTarget && !gnb.contains(e.relatedTarget)) { show(-1); setLang(false); } });
    // 숨은 상단 바에 키보드 초점이 들어오면 다시 보이게
    gnb.addEventListener('focusin', () => gnb.classList.remove('hide'));

    // 스크롤 상태(토스 실측): 맨 위에서는 투명, 내려가면 흰 75% + 흐림 20px(어두운 장면은 검정 70% + 30px).
    // 데스크톱은 아래로 내릴 때 숨고 위로 올리면 다시 나타남. 휴대폰은 숨기지 않음(토스와 같음).
    let lastY = scrollY, ticking = false;
    const onScroll = () => {
      ticking = false;
      const y = Math.max(0, scrollY);
      gnb.classList.toggle('scrolled', y > 4);
      if (open >= 0 && Math.abs(y - openY) > 80) show(-1); // 메가 메뉴를 연 채 스크롤하면 닫음
      if (Math.abs(y - lastY) > 4) {
        const hideNow = desk.matches && y > lastY && y > 120 && open < 0 && !document.body.classList.contains('mnav-open') && !gnb.querySelector(':focus-visible'); // 키보드 초점이 상단 바에 있으면 숨기지 않음(마우스로 누른 단추의 초점은 무시)
        if (hideNow) setLang(false);
        gnb.classList.toggle('hide', hideNow);
        lastY = y;
      }
      // 장면이 없는 페이지: 어두운 하단이 상단 바 아래로 오면 어두운 판(홈은 scenes.js가 장면 밝기에 맞춰 바꿈)
      if (!hasScenes) {
        const f = document.getElementById('footer');
        gnb.classList.toggle('tone-dark', !!f && !f.classList.contains('is-light') && f.getBoundingClientRect().top <= gnb.offsetHeight);
      }
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    // 새로고침·뒤로 가기로 중간 위치가 복원되면 그 자리를 기준으로 삼고 숨김을 풂(스크롤하지 않았는데 숨어 있는 일 방지)
    addEventListener('pageshow', () => { lastY = Math.max(0, scrollY); gnb.classList.remove('hide'); onScroll(); });
    onScroll();
  }

  /* ---------- 부드러운 스크롤(토스와 같은 Lenis, 마우스·트랙패드가 있는 데스크톱만) ---------- */
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (window.Lenis && fine && !still) {
    // 홈은 scenes.js가 매 프레임 맨 앞에서 lenis.raf를 불러 장면과 같은 프레임에 맞춤. 나머지 페이지는 Lenis가 스스로 돌림
    // 영상이 있는 홈에서만 감속을 조정합니다. 터치는 브라우저 기본 동작을 유지합니다.
    // 휠 이동량은 모든 쪽이 같고(0.8배), 홈은 글을 읽는 자리 둘레에서 더 늦춥니다(scenes.js의 MARGIN_PACE, 2026-12-18).
    window.lenis = new window.Lenis({
      autoRaf: !hasScenes,
      anchors: false,
      wheelMultiplier: 0.8,
      ...(hasScenes ? { lerp: 0.105, virtualScroll: e => { if (e.event.type === 'wheel' && window.MARGIN_PACE) e.deltaY *= window.MARGIN_PACE(); return true; } } : {}),
    });
    // 키보드(Space·Page·Home/End·화살표)나 스크롤 막대로 움직이면 진행 중인 부드러운 스크롤을 멈춰 서로 끌어당기지 않게
    const keys = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']);
    addEventListener('keydown', e => { if (keys.has(e.key) && !(e.target.closest && e.target.closest('input, textarea, select, [contenteditable]'))) window.lenis.reset(); }, true);
    addEventListener('pointerdown', e => { if (e.clientX >= document.documentElement.clientWidth) window.lenis.reset(); }, true);
  }

  /* ---------- 같은 페이지 링크(#…) ---------- */
  // 브라우저 기본 이동 대신 한 번만 부드럽게 이동하고, 키보드 초점도 그 자리로 옮깁니다.
  // 홈의 장면은 장면 맨 처음(빈 화면)이 아니라 첫 내용이 보이는 자리로 보냅니다(scenes.js의 MARGIN_LAND).
  // 화면 두 장보다 멀면 부드럽게 굴리지 않고 바로 옮깁니다(홈은 장면이 길어, 굴리면 사이 장면 연출이 한꺼번에 스쳐 지나가 엉뚱한 곳으로 가는 것처럼 보였음).
  const jump = el => {
    const land = window.MARGIN_LAND ? window.MARGIN_LAND(el) : null;
    const top = land != null ? land : el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
    const far = still || Math.abs(top - scrollY) > innerHeight * 2;
    if (window.lenis) window.lenis.scrollTo(top, far ? { immediate: true, force: true } : { duration: 1.1, force: true });
    else scrollTo({ top, behavior: far ? 'auto' : 'smooth' });
    if (!el.matches('a[href], button, input, select, textarea, [tabindex]')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  };
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || norm(url.pathname) !== norm(location.pathname) || url.hash.length < 2) return;
    const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!el) return;
    e.preventDefault();
    closeMenus();
    const old = location.href;
    if (location.hash !== url.hash) {
      history.pushState(null, '', url.hash);
      // pushState는 hashchange를 내지 않음: 탭처럼 #에 반응하는 부분(inner.js)이 따라오게 직접 알림
      dispatchEvent(new HashChangeEvent('hashchange', { oldURL: old, newURL: location.href }));
    }
    // 탭 단추(#s2 등)로 가는 링크는 탭 영역 전체가 보이는 자리로
    jump(el.matches('[role="tab"]') ? (el.closest('section[id]') || el) : el);
  });

  /* ---------- 하단 ---------- */
  document.querySelectorAll('[data-app]').forEach(a => { a.href = APP; });
  const foot = document.querySelector('footer[data-site-footer]');
  if (foot) {
    document.querySelectorAll('[data-contact]').forEach(a => { a.href = CONTACT; });
    // 흰 페이지(원고 버전·미팅 기록·소식·약관)는 밝은 하단, 밤하늘에서 이어지는 메인과 어두운 교수 검토 페이지는 남색 하단
    const light = !document.body.matches('[data-theme="dark"]') && !document.querySelector('.night');
    foot.id = 'footer'; foot.className = light ? 'footer is-light' : 'footer';
    foot.innerHTML = `
      <canvas class="footer-field" data-glyph-field data-palette="${light ? 'paper' : 'dark'}" data-layout="peek" aria-hidden="true"></canvas>
      <div class="footer-in footer-card">
        <p class="footer-lead">흩어진 기록을 모아,<br />다음 연구가 되도록.</p>
        <div class="footer-cols">
          <div><h4>서비스</h4><a href="${u('service/meeting.html')}">미팅 기록</a><a href="${u('service/meeting.html#s2')}">할 일</a><a href="${u('service/manuscript.html')}">원고 버전</a><a href="${u('lab/advisor.html')}">교수 검토</a><a href="${u('service/manuscript.html#s3')}">연구 도우미</a></div>
          <div><h4>연구실</h4><a href="${u('lab/advisor.html')}">교수 검토 화면</a><a href="${u('lab/advisor.html#a4')}">검토 결과</a><a href="${CONTACT}?subject=${encodeURIComponent(T('도입 문의'))}">도입 문의</a></div>
          <div><h4>마진</h4><a href="${u('index.html#top')}">마진 소개</a><a href="${u('newsroom.html')}">소식</a><a href="${APP}">마진 시작하기</a><a href="/design-system">디자인 시스템</a></div>
          <div><h4>정책</h4><a class="footer-strong" href="${PRIVACY}">개인정보 처리방침</a><a href="${u('terms.html')}">이용약관</a></div>
        </div>
        <p class="footer-legal">마진은 논문 지도 기록, 수정 작업, 원고 버전과 교수 검토를 이어 보는 연구 공간입니다.<br />© 2026 Margin. All rights reserved.</p>
        <p class="footer-big" aria-hidden="true">Meeting to Manuscript</p>
      </div>`;
    apply(foot);
  }
})();
