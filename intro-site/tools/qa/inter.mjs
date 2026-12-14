// 상호작용 회귀 검사: 키보드 메가 메뉴, 터치 태블릿 토글, 휴대폰 메뉴(어두운 페이지 스크롤 뒤), 같은 페이지 링크, 진행 막대 착지, 상단 바 밝기
import { createRequire } from 'node:module';
// 저장소의 apps/home-preview에 설치된 Playwright를 씀(cd apps/home-preview && npm ci)
const require = createRequire(new URL('../../../apps/home-preview/package.json', import.meta.url));
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:4804/';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
const out = (...a) => console.log(...a);
const errs = [];
const watch = pg => { pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 160)); }); };

// 1. 데스크톱 키보드: 서비스 메뉴에 Enter → 첫 링크 초점, Tab으로 패널 끝까지, 끝에서 Tab → 연구실
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage(); watch(pg);
  await pg.goto(BASE + 'service/meeting.html', { waitUntil: 'load' }); await pg.waitForTimeout(800);
  await pg.focus('.gnb-item[data-mega="0"]');
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(200);
  let f = await pg.evaluate(() => [document.activeElement.textContent.trim(), document.querySelector('#mega-service').hidden, document.querySelector('.gnb-item[data-mega="0"]').getAttribute('aria-expanded')]);
  out('kbd enter → focus', JSON.stringify(f));
  const n = await pg.evaluate(() => document.querySelectorAll('#mega-service a').length);
  for (let i = 0; i < n - 1; i++) await pg.keyboard.press('Tab');
  f = await pg.evaluate(() => document.activeElement.textContent.trim()); out('kbd last link', f);
  await pg.keyboard.press('Tab'); await pg.waitForTimeout(350);
  f = await pg.evaluate(() => [document.activeElement.textContent.trim(), document.querySelector('#mega-service').hidden]); out('kbd tab past end →', JSON.stringify(f));
  await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(100);
  f = await pg.evaluate(() => document.activeElement.textContent.trim()); out('kbd arrowdown on 연구실 →', f);
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(350);
  f = await pg.evaluate(() => [document.activeElement.textContent.trim(), document.querySelector('#mega-lab').hidden]); out('kbd escape →', JSON.stringify(f));
  // 언어 메뉴
  await pg.click('.gnb-lang'); await pg.waitForTimeout(150);
  f = await pg.evaluate(() => [document.querySelector('.gnb-lang-menu').hidden, document.querySelector('.gnb-lang').getAttribute('aria-expanded')]); out('lang open', JSON.stringify(f));
  await pg.click('.gnb-lang-menu .on'); await pg.waitForTimeout(400);
  f = await pg.evaluate(() => [document.querySelector('.gnb-lang-menu').hidden, document.activeElement.className]); out('lang pick → closed/focus', JSON.stringify(f));
  // 마우스 올림 → 누름: 열린 채 유지
  await pg.hover('.gnb-item[data-mega="0"]'); await pg.waitForTimeout(150);
  await pg.click('.gnb-item[data-mega="0"]'); await pg.waitForTimeout(150);
  f = await pg.evaluate(() => document.querySelector('.gnb-item[data-mega="0"]').getAttribute('aria-expanded')); out('mouse hover+click stays open', f);
  // 숨은 상단 바 + 키보드 초점 → 다시 보임
  await pg.mouse.move(700, 600); await pg.waitForTimeout(400);
  await pg.evaluate(() => scrollTo(0, 1200)); await pg.waitForTimeout(300); await pg.evaluate(() => scrollTo(0, 1600)); await pg.waitForTimeout(400);
  const hid = await pg.evaluate(() => document.querySelector('.gnb').classList.contains('hide'));
  await pg.focus('.logo'); await pg.waitForTimeout(100);
  f = await pg.evaluate(() => document.querySelector('.gnb').classList.contains('hide')); out('gnb hidden then focus → hide?', hid, '→', f);
  // 하단 근처에서 상단 바 어두운 판
  await pg.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await pg.waitForTimeout(500);
  f = await pg.evaluate(() => document.querySelector('.gnb').className); out('inner bottom gnb class', f);
  await ctx.close();
}

// 2. 터치 태블릿(1024): 서비스 누름 → 열림 유지
{
  const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: false });
  const pg = await ctx.newPage(); watch(pg);
  await pg.goto(BASE + 'newsroom.html', { waitUntil: 'load' }); await pg.waitForTimeout(600);
  await pg.tap('.gnb-item[data-mega="0"]'); await pg.waitForTimeout(400);
  let f = await pg.evaluate(() => [document.querySelector('.gnb-item[data-mega="0"]').getAttribute('aria-expanded'), document.querySelector('#mega-service').classList.contains('on')]);
  out('tablet tap → open', JSON.stringify(f));
  await pg.tap('.gnb-item[data-mega="0"]'); await pg.waitForTimeout(400);
  f = await pg.evaluate(() => document.querySelector('.gnb-item[data-mega="0"]').getAttribute('aria-expanded')); out('tablet tap again → ', f);
  await ctx.close();
}

