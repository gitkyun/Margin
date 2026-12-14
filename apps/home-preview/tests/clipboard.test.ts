// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { copyText } from "@/lib/clipboard";

afterEach(() => vi.unstubAllGlobals());

it("주소가 오기 전에 복사를 시작해 사파리에서도 서버 응답 뒤의 주소를 넣는다", async () => {
  const items: { data: Record<string, Promise<Blob>> }[] = [];
  vi.stubGlobal(
    "ClipboardItem",
    class {
      constructor(public data: Record<string, Promise<Blob>>) {
        items.push(this);
      }
    },
  );
  const write = vi.fn(async () => {});
  const writeText = vi.fn(async () => {});
  vi.stubGlobal("navigator", { clipboard: { write, writeText } });
  let resolve!: (value: string) => void;
  const copying = copyText(new Promise<string>((done) => (resolve = done)));
  // 누른 순간(주소가 오기 전)에 이미 write를 불렀어야 합니다.
  expect(write).toHaveBeenCalledTimes(1);
  resolve("https://example.test/reviews/1");
  await copying;
  expect(await (await items[0].data["text/plain"]).text()).toBe(
    "https://example.test/reviews/1",
  );
  expect(writeText).not.toHaveBeenCalled();
});

it("ClipboardItem이 없으면 주소를 기다렸다가 writeText로 복사한다", async () => {
  const writeText = vi.fn(async () => {});
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  await copyText(Promise.resolve("https://example.test/reviews/2"));
  expect(writeText).toHaveBeenCalledWith("https://example.test/reviews/2");
});

it("클립보드를 쓸 수 없으면 실패를 알려 고를 수 있는 주소를 보이게 한다", async () => {
  vi.stubGlobal("navigator", {});
  await expect(copyText("https://example.test/reviews/3")).rejects.toThrow();
});
