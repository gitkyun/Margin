import { useEffect, useState, type ReactNode } from "react";
import { t } from "@/lib/i18n";
import type { WorkspaceData } from "@/lib/domain";
import type { ContextualRailItem, SidePanelTab } from "@/lib/side-panel";
import type { DesignId } from "./config";

/** 시안 골격이 받는 값. WorkspaceShell이 상태를 갖고, 시안은 어디에 어떻게 둘지만 정합니다. */
export interface ChromeProps {
  design: DesignId;
  data: WorkspaceData;
  userId: string;
  userName: string;
  researchId?: string;
  researchName?: string;
  incomingOnly: boolean;
  hasReviewUpdates: boolean;
  totalUnread: number;
  phone: boolean;
  preview: boolean;
  /** 지금 화면 이름("미팅"·"원고"…) */
  current: string;
  account: ReactNode;
  openTab: SidePanelTab | null;
  contextualItems: readonly ContextualRailItem[];
  onTab(tab: SidePanelTab): void;
  onSearch(): void;
  onNotifications(): void;
}

export type VariantMenuKey = "home" | "meetings" | "docs" | "calendar" | "tasks";

export interface VariantMenu {
  key: VariantMenuKey;
  label: string;
  icon: string;
  href: string;
}

/** 세 시안은 달력을 홈 아래에 숨기지 않고 첫 줄 메뉴로 꺼냅니다. */
export function variantMenus(researchId: string): Record<VariantMenuKey, VariantMenu> {
  const base = `/r/${researchId}`;
  return {
    home: { key: "home", label: t("홈"), icon: "home", href: base },
    meetings: { key: "meetings", label: t("미팅"), icon: "chat", href: `${base}/meetings` },
    docs: { key: "docs", label: t("원고"), icon: "file", href: `${base}/docs?kind=writing` },
    calendar: { key: "calendar", label: t("달력"), icon: "calendar", href: `${base}/flow?tab=calendar` },
    tasks: { key: "tasks", label: t("할 일"), icon: "tasks", href: `${base}/tasks` },
  };
}

export function activeMenu(researchId: string | undefined, pathname: string): VariantMenuKey | null {
  if (!researchId) return null;
  const base = `/r/${researchId}`;
  if (pathname !== base && !pathname.startsWith(`${base}/`)) return null;
  const [first = ""] = pathname.slice(base.length + 1).split("/");
  if (!first) return "home";
  if (["flow", "planning"].includes(first)) return "calendar";
  if (["meetings", "results", "reviews", "feedback"].includes(first)) return "meetings";
  if (["docs", "writing", "materials"].includes(first)) return "docs";
  if (first === "tasks") return "tasks";
  return null;
}

export interface VariantTool {
  tab: SidePanelTab;
  label: string;
  icon: string;
  count?: number;
}

export function variantTools(contextual: readonly ContextualRailItem[]): VariantTool[] {
  return [
    { tab: "tasks", label: t("할 일"), icon: "tasks" },
    { tab: "log", label: t("결정·질문"), icon: "flag" },
    { tab: "materials", label: t("자료"), icon: "folder" },
    { tab: "assistant", label: t("연구 도우미"), icon: "chat" },
    ...contextual.map((item) => ({ tab: item.tab, label: item.name(), icon: item.icon })),
  ];
}

/** 본문이 얼마나 내려갔는지. 넓은 화면은 본문 판이, 휴대폰은 창이 스크롤합니다. */
export function useScrolledPast(distance: number): boolean {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const read = () => {
      const main = document.getElementById("main-content");
      setPast(Math.max(main?.scrollTop ?? 0, window.scrollY) > distance);
    };
    read();
    document.addEventListener("scroll", read, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", read, { capture: true });
  }, [distance]);
  return past;
}
