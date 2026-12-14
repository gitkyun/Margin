import { t } from "@/lib/i18n";
import { Icon } from "../icons";
import { Button } from "../ui/button";
import { Tabs } from "../ui/tabs";
import type { ContextualRailItem, LayerSegment } from "@/lib/side-panel";

export type AssistantView = "chat" | "suggestions" | "runs";

/**
 * 휴대폰 층의 머리(02 §6, D16): `연구 도우미 | 결정·질문 | 자료` 세그먼트와,
 * (12-02: 도우미 보기 메뉴 [⋯]는 뺐어요. 대화 기록은 도우미 머리의 기록 아이콘, 제안은 입력창 위 알림 줄로 열어요.)
 * 휴대폰은 아래 탭이 없어서(D21 M1) `onClose`를 받아 머리 끝에 닫기(×)를 둡니다.
 * 위 막대의 '연구 도우미'를 다시 누르거나 뒤로 가기로도 닫힙니다.
 */
export function MobileLayerHead({
  segment,
  onSegment,
  contextualItems,
  onClose,
}: {
  segment: LayerSegment;
  onSegment(segment: LayerSegment): void;
  contextualItems: readonly ContextualRailItem[];
  assistantView: AssistantView;
  /** 확인할 AI 제안 수. 있으면 [⋯]에 점을 붙입니다. */
  pending: number;
  onAssistantView(view: AssistantView): void;
  onClose?(): void;
}) {
  return (
    <div className="ia-layer-head">
      {/* 서로 다른 창으로 옮기므로 밑줄 탭(같은 목록의 보기 전환만 세그먼트). 남는 폭만 쓰고 넘치면 가로 스크롤([⋯] 자리를 남김). */}
      <div className="ia-layer-segments">
        <Tabs
          value={segment}
          onChange={(value) => onSegment(value as LayerSegment)}
          label={t("옆 창 보기")}
          options={[
            { value: "assistant", label: t("연구 도우미") },
            { value: "log", label: t("결정·질문") },
            { value: "materials", label: t("자료") },
            ...contextualItems.map(({ tab, label }) => ({ value: tab, label: label() })),
          ]}
        />
      </div>
      {onClose && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("닫기")}
          onClick={onClose}
        >
          <Icon name="close" size={20} />
        </Button>
      )}
    </div>
  );
}
