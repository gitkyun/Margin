import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AIModelSelector } from "@/components/ai/AIModelSelector";
import { Segments } from "@/components/experience";
import { InlineName } from "@/components/settings/InlineName";
import {
  SettingsGroup,
  SettingsRow,
  SettingsSaveBar,
} from "@/components/settings/settings-parts";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { resolveAISelection, useAICapabilities } from "@/lib/ai-capabilities";
import { t } from "@/lib/i18n";
import { useNavigationGuard } from "@/lib/navigation-guard";
import {
  AGENT_INSTRUCTIONS_MAX,
  AGENT_NAME_MAX,
  agentPreferencePatch,
  agentToneOptions,
  cleanAgentText,
  readAgentProfile,
  type AgentTone,
} from "@/lib/research-agent";
import { useWorkspace } from "@/lib/workspace";
import { MajiniSetting } from "./MajiniSetting";
import { usePreferences, type Preferences } from "./use-preferences";

/**
 * 설정 › 연구 도우미. 캐릭터(색·이름) → 답하는 방식(말투·모델) → 개인 지침 순서입니다.
 * 고르는 값은 바로 저장하고, 글로 적는 개인 지침만 아래 저장 줄로 저장합니다.
 * 저장은 계정 메타데이터(preferences)에 하고, 서버는 그 값을 직접 읽어 지침 끝에 붙입니다.
 * 개인 지침은 제품 규칙(받은 연구 기록만 근거로 쓰기 등)보다 우선하지 않아요.
 */
export function AssistantSection() {
  const { mode } = useWorkspace();
  const caps = useAICapabilities();
  const preferences = usePreferences();
  const { prefs, setPrefs, persist, busy, loaded } = preferences;
  const profile = readAgentProfile(prefs);
  const selection = resolveAISelection(caps.isError ? [] : caps.data?.models, prefs);
  const [draft, setDraft] = useState(profile.instructions);
  const locked = mode === "preview" || !loaded;
  const dirty =
    !locked &&
    cleanAgentText(draft, AGENT_INSTRUCTIONS_MAX) !== profile.instructions;
  const guard = useNavigationGuard({ dirty, busy: dirty && busy, label: t("개인 지침") });

  // 불러온 값으로 입력을 한 번 채웁니다.
  useEffect(() => {
    if (loaded) setDraft(readAgentProfile(prefs).instructions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  /** 바로 바꾸고 저장합니다. 저장하지 못하면 바꾼 값만 원래대로 돌립니다. */
  async function change(patch: Preferences) {
    const before = Object.fromEntries(
      Object.keys(patch).map((key) => [key, prefs[key] ?? ""]),
    );
    setPrefs((current) => ({ ...current, ...patch }));
    if (await persist(patch)) return true;
    setPrefs((current) => ({ ...current, ...before }));
    toast.error(t("연구 도우미 설정을 저장하지 못했어요. 다시 시도해 주세요."));
    return false;
  }

  async function saveInstructions() {
    const patch = agentPreferencePatch({ ...profile, instructions: draft });
    if (!(await change(patch))) return;
    setDraft(readAgentProfile(patch).instructions);
    guard.clear();
    toast.success(t("개인 지침을 저장했어요."));
  }

  return (
    <>
      <MajiniSetting
        preferences={preferences}
        nameSlot={
          <InlineName
            align="center"
            value={profile.name}
            fallback={t("마진이")}
            label={t("연구 도우미 이름")}
            editLabel={t("연구 도우미 이름 바꾸기")}
            maxLength={AGENT_NAME_MAX}
            disabled={locked}
            onSave={(name) => change(agentPreferencePatch({ ...profile, name }))}
          />
        }
      />
      <SettingsGroup
        title={t("답하는 방식")}
        note={
          mode === "preview"
            ? t("미리보기에서는 서버에 연결되지 않아 모델을 불러오거나 저장할 수 없어요.")
            : undefined
        }
      >
        <SettingsRow stack label={t("말투")}>
          <fieldset className="set-plain" disabled={locked}>
            <Segments
              size="small"
              label={t("말투")}
              value={profile.tone}
              onChange={(value) =>
                void change(
                  agentPreferencePatch({ ...profile, tone: value as AgentTone }),
                )
              }
              options={agentToneOptions()}
            />
          </fieldset>
        </SettingsRow>
        <SettingsRow
          stack
          label={t("기본 모델")}
          hint={t("새 대화를 시작할 때 쓰는 모델과 답변 깊이예요.")}
        >
          <AIModelSelector
            placement="bottom"
            align="end"
            models={caps.data?.models ?? []}
            model={selection.model}
            thinking={selection.thinking}
            disabled={locked}
            loading={mode === "connected" && caps.isPending}
            failed={caps.isError}
            onChange={(next) =>
              void change({ model: next.model, thinking: next.thinking })
            }
          />
        </SettingsRow>
        {caps.isError && (
          <div className="inline-notice" role="alert">
            <span>
              {caps.error instanceof Error && caps.error.message
                ? caps.error.message
                : t("AI 모델 정보를 불러오지 못했어요.")}
            </span>{" "}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void caps.refetch()}
            >
              {t("모델 다시 불러오기")}
            </Button>
          </div>
        )}
      </SettingsGroup>
      <SettingsGroup
        note={t(
          "내가 볼 수 있는 연구 기록을 바탕으로 답해요. 개인 지침과 개인 대화는 다른 사람에게 보이지 않아요.",
        )}
      >
        <FormField
          label={t("개인 지침")}
          hint={t("{count} / {max}자 · 마진의 기본 규칙과 다르면 기본 규칙을 따라요.", {
            count: draft.length,
            max: AGENT_INSTRUCTIONS_MAX,
          })}
        >
          <Textarea
            rows={4}
            value={draft}
            maxLength={AGENT_INSTRUCTIONS_MAX}
            disabled={locked}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t(
              "예: 질적 연구 용어로 설명해 주세요. 고칠 문장은 예시를 하나씩 보여 주세요.",
            )}
          />
        </FormField>
      </SettingsGroup>
      <SettingsSaveBar
        show={dirty}
        busy={busy}
        onCancel={() => setDraft(profile.instructions)}
        onSave={() => void saveInstructions()}
      />
    </>
  );
}
