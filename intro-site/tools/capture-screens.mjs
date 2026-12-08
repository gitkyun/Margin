import { createRequire } from 'node:module';
const require = createRequire(process.argv[2]);
const { chromium } = require('playwright');
const OUT = process.argv[3];
const BASE = 'http://127.0.0.1:4801/design-system.html#/frame/';

const MOBILE_CSS = `
html,body{background:var(--semantic-background-normal-normal,#fff)!important;margin:0}
.dsx-frame-standalone,.dsx-frame,.dsx-frame-host{width:390px!important;max-width:390px!important;zoom:1!important;margin:0!important;box-shadow:none!important;border-radius:0!important}
.mk-shell{height:790px!important;width:390px!important;margin-top:54px}
.mk-top{padding:0 16px!important}
.mk-research,.mk-nav,.mk-search,.mk-top-end>*:not(:last-child){display:none!important}
.mk-body{grid-template-columns:minmax(0,1fr)!important}
.mk-rail,.mk-panel{display:none!important}
.mk-main{padding-bottom:100px;scrollbar-width:none}
.mk-main::-webkit-scrollbar{display:none}
.mk-page{padding:20px 16px!important;max-width:none!important}
.mk-home-head{grid-template-columns:minmax(0,1fr)!important;gap:16px!important}.mk-note-list *{white-space:normal!important}.mk-meeting-foot{flex-wrap:wrap!important;gap:12px}.mk-meeting-foot>p,.mk-meeting-foot>span{flex:1 0 100%!important}.mk-meet-grid{display:block!important}.mk-meet-grid>*{min-width:0!important;max-width:100%!important;width:auto!important}.mk-meet-side{margin-top:16px;display:grid;gap:16px}.mk-note-list li,.mk-note-list>*{min-width:0!important}.mk-notes [class*=tool],.mk-notes footer{flex-wrap:wrap!important}
.mk-grid,.mk-meeting-split,.mk-meet-grid{grid-template-columns:minmax(0,1fr)!important}
.mk-meeting-split>*+*{border-left:0!important;border-top:1px solid var(--line)}
.mk-prof-main{padding:24px 16px 120px!important}
#sb{position:fixed;left:0;right:0;top:0;height:54px;z-index:99;display:flex;align-items:center;justify-content:space-between;padding:6px 30px 0 44px;font:600 17px -apple-system,"SF Pro Text",system-ui;color:var(--semantic-label-normal,#111);background:inherit}
#sb .ic{display:flex;gap:6px;align-items:center}
#tb{position:fixed;left:0;right:0;bottom:0;height:84px;z-index:99;display:grid;grid-template-columns:repeat(5,1fr);padding:8px 6px 0;background:color-mix(in srgb,var(--semantic-background-normal-normal,#fff) 92%,transparent);backdrop-filter:blur(20px);border-top:1px solid var(--semantic-line-normal-alternative,#eee);font:500 10px Pretendard,system-ui;color:#9aa0a8}
#tb a{display:grid;justify-items:center;gap:4px}
#tb a.on{color:#0066ff}
#tb svg{width:24px;height:24px}
#hi{position:fixed;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:#111;z-index:100}
`;
const ICON = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  meet: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  todo: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12l2.5 2.5L16 9.5"/>',
  doc: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  ai: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>'
};
const TABS = [['home', '홈'], ['meet', '미팅'], ['todo', '할 일'], ['doc', '글·자료'], ['ai', '연구 도우미']];

