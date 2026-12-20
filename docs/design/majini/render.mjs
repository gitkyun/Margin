// 마진이 예시를 그림이나 영상으로 뽑는다.
//
//   node docs/design/majini/render.mjs still <예시> <초> [파일.png]   배경이 투명한 그림 한 장
//   node docs/design/majini/render.mjs video <예시> [파일.mp4]        흰 배경 영상
//   node docs/design/majini/render.mjs video <예시> 파일.mov          배경이 투명한 영상(ProRes 4444, 편집 프로그램용)
//   node docs/design/majini/render.mjs video <예시> 파일.gif          작은 움직이는 그림
//
// 준비: apps/home-preview에서 npm ci와 npx playwright install chromium. video는 ffmpeg도 있어야 한다.
// 파일 이름을 적지 않으면 저장소의 tmp/majini/에 둔다(.gitignore에 있어 커밋되지 않는다).
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../../..");
const FPS = { ".mp4": 60, ".mov": 60, ".gif": 25 };
const stop = (message) => { console.error(message); process.exit(1); };

const [mode, id, ...rest] = process.argv.slice(2);
if (!["still", "video"].includes(mode) || !id) stop("쓰는 법: render.mjs still <예시> <초> [파일.png]  |  render.mjs video <예시> [파일.mp4|.mov|.gif]");
const time = mode === "still" ? Number(rest.shift() ?? 0) : 0;
if (Number.isNaN(time)) stop("still 다음에는 예시 이름과 초(숫자)를 적어 주세요.");
const file = resolve(rest[0] ?? join(root, "tmp/majini", mode === "still" ? `${id}-${time}.png` : `${id}.mp4`));
const type = extname(file);
if (mode === "still" ? type !== ".png" : !FPS[type]) stop(`${type || "확장자 없는"} 파일로는 뽑을 수 없어요. still은 .png, video는 .mp4 .mov .gif입니다.`);
mkdirSync(dirname(file), { recursive: true });

const { chromium } = createRequire(join(root, "apps/home-preview/package.json"))("@playwright/test");
const browser = await chromium.launch({ args: process.platform === "darwin" ? ["--use-angle=metal"] : ["--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => stop(`화면 오류: ${e.message}`));

const clear = mode === "still" || type === ".mov";
await page.setContent(`<style>body{margin:0;background:${clear ? "transparent" : "#FDFDFE"};font-family:Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}svg{display:block}</style><svg id="stage" width="1920" height="1080" viewBox="0 0 1920 1080"></svg>`);
for (const name of ["majini.js", "examples.js"]) await page.addScriptTag({ path: join(here, name) });

const ids = await page.evaluate(() => EXAMPLES.map((e) => e.id));
if (!ids.includes(id)) stop(`'${id}' 예시가 없어요. 있는 것: ${ids.join(", ")}`);

const shoot = async (t) => {
  await page.evaluate(async ([id, t]) => {
    const stage = document.getElementById("stage");
    stage.innerHTML = EXAMPLES.find((e) => e.id === id).draw(t);
    await Promise.all([...stage.querySelectorAll("image")].map((i) => i.decode())); // 그림이 다 실린 뒤에 찍는다
  }, [id, t]);
  return page.screenshot({ type: "png", omitBackground: clear });
};

if (mode === "still") writeFileSync(file, await shoot(time));
else {
  const fps = FPS[type], dur = await page.evaluate((id) => EXAMPLES.find((e) => e.id === id).dur, id);
  const encode = {
    ".mp4": ["-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart"],
    ".mov": ["-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le"],
    ".gif": ["-vf", "scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle"],
  }[type];
  const ffmpeg = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "png", "-i", "-", ...encode, file], { stdio: ["pipe", "inherit", "inherit"] });
  ffmpeg.on("error", () => stop("ffmpeg를 찾지 못했어요. 먼저 설치해 주세요."));
  const done = once(ffmpeg, "close");
  for (let i = 0; i < Math.round(dur * fps); i++) if (!ffmpeg.stdin.write(await shoot(i / fps))) await once(ffmpeg.stdin, "drain");
  ffmpeg.stdin.end();
  if ((await done)[0] !== 0) stop("ffmpeg가 실패했어요.");
}
await browser.close();
console.log(file);
