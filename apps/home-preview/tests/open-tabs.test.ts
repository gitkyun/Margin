// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import {
  closeTab,
  docsListHref,
  readDocsList,
  rememberDocsList,
  moveTab,
  neighborTab,
  openTab,
  readTabs,
  updateTabPosition,
  writeTabs,
  type OpenTab,
} from "../src/lib/open-tabs";

const tab = (id: string, seen: number, kind: "w" | "m" = "w"): OpenTab => ({
  kind,
  id,
  seen,
});

describe("열어 둔 탭(IA v2 05 §3.2)", () => {
  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  it("열면 끝에 더하고, 이미 있으면 본 때만 바꾼다", () => {
    const a = openTab([], { kind: "w", id: "a" }, 1);
    const b = openTab(a, { kind: "m", id: "b" }, 2);
    expect(openTab(b, { kind: "w", id: "a" }, 3)).toEqual([
      tab("a", 3),
      tab("b", 2, "m"),
    ]);
  });
  it("8개를 넘으면 가장 오래 안 본 탭(방금 연 것 빼고)을 뺀다", () => {
    let tabs: OpenTab[] = [];
    for (let i = 0; i < 8; i++)
      tabs = openTab(tabs, { kind: "w", id: `${i}` }, i);
    tabs = openTab(tabs, { kind: "w", id: "0" }, 100);
    tabs = openTab(tabs, { kind: "w", id: "new" }, 101);
    expect(tabs).toHaveLength(8);
    expect(tabs.map((t) => t.id)).not.toContain("1");
    expect(tabs.map((t) => t.id)).toContain("0");
    expect(tabs.at(-1)!.id).toBe("new");
  });
  it("닫기·옮기기·옆 탭", () => {
    const tabs = [tab("a", 1), tab("b", 2), tab("c", 3)];
    expect(closeTab(tabs, { kind: "w", id: "b" }).map((t) => t.id)).toEqual([
      "a",
      "c",
    ]);
    expect(moveTab(tabs, 0, 2).map((t) => t.id)).toEqual(["b", "c", "a"]);
    expect(moveTab(tabs, 2, -5).map((t) => t.id)).toEqual(["c", "a", "b"]);
    expect(neighborTab(tabs, { kind: "w", id: "b" })?.id).toBe("c");
    expect(neighborTab(tabs, { kind: "w", id: "c" })?.id).toBe("b");
    expect(neighborTab([tab("a", 1)], { kind: "w", id: "a" })).toBeUndefined();
  });
  it("연구별로 기억하고, 깨진 값은 버린다", () => {
    writeTabs("r1", [tab("a", 1)]);
    expect(readTabs("r1")).toEqual([tab("a", 1)]);
    expect(readTabs("r2")).toEqual([]);
    localStorage.setItem("margin-docs-tabs:r3", "{깨짐");
    expect(readTabs("r3")).toEqual([]);
    localStorage.setItem(
      "margin-docs-tabs:r4",
      JSON.stringify([{ kind: "x", id: "a", seen: 1 }, tab("b", 2)]),
    );
    expect(readTabs("r4")).toEqual([tab("b", 2)]);
  });
  it("PDF 쪽 번호와 원고 스크롤 위치를 탭별로 기억한다(DOC-07)", () => {
    let tabs = openTab([], { kind: "m", id: "pdf1" }, 1);
    tabs = openTab(tabs, { kind: "w", id: "doc1" }, 2);
    tabs = updateTabPosition(
      tabs,
      { kind: "m", id: "pdf1" },
      { page: 5, versionId: "previous-pdf" },
    );
    tabs = updateTabPosition(tabs, { kind: "w", id: "doc1" }, { scrollY: 420 });
    writeTabs("r5", tabs);
    expect(readTabs("r5")).toEqual([
      { kind: "m", id: "pdf1", seen: 1, page: 5, versionId: "previous-pdf" },
      { kind: "w", id: "doc1", seen: 2, scrollY: 420 },
    ]);
  });
  it("목록 복귀에 쓸 폴더·검색·스크롤·행을 연구별로 기억한다", () => {
    const position = {
      search: "?folder=paper&q=sample",
      scrollY: 260,
      rowKey: "material:pdf1",
    };
    rememberDocsList("r1", "owner", position);
    expect(readDocsList("r1", "owner")).toEqual(position);
    expect(docsListHref("r1", "owner")).toBe(
      "/r/r1/docs?folder=paper&q=sample",
    );
    expect(docsListHref("r2", "owner")).toBe("/r/r2/docs");
    expect(docsListHref("r1", "guest")).toBe("/r/r1/docs");
  });
});
