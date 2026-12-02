// @vitest-environment jsdom
import React, { useState } from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Accordion } from "@/components/ui/accordion";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import {
  ButtonGroup,
  ButtonGroupItem,
  ButtonGroupSeparator,
} from "@/components/ui/button-group";
import { Chip } from "@/components/ui/chip";
import { ensureGlassRefractFilter } from "@/components/ui/glass";
import { SegmentedControl } from "@/components/ui/segmented";
import { Tabs } from "@/components/ui/tabs";
import { RecordingAudioPlayer } from "@/components/recording/RecordingAudioPlayer";

const glassCss = readFileSync(
  resolve(__dirname, "../src/design/glass.css"),
  "utf8",
);

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }),
  });
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.hasPointerCapture = () => false;
});

afterEach(cleanup);

describe("Liquid Glass tokens & accessibility rules", () => {
  it("defines control, lens, specular, press, and restrained motion tokens for light and dark", () => {
    const requiredTokens = [
      "--glass-specular:",
      "--glass-specular-tinted:",
      "--glass-refract-rim:",
      "--glass-rim-tinted:",
      "--glass-control-fill:",
      "--glass-control-blur:",
      "--glass-lens-fill:",
      "--glass-lens-fill-active:",
      "--glass-lens-blur:",
      "--glass-lens-rim:",
      "--glass-lens-magnify:",
      "--glass-droplet-fill:",
      "--glass-press-scale:",
      "--glass-hover-scale:",
      "--glass-press-bloom:",
      "--glass-cap-scale:",
      "--glass-switch-stretch:",
      "--glass-switch-swell-y:",
      "--motion-ease-switch:",
      "--glass-brand-solid:",
    ];
    for (const token of requiredTokens) {
      expect(glassCss).toContain(token);
    }
    expect(glassCss).toContain('[data-theme="dark"]');
    expect(glassCss).toContain("prefers-reduced-transparency: reduce");
    expect(glassCss).toContain("prefers-reduced-motion: reduce");
  });

  it("keeps ensureGlassRefractFilter as a safe no-op outside Chromium", () => {
    delete document.documentElement.dataset.glassRefract;
    ensureGlassRefractFilter();
    expect(document.getElementById("ds-glass-refract-defs")).toBeNull();
    expect(document.documentElement.dataset.glassRefract).toBeUndefined();
  });
});

