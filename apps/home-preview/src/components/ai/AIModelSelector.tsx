import KokonutModelSelector from "@/components/kokonut/ai-model-selector";
import { ModelLogo } from "./ModelLogo";
import {
  isAIModelAvailable,
  DEFAULT_THINKING,
  resolveAISelection,
  type AIModelCapability,
} from "@/lib/ai-capabilities";
import {
  researchModelLabel,
  researchModelNote,
  reviewDepthHints,
  reviewDepthOptions,
} from "@/lib/assistant-presentation";
import { t } from "@/lib/i18n";

const DEPTH_ORDER = ["minimal", "low", "medium", "high", "xhigh", "max"];
const depthRank = (depth: string) => {
  const rank = DEPTH_ORDER.indexOf(depth);
  return rank < 0 ? DEPTH_ORDER.length : rank;
};

/** 모델과 답변 깊이를 함께 고르는 단추. 설정, 연구 도우미 입력창, 수정 제안 창이 모두 이것을 씁니다. */
export function AIModelSelector({
  models,
  model,
  thinking,
  onChange,
  disabled = false,
  loading = false,
  failed = false,
  plain = false,
  placement,
  align,
}: {
  models: AIModelCapability[];
  model?: string;
  thinking?: string;
  onChange: (selection: { model: string; thinking: string }) => void;
  disabled?: boolean;
  loading?: boolean;
  failed?: boolean;
  /** 바탕 없이 줄 안에 놓는 모양(연구 도우미 입력창) */
  plain?: boolean;
  /** 목록을 여는 방향(Kokonut 원본은 위). 설정 창처럼 위쪽에 놓이면 "bottom" */
  placement?: "top" | "bottom";
  /** 목록을 맞출 쪽. 줄 오른쪽 끝에 놓이면 "end" */
  align?: "start" | "end";
}) {
  const status = loading
    ? t("모델 불러오는 중")
    : failed
      ? t("모델을 불러오지 못했어요")
      : t("선택 가능한 모델이 없어요");
  if (!models.length)
    return (
      <div className="model-pick" data-plain={plain || undefined}>
        <button
          type="button"
          disabled
          className="model-pick-trigger"
          aria-label={t("AI 모델 · {model}", { model: status })}
        >
          <span className="model-pick-name">{status}</span>
        </button>
      </div>
    );
  const selection = resolveAISelection(models, { model, thinking });
  return (
    <KokonutModelSelector
      placement={placement}
      align={align}
      plain={plain}
      models={models.map((item) => ({
        id: item.id,
        name: researchModelLabel(item),
        // 로고가 Gemini를 말하므로 좁은 자리에서는 "4 Neon"처럼 뒤만 적습니다.
        shortName:
          item.provider === "google"
            ? researchModelLabel(item).replace(/^Gemini\s+/, "")
            : undefined,
        description: researchModelNote(item),
        icon: <ModelLogo provider={item.provider} />,
        badge: item.recommended ? t("추천") : undefined,
        // 서버가 어떤 차례로 주든 왼쪽이 가장 얕은 단계입니다.
        efforts: reviewDepthOptions(
          [...(item.thinking ?? [])].sort((a, b) => depthRank(a) - depthRank(b)),
        ).map((option) => ({
          id: option.value,
          label: option.label,
          hint: reviewDepthHints[option.value],
        })),
        defaultEffort: item.thinking?.includes(DEFAULT_THINKING)
          ? DEFAULT_THINKING
          : item.thinking?.[0],
        disabled: !isAIModelAvailable(item),
      }))}
      value={{
        model: selection.model ?? models[0].id,
        effort: selection.thinking ?? "",
      }}
      disabled={disabled || loading || failed}
      onChange={(next) => {
        const selected = models.find(
          (candidate) => candidate.id === next.model,
        );
        if (
          disabled ||
          loading ||
          failed ||
          !selected ||
          !isAIModelAvailable(selected)
        )
          return;
        const resolved = resolveAISelection(models, {
          model: next.model,
          thinking: next.effort,
        });
        if (resolved.model)
          onChange({
            model: resolved.model,
            thinking: resolved.thinking ?? "",
          });
      }}
    />
  );
}
