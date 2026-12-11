// 마진 소개 페이지 일본어 화면 캡처 (2026-12-12)
// capture-desk-app-1600.mjs · capture-rest-app.mjs · capture-advisor-1520.mjs와 같은 화면을 일본어로 찍습니다.
// 미리: 앱이 일본어 미팅 제목(第5回)의 회차와 「1ページ」를 읽어야 지난번 지적 번호(5-1…)·쪽 링크가 맞게 나옵니다
//       (앱 브랜치 fix/app-ja-ordinal-page-2026-12-12). 그 변경이 main에 없으면 캡처하는 동안만 그 diff를 적용합니다.
// 준비: 1) git apply intro-site/tools/capture-desk-app.patch
//       2) python3 intro-site/tools/capture-ja-data.py   (캡처용 예시 데이터를 일본어로 바꿈)
//       3) VITE_SUPABASE_URL= VITE_SUPABASE_PUBLISHABLE_KEY= npm --prefix apps/home-preview run dev -- --port 5230
// 실행: node intro-site/tools/capture-app-ja.mjs <출력 폴더>  → 그다음 python3 intro-site/tools/finish-ja-screens.py <출력 폴더>
// 앱 바꾼 것(1·2)은 캡처가 끝나면 git checkout으로 되돌리고 커밋하지 않습니다.
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../apps/home-preview/package.json', import.meta.url));
const { chromium } = require('playwright');
const OUT = process.argv[2];
const APP = 'http://localhost:5230';
// 녹음 카드: 일본어 안내문이 길어 단추 옆에서 한 글자 폭으로 눌리므로 캡처에서만 줄바꿈을 허용합니다(앱 쪽 수정은 따로).
const HIDE = '.preview-banner,.review-preview-banner{display:none!important}.recording-start{flex-wrap:wrap}.recording-start p{flex:1 1 260px}';
const PROF = '佐藤先生・指導教員';
const b = await chromium.launch({ executablePath: process.env.PW_EXECUTABLE || undefined });

async function open(w, h, dpr) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, locale: 'ja-JP', timezoneId: 'Asia/Seoul' });
  await ctx.addInitScript(() => { try { localStorage.setItem('margin-lang', 'ja'); } catch {} });
  const pg = await ctx.newPage();
  await pg.clock.install({ time: new Date('2026-12-07T11:10:00+09:00') }); // 한국어 화면과 같은 날짜
  await pg.goto(APP + '/r', { waitUntil: 'networkidle' });
  const R = APP + await pg.locator('a[href^="/r/"]').first().getAttribute('href');
  const go = async (u) => { await pg.goto(u, { waitUntil: 'networkidle' }); await pg.addStyleTag({ content: HIDE }); await pg.waitForTimeout(1200); };
  const rail = async (name) => {
    const el = pg.locator('.ia-rail-item', { hasText: name }).first();
    if (await el.getAttribute('aria-pressed') !== 'true') await el.click().catch(() => console.log('rail miss', name));
    await pg.waitForTimeout(900);
  };
  const swapProf = () => pg.evaluate((P) => document.querySelectorAll('body *').forEach(e => {
    if (e.children.length === 0 && e.textContent.includes('professor@example.invalid')) e.textContent = e.textContent.replace('professor@example.invalid', P);
  }), PROF);
  // 화면에 남은 한글을 알려 줍니다(앱 사전에 없는 문구 찾기).
  const leftover = (name) => pg.evaluate(() => {
    const out = new Set(); const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { const p = n.parentElement; if (!p || p.closest('script,style')) continue; const r = p.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < innerHeight && /[가-힣]/.test(n.data)) out.add(n.data.trim()); }
    document.querySelectorAll('[placeholder]').forEach(e => { if (/[가-힣]/.test(e.placeholder)) out.add('@placeholder ' + e.placeholder); });
    return [...out];
  }).then(a => { if (a.length) console.log(`  ${name}: 남은 한글 ${a.length}`, JSON.stringify(a.slice(0, 20))); });
  return { ctx, pg, R, go, rail, swapProf, leftover };
}
const scrollTo = (pg, sel, pad) => pg.evaluate(({ sel, pad }) => {
  const t = document.querySelector(sel); let el = t; while (el && el.scrollHeight <= el.clientHeight + 2) el = el.parentElement;
  (el || document.scrollingElement).scrollTop += t.getBoundingClientRect().top - (el ? el.getBoundingClientRect().top : 0) - pad;
}, { sel, pad });