describe("Liquid Glass controls behavior", () => {
  it("preserves Button variant slots for primary, secondary, outline, and glass", () => {
    render(
      <>
        <Button>보내기</Button>
        <Button variant="secondary">미리보기</Button>
        <Button variant="outline">취소</Button>
        <Button variant="glass">자료 열기</Button>
        <Button variant="glass-primary">미팅 시작</Button>
      </>,
    );
    expect(
      screen.getByRole("button", { name: "보내기" }).getAttribute("data-variant"),
    ).toBe("default");
    expect(
      screen.getByRole("button", { name: "미리보기" }).getAttribute("data-variant"),
    ).toBe("secondary");
    expect(
      screen.getByRole("button", { name: "취소" }).getAttribute("data-variant"),
    ).toBe("outline");
    expect(
      screen.getByRole("button", { name: "자료 열기" }).className,
    ).toContain("ds-glass-button");
    expect(
      screen.getByRole("button", { name: "미팅 시작" }).getAttribute("data-tint"),
    ).toBe("brand");
  });

  it("transitions ActionButton through idle -> pending -> done and error states", async () => {
    let finish!: () => void;
    const onSuccess = vi.fn(
      () =>
        new Promise<void>((resolvePromise) => {
          finish = resolvePromise;
        }),
    );
    const onFail = vi.fn(() => Promise.reject(new Error("fail")));

    render(
      <>
        <ActionButton
          onAction={onSuccess}
          pendingLabel="보내는 중"
          doneLabel="보냈어요"
          resetAfter={0}
        >
          교수님께 보내기
        </ActionButton>
        <ActionButton
          onAction={onFail}
          errorLabel="다시 시도"
          resetAfter={0}
        >
          AI 정리
        </ActionButton>
      </>,
    );

    const okBtn = screen.getByRole("button", { name: /교수님께 보내기/ });
    expect(okBtn.getAttribute("data-status")).toBe("idle");
    expect(okBtn.querySelector(".ds-action-drop")).toBeTruthy();

    fireEvent.click(okBtn);
    expect(okBtn.getAttribute("data-status")).toBe("pending");
    expect(okBtn.getAttribute("aria-busy")).toBe("true");

    finish();
    await waitFor(() =>
      expect(okBtn.getAttribute("data-status")).toBe("done"),
    );

    const errBtn = screen.getByRole("button", { name: /AI 정리/ });
    fireEvent.click(errBtn);
    await waitFor(() =>
      expect(errBtn.getAttribute("data-status")).toBe("error"),
    );
  });

  it("marks SegmentedControl traveling on switch without long-press growth", () => {
    function Demo() {
      const [val, setVal] = useState("a");
      return (
        <SegmentedControl
          label="보기"
          value={val}
          onValueChange={setVal}
          options={[
            { value: "a", label: "내 할 일" },
            { value: "b", label: "모두" },
          ]}
        />
      );
    }
    const { container } = render(<Demo />);
    const root = screen.getByRole("radiogroup", { name: "보기" });
    const first = screen.getByRole("radio", { name: "내 할 일" });
    const second = screen.getByRole("radio", { name: "모두" });

    fireEvent.pointerDown(first);
    expect(root.hasAttribute("data-pressing")).toBe(false);
    expect(container.querySelector(".ds-segmented-lens")).toBeTruthy();
    expect(container.querySelectorAll(".ds-segmented-item-content")).toHaveLength(2);

    fireEvent.click(second);
    expect(second.getAttribute("aria-checked")).toBe("true");
    expect(root.getAttribute("data-traveling")).toBe("true");
  });

  it("supports underline and chip glass Tabs variants with label magnification wrapper", () => {
    function Demo() {
      const [tab, setTab] = useState("prep");
      return (
        <Tabs
          label="단계"
          variant="chip"
          value={tab}
          onChange={setTab}
          options={[
            { value: "prep", label: "준비" },
            { value: "record", label: "기록", count: 2 },
          ]}
        />
      );
    }
    const { container } = render(<Demo />);
    const root = container.querySelector('[data-slot="tabs"]');
    expect(root?.getAttribute("data-variant")).toBe("chip");
    expect(container.querySelectorAll(".ds-tab-label")).toHaveLength(2);

    fireEvent.click(screen.getByRole("tab", { name: /기록/ }));
    expect(root?.getAttribute("data-traveling")).toBe("true");
  });

  it("renders unified glass ButtonGroup and toggles Accordion open header", () => {
    render(
      <>
        <ButtonGroup label="글 도구">
          <ButtonGroupItem pressed>형광펜</ButtonGroupItem>
          <ButtonGroupSeparator />
          <ButtonGroupItem>할 일</ButtonGroupItem>
        </ButtonGroup>
        <Accordion
          items={[
            { value: "q1", title: "질문 1", content: "답변 1" },
            { value: "q2", title: "질문 2", content: "답변 2" },
          ]}
        />
        <Chip selected onSelectedChange={() => {}}>
          핵심
        </Chip>
      </>,
    );
    const group = screen.getByRole("toolbar", { name: "글 도구" });
    expect(group.className).toContain("ds-glass");
    expect(
      screen.getByRole("button", { name: "형광펜" }).getAttribute("aria-pressed"),
    ).toBe("true");

    const trigger = screen.getByRole("button", { name: "질문 1" });
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  });

  it("tracks grabbing state on RecordingAudioPlayer glass slider", () => {
    const { container } = render(
      <RecordingAudioPlayer
        label="테스트 녹음"
        src="blob:mock"
        initialDuration={120}
      />,
    );
    const sliderRoot = container.querySelector(".ds-glass-slider");
    const thumb = screen.getByRole("slider", { name: "재생 위치" });
    expect(thumb.querySelector(".ds-glass-slider-thumb")).toBeTruthy();
    expect(sliderRoot?.hasAttribute("data-grabbing")).toBe(false);

    fireEvent.pointerDown(thumb);
    expect(sliderRoot?.getAttribute("data-grabbing")).toBe("true");

    fireEvent.pointerUp(thumb);
    expect(sliderRoot?.hasAttribute("data-grabbing")).toBe(false);
  });
});