// 3. 휴대폰: 어두운 페이지에서 스크롤 뒤 메뉴 높이, 같은 페이지 링크로 닫힘
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const pg = await ctx.newPage(); watch(pg);
  await pg.goto(BASE + 'lab/advisor.html', { waitUntil: 'load' }); await pg.waitForTimeout(600);
  await pg.evaluate(() => scrollTo(0, 900)); await pg.waitForTimeout(500);
  await pg.tap('.gnb-burger'); await pg.waitForTimeout(80);
  let f = await pg.evaluate(() => { const r = document.querySelector('.mnav').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)]; });
  out('mobile dark page mnav after scroll (top,height) at 80ms', JSON.stringify(f));
  await pg.click('.mnav details summary'); await pg.waitForTimeout(100);
  await pg.evaluate(() => { const a = [...document.querySelectorAll('.mnav a')].find(x => x.getAttribute('href').endsWith('#a4')); a.click(); });
  await pg.waitForTimeout(900);
  f = await pg.evaluate(() => [document.querySelector('.mnav').hidden, document.body.classList.contains('mnav-open'), location.hash, Math.round(document.getElementById('a4').getBoundingClientRect().top)]);
  out('mobile same-page link → mnav hidden, body, hash, target top', JSON.stringify(f));
  await ctx.close();
}

// 4. 홈 데스크톱: 진행 막대 착지, 상단 바 밝기(첫 화면 밝게, 밤 장면 어둡게), 진행 막대 간격
{
  const ctx = await b.newContext({ viewport: { width: 1512, height: 982 } });
  const pg = await ctx.newPage(); watch(pg);
  await pg.goto(BASE + 'index.html', { waitUntil: 'load' }); await pg.waitForTimeout(1500);
  const ticks = await pg.evaluate(() => [...document.querySelectorAll('.progress a')].map(a => Math.round(a.getBoundingClientRect().top)));
  out('rail tick tops', JSON.stringify(ticks));
  let f = await pg.evaluate(() => document.querySelector('.gnb').className); out('home top gnb', f);
  // 첫 영상 구간(첫 장면 60%까지)에는 진행 막대를 숨겨요(D-DS-19). 그 구간을 지난 뒤 누릅니다.
  f = await pg.evaluate(() => document.querySelector('.progress').classList.contains('away')); out('rail hidden on intro', f);
  await pg.evaluate(() => { const s = document.querySelector('.scene'); const y = (s.offsetHeight - innerHeight) * 0.7; window.lenis ? window.lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); });
  await pg.waitForTimeout(900);
  f = await pg.evaluate(() => document.querySelector('.progress').classList.contains('away')); out('rail hidden after intro', f);
  // 진행 막대 '할 일' 누름
  const idx = await pg.evaluate(() => [...document.querySelectorAll('.progress a')].findIndex(a => a.getAttribute('aria-label') === '할 일'));
  await pg.click(`.progress a >> nth=${idx}`); await pg.waitForTimeout(2200);
  f = await pg.evaluate(() => { const s = document.getElementById('s-todo'); const len = s.offsetHeight - innerHeight; return [Math.round(scrollY), Math.round(s.getBoundingClientRect().top + scrollY), ((scrollY - (s.getBoundingClientRect().top + scrollY)) / len).toFixed(3), location.hash]; });
  out('rail 할 일 → scrollY, sceneTop, p, hash', JSON.stringify(f));
  f = await pg.evaluate(() => [...document.querySelectorAll('.progress a')].filter(a => a.getAttribute('aria-current')).map(a => a.getAttribute('aria-label'))); out('aria-current', JSON.stringify(f));
  // 이야기 장면 가운데·끝, 하단
  for (const frac of [0.5, 0.75, 0.99]) {
    const r = await pg.evaluate(fr => { const s = document.getElementById('s-life'); const top = s.getBoundingClientRect().top + scrollY, len = s.offsetHeight - innerHeight; window.lenis ? window.lenis.scrollTo(top + len * fr, { immediate: true, force: true }) : scrollTo(0, top + len * fr); return top + len * fr; }, frac);
    await pg.waitForTimeout(600);
    f = await pg.evaluate(() => [document.querySelector('.gnb').className, document.body.dataset.tone, document.documentElement.classList.contains('strip-dark')]);
    out('life', frac, JSON.stringify(f));
  }
  // 투명한 첫 화면 아코디언 링크가 클릭을 가로채는지(장면 시작 직후)
  await pg.evaluate(() => window.lenis ? window.lenis.scrollTo(300, { immediate: true, force: true }) : scrollTo(0, 300)); await pg.waitForTimeout(500);
  f = await pg.evaluate(() => { const a = document.querySelector('.asset-copy'); return [getComputedStyle(a).visibility, [...document.querySelectorAll('.acc-body')].map(x => getComputedStyle(x).visibility).join(',')]; });
  out('intro p small: asset vis, acc bodies', JSON.stringify(f));
  await ctx.close();
}
out('errors:', errs.length ? errs.join('\n  ') : 'none');
await b.close();
