// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider } from "@montage-ui/core";
import { afterEach, expect, it, vi } from "vitest";
import { RecordingAudioPlayer } from "@/components/recording/RecordingAudioPlayer";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("처음 누른 재생이 파일 주소를 다시 쓰면서 취소되지 않는다", async () => {
  const log: string[] = [];
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(async function (this: HTMLMediaElement) {
    log.push(`play:${this.getAttribute("src")}`);
  });
  const set = Element.prototype.setAttribute;
  vi.spyOn(Element.prototype, "setAttribute").mockImplementation(function (this: Element, name, value) {
    if (this.tagName === "AUDIO" && name === "src") log.push(`src:${value}`);
    set.call(this, name, value);
  });
  render(
    <ThemeProvider>
      <RecordingAudioPlayer label="제7차 논문 지도 녹음" initialDuration={97} onLoadSrc={async () => "blob:meeting"} />
    </ThemeProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "재생" }));
  await waitFor(() => expect(log.some((entry) => entry.startsWith("play"))).toBe(true));
  await waitFor(() => expect(screen.getByRole("button", { name: "재생" })).toHaveProperty("disabled", false));
  // 재생을 시작한 뒤 src를 다시 쓰면 브라우저가 새로 불러오느라 재생을 취소한다.
  expect(log.at(-1)).toBe("play:blob:meeting");
});
