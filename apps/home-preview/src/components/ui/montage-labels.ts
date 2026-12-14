import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { t } from "@/lib/i18n";

/**
 * Montage 4.2.0 원본 부품 안에 영어로 박혀 있고 바꿀 속성이 없는 접근성 이름을
 * 용어표의 한국어로 바꿉니다(QA-46, DR-NAV-02, WCAG 4.1.2).
 * 속성으로 바꿀 수 있는 것(메뉴·선택 상자 이름, 알림 닫기 등)은 각 래퍼가 속성으로 넘기고,
 * 여기서는 속성이 없는 것만 그린 뒤에 고칩니다. 원본이 같은 영어 값을 다시 쓰면 다시 고칩니다.
 */
const FIXED: Record<string, () => string> = {
  "Toggle date picker": () => t("달력 열기"),
  "Toggle date range picker": () => t("달력 열기"),
  "Toggle time picker": () => t("시각 목록 열기"),
  "Previous month": () => t("이전 달"),
  "Next month": () => t("다음 달"),
  "Previous year": () => t("이전 해"),
  "Next year": () => t("다음 해"),
  "Select day": () => t("날짜 고르기"),
  "Select month": () => t("월 고르기"),
  "Select year": () => t("연도 고르기"),
  "Select day range": () => t("날짜 고르기"),
  "Select month range": () => t("월 고르기"),
  "Select year range": () => t("연도 고르기"),
  "Select hour": () => t("시 고르기"),
  "Select minute": () => t("분 고르기"),
  "Select second": () => t("초 고르기"),
  "Select meridiem": () => t("오전 또는 오후 선택"),
  "Select menu": () => t("메뉴"),
  "Progress indicator": () => t("진행률"),
  "Close dialog": () => t("닫기"),
  "Reset search": () => t("검색어 지우기"),
  "Close message": () => t("안내 닫기"),
  "Close tooltip": () => t("도움말 닫기"),
  "Close snackbar": () => t("알림 닫기"),
  "Close toast": () => t("알림 닫기"),
  Notifications: () => t("알림"),
  "file upload": () => t("파일 올리기"),
};

/** 영어 원문 이름을 한국어로. 바꿀 것이 아니면 undefined. */
export function koreanMontageLabel(label: string): string | undefined {
  const fixed = FIXED[label];
  if (fixed) return fixed();
  const year = /^(\d{4}) Year$/.exec(label);
  if (year) return t("{year}년", { year: year[1] });
  return undefined;
}

/** root와 그 안의 영어 접근성 이름을 한국어로 바꿉니다. */
export function localizeMontageLabels(root: Element | null | undefined) {
  if (!root) return;
  const nodes = [
    ...(root.hasAttribute("aria-label") ? [root] : []),
    ...root.querySelectorAll("[aria-label]"),
  ];
  for (const node of nodes) {
    const next = koreanMontageLabel(node.getAttribute("aria-label") ?? "");
    if (next) node.setAttribute("aria-label", next);
  }
}

/** root 아래가 바뀔 때마다(다시 그림·보기 전환) 다시 고칩니다. 끊는 함수를 돌려줍니다. */
export function watchMontageLabels(root: Element): () => void {
  localizeMontageLabels(root);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "attributes")
        localizeMontageLabels(record.target as Element);
      else
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) localizeMontageLabels(node);
        });
    }
  });
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["aria-label"],
  });
  return () => observer.disconnect();
}

/** 래퍼가 감싼 요소(ref)의 영어 이름을 계속 한국어로 둡니다. */
export function useMontageLabels(ref: RefObject<Element | null>) {
  useEffect(() => {
    const root = ref.current;
    return root ? watchMontageLabels(root) : undefined;
  }, [ref]);
}

/**
 * Montage DatePicker·TimePicker용: 입력 칸(달력·시각 단추)과, 열었을 때 포털로 뜨는
 * 달력·시각 목록의 이름을 고칩니다. 돌려준 속성을 그대로 부품에 펼쳐 넣습니다.
 */
export function useMontagePickerLabels(popupLabel: string) {
  const field = useRef<HTMLDivElement | null>(null);
  const popupId = useId();
  const [open, setOpen] = useState(false);
  useMontageLabels(field);
  useEffect(() => {
    if (!open) return;
    const selector = `[data-margin-picker="${CSS.escape(popupId)}"]`;
    let stop: (() => void) | undefined;
    const attach = () => {
      const popup = document.querySelector(selector);
      if (!popup) return false;
      stop = watchMontageLabels(popup);
      return true;
    };
    if (attach()) return () => stop?.();
    // 포털이 아직 붙지 않았으면 붙을 때까지 기다립니다.
    const waiting = new MutationObserver(() => {
      if (attach()) waiting.disconnect();
    });
    waiting.observe(document.body, { childList: true, subtree: true });
    return () => {
      waiting.disconnect();
      stop?.();
    };
  }, [open, popupId]);
  return {
    ref: field,
    onOpenChange: setOpen,
    contentProps: {
      "data-margin-picker": popupId,
      "aria-label": popupLabel,
    },
  };
}
