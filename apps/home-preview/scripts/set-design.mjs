// 기본 화면 시안을 바꿉니다: node scripts/set-design.mjs <base|calm|clear|desk>
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DESIGNS = ["base", "calm", "clear", "desk"];
const LINE = /^export const DEFAULT_DESIGN: DesignId = "[a-z]+";$/m;
const file = fileURLToPath(new URL("../src/variants/config.ts", import.meta.url));

export function setDefaultDesign(design) {
  if (!DESIGNS.includes(design)) throw new Error(`알 수 없는 시안: ${design} (${DESIGNS.join(", ")})`);
  const source = readFileSync(file, "utf8");
  if (!LINE.test(source)) throw new Error("config.ts에서 DEFAULT_DESIGN 줄을 찾지 못했어요.");
  writeFileSync(file, source.replace(LINE, `export const DEFAULT_DESIGN: DesignId = "${design}";`));
}

/** 개발 서버 전용: 앱 안 전환기의 [기본으로 쓰기]가 부릅니다. 배포본에는 들어가지 않습니다. */
export function designDefaultPlugin() {
  return {
    name: "margin-design-default",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__design/default", (request, response) => {
        const origin = request.headers.origin;
        const sameSite = !origin || new URL(origin).host === request.headers.host;
        if (request.method !== "POST" || !sameSite || !request.headers["content-type"]?.startsWith("application/json")) {
          response.statusCode = 403;
          response.end();
          return;
        }
        let body = "";
        request.on("data", (chunk) => {
          body += chunk;
          if (body.length > 200) request.destroy();
        });
        request.on("end", () => {
          try {
            setDefaultDesign(JSON.parse(body).design);
            response.statusCode = 204;
          } catch {
            response.statusCode = 400;
          }
          response.end();
        });
      });
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  setDefaultDesign(process.argv[2]);
  console.log(`기본 화면: ${process.argv[2]}`);
}
