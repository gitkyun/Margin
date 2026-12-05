import { useCallback, useEffect, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/** 칸 이름: 연결된 label의 글자(안의 입력·도움말 제외) → aria-label → placeholder 순으로 찾습니다. */
export function fieldLabel(field: Field): string {
  const label = field.labels?.[0];
  if (label) {
    const copy = label.cloneNode(true) as HTMLElement;
    copy
      .querySelectorAll(
        "input, textarea, select, small, button, [hidden], [aria-hidden='true'], .required-indicator, .required-mark",
      )
      .forEach((node) => node.remove());
    // 필수 표시(*)는 이름이 아니라서 뺍니다.
    const text = copy.textContent
      ?.replace(/\s+/g, " ")
      .replace(/\s*\*\s*$/, "")
      .trim();
    if (text) return text;
  }
  const aria = field.getAttribute("aria-label");
  if (aria) return aria.trim();
  return "placeholder" in field ? field.placeholder.trim() : "";
}

/** 브라우저 검사 결과를 앱 문구로 바꿉니다. */
export function fieldMessage(field: Field): string {
  const label = fieldLabel(field);
  const v = field.validity;
  if (v.valueMissing)
    return label
      ? t("‘{label}’ 칸을 채워 주세요.", { label })
      : t("필수 칸을 채워 주세요.");
  if (v.typeMismatch && field.type === "email")
    return t("이메일 형식을 확인해 주세요.");
  if (v.tooShort && "minLength" in field)
    return t("‘{label}’ 칸에 {count}자 이상 입력해 주세요.", {
      label,
      count: field.minLength,
    });
  return t("‘{label}’ 칸의 입력값을 확인해 주세요.", { label });
}

/** 이 폼 안에서 지금 잘못된 칸들(화면 순서). */
export function invalidFields(form: HTMLFormElement): Field[] {
  return Array.from(form.elements).filter(
    (element): element is Field =>
      (element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement ||
        element instanceof HTMLSelectElement) &&
      element.willValidate &&
      !element.validity.valid,
  );
}

/**
 * 칸 아래 오류 자리가 있는 칸인지. FormField는 `{id}-error`를 늘 그리고, Field(common.tsx)는
 * 오류가 생긴 뒤에야 그리므로 `.field` 묶음 안의 칸이면 자리가 있다고 봐요(알림과 칸 아래 문구가
 * 겹쳐 두 번 읽히지 않게, 2026-12-05 리뷰).
 */
export function hasInlineError(field: Field): boolean {
  if (field.id && field.ownerDocument.getElementById(`${field.id}-error`))
    return true;
  return !!field.closest(".field")?.querySelector(":scope > .field-label");
}

/** 오류 알림은 하나만 둡니다. 다시 눌러도 쌓이지 않고 바뀝니다. */
export const FORM_ERROR_TOAST = "form-validation";

/** 자기 칸 오류를 직접 그리는 폼은 이 속성으로 공용 검사를 끕니다. */
export const OWN_VALIDATION = "data-own-validation";

/**
 * 브라우저 기본 말풍선("이 입력란을 작성하세요.") 대신 앱 문구로 알립니다(감사 B1, QA-43).
 * - 잘못된 칸은 모두 aria-invalid로 표시하고, 화면 순서로 첫 칸에 포커스를 옮겨요.
 * - 오류 문구는 칸 아래(FormField·Field, `useInvalidMessage`)에 나옵니다. 칸 아래 자리가 없는
 *   칸만 알림 하나로 알려요(다시 눌러도 쌓이지 않음).
 * - `noValidate` 폼도 제출할 때 같은 검사를 거칩니다. 그래서 브라우저 말풍선이 섞이지 않아요.
 *   자기 오류를 그리는 폼은 `data-own-validation`으로 뺍니다.
 * 고치면 표시를 지웁니다.
 */
export function installFormValidation(root: Document = document): () => void {
  // 한 번 제출에 invalid가 칸마다 납니다. 브라우저가 낸 invalid 사이에는 마이크로태스크가
  // 돌기 때문에, 같은 작업(task) 동안은 폼마다 한 번만 알립니다.
  const reported = new Set<object>();
  const report = (field: Field) => {
    const scope: object = field.form ?? field;
    if (reported.has(scope)) return;
    reported.add(scope);
    setTimeout(() => reported.delete(scope), 0);
    const fields = field.form ? invalidFields(field.form) : [field];
    const first = fields[0] ?? field;
    for (const item of fields) item.setAttribute("aria-invalid", "true");
    first.focus();
    if (hasInlineError(first)) toast.dismiss(FORM_ERROR_TOAST);
    else toast.error(fieldMessage(first), { id: FORM_ERROR_TOAST });
  };
  const onInvalid = (event: Event) => {
    const field = event.target as Field;
    if (field.form?.hasAttribute(OWN_VALIDATION)) return;
    event.preventDefault();
    field.setAttribute("aria-invalid", "true");
    report(field);
  };
  const onSubmit = (event: Event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.hasAttribute(OWN_VALIDATION))
      return;
    // noValidate 폼은 브라우저가 검사하지 않고 제출하므로 여기서 검사합니다(invalid가 위 처리로 감).
    if (form.checkValidity()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const onInput = (event: Event) => {
    const field = event.target as Field;
    if (
      field.getAttribute?.("aria-invalid") === "true" &&
      field.validity?.valid
    )
      field.removeAttribute("aria-invalid");
  };
  root.addEventListener("invalid", onInvalid, true);
  root.addEventListener("submit", onSubmit, true);
  root.addEventListener("input", onInput, true);
  return () => {
    root.removeEventListener("invalid", onInvalid, true);
    root.removeEventListener("submit", onSubmit, true);
    root.removeEventListener("input", onInput, true);
  };
}

/** 부품이 이벤트 대신 다른 값을 넘겨도 깨지지 않게, 실제 입력 칸일 때만 돌려줍니다. */
function fieldOf(event: unknown): Field | null {
  const target = (event as SyntheticEvent | undefined)?.currentTarget;
  return target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
    ? target
    : null;
}

/**
 * 칸 아래에 브라우저 검사 오류를 보여 주는 훅(FormField·Field가 씀).
 * 칸 값이 바뀌거나 칸이 올바르게 되면 지웁니다.
 */
export function useInvalidMessage(value: unknown) {
  const [message, setMessage] = useState("");
  useEffect(() => setMessage(""), [value]);
  const onInvalid = useCallback((event: SyntheticEvent) => {
    const field = fieldOf(event);
    if (!field || field.form?.hasAttribute(OWN_VALIDATION)) return;
    setMessage(fieldMessage(field));
  }, []);
  const onInput = useCallback((event: SyntheticEvent) => {
    if (fieldOf(event)?.validity.valid) setMessage("");
  }, []);
  return { message, onInvalid, onInput };
}

/** 두 이벤트 처리기를 차례로 부릅니다. */
export function chainHandlers<E>(
  ...handlers: (((event: E) => void) | undefined)[]
) {
  return (event: E) => handlers.forEach((handler) => handler?.(event));
}
