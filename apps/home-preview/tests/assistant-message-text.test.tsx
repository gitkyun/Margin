// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { AIContext } from "@/lib/domain";
import {
  AssistantMessageText,
  citationsToLinks,
} from "@/pages/assistant/AssistantMessageText";

afterEach(cleanup);

const contexts = [
  { id: "m1", kind: "meetings", title: "미팅 메모", revision: 1, text: "x" },
] as unknown as AIContext[];

it("turns [근거 N] into a clickable badge and keeps unknown numbers as written", () => {
  const open = vi.fn();
  const { container } = render(
    <AssistantMessageText
      text="결과는 이렇습니다 [근거 1]. 다른 근거는 [근거 3]예요."
      contexts={contexts}
      onOpenSources={open}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "근거: 미팅 메모" }));
  fireEvent.click(screen.getByRole("button", { name: "근거 1개" }));
  // 갈 주소가 없으면 목록 안 자리표 링크로 두고, 누르면 보낸 근거를 연다
  fireEvent.click(screen.getByRole("link", { name: /^1\s*미팅 메모/ }));
  expect(open).toHaveBeenCalledTimes(1);
  expect(container.textContent).toContain("[근거 3]");
  expect(container.querySelectorAll("[data-citation-chip]")).toHaveLength(1);
});

it("shows simple formatting but never renders raw HTML, images or headings", () => {
  const { container } = render(
    <AssistantMessageText
      text={
        "**굵게** 그리고\n\n- 하나\n- 둘\n\n# 제목\n\n<script>alert(1)</script><img src=x onerror=alert(1)>"
      }
      contexts={[]}
    />,
  );
  expect(container.querySelector("strong")?.textContent).toBe("굵게");
  expect(container.querySelectorAll("li")).toHaveLength(2);
  expect(container.querySelector("script")).toBeNull();
  expect(container.querySelector("img")).toBeNull();
  expect(container.querySelector("h1")).toBeNull();
  expect(container.textContent).toContain("제목");
});

it("opens real links safely and drops unsafe protocols", () => {
  const { container } = render(
    <AssistantMessageText
      text="[논문](https://example.com/a) [나쁨](javascript:alert(1))"
      contexts={[]}
    />,
  );
  const links = [...container.querySelectorAll("a")];
  const good = links.find((a) => a.textContent === "논문");
  expect(good?.getAttribute("href")).toBe("https://example.com/a");
  expect(good?.getAttribute("rel")).toBe("noopener noreferrer");
  expect(good?.getAttribute("target")).toBe("_blank");
  const bad = links.find((a) => a.textContent === "나쁨");
  expect(bad?.getAttribute("href") ?? "").not.toContain("javascript");
});

it("rewrites only explicit citation markers", () => {
  expect(citationsToLinks("논문 [1]과 [근거 2]")).toBe(
    "논문 [1]과 [근거 2](#cite-2)",
  );
});

it("lists sources as labelled links to the real record with a kind icon, never '#source-N'", () => {
  const open = vi.fn();
  const sources = [
    {
      id: "t1",
      kind: "tasks",
      title: "할 일 · 표 고치기",
      text: "기한: 2026-12-04",
    },
  ] as unknown as AIContext[];
  const { container } = render(
    <AssistantMessageText
      text="표를 먼저 고쳐요 [근거 1]."
      contexts={sources}
      sourceHref={() => "/r/r1/tasks?detail=task%3At1"}
      onOpenSources={open}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "근거 1개" }));
  const link = screen.getByRole("link", { name: /표 고치기/ });
  expect(link.getAttribute("href")).toBe("/r/r1/tasks?detail=task%3At1");
  expect(link.getAttribute("target")).toBeNull();
  expect(link.textContent).toContain("할 일");
  expect(link.textContent).not.toContain("할 일 · 표 고치기");
  expect(container.textContent).not.toContain("#source");
  // 아이콘 자리에는 종류 첫 글자('할') 대신 아이콘이 들어간다
  const icon = link.querySelector("[data-source-icon]");
  expect(icon?.querySelector("svg")).not.toBeNull();
  expect(icon?.textContent).toBe("");
  fireEvent.click(link);
  expect(open).toHaveBeenCalledWith(0);
});
