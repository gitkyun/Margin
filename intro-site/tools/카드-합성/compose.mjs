import { createRequire } from 'node:module';
const require = createRequire(process.argv[2]);
const { chromium } = require('playwright');
const [, , , html, out, sheet] = process.argv;
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1800, height: 1200 }, deviceScaleFactor: 2 });
await pg.goto('file://' + html);
await pg.evaluate(() => document.fonts.ready);
await pg.waitForTimeout(400);
for (const el of await pg.$$('[data-out]')) {
  const name = await el.getAttribute('data-out');
  await el.screenshot({ path: `${out}/${name}.png` });
}
await pg.setViewportSize({ width: 1800, height: 1200 });
await pg.screenshot({ path: sheet, fullPage: true, scale: 'css' });
await b.close();
