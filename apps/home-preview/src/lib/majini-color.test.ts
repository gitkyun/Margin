// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  getMajiniColor,
  readMajiniColor,
  resetMajiniColorForTest,
  setMajiniColor,
  useAdoptAccountMajiniColor,
  useMajiniColor,
} from "./majini-color";

afterEach(() => {
  resetMajiniColorForTest();
  localStorage.clear();
});

describe("majini colour preference", () => {
  it("accepts only the five character colours", () => {
    expect(readMajiniColor("mint")).toBe("mint");
    expect(readMajiniColor("red")).toBeNull();
    expect(readMajiniColor(undefined)).toBeNull();
  });

  it("updates every listener, the document and this device when chosen", () => {
    const { result } = renderHook(() => useMajiniColor());
    expect(result.current).toBe("blue");
    act(() => setMajiniColor("lime"));
    expect(result.current).toBe("lime");
    expect(document.documentElement.dataset.majini).toBe("lime");
    expect(localStorage.getItem("margin.majini-color")).toBe("lime");
  });

  it("adopts the account colour until the person picks one in this visit", () => {
    const { rerender } = renderHook(({ value }) => useAdoptAccountMajiniColor(value), {
      initialProps: { value: "sky" as unknown },
    });
    expect(getMajiniColor()).toBe("sky");
    act(() => setMajiniColor("sand"));
    // 계정 정보가 아직 예전 값이어도 방금 고른 색을 덮지 않아요.
    rerender({ value: "mint" });
    expect(getMajiniColor()).toBe("sand");
  });
});
