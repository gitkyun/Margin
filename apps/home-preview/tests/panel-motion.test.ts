import { describe, expect, it } from "vitest";
import { project, rubberband, VelocityTracker } from "../src/parts/panel-motion";

describe("움직임 계산", () => {
  it("빨리 던질수록 멀리 가고, 방향을 지킨다", () => {
    expect(project(0)).toBe(0);
    expect(project(1000)).toBeGreaterThan(project(500));
    expect(project(-1000)).toBeLessThan(0);
  });

  it("끝을 넘겨 끌면 덜 따라오고 칸 크기를 넘지 않는다", () => {
    expect(rubberband(100, 400)).toBeLessThan(100);
    expect(rubberband(100_000, 400)).toBeLessThan(400);
    expect(rubberband(-100, 400)).toBe(-rubberband(100, 400));
    expect(rubberband(100, 0)).toBe(0);
  });

  it("잡은 채 멈췄다 놓으면 속도를 0으로 본다", () => {
    const tracker = new VelocityTracker();
    tracker.add(0, 0);
    tracker.add(50, 50);
    expect(tracker.get(50)).toBe(1000);
    expect(tracker.get(200)).toBe(0);
  });
});
