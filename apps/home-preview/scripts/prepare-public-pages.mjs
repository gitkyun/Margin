import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const client = fileURLToPath(new URL('../dist/client/', import.meta.url));
const intro = fileURLToPath(new URL('../../../intro-site/', import.meta.url));

// 1) 사이트 뿌리(/)는 소개 사이트가 차지합니다. 앱 틀은 app.html(Pages 주소 /app)로 옮기고,
//    _redirects가 앱 주소(/login, /r/* …)를 /app으로 다시 씁니다. 표시(meta)가 있으면
//    앱 안에서 '/'로 갈 때 소개 사이트를 새로 불러옵니다(RmsApp.tsx RootPage).
const marker = '<meta name="margin-root-intro" content="1" />';
const shell = readFileSync(join(client, 'index.html'), 'utf8');
if (!shell.includes('</head>')) throw new Error('App shell has no </head>');
writeFileSync(join(client, 'app.html'), shell.replace('</head>', `  ${marker}\n  </head>`));
rmSync(join(client, 'index.html'));
// Cloudflare Pages serves this shell with HTTP 404 for unknown public paths.
copyFileSync(join(client, 'app.html'), join(client, '404.html'));

// 2) 소개 사이트(intro-site/)에서 배포할 파일만 복사합니다. 영상은 R2에 있어 넣지 않습니다.
const skipDirs = new Set(['tools', 'docs', '_원본']);
const allowed = /\.(html|css|js|jpg|jpeg|png|svg|webp|woff2|ico)$/i;
const copied = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = relative(intro, full);
    if (statSync(full).isDirectory()) {
      if (!skipDirs.has(name) && !name.startsWith('.')) walk(full);
      continue;
    }
    const keepLicense = rel.startsWith(`vendor${sep}`) && name.endsWith('-LICENSE.md');
    if (!allowed.test(name) && !keepLicense) continue;
    const target = join(client, rel);
    if (existsSync(target)) throw new Error(`Intro file collides with app build output: ${rel}`);
    mkdirSync(dirname(target), { recursive: true });
    cpSync(full, target);
    copied.push(rel);
  }
}
walk(intro);
if (!existsSync(join(client, 'index.html'))) throw new Error('intro-site/index.html was not copied to the site root');
console.log(`Prepared public pages: app.html (+404.html), ${copied.length} intro-site files at /`);