async function chrome(pg, active, theme) {
  await pg.evaluate(({ active, TABS, ICON, theme }) => {
    if (theme) document.documentElement.dataset.theme = theme;
    const sb = document.createElement('div'); sb.id = 'sb';
    sb.innerHTML = '<span>9:41</span><span class="ic"><svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg><svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .4 10.4 10.4 0 0 0 .8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.7 6.7 0 0 0 8 4a6.7 6.7 0 0 0-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3zM8 9.3l1.9-1.9a2.7 2.7 0 0 0-3.8 0z"/></svg><svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2" fill="currentColor"/><rect x="24.5" y="4.5" width="1.5" height="4" rx=".75" fill="currentColor" opacity=".4"/></svg></span>';
    document.body.appendChild(sb);
    if (active >= 0) {
      const tb = document.createElement('nav'); tb.id = 'tb';
      tb.innerHTML = TABS.map(([k, l], i) => `<a class="${i === active ? 'on' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>${l}</a>`).join('');
      document.body.appendChild(tb);
    }
    const hi = document.createElement('i'); hi.id = 'hi'; document.body.appendChild(hi);
  }, { active, TABS, ICON, theme });
}
async function scrollTo(pg, sel, pad = 16) {
  await pg.evaluate(({ sel, pad }) => {
    const m = document.querySelector('.mk-main') || document.scrollingElement;
    const t = document.querySelector(sel); if (!t) return;
    m.scrollTop += t.getBoundingClientRect().top - m.getBoundingClientRect().top - pad;
  }, { sel, pad });
}

const b = await chromium.launch();
const phone = async (name, key, { tab = 0, css = '', to = null, theme = null } = {}) => {
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await pg.goto(BASE + key, { waitUntil: 'networkidle' });
  await pg.addStyleTag({ content: MOBILE_CSS + css });
  await chrome(pg, tab, theme);
  await pg.waitForTimeout(500);
  if (to) await scrollTo(pg, to);
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: `${OUT}/${name}.png` });
  await pg.close();
};
const shot = async (name, key, sel, { w = 1440, h = 900, dpr = 2, mobile = false, theme = null, css = '', nth = 0 } = {}) => {
  const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  await pg.goto(BASE + key, { waitUntil: 'networkidle' });
  if (mobile) await pg.addStyleTag({ content: MOBILE_CSS + '.mk-shell{height:auto!important;margin-top:0}.mk-main{overflow:visible}' });
  if (css) await pg.addStyleTag({ content: css });
  if (theme) await pg.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
  await pg.waitForTimeout(600);
  const el = sel ? pg.locator(sel).nth(nth) : null;
  if (el) await el.screenshot({ path: `${OUT}/${name}.png` }); else await pg.screenshot({ path: `${OUT}/${name}.png` });
  await pg.close();
};

// 휴대폰 화면 (1170×2532)
await phone('phone-record', 'meeting', { tab: 1 });
await phone('phone-a1', 'home', { tab: 0 });
await phone('phone-a2', 'home', { tab: 4, css: '.mk-main{display:none!important}.mk-panel{display:flex!important;padding-top:8px!important}.mk-assistant{width:auto!important}' });
await phone('phone-a3', 'home', { tab: 3, css: '.mk-grid > .mk-sheet:first-child{display:none!important}', to: '.mk-grid' });
await phone('phone-t1', 'home', { tab: 2, to: '.mk-grid' });
await phone('phone-t2', 'home', { tab: 0, to: '.mk-sheet.mk-meeting' });
// 카드·화면 요소
await shot('toast-recap', 'send', '.mk-recap-card', { dpr: 3 });
await shot('advisor-screen', 'professor', null, { dpr: 2 });
await shot('advisor-modal', 'send', '.mk-dialog', { dpr: 2 });
await shot('review-dash', 'home', '.mk-grid > .mk-sheet', { dpr: 2, nth: 1 });
await shot('calendar-card', 'home', '.mk-meeting-head', { w: 390, h: 844, dpr: 3, mobile: true });
await shot('card-l1', 'home', '.mk-grid > .mk-sheet', { w: 390, h: 844, dpr: 3, mobile: true, nth: 0 });
await shot('card-l2', 'writing', '.mk-fixes', { dpr: 2 });
await shot('card-l3', 'home', '.mk-meeting-split', { w: 390, h: 844, dpr: 3, mobile: true });
await shot('card-d1', 'home', '.mk-assistant', { dpr: 2, theme: 'dark', css: '.mk-assistant{height:auto!important}' });
await shot('card-d2', 'writing', '.mk-paper', { dpr: 2, theme: 'dark' });
await shot('card-d3', 'professor', '.mk-prof-recap', { dpr: 2, theme: 'dark' });
await b.close();
