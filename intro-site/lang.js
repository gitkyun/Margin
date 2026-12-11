/*
 * 화면 언어를 정합니다. <head>에서 다른 스크립트보다 먼저, 기다리지 않고(defer 없이) 읽습니다.
 *
 * - 고르는 순서: 주소의 ?lang=ja|ko → 이 브라우저에 저장한 값(서비스 앱과 같은 열쇠 'margin-lang')
 *   → 브라우저 언어가 일본어면 일본어 → 한국어.
 * - 일본어면 <html lang="ja">로 바꾸고, 번역(i18n.js)이 끝날 때까지 본문을 숨겨 한국어가 번쩍이지 않게 합니다.
 *   번역이 실패해도 2.5초 뒤에는 그대로 보여 줍니다.
 * - 다른 스크립트는 window.MT('한국어 원문')으로 문구를 지금 언어로 바꿉니다(사전은 i18n-ja.js).
 * - window.MARGIN_WORDS(text): 단어 나누기. 한국어는 띄어쓰기, 일본어는 Intl.Segmenter로 나눕니다
 *   (일본어는 띄어쓰기가 없어 문장 전체가 한 덩어리가 되면 줄을 바꿀 수 없음).
 */
(() => {
  const KEY = 'margin-lang';
  const pick = v => (v === 'ja' || v === 'ko' ? v : null);
  let lang = null;
  try {
    const q = pick(new URLSearchParams(location.search).get('lang'));
    if (q) { lang = q; localStorage.setItem(KEY, q); }
    else lang = pick(localStorage.getItem(KEY));
  } catch { /* 저장소를 못 쓰면 브라우저 언어로 */ }
  if (!lang) lang = (navigator.language || '').toLowerCase().startsWith('ja') ? 'ja' : 'ko';

  window.MARGIN_LANG = lang;
  window.MT = s => s; // i18n.js가 일본어일 때 바꿔 끼웁니다.
  window.MARGIN_I18N_APPLY = () => {}; // 나중에 그린 부분 번역(일본어일 때 i18n.js가 바꿔 끼움)

  window.MARGIN_SET_LANG = next => {
    if (!pick(next) || next === lang) return;
    try { localStorage.setItem(KEY, next); } catch { /* 이번 화면에서만 */ }
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    // 주소에 ?lang이 있으면 지우고(그 값이 다시 이기지 않게) 새로 불러옵니다.
    if (url.href !== location.href) location.replace(url.href); else location.reload();
  };

  let seg = null;
  if (lang === 'ja' && typeof Intl !== 'undefined' && Intl.Segmenter) {
    try { seg = new Intl.Segmenter('ja', { granularity: 'word' }); } catch { seg = null; }
  }
  /** 글을 단어(와 사이 공백)로 나눕니다. 공백 조각은 그대로 돌려줍니다. */
  window.MARGIN_WORDS = text => {
    // 낱말 나누기(Intl.Segmenter)가 없는 옛 브라우저의 일본어: 띄어쓰기로 나누면 한 덩어리가 되어 넘치므로
    // 공백이 아닌 글자를 한 글자씩 나눠 어디서든 줄이 바뀌게 합니다.
    if (!seg) return lang === 'ja' ? text.split(/(\s+)/).filter(Boolean).flatMap(t => /^\s+$/.test(t) ? [t] : Array.from(t)) : text.split(/(\s+)/).filter(Boolean);
    const out = [];
    const prevWord = () => out.length && !/^\s+$/.test(out[out.length - 1]);
    for (const { segment } of seg.segment(text)) {
      // 문장부호·닫는 괄호는 앞 낱말에 붙여 줄 머리에 오지 않게 합니다.
      if (prevWord() && /^[、。，．・：；！？」』）】〕〉》”’)\].,!?:;…ー〜]+$/.test(segment)) out[out.length - 1] += segment;
      // 히라가나뿐인 조각(を·に·の 같은 조사, ない·ます 같은 끝)은 앞 낱말에 붙여 '言葉を'처럼 한 덩어리로 둡니다.
      // 줄이 조사로 시작하지 않게 하되, 덩어리가 너무 길어 휴대폰 큰 제목에서 넘치지 않도록 8글자까지만 붙입니다.
      else if (prevWord() && /^[ぁ-ゟ]+$/.test(segment) && (out[out.length - 1] + segment).length <= 8) out[out.length - 1] += segment;
      // 여는 괄호는 다음 낱말에 붙입니다.
      else if (out.length && /^[「『（【〔〈《“‘(\[]+$/.test(out[out.length - 1])) out[out.length - 1] += segment;
      else out.push(segment);
    }
    return out;
  };

  // 앱 화면 이미지(media/screens/*.png)의 일본어판(media/screens/ja/, tools/capture-app-ja.mjs) 주소.
  // 다시 찍으면 아래 ?v= 값만 올립니다(media.js도 이 함수를 씁니다).
  const SCREEN = /(^|\/)media\/screens\/([\w-]+\.png)(\?[^"]*)?$/;
  window.MARGIN_JA_SCREEN = src => src.replace(SCREEN, '$1media/screens/ja/$2?v=20261212');

  const root = document.documentElement;
  root.lang = lang;
  if (lang !== 'ja') return;
  // 일본어면 페이지를 읽는 동안 <img>가 붙는 즉시 일본어판으로 바꿔, 한국어 이미지를 먼저 받지 않게 합니다.
  const swap = img => {
    const src = img.getAttribute('src');
    if (src && SCREEN.test(src)) img.setAttribute('src', window.MARGIN_JA_SCREEN(src));
  };
  const watch = new MutationObserver(list => {
    for (const m of list) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.tagName === 'IMG') swap(n); else n.querySelectorAll('img').forEach(swap);
    }
  });
  watch.observe(root, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => { watch.disconnect(); document.querySelectorAll('img').forEach(swap); });
  root.classList.add('i18n-wait');
  const style = document.createElement('style');
  style.textContent = 'html.i18n-wait body{visibility:hidden}';
  document.head.appendChild(style);
  setTimeout(() => root.classList.remove('i18n-wait'), 2500);
})();
