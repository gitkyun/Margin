// 마진 소개 페이지 나머지 화면 7장 (실제 앱 main, 오프라인 미리보기 + 캡처 전용 패치)
import { createRequire } from 'node:module';
const require = createRequire('/Users/kyun/Downloads/스튜디오26-2/신정훈 교수님/Margin-repo/apps/home-preview/package.json');
const { chromium } = require('playwright');
const OUT = process.argv[2];
const HIDE = '.preview-banner,.review-preview-banner{display:none!important}';
const PROF = '박지현 교수님 · 지도교수';
const b = await chromium.launch();
const open = async (w, h, dpr) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  const pg = await ctx.newPage();
  await pg.goto('http://localhost:5230/r', { waitUntil: 'networkidle' });
  const R = 'http://localhost:5230' + await pg.locator('a[href^="/r/"]').first().getAttribute('href');
  const go = async (u) => { await pg.goto(u, { waitUntil: 'networkidle' }); await pg.addStyleTag({ content: HIDE }); await pg.waitForTimeout(1200); };
  return { pg, R, go, ctx };
};
const scrollTo = (pg, sel, pad) => pg.evaluate(({ sel, pad }) => {
  const t = document.querySelector(sel); let el = t; while (el && el.scrollHeight <= el.clientHeight + 2) el = el.parentElement;
  (el || document.scrollingElement).scrollTop += t.getBoundingClientRect().top - (el ? el.getBoundingClientRect().top : 0) - pad;
}, { sel, pad });
const swapProf = (pg) => pg.evaluate((P) => document.querySelectorAll('body *').forEach(e => { if (e.children.length === 0 && e.textContent.includes('professor@example.invalid')) e.textContent = e.textContent.replace('professor@example.invalid', P); }), PROF);

// 데스크톱 3배: 지난번 말씀(toast-recap)
{ const { pg, R, go, ctx } = await open(1440, 900, 3); await go(R);
  const bx = await pg.locator('.hm-said').first().boundingBox();
  await pg.screenshot({ path: `${OUT}/toast-recap.png`, clip: { x: bx.x - 16, y: bx.y - 12, width: bx.width + 32, height: bx.height + 24 } }); await ctx.close(); }
// 데스크톱 2배: 교수님께 보낸 것 카드, 교수 검토 화면, 보내기 창
{ const { pg, R, go, ctx } = await open(1440, 900, 2); await go(R);
  await pg.locator('.hm-card.hm-mini').nth(1).screenshot({ path: `${OUT}/review-dash.png` });
  const rv = await pg.evaluate(() => document.querySelector('a[href^="/reviews/"]').getAttribute('href'));
  await go('http://localhost:5230' + rv + '?as=professor');
  await pg.getByText('수정 내용 확인', { exact: true }).last().click().catch(() => console.log('radio miss'));
  await pg.locator('textarea').last().fill('비교 기준 열이 잘 드러났어요. 표 2-1의 출처만 한 번 더 확인해 주세요.').catch(() => console.log('comment miss'));
  await pg.mouse.move(0, 0); await pg.waitForTimeout(500);
  await pg.screenshot({ path: `${OUT}/advisor-screen.png` });
  await go(R + '/docs');
  const doc = await pg.evaluate(() => document.querySelector('a[href*="/docs/w/"]').getAttribute('href'));
  await go('http://localhost:5230' + doc);
  await pg.evaluate(() => { history.pushState({}, '', location.pathname + '?new=review'); dispatchEvent(new PopStateEvent('popstate')); });
  await pg.waitForTimeout(1800);
  await pg.getByPlaceholder(/선행연구 표와 연구 질문/).fill('선행연구 표와 연구 질문 수정 결과');
  const rows = pg.locator('[role=dialog] .review-pick-row');
  for (let i = 0; i < await rows.count(); i++) await rows.nth(i).locator('button, [role=checkbox]').first().click();
  await swapProf(pg); await pg.mouse.move(0, 0); await pg.waitForTimeout(800);
  await pg.locator('[role=dialog]').first().screenshot({ path: `${OUT}/advisor-modal.png` });
  await ctx.close(); }
// 휴대폰 3배 (390 폭, 위 상태 막대 자리 54px은 나중에 붙임)
{ const { pg, R, go, ctx } = await open(390, 790, 3); await go(R);
  await pg.addStyleTag({ content: '.hm-meeting{border-radius:0!important;border-color:transparent!important;box-shadow:none!important}' });
  await pg.locator('.hm-meeting-top').first().screenshot({ path: `${OUT}/calendar-card.png` });
  await pg.addStyleTag({ content: '.hm-meeting{border-radius:revert-layer!important;border-color:revert-layer!important;box-shadow:revert-layer!important}' });
  await scrollTo(pg, '.hm-meeting', 72); await pg.waitForTimeout(500);
  await pg.screenshot({ path: `${OUT}/_phone-t2-body.png` });
  await scrollTo(pg, '.hm-card.hm-mini', 72); await pg.waitForTimeout(500);
  await pg.screenshot({ path: `${OUT}/_phone-t1-body.png` });
  await ctx.close(); }
await b.close(); console.log('done');
