import { t } from "./i18n";
import { toast } from "sonner";
import type { BadgeTone } from "@/components/ui/badge";
import type { Research } from "./domain";
import { friendlyError } from "./supabase";
import type { WorkspaceContextValue } from "./workspace-contract";

export async function moveResearchToTrash(
  research: Research,
  saveResearch: WorkspaceContextValue["saveResearch"],
) {
  const trashed = await saveResearch({
    ...research,
    deletedAt: new Date().toISOString(),
  });
  toast.success(t("휴지통으로 옮겼어요. 공유 중이던 검토 요청은 중지됐어요."), {
    duration: 6000,
    action: {
      label: t("되돌리기"),
      onClick: () => {
        void saveResearch({ ...trashed, deletedAt: undefined })
          .then(() =>
            toast.success(
              t("연구를 복원했어요. 검토 요청 공유는 직접 다시 시작해 주세요."),
            ),
          )
          .catch((e) => toast.error(friendlyError(e)));
      },
    },
  });
}

/** 내 연구 목록(/r) 카드의 동작. 우클릭 메뉴와 ⋯ 메뉴가 같은 목록을 씁니다. */
export type ResearchCardActionId =
  | "open"
  | "open-tab"
  | "settings"
  | "complete"
  | "uncomplete"
  | "archive"
  | "unarchive"
  | "trash"
  | "restore";

export type ResearchListView = "active" | "completed" | "archived" | "trash";

export interface ResearchCardAction {
  id: ResearchCardActionId;
  label: string;
  icon: string;
  /** 되돌리기 어려운 쪽(휴지통)이면 메뉴에서 위험 색으로 보여 줍니다. */
  danger?: boolean;
  /** 앞 묶음과 구분선으로 나눕니다. */
  separated?: boolean;
}

export function researchListView(value: string | null): ResearchListView {
  return value === "completed" || value === "archived" || value === "trash"
    ? value
    : "active";
}

/**
 * 카드에서 고를 수 있는 동작. 보관·휴지통·복원은 소유자만 할 수 있어요(서버도 같은 규칙).
 * 완료 표시·되돌리기도 소유자에게만 보여 줘요.
 * 휴지통의 연구는 열 수 없어 복원만 남깁니다(완전 삭제는 카드 아래 버튼과 슬라이드 확인).
 */
export function researchCardActions(
  view: ResearchListView,
  owner: boolean,
  completed = false,
): ResearchCardAction[] {
  if (view === "trash")
    return owner ? [{ id: "restore", label: t("복원"), icon: "refresh" }] : [];
  const open: ResearchCardAction[] = [
    { id: "open", label: t("열기"), icon: "arrow-right" },
    { id: "open-tab", label: t("새 탭에서 열기"), icon: "external" },
    { id: "settings", label: t("연구 설정"), icon: "settings" },
  ];
  if (!owner) return open;
  const progress: ResearchCardAction[] =
    view === "active"
      ? [
          {
            id: "complete",
            label: t("완료로 표시"),
            icon: "check",
            separated: true,
          },
        ]
      : view === "completed"
        ? [
            {
              id: "uncomplete",
              label: t("진행 중으로 되돌리기"),
              icon: "refresh",
              separated: true,
            },
          ]
        : [];
  return [
    ...open,
    ...progress,
    view === "archived"
      ? {
          id: "unarchive",
          label: completed ? t("완료된 연구로 복원") : t("진행 중으로 복원"),
          icon: "refresh",
          separated: true,
        }
      : {
          id: "archive",
          label: t("보관"),
          icon: "folder",
          separated: progress.length === 0,
        },
    { id: "trash", label: t("휴지통으로 옮기기"), icon: "trash", danger: true },
  ];
}

/**
 * 카드 상태 배지. 투고 D-Day는 카드 아래 줄에 이미 있어 넣지 않아요.
 * 색 역할(docs/design/patterns.md §1): 완료=초록(positive), 진행 중=파랑(active).
 */
export function researchStatusBadge(view: ResearchListView): {
  label: string;
  tone: BadgeTone;
} {
  if (view === "trash") return { label: t("휴지통"), tone: "negative" };
  if (view === "archived") return { label: t("보관됨"), tone: "neutral" };
  if (view === "completed") return { label: t("완료"), tone: "positive" };
  return { label: t("진행 중"), tone: "active" };
}
