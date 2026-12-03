import { lazy, Suspense } from "react";
import { t } from "@/lib/i18n";
import type { AssistantOpen } from "@/lib/side-panel";
import "./assistant-side-panel.css";

// 연구 도우미 화면은 크고(입력창·모델·명령·첨부) 처음 화면에는 필요 없어서, 창을 열 때 불러옵니다.
const ResearchAssistant = lazy(() =>
  import("@/pages/ResearchAssistant").then((m) => ({
    default: m.ResearchAssistant,
  })),
);

/**
 * 아이콘 줄의 연구 도우미 탭(IA v2 06 §2.1). 화면을 옮기지 않고 이 창 안에서 묻고 답합니다.
 * 대화·입력창·모델·명령·첨부는 연구 도우미 화면과 같은 부품(Kokonut 원본)을 그대로 씁니다.
 * '지금 보는 기록' 칩은 연구 도우미가 창 안에서 저절로 놓습니다(06 §2.2).
 */
export function AssistantSidePanel({
  researchId,
  request,
  active,
  onClose,
  onViewChange,
}: {
  researchId: string;
  /** 주소(`?panel=assistant&panelView=…`)나 자료 창에서 열 때의 보기와 근거 칩. `at`이 바뀔 때마다 적용합니다. */
  request?: AssistantOpen | null;
  active: boolean;
  onClose(): void;
  /** 창 안 보기(대화 | 제안 | 실행 내역)가 바뀔 때(휴대폰 층의 [⋯] 메뉴) */
  onViewChange?(view: "chat" | "suggestions" | "runs"): void;
}) {
  return (
    <section
      className="assistant-side-panel"
      aria-label={t("연구 도우미")}
      data-research={researchId}
    >
      <Suspense
        fallback={
          <p className="assistant-side-loading" role="status">
            {t("연구 도우미를 불러오고 있어요.")}
          </p>
        }
      >
        <ResearchAssistant
          active={active}
          onClose={onClose}
          onViewChange={onViewChange}
          openView={
            request
              ? {
                  view: request.view ?? "chat",
                  at: request.at,
                  context: request.context,
                }
              : undefined
          }
        />
      </Suspense>
    </section>
  );
}
