import { appendFileSync } from "node:fs";
import type { FullResult, Reporter, TestCase } from "@playwright/test/reporter";

/**
 * 다시 돌려서야 통과한 테스트(flaky)를 숨기지 않고 드러냅니다.
 * - 실행 끝에 목록을 출력합니다.
 * - GitHub Actions에서는 테스트마다 경고 주석을 남기고, 실행 요약(GITHUB_STEP_SUMMARY)에 표로 적습니다.
 * 실패로 바꾸지는 않습니다(retries는 그대로). 같은 테스트가 반복해서 보이면 고칠 일로 올립니다.
 */
export default class FlakyReporter implements Reporter {
  private readonly flaky = new Map<
    string,
    { title: string; file: string; line: number; retries: number }
  >();

  onTestEnd(test: TestCase): void {
    if (test.outcome() !== "flaky") return;
    const title = test.titlePath().filter(Boolean).join(" › ");
    this.flaky.set(test.id, {
      title,
      file: test.location.file,
      line: test.location.line,
      retries: test.results.length - 1,
    });
  }

  onEnd(_result: FullResult): void {
    const items = [...this.flaky.values()];
    if (!items.length) return;
    const cwd = process.cwd();
    const relative = (file: string) =>
      file.startsWith(cwd) ? file.slice(cwd.length + 1) : file;
    console.log(`\n다시 돌려서 통과한 테스트 ${items.length}개(flaky):`);
    for (const item of items) {
      console.log(`  - ${item.title} (${relative(item.file)}:${item.line})`);
      if (process.env.GITHUB_ACTIONS) {
        console.log(
          `::warning file=apps/home-preview/${relative(item.file)},line=${item.line},title=flaky e2e::${item.title} — 다시 돌려서 통과`,
        );
      }
    }
    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary) {
      const rows = items
        .map(
          (item) =>
            `| ${item.title.replace(/\|/g, "\\|")} | \`${relative(item.file)}:${item.line}\` | ${item.retries} |`,
        )
        .join("\n");
      appendFileSync(
        summary,
        `### 다시 돌려서 통과한 e2e (flaky) ${items.length}개\n\n| 테스트 | 위치 | 재시도 |\n|---|---|---|\n${rows}\n\n`,
      );
    }
  }
}
