import { createRequire } from 'node:module';
// 저장소의 apps/home-preview에 설치된 Playwright를 씀(cd apps/home-preview && npm ci)
const require = createRequire(new URL('../../../apps/home-preview/package.json', import.meta.url));
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:4804/';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
for (const [tag, w, h, mob] of [['d', 1512, 982, false], ['m', 390, 844, true]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mob, hasTouch: mob });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 160)); });
  for (const p of ['index.html', 'service/meeting.html', 'service/manuscript.html', 'lab/advisor.html', 'newsroom.html', 'privacy.html', 'terms.html']) {
    await pg.goto(BASE + p, { waitUntil: 'load' }); await pg.waitForTimeout(2500);
    const H = await pg.evaluate(() => document.documentElement.scrollHeight);
    for (const f of [0.1, 0.3, 0.5, 0.7, 0.95, 0.4, 0]) { await pg.evaluate(y => scrollTo(0, y), H * f); await pg.waitForTimeout(250); }
    const st = await pg.evaluate(() => ({ lenis: !!window.lenis, gnb: document.querySelector('.gnb')?.className, gnbH: getComputedStyle(document.querySelector('.gnb')).height }));
    console.log(tag, p, JSON.stringify(st));
  }
  console.log(tag, 'errors:', errs.length ? errs.join('\n  ') : 'none');
  await ctx.close();
}
await b.close();
