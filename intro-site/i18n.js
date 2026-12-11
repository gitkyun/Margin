/*
 * 일본어 화면 번역. lang.js가 일본어로 정했을 때만 일합니다(한국어면 아무것도 하지 않음).
 * defer 스크립트 가운데 가장 먼저(i18n-ja.js 바로 다음) 돌아, 다른 스크립트가 글자를 단어·글자로
 * 나누기 전에 바꿉니다.
 *
 * 사전(window.MARGIN_JA, i18n-ja.js)의 열쇠는 한국어 원문입니다.
 * - 글 덩어리: 자기 글자를 가진 요소 안에 인라인 요소(b, a, span, br …)만 있으면 통째로 한 열쇠입니다.
 *   안쪽 요소는 번호표로 바뀝니다: 내용이 있으면 <0>…</0>, 없으면(br, 아이콘) <1/>.
 *     <p>교수님이 <b>피드백</b>을 남기면<br>…</p> → "교수님이 <0>피드백</0>을 남기면<1/>…"
 *   일본어 값에도 같은 번호표를 모두 한 번씩 넣어야 합니다(순서는 바꿔도 됨). 빠지면 원문을 그대로 둡니다.
 * - 그 밖의 글자 조각과 속성(aria-label, alt, data-tip …)은 각자 한 열쇠입니다.
 * - 공백은 한 칸으로 모으고 앞뒤를 자릅니다.
 * - data-i18n-keep이 붙은 요소(언어 이름 등)는 바꾸지 않습니다.
 * - 사전에 없는 문구는 한국어 그대로 둡니다. 주소에 ?i18n=report를 붙이면 빠진 열쇠를
 *   window.__i18nMissing에 모읍니다(tools/i18n-check.mjs가 읽음).
 */
