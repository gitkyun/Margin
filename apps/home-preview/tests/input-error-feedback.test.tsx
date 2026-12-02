// @vitest-environment jsdom
import React, { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@montage-ui/core";
import { Field } from "../src/components/common";
import { EmailChips } from "../src/components/EmailChips";
import { LabeledInput, LabeledText } from "../src/pages/student/shared";

afterEach(cleanup);

function EmailChipsHarness() {
  const [emails, setEmails] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  return (
    <Field
      label="지도교수 이메일"
      hint="Enter나 쉼표로 한 명씩 넣어요. 나중에 연구 설정에서 바꿀 수 있어요."
    >
      <EmailChips
        emails={emails}
        onChange={setEmails}
        draft={draft}
        onDraftChange={setDraft}
        placeholder="professor@example.com"
      />
    </Field>
  );
}

describe("입력 오류 문구 및 접근성 연결 (U2-03·U2-04)", () => {
  it("EmailChips에 잘못된 이메일을 넣고 Enter를 누르면 오류 문구와 aria-describedby가 연결되고 수정 시 사라진다", () => {
    render(<EmailChipsHarness />);
    const input = screen.getByLabelText("지도교수 이메일");

    // 초기에는 오류 문구가 없고 안내문만 연결됨
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input.getAttribute("aria-invalid")).toBeNull();
    const initialDescribedBy = input.getAttribute("aria-describedby") ?? "";
    expect(initialDescribedBy).toMatch(/-hint$/);

    // 잘못된 이메일 입력 후 Enter
    fireEvent.change(input, { target: { value: "abc" } });
    fireEvent.keyDown(input, { key: "Enter" });

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("이메일 주소 형식을 확인해 주세요.");
    expect(alert.className).toContain("field-error");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const describedByIds = (
      input.getAttribute("aria-describedby") ?? ""
    ).split(/\s+/);
    expect(describedByIds).toContain(alert.id);
    expect(describedByIds).toContain(initialDescribedBy);

    // 입력을 고치거나 지우면 오류 문구가 사라짐
    fireEvent.change(input, { target: { value: "prof@example.com" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input.getAttribute("aria-invalid")).toBeNull();

    // 정상 이메일 Enter → 칩으로 추가되고 오류 없음
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("prof@example.com")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("LabeledInput은 Montage 오류와 도움말을 입력에 함께 연결한다", () => {
    render(
      <ThemeProvider>
        <LabeledInput
          label="연구 이름"
          value=""
          onChange={() => {}}
          error="연구 이름을 입력해 주세요."
          hint="나중에 바꿀 수 있어요."
        />
      </ThemeProvider>,
    );
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("연구 이름을 입력해 주세요.");
    expect(alert.getAttribute("data-component")).toBe(
      "form-control-negative-message",
    );
    expect(alert.getAttribute("aria-live")).toBe("polite");

    const input = screen.getByRole("textbox", { name: "연구 이름" });
    const hint = screen
      .getByText("나중에 바꿀 수 있어요.")
      .closest("[data-component]");
    expect(hint?.getAttribute("data-component")).toBe("form-control-message");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(
      `${alert.id} ${hint?.id}`,
    );
  });

  it("날짜와 여러 줄 입력도 라벨과 필드 오류가 연결된다", () => {
    render(
      <ThemeProvider>
        <LabeledInput
          label="날짜"
          type="date"
          value=""
          onChange={() => {}}
          error="날짜 오류"
        />
        <LabeledText
          label="설명"
          value=""
          onChange={() => {}}
          error="설명 오류"
        />
      </ThemeProvider>,
    );
    for (const label of ["날짜", "설명"]) {
      const input = screen.getByLabelText(label);
      const error = screen.getByText(`${label} 오류`).closest('[role="alert"]');
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(input.getAttribute("aria-describedby")).toBe(error?.id);
    }
  });
});
