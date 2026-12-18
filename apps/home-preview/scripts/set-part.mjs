// 부분 시안을 고릅니다: node scripts/set-part.mjs <부분> <0|1|2|3>   (0은 지금 모양으로 되돌림)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const file = fileURLToPath(new URL("../src/parts/config.ts", import.meta.url));
const BLOCK = /(export const PART_PICKS: Record<string, 1 \| 2 \| 3> = \{\n)([\s\S]*?)(\};)/;

export function setPart(id, choice) {
  if (typeof id !== "string" || !/^[a-z0-9-]+$/.test(id)) throw new Error(`알 수 없는 부분: ${id}`);
  const value = Number(choice);
  if (![0, 1, 2, 3].includes(value)) throw new Error(`번호는 0~3이에요: ${choice}`);
  const source = readFileSync(file, "utf8");
  const match = source.match(BLOCK);
  if (!match) throw new Error("config.ts에서 PART_PICKS를 찾지 못했어요.");
  const entries = new Map(
    [...match[2].matchAll(/^\s+"([a-z0-9-]+)": ([123]),$/gm)].map((m) => [m[1], Number(m[2])]),
  );
  if (value === 0) entries.delete(id);
  else entries.set(id, value);
  const body = [...entries].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `  "${k}": ${v},\n`).join("");
  writeFileSync(file, source.replace(BLOCK, `$1${body}$3`));
}

/** 개발 서버 전용: 비교 화면의 [이걸로]가 부릅니다. 배포본에는 들어가지 않습니다. */
export function partPickPlugin() {
  return {
    name: "margin-part-pick",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__parts/pick", (request, response) => {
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
            const { id, choice } = JSON.parse(body);
            setPart(id, choice);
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
  setPart(process.argv[2], process.argv[3]);
  console.log(`${process.argv[2]}: ${process.argv[3]}`);
}