(() => {
  const root = document.documentElement;
  if (window.MARGIN_LANG !== 'ja') return;
  const D = window.MARGIN_JA || {};
  const missing = /[?&]i18n=report\b/.test(location.search) ? (window.__i18nMissing = new Set()) : null;
  const HANGUL = /[가-힣]/;
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const look = key => {
    if (!HANGUL.test(key)) return null;
    if (Object.prototype.hasOwnProperty.call(D, key)) return D[key];
    if (missing) missing.add(key);
    return null;
  };

  window.MT = s => {
    if (typeof s !== 'string') return s;
    const v = look(norm(s));
    return v == null ? s : v;
  };

  const SVG = 'http://www.w3.org/2000/svg';
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE']);
  const INLINE = new Set(['A', 'ABBR', 'B', 'BDI', 'BDO', 'BR', 'CITE', 'CODE', 'DATA', 'DEL', 'DFN', 'EM', 'I', 'IMG', 'INS', 'KBD', 'MARK', 'Q', 'S', 'SAMP', 'SMALL', 'SPAN', 'STRONG', 'SUB', 'SUP', 'TIME', 'U', 'VAR', 'WBR']);
  const NO_ATTR = new Set(['class', 'id', 'href', 'src', 'srcset', 'style', 'lang']);
  const isSvg = el => el.namespaceURI === SVG;
  const inline = el => isSvg(el) || INLINE.has(el.tagName);
  const ownText = el => [...el.childNodes].some(n => n.nodeType === 3 && n.data.trim());
  const allInline = el => [...el.children].every(c => inline(c) && (isSvg(c) || allInline(c)));

  /* 속성: 한글이 든 값은 모두 사전에서 찾습니다(주소·이름표 같은 것은 뺌). */
  function attrs(el) {
    // 메일 링크의 제목(?subject=)은 주소 안에 암호화돼 있어 따로 풀어서 바꿉니다.
    if (el.tagName === 'A' && /^mailto:[^?]*\?(.*&)?subject=/.test(el.getAttribute('href') || '')) {
      const href = el.getAttribute('href'), i = href.indexOf('?'), q = new URLSearchParams(href.slice(i + 1));
      const v = look(norm(q.get('subject') || ''));
      if (v != null) { q.set('subject', v); el.setAttribute('href', href.slice(0, i + 1) + q.toString().replace(/\+/g, '%20')); }
    }
    for (const a of [...el.attributes]) {
      if (NO_ATTR.has(a.name) || !HANGUL.test(a.value)) continue;
      const v = look(norm(a.value));
      if (v != null) el.setAttribute(a.name, v);
    }
  }

  /* 글 덩어리를 열쇠로: 안쪽 요소를 번호표로 바꾸고, 그 요소들을 list에 순서대로 모읍니다. */
  function keyOf(el, list) {
    let s = '';
    for (const n of el.childNodes) {
      if (n.nodeType === 3) s += n.data;
      else if (n.nodeType === 1) {
        const i = list.length;
        list.push(n);
        s += isSvg(n) || !n.textContent.trim() ? `<${i}/>` : `<${i}>${keyOf(n, list)}</${i}>`;
      }
    }
    return s;
  }

  const TAG = /<(\d+)\/>|<(\d+)>|<\/(\d+)>/g;
  function parse(v) {
    const top = { kids: [] }, stack = [top];
    let last = 0, m;
    TAG.lastIndex = 0;
    while ((m = TAG.exec(v))) {
      const cur = stack[stack.length - 1];
      if (m.index > last) cur.kids.push(v.slice(last, m.index));
      if (m[1]) cur.kids.push({ i: +m[1], atom: true });
      else if (m[2]) { const n = { i: +m[2], kids: [] }; cur.kids.push(n); stack.push(n); }
      else if (stack.length > 1 && cur.i === +m[3]) stack.pop();
      else return null;
      last = TAG.lastIndex;
    }
    if (last < v.length) stack[stack.length - 1].kids.push(v.slice(last));
    return stack.length === 1 ? top : null;
  }
  function render(node, list, used) {
    const frag = document.createDocumentFragment();
    for (const k of node.kids) {
      if (typeof k === 'string') { frag.appendChild(document.createTextNode(k)); continue; }
      const el = list[k.i];
      if (!el || used.has(k.i)) return null;
      used.add(k.i);
      if (!k.atom) {
        const inner = render(k, list, used);
        if (!inner) return null;
        el.replaceChildren(inner);
      }
      frag.appendChild(el);
    }
    return frag;
  }
  function unit(el) {
    const list = [];
    const key = norm(keyOf(el, list));
    const v = look(key);
    if (v == null) return;
    const tree = parse(v), used = new Set();
    const frag = tree && render(tree, list, used);
    if (!frag || used.size !== list.length) { if (missing) missing.add('!번호표 맞지 않음: ' + key); return; }
    el.replaceChildren(frag);
  }

  function text(n) {
    const v = look(norm(n.data));
    if (v == null) return;
    const lead = /^\s/.test(n.data) ? ' ' : '', trail = /\s$/.test(n.data) ? ' ' : '';
    n.data = lead + v + trail;
  }

  function walk(el) {
    if (SKIP.has(el.tagName) || el.hasAttribute('data-i18n-keep')) return;
    if (isSvg(el)) { el.querySelectorAll('*').forEach(attrs); attrs(el); return; }
    if (el.tagName === 'TEXTAREA') { attrs(el); const v = look(norm(el.value)); if (v != null) el.value = el.textContent = v; return; }
    if (ownText(el) && allInline(el) && HANGUL.test(el.textContent)) {
      el.querySelectorAll('*').forEach(attrs);
      attrs(el);
      unit(el);
      return;
    }
    attrs(el);
    for (const n of [...el.childNodes]) {
      if (n.nodeType === 3) { if (HANGUL.test(n.data)) text(n); }
      else if (n.nodeType === 1) walk(n);
    }
  }

  // 큰 제목이 '先生のレ / ビュー'처럼 낱말 가운데서 줄바꿈되지 않게 합니다.
  // 일본어는 아무 글자 사이에서나 줄이 바뀌므로, 제목 글자에 낱말 경계마다 보이지 않는 줄바꿈 자리(U+200B)를 넣고
  // .ja-phrase(CSS: word-break: keep-all)로 그 자리에서만 줄을 바꿉니다. Safari에서도 됩니다.
  // 글자를 직접 쪼개는 제목([data-chars]·[data-fill]·[data-words])은 그쪽이 낱말 단위로 나누므로 건드리지 않습니다.
  const ZW = '​';
  const SPLIT = '[data-chars],[data-fill],[data-words]';
  const phraseText = t => /\S/.test(t) ? window.MARGIN_WORDS(t).join(ZW).replace(new RegExp(ZW + '(\\s)', 'g'), '$1').replace(new RegExp('(\\s)' + ZW, 'g'), '$1') : t;
  function phrases() {
    if (!window.MARGIN_WORDS) return;
    document.querySelectorAll('h1, h2, h3, h4, .type-line').forEach(h => {
      if (h.matches(SPLIT) || h.closest(SPLIT) || h.querySelector(SPLIT)) return;
      if (h.dataset.type) h.dataset.type = phraseText(h.dataset.type);
      const tw = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (tw.nextNode()) nodes.push(tw.currentNode);
      nodes.forEach(n => { n.nodeValue = phraseText(n.nodeValue); });
      h.classList.add('ja-phrase');
    });
  }

  // 스크립트가 나중에 그린 부분(상단 바·하단 등)을 같은 규칙으로 바꿉니다.
  window.MARGIN_I18N_APPLY = el => { if (el) walk(el); };

  try {
    document.title = window.MT(document.title);
    document.head.querySelectorAll('meta[content]').forEach(attrs);
    walk(document.body);
    // 일본어 화면에서만 보이는 안내(예: 약관은 한국어 원문이 우선). data-ja-note="사전 열쇠"
    document.querySelectorAll('[data-ja-note]').forEach(el => {
      const v = D[el.dataset.jaNote];
      if (v) { el.textContent = v; el.hidden = false; }
    });
    phrases();
  } finally {
    root.classList.remove('i18n-wait');
  }
})();
