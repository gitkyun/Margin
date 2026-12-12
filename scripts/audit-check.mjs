// npm audit을 돌려 높은 위험도 이상 취약점이 있으면 실패합니다.
// 아직 고친 버전이 없는 경고만 아래 목록에 이유·기한과 함께 예외로 둡니다.
// 고친 버전이 나오면 의존성을 올리고 그 항목을 지웁니다.
import { execSync } from "node:child_process";

// 형식: "GHSA-…": "YYYY-MM-DD" (이유와 함께). 2026-12-12 picomatch 4.0.7로
// GHSA-fc5q-39xc-vjpf가 고쳐져 예외를 지웠어요(npm audit 0건).
const ALLOW = {};

const today = new Date().toISOString().slice(0, 10);
let raw;
try {
  raw = execSync("npm audit --json", { encoding: "utf8" });
} catch (error) {
  raw = error.stdout;
}
const report = JSON.parse(raw);
const blocking = [];
for (const [name, vuln] of Object.entries(report.vulnerabilities ?? {})) {
  if (!["high", "critical"].includes(vuln.severity)) continue;
  for (const via of vuln.via) {
    if (typeof via === "string") continue; // 다른 패키지 경유. 원인 패키지에서 판단
    if (!["high", "critical"].includes(via.severity)) continue;
    const id = String(via.url ?? "").split("/").pop();
    const until = ALLOW[id];
    if (until && today <= until) {
      console.log(`예외: ${name} ${id} (${until}까지)`);
      continue;
    }
    blocking.push(`${name} ${via.severity} ${id} ${via.title}`);
  }
}
if (blocking.length) {
  console.error("높은 위험도 취약점:\n" + blocking.join("\n"));
  process.exit(1);
}
console.log("높은 위험도 취약점 없음(예외 제외)");
