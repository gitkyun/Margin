// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { AIModelSelector } from "./AIModelSelector";
import type { AIModelCapability } from "@/lib/ai-capabilities";

afterEach(cleanup);
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", ResizeObserverStub);

const models: AIModelCapability[] = [
  {
    id: "flash",
    label: "Flash 3.8",
    description: "Quick everyday research",
    provider: "google",
    recommended: true,
    thinking: [],
  },
  {
    id: "review",
    label: "Review",
    description: "Long document review",
    provider: "example",
    thinking: [],
  },
  {
    id: "pending",
    label: "Pending",
    description: "Waiting for verification",
    thinking: [],
    disabled: true,
  },
];

function openByKeyboard(trigger: HTMLElement) {
  trigger.focus();
  fireEvent.click(trigger);
}

describe("model selector", () => {
  it("opens as a listbox, moves with the keyboard, and returns focus on Escape", async () => {
    render(
      <AIModelSelector models={models} model="flash" onChange={vi.fn()} />,
    );
    const trigger = screen.getByRole("button", {
      name: "AI 모델 · Flash 3.8",
    });
    openByKeyboard(trigger);
    const options = await screen.findAllByRole("radio");
    expect(options.map((option) => option.textContent)).toEqual([
      expect.stringContaining("Flash 3.8"),
      expect.stringContaining("Review"),
      expect.stringContaining("Pending"),
    ]);
    expect(options[0].getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("radio")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("selects a model with Enter without submitting a surrounding form", async () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <AIModelSelector models={models} model="flash" onChange={onChange} />
      </form>,
    );
    openByKeyboard(screen.getByRole("button", { name: "AI 모델 · Flash 3.8" }));
    const review = await screen.findByRole("radio", { name: /Review/ });
    fireEvent.click(review);
    expect(onChange).toHaveBeenCalledWith({ model: "review", thinking: "" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows unverified models as disabled and offers a direct recommended-model action", async () => {
    const onChange = vi.fn();
    render(
      <AIModelSelector models={models} model="review" onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "AI 모델 · Review" }));
    fireEvent.click(await screen.findByRole("radio", { name: /Flash 3.8/ }));
    expect(onChange).toHaveBeenCalledWith({ model: "flash", thinking: "" });
    const pending = await screen.findByRole("radio", { name: /Pending/ });
    expect(pending.hasAttribute("disabled")).toBe(true);
    fireEvent.click(pending);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("답변 깊이를 방향키로 한 단계씩 바꾸고, 단계 이름을 단추에도 보여 준다", async () => {
    const onChange = vi.fn();
    render(
      <AIModelSelector
        models={[{ ...models[0], thinking: ["low", "medium", "high", "xhigh"] }]}
        model="flash"
        thinking="high"
        onChange={onChange}
        plain
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "AI 모델 · Flash 3.8 · High" }),
    );
    const depth = await screen.findByRole("slider", { name: "답변 깊이" });
    expect(depth.getAttribute("aria-valuetext")).toContain("High");
    fireEvent.keyDown(depth, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith({ model: "flash", thinking: "xhigh" });
    fireEvent.keyDown(depth, { key: "Home" });
    expect(onChange).toHaveBeenLastCalledWith({ model: "flash", thinking: "low" });
  });
});
