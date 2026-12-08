import { createRequire } from 'node:module';
const require = createRequire(process.argv[2]);
const { chromium } = require('playwright');
const OUT = process.argv[3];
const BASE = 'http://127.0.0.1:4801/design-system.html#/frame/';
const MOBILE = `.dsx-frame-standalone,.dsx-frame,.dsx-frame-host{width:390px!important;max-width:390px!important;zoom:1!important}
.mk-shell{height:auto!important;width:390px!important}.mk-main{overflow:visible}.mk-body{grid-template-columns:minmax(0,1fr)!important}
.mk-rail,.mk-panel{display:none!important}.mk-page{padding:20px 16px!important;max-width:none!important}
.mk-home-head,.mk-grid,.mk-meeting-split,.mk-meet-grid{grid-template-columns:minmax(0,1fr)!important}.mk-meet-grid{display:block!important}
.mk-meet-grid>*{min-width:0!important;max-width:100%!important;width:auto!important}.mk-note-list *{white-space:normal!important}
.mk-research,.mk-nav,.mk-search,.mk-top-end>*:not(:last-child){display:none!important}.mk-top{padding:0 16px!important}.mk-note-list li,.mk-note-list>*{min-width:0!important}.mk-notes [class*=tool],.mk-notes footer{flex-wrap:wrap!important}`;
const b = await chromium.launch();
const shot = async (name, key, sel, { mobile = false, nth = 0, dpr = 3, css = '' } = {}) => {
  const pg = await b.newPage({ viewport: { width: mobile ? 390 : 1440, height: 900 }, deviceScaleFactor: dpr });
  await pg.goto(BASE + key, { waitUntil: 'networkidle' });
  if (mobile) await pg.addStyleTag({ content: MOBILE });
  if (css) await pg.addStyleTag({ content: css });
  await pg.waitForTimeout(600);
  await pg.locator(sel).nth(nth).screenshot({ path: `${OUT}/${name}.png` });
  await pg.close();
};
await shot('m1', 'home', '.mk-meeting-head', { mobile: true });
/*rest*/ if (process.argv[4] !== 'only') {
await shot('m2', 'writing', '.mk-table');
await shot('m3', 'home', '.mk-flow', { css: '.mk-flow{background:#fff;padding:16px 18px;border-radius:14px}' });
await shot('m4', 'meeting', '.mk-note-list', { mobile: true, css: '.mk-note-list{background:#fff;padding:4px 16px}' });
await shot('m5', 'writing', '.mk-fix', { nth: 0 });
await shot('m6', 'professor', '.mk-prof-recap', { dpr: 2 });
await shot('m7', 'send', '.mk-send-list', { css: '.mk-send-list{background:#fff;padding:12px 14px;border-radius:14px}' });
await shot('m8', 'meeting', '.mk-meet-side > .mk-sheet', { nth: 0 });
}
await b.close();
