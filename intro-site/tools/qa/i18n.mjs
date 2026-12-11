import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
// 일본어 화면 점검: 페이지마다 일본어(?lang=ja)로 열고 끝까지 스크롤한 뒤
// 사전에 없는 열쇠, 화면에 남은 한글, 가로 넘침, 오류를 모읍니다. 한국어 화면이 그대로인지도 봅니다.
// 스크립트가 나중에 쓰는 문구(알림·이름표·목업 반복)는 화면 대신 파일에서 사전과 맞춰 봅니다.
//   node tools/qa/i18n.mjs [주소] [빠진 열쇠를 적을 json]
// 저장소의 apps/home-preview에 설치된 Playwright를 씀. 다른 브라우저 파일을 쓰려면 PW_EXECUTABLE=경로
const require = createRequire(new URL('../../../apps/home-preview/package.json', import.meta.url));
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:4804/';
const OUT = process.argv[3];
const PAGES = ['index.html', 'service/meeting.html', 'service/manuscript.html', 'lab/advisor.html', 'newsroom.html', 'terms.html'];
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined, executablePath: process.env.PW_EXECUTABLE || undefined });
const missing = new Map(); // 열쇠 → 처음 본 페이지
let problems = 0;

// 1) 스크립트가 나중에 쓰는 문구(알림, 메뉴 닫기 이름표, 목업 반복 문구)는 화면을 훑어도 안 보일 수 있어
//    파일에서 직접 찾습니다: mock/inner/conf/scenes.js의 한글 문자열 전부, site.js는 T(…) 안의 한글 문자열.
{
  const SITE = new URL('../../', import.meta.url);
  const sandbox = { window: {} };
  new Function('window', readFileSync(new URL('i18n-ja.js', SITE), 'utf8'))(sandbox.window);
  const D = sandbox.window.MARGIN_JA;
  const LIT = /'((?:[^'\\\n]|\\.)*[가-힣](?:[^'\\\n]|\\.)*)'/g;
  for (const f of ['site.js', 'mock.js', 'inner.js', 'conf.js', 'scenes.js']) {
    const src = readFileSync(new URL(f, SITE), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const lines = f === 'site.js' ? [...src.matchAll(/\bT\(([^()]*)\)/g)].map(m => m[1]) : [src];
    const gaps = [...new Set(lines.flatMap(l => [...l.matchAll(LIT)].map(m => m[1])))].filter(k => !Object.hasOwn(D, k));
    gaps.forEach(k => { if (!missing.has(k)) missing.set(k, f); });
    if (gaps.length) { problems++; console.log(`스크립트 ${f}: 사전에 없는 문구 ${gaps.length}`); gaps.slice(0, 15).forEach(k => console.log('   ', k)); }
  }
  console.log('스크립트 문구 점검 끝');
}
for (const [tag, w, h, mob] of [['d', 1512, 982, false], ['m', 390, 844, true]]) {
  for (const lang of ['ja', 'ko']) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mob, hasTouch: mob, locale: lang === 'ja' ? 'ja-JP' : 'ko-KR' });
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 160)); });
    for (const p of PAGES) {
      await pg.goto(`${BASE}${p}?lang=${lang}&i18n=report`, { waitUntil: 'load' }); await pg.waitForTimeout(2000);
      const H = await pg.evaluate(() => document.documentElement.scrollHeight);
      for (const f of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.95, 0]) { await pg.evaluate(y => scrollTo(0, y), H * f); await pg.waitForTimeout(200); }
      const r = await pg.evaluate(() => {
        const HANGUL = /[가-힣]/, left = new Set();
        const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n; (n = tw.nextNode());) {
          const p = n.parentElement;
          if (!p || p.closest('script,style,noscript,[data-i18n-keep]')) continue;
          if (HANGUL.test(n.data)) left.add(n.data.replace(/\s+/g, ' ').trim());
        }
        for (const el of document.querySelectorAll('*')) for (const a of el.attributes)
          if (!['href', 'src', 'class', 'id', 'style'].includes(a.name) && HANGUL.test(a.value) && !el.closest('[data-i18n-keep]')) left.add(`@${a.name}: ${a.value}`);
        if (HANGUL.test(document.title)) left.add('@title: ' + document.title);
        return {
          lang: document.documentElement.lang, wait: document.documentElement.classList.contains('i18n-wait'),
          missing: [...(window.__i18nMissing || [])], left: [...left],
          overflow: document.documentElement.scrollWidth - innerWidth,
        };
      });
      if (lang === 'ja') {
        r.missing.forEach(k => { if (!missing.has(k)) missing.set(k, p); });
        const bad = r.left.length || r.overflow > 0 || r.wait || r.lang !== 'ja';
        if (bad) problems++;
        console.log(`${tag} ja ${p}: 빠진 열쇠 ${r.missing.length} · 남은 한글 ${r.left.length} · 가로 넘침 ${r.overflow}px${r.wait ? ' · 아직 숨김' : ''}`);
        if (r.left.length && !OUT) r.left.slice(0, 15).forEach(s => console.log('   ', s.slice(0, 120)));
      } else {
        const bad = r.lang !== 'ko' || r.missing.length || r.wait;
        if (bad) problems++;
        console.log(`${tag} ko ${p}: lang=${r.lang}${bad ? ' · 한국어 화면이 바뀜' : ' · 그대로'} · 가로 넘침 ${r.overflow}px`);
      }
    }
    if (errs.length) problems++;
    console.log(tag, lang, 'errors:', errs.length ? '\n  ' + errs.join('\n  ') : 'none');
    await ctx.close();
  }
}
await b.close();
if (OUT) writeFileSync(OUT, JSON.stringify(Object.fromEntries(missing), null, 1));
console.log(`빠진 열쇠 ${missing.size}개${OUT ? ' → ' + OUT : ''} · 문제 ${problems}건`);
process.exit(problems ? 1 : 0);
