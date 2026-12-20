import { describe, expect, it } from "vitest";
import { paletteVector } from "./majini-engine";
import {
  blinkAt,
  majiniMotion,
  moodForMascotState,
  SPIN_SECONDS,
  type MotionInput,
} from "./majini-motion";

const base = (patch: Partial<MotionInput> = {}): MotionInput => ({
  t: 10,
  phase: 0.4,
  mood: "idle",
  moodSince: -10,
  palette: paletteVector("blue"),
  change: null,
  look: [0, 0],
  still: false,
  px: 200,
  ...patch,
});

describe("majini motion", () => {
  it("gives the same pose for the same moment (no hidden state)", () => {
    const a = majiniMotion(base({ t: 3.21 }));
    const b = majiniMotion(base({ t: 3.21 }));
    expect(a.pose.yaw).toBe(b.pose.yaw);
    expect(a.pose.eye).toBe(b.pose.eye);
    expect(a.pose.jelly.s(0.5)).toBe(b.pose.jelly.s(0.5));
  });

  it("only breathes and blinks while idle — no one-off motion is running", () => {
    const frame = majiniMotion(base());
    expect(frame.busy).toBe(false);
    // 숨쉬기는 키의 1% 안쪽에서만 움직여요.
    const tall = frame.pose.jelly.s(1) / 1.02;
    expect(Math.abs(tall - 1)).toBeLessThan(0.01);
  });

  it("blinks about every 3.4 seconds and keeps the eyes open in between", () => {
    let closed = 0;
    for (let t = 0; t < 34; t += 0.01) if (blinkAt(t, 0.4) < 0.2) closed++;
    // 10번쯤 깜빡이고, 한 번에 0.1초 남짓 감아요.
    expect(closed).toBeGreaterThan(50);
    expect(closed).toBeLessThan(250);
  });

  it("turns a full circle when the colour changes and swaps colour while facing away", () => {
    const from = paletteVector("blue");
    const to = paletteVector("lime");
    const change = { from, to, start: 0 };
    const at = (p: number) => majiniMotion(base({ t: p * SPIN_SECONDS, change, palette: to }));
    const start = at(0);
    const middle = at(0.5);
    const end = at(1);
    expect(at(0.5).busy).toBe(true);
    expect(middle.pose.yaw - start.pose.yaw).toBeGreaterThan(Math.PI * 0.9);
    // 시작은 예전 색, 끝은 새 색, 가운데(등을 보일 때)는 그 사이예요.
    expect(Array.from(start.pose.palette)).toEqual(Array.from(from));
    expect(Array.from(end.pose.palette)).toEqual(Array.from(to));
    expect(middle.pose.palette[3]).not.toBe(from[3]);
    expect(middle.pose.palette[3]).not.toBe(to[3]);
  });

  it("never spins for people who asked for reduced motion; colour cross-fades instead", () => {
    const from = paletteVector("blue");
    const to = paletteVector("sand");
    const change = { from, to, start: 0 };
    const a = majiniMotion(base({ t: 0.05, change, still: true }));
    const b = majiniMotion(base({ t: 0.25, change, still: true }));
    expect(a.pose.yaw).toBe(b.pose.yaw);
    expect(a.pose.wobble).toBe(0);
    expect(Array.from(majiniMotion(base({ t: 1, change, still: true })).pose.palette)).toEqual(Array.from(to));
  });

  it("smiles when done and closes the eyes when resting", () => {
    expect(majiniMotion(base({ mood: "happy" })).pose.smile).toBe(1);
    expect(majiniMotion(base({ mood: "sleep" })).pose.eye).toBe(0);
    expect(majiniMotion(base({ mood: "attention" })).pose.eye).toBeGreaterThan(1);
  });

  it("maps the old 16 mascot pictures to six moods", () => {
    expect(moodForMascotState("question")).toBe("curious");
    expect(moodForMascotState("analyzing")).toBe("thinking");
    expect(moodForMascotState("completed")).toBe("happy");
    expect(moodForMascotState("attention")).toBe("attention");
    expect(moodForMascotState("rest")).toBe("sleep");
    expect(moodForMascotState("idle")).toBe("idle");
  });
});