// ---------- 데스크톱 1600×900 2배: 홈 · 미팅 기록 · 원고 · 보내기 ----------
{ const { ctx, pg, R, go, rail, swapProf, leftover } = await open(1600, 900, 2);
  await go(R); await leftover('desk-home'); await pg.screenshot({ path: `${OUT}/desk-home.png` });

  await go(R + '/meetings');
  const prev = await pg.evaluate(() => [...document.querySelectorAll('a[href*="/meetings/"]')].find(a => a.textContent.includes('第5回'))?.getAttribute('href'));
  await go(APP + prev + '?tab=record');
  await rail('アシスタント');
  await pg.evaluate(() => {
    const tabs = document.querySelector('main h1, h1');
    let el = tabs; while (el && el.scrollHeight <= el.clientHeight + 2) el = el.parentElement;
    if (el && tabs) el.scrollTop += tabs.getBoundingClientRect().top - el.getBoundingClientRect().top - 12;
  });
  await pg.waitForTimeout(600); await leftover('desk-meeting'); await pg.screenshot({ path: `${OUT}/desk-meeting.png` });

  await go(R + '/docs');
  const doc = await pg.evaluate(() => document.querySelector('a[href*="/docs/w/"]')?.getAttribute('href'));
  await go(APP + doc);
  await rail('タスク');
  await pg.mouse.click(5, 400); await pg.waitForTimeout(300);
  await leftover('desk-writing'); await pg.screenshot({ path: `${OUT}/desk-writing.png` });

  await pg.evaluate(() => { history.pushState({}, '', location.pathname + '?new=review'); dispatchEvent(new PopStateEvent('popstate')); });
  await pg.waitForTimeout(1800);
  await pg.getByPlaceholder(/先行研究の表と研究課題/).fill('先行研究の表と研究課題の修正結果').catch(() => console.log('title miss'));
  const rows = pg.locator('[role=dialog] .review-pick-row');
  for (let i = 0; i < await rows.count(); i++) await rows.nth(i).locator('button, [role=checkbox]').first().click().catch(() => console.log('row miss', i));
  await swapProf(); await pg.mouse.move(0, 0); await pg.waitForTimeout(1500);
  await leftover('desk-send'); await pg.screenshot({ path: `${OUT}/desk-send.png` });
  await ctx.close(); }

// ---------- 교수 검토 화면 1520×900 2배 ----------
{ const { ctx, pg, R, go, leftover } = await open(1520, 900, 2);
  await go(R);
  const rv = await pg.evaluate(() => document.querySelector('a[href^="/reviews/"]').getAttribute('href'));
  await go(APP + rv + '?as=professor');
  await pg.getByText('修正内容を確認', { exact: true }).last().click().catch(() => console.log('radio miss'));
  await pg.locator('textarea:not([readonly])').first().fill('比較基準の列がよく見えるようになりました。表2-1の出典だけもう一度確認してください。').catch(() => console.log('comment miss'));
  await pg.mouse.move(0, 0); await pg.waitForTimeout(500);
  await leftover('advisor-screen'); await pg.screenshot({ path: `${OUT}/advisor-screen.png` });
  await ctx.close(); }

// ---------- 데스크톱 카드: 지난번 말씀(3배) · 교수님께 보낸 것(2배) ----------
{ const { ctx, pg, R, go, leftover } = await open(1440, 900, 3); await go(R);
  const bx = await pg.locator('.hm-said').first().boundingBox();
  await leftover('toast-recap');
  await pg.screenshot({ path: `${OUT}/toast-recap.png`, clip: { x: bx.x - 16, y: bx.y - 12, width: bx.width + 32, height: bx.height + 24 } });
  await ctx.close(); }
{ const { ctx, pg, R, go } = await open(1440, 900, 2); await go(R);
  await pg.locator('.hm-card.hm-mini').nth(1).screenshot({ path: `${OUT}/review-dash.png` });
  await ctx.close(); }

// ---------- 휴대폰 390 폭 3배(위 상태 막대 54px은 finish-ja-screens.py가 붙임) ----------
{ const { ctx, pg, R, go, leftover } = await open(390, 790, 3); await go(R);
  await pg.addStyleTag({ content: '.hm-meeting{border-radius:0!important;border-color:transparent!important;box-shadow:none!important}' });
  await pg.locator('.hm-meeting-top').first().screenshot({ path: `${OUT}/calendar-card.png` });
  await pg.addStyleTag({ content: '.hm-meeting{border-radius:revert-layer!important;border-color:revert-layer!important;box-shadow:revert-layer!important}' });
  await scrollTo(pg, '.hm-meeting', 72); await pg.waitForTimeout(500);
  await leftover('phone-t2'); await pg.screenshot({ path: `${OUT}/_phone-t2-body.png` });
  await scrollTo(pg, '.hm-card.hm-mini', 72); await pg.waitForTimeout(500);
  await leftover('phone-t1'); await pg.screenshot({ path: `${OUT}/_phone-t1-body.png` });
  await ctx.close(); }
await b.close(); console.log('done');
