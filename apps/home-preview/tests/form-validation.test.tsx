// @vitest-environment jsdom
import React, { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const toastError = vi.hoisted(() => vi.fn());
const toastDismiss = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({
  toast: { error: toastError, dismiss: toastDismiss, success: vi.fn() },
}));

import {
  FORM_ERROR_TOAST,
  hasInlineError,
  installFormValidation,
} from "../src/lib/form-validation";
import { LabeledInput, LabeledText } from "../src/pages/student/shared";
import { Field } from "../src/components/common";
import { Input } from "../src/components/ui/input";

/** 브라우저에서는 누를 때마다 새 작업(task)이라, 테스트에서도 한 번씩 넘깁니다. */
const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0));

let uninstall: () => void = () => {};
beforeEach(() => {
  uninstall = installFormValidation(document);
});
afterEach(() => {
  uninstall();
  cleanup();
  toastError.mockClear();
  toastDismiss.mockClear();
});

function PlanForm({
  onSave,
  noValidate = true,
}: {
  onSave: () => void;
  noValidate?: boolean;
}) {
  const [title, setTitle] = useState("");
  const [method, setMethod] = useState("");
  return (
    <form
      noValidate={noValidate}
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <LabeledInput label="제목" required value={title} onChange={setTitle} />
      <LabeledText
        label="어떻게 고칠지"
        required
        value={method}
        onChange={setMethod}
      />
      <button type="submit">저장</button>
    </form>
  );
}

describe("필수 칸 오류는 칸 아래에, 첫 빈 칸으로 초점(QA-43)", () => {
  it("빈 채로 저장하면 저장하지 않고 두 칸 아래에 오류를 보여 주며 첫 칸(제목)으로 초점을 옮긴다", () => {
    const onSave = vi.fn();
    render(<PlanForm onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "저장" }));

    expect(onSave).not.toHaveBeenCalled();
    const title = screen.getByRole("textbox", { name: "제목" });
    const method = screen.getByRole("textbox", { name: "어떻게 고칠지" });
    expect(document.activeElement).toBe(title);
    const alerts = screen.getAllByRole("alert").map((node) => node.textContent);
    expect(alerts).toEqual([
      "‘제목’ 칸을 채워 주세요.",
      "‘어떻게 고칠지’ 칸을 채워 주세요.",
    ]);
    expect(title.getAttribute("aria-invalid")).toBe("true");
    expect(method.getAttribute("aria-invalid")).toBe("true");
    // 칸 아래 오류가 있으니 알림(토스트)은 띄우지 않는다.
    expect(toastError).not.toHaveBeenCalled();
  });

  it("다시 눌러도 알림이 쌓이지 않고, 칸을 채우면 그 칸의 오류가 사라진다", async () => {
    const onSave = vi.fn();
    render(<PlanForm onSave={onSave} />);
    const save = screen.getByRole("button", { name: "저장" });
    fireEvent.click(save);
    await nextTask();
    fireEvent.click(save);
    await nextTask();
    expect(toastError).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole("textbox", { name: "제목" }), {
      target: { value: "비교 기준 정리" },
    });
    expect(screen.getAllByRole("alert").map((n) => n.textContent)).toEqual([
      "‘어떻게 고칠지’ 칸을 채워 주세요.",
    ]);
    fireEvent.click(save);
    await nextTask();
    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "어떻게 고칠지" }),
    );
    fireEvent.change(screen.getByRole("textbox", { name: "어떻게 고칠지" }), {
      target: { value: "기준 셋으로 나눠요" },
    });
    fireEvent.click(save);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("noValidate가 없는 폼도 같은 결과를 낸다", () => {
    const onSave = vi.fn();
    render(<PlanForm onSave={onSave} noValidate={false} />);
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    expect(onSave).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "제목" }),
    );
    expect(screen.getAllByRole("alert")).toHaveLength(2);
  });

  it("칸 아래 자리가 없는 칸은 알림 하나로 알리고, 다시 눌러도 같은 알림을 바꾼다", async () => {
    const onSave = vi.fn();
    render(
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        <input aria-label="이름" required />
        <input aria-label="메모" required />
        <button type="submit">저장</button>
      </form>,
    );
    const save = screen.getByRole("button", { name: "저장" });
    fireEvent.click(save);
    // 한 번 누름에 칸이 둘 잘못돼도 알림은 하나
    expect(toastError).toHaveBeenCalledTimes(1);
    await nextTask();
    fireEvent.click(save);
    expect(onSave).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledTimes(2);
    for (const [message, options] of toastError.mock.calls) {
      expect(message).toBe("‘이름’ 칸을 채워 주세요.");
      expect(options).toEqual({ id: FORM_ERROR_TOAST });
    }
    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "이름" }),
    );
  });

  it("Field(교수 응답 화면과 같은 부품)도 칸 아래에 오류를 보여 준다", () => {
    render(
      <form noValidate onSubmit={(event) => event.preventDefault()}>
        <Field label="교수 계정 이메일" required>
          <Input aria-label="교수 계정 이메일" type="email" required />
        </Field>
        <button type="submit">보내기</button>
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("‘교수 계정 이메일’ 칸을 채워 주세요.");
    const input = screen.getByRole("textbox", { name: "교수 계정 이메일" });
    expect(input.getAttribute("aria-describedby")).toContain(alert.id);
    expect(document.activeElement).toBe(input);
  });

  it("자기 오류를 그리는 폼(data-own-validation)은 공용 검사를 건너뛴다", () => {
    const onSave = vi.fn();
    render(
      <form
        noValidate
        data-own-validation=""
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        <input aria-label="이름" required />
        <button type="submit">저장</button>
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(toastError).not.toHaveBeenCalled();
  });
});

describe("Field 묶음 칸 (2026-12-05 리뷰)", () => {
  it("오류 자리가 나중에 그려지는 Field 안의 칸도 칸 아래 오류가 있는 칸으로 봅니다", () => {
    document.body.innerHTML =
      '<form><div class="field"><label class="field-label" for="em">이메일</label><input id="em" type="email" /></div></form>';
    const input = document.getElementById("em") as HTMLInputElement;
    expect(hasInlineError(input)).toBe(true);
    document.body.innerHTML = '<form><label class="field"><span>이름</span><input id="nm" required /></label></form>';
    expect(hasInlineError(document.getElementById("nm") as HTMLInputElement)).toBe(false);
  });
});
