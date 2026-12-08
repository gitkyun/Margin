// 마진 소개 페이지 아이맥 화면 4장 (2026-12-08: 1600×900 화면, 16:9로 여백 맞춤) (실제 앱 main, 오프라인 미리보기 + 캡처 전용 예시 데이터)
import { createRequire } from 'node:module';
const require = createRequire('/Users/kyun/Downloads/스튜디오26-2/신정훈 교수님/Margin-repo/apps/home-preview/package.json');
const { chromium } = require('playwright');
const OUT = process.argv[2];
const HIDE = '.preview-banner{display:none!important}';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
const pg = await ctx.newPage();
await pg.clock.install({ time: new Date('2026-12-07T11:10:00+09:00') }); // 다른 화면(12월 7일 오전 촬영)과 날짜를 맞춤
const go = async (u) => { await pg.goto(u, { waitUntil: 'networkidle' }); await pg.addStyleTag({ content: HIDE }); await pg.waitForTimeout(1200); };
const rail = async (name) => { const el = pg.locator('.ia-rail-item', { hasText: name }).first(); if (await el.getAttribute('aria-pressed') !== 'true') await el.click().catch(e => console.log('rail miss', name)); await pg.waitForTimeout(900); };
await pg.goto('http://localhost:5230/r', { waitUntil: 'networkidle' });
const href = await pg.locator('a[href^="/r/"]').first().getAttribute('href'); const R = 'http://localhost:5230' + href;

// 1 홈
await go(R); await pg.screenshot({ path: `${OUT}/desk-home.png` });

// 2 미팅 기록 (지난 미팅, 기록 탭, 메모가 보이게)
await go(R + '/meetings');
const prev = await pg.evaluate(() => [...document.querySelectorAll('a[href*="/meetings/"]')].find(a => a.textContent.includes('제5차'))?.getAttribute('href'));
await go('http://localhost:5230' + prev + '?tab=record');
await rail('도우미');
await pg.evaluate(() => {
  const tabs = document.querySelector('main h1, h1');
  let el = tabs; while (el && el.scrollHeight <= el.clientHeight + 2) el = el.parentElement;
  if (el && tabs) el.scrollTop += tabs.getBoundingClientRect().top - el.getBoundingClientRect().top - 12;
});
await pg.waitForTimeout(600);
await pg.screenshot({ path: `${OUT}/desk-meeting.png` });

// 3 원고와 고칠 것 (글 + 할 일 창)
await go(R + '/docs');
const doc = await pg.evaluate(() => document.querySelector('a[href*="/docs/w/"]')?.getAttribute('href'));
await go('http://localhost:5230' + doc);
await rail('할 일');
await pg.mouse.click(5, 400); await pg.waitForTimeout(300);
await pg.screenshot({ path: `${OUT}/desk-writing.png` });

// 4 교수님께 보내기 (같은 글 위에 창)
await pg.evaluate(() => { history.pushState({}, '', location.pathname + '?new=review'); dispatchEvent(new PopStateEvent('popstate')); });
await pg.waitForTimeout(1800);
await pg.getByPlaceholder(/선행연구 표와 연구 질문/).fill('선행연구 표와 연구 질문 수정 결과').catch(() => console.log('title miss'));
const rows = pg.locator('[role=dialog] .review-pick-row');
for (let i = 0; i < await rows.count(); i++) await rows.nth(i).locator('button, [role=checkbox]').first().click().catch(() => console.log('row miss', i));
await pg.evaluate(() => document.querySelectorAll('[role=dialog] option, [role=dialog] select, [role=dialog] button, [role=dialog] span').forEach(e => { if (e.children.length === 0 && e.textContent.includes('professor@example.invalid')) e.textContent = e.textContent.replace('professor@example.invalid', '박지현 교수님 · 지도교수'); }));
await pg.mouse.move(0, 0); await pg.waitForTimeout(1500);
await pg.screenshot({ path: `${OUT}/desk-send.png` });
await b.close();
console.log('done');
