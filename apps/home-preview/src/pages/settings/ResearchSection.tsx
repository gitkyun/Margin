import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  SettingsGroup,
  SettingsSaveBar,
} from "@/components/settings/settings-parts";
import { Choice } from "@/components/experience";
import { TagChips } from "@/components/TagChips";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { FormField, Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Research } from "@/lib/domain";
import { useExperience } from "@/lib/experience";
import { t, tc } from "@/lib/i18n";
import { useNavigationGuard } from "@/lib/navigation-guard";
import {
  PURPOSE_MAX,
  parseQuestions,
  planExcerpt,
  questionsText,
} from "@/lib/research-direction";
import {
  KEYWORD_MAX_LENGTH,
  MAX_KEYWORDS,
  NO_CITATION_STYLE,
  addKeyword,
  citationStyleOptions,
  isKeyword,
  readCitationStyle,
  readKeywords,
  sameKeywords,
} from "@/lib/research-profile";
import { submissionDateProblem, todayKey } from "@/lib/roadmap-plan";
import { friendlyError } from "@/lib/supabase";
import { AdvisorSettings } from "./AdvisorSettings";

/** 키워드는 쉼표·세미콜론·줄바꿈으로 나눠요(띄어쓰기는 '질적 연구'처럼 키워드 안에 들어갑니다). */
const KEYWORD_SEPARATOR = /[,;\n]+/;

interface Draft {
  name: string;
  description: string;
  purpose: string;
  questions: string;
  submission: string;
  keywords: string[];
  keywordDraft: string;
  citation: string;
}

function draftOf(research: Research): Draft {
  return {
    name: research.name,
    description: research.description,
    purpose: research.purpose ?? "",
    questions: questionsText(research.questions),
    submission: research.submissionDate ?? "",
    keywords: readKeywords(research.keywords),
    keywordDraft: "",
    citation: research.citationStyle ?? NO_CITATION_STYLE,
  };
}

/** 설정 › 이 연구 › 연구 정보. 칸을 고치면 아래에 저장 줄이 떠오르고, 지도교수만 바로 저장됩니다. */
export function ResearchSection({ research }: { research: Research }) {
  const { data, user, saveResearch } = useExperience();
  const formId = useId();
  const base = useRef(research);
  const [draft, setDraft] = useState(() => draftOf(research));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const update = (patch: Partial<Draft>) =>
    setDraft((current) => ({ ...current, ...patch }));

  // 다른 연구로 옮기면 입력을 새로 채웁니다.
  useEffect(() => {
    base.current = research;
    setDraft(draftOf(research));
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [research.id]);

  const saved = draftOf(research);
  // 칩이 되기 전 입력도 형식이 맞으면 함께 저장해요(온보딩 지도교수 칸과 같은 방식).
  const keywords = addKeyword(draft.keywords, draft.keywordDraft);
  const dirty =
    draft.name !== saved.name ||
    draft.description !== saved.description ||
    draft.purpose !== saved.purpose ||
    draft.questions !== saved.questions ||
    draft.submission !== saved.submission ||
    draft.citation !== saved.citation ||
    !sameKeywords(keywords, saved.keywords);
  const guard = useNavigationGuard({ dirty, busy, label: t("연구 정보") });
  const nameBlank = !draft.name.trim();
  // 이미 저장된 날짜가 지났어도 그대로 두면 막지 않아요(바꿀 때만 검사).
  const badDate =
    !!draft.submission &&
    draft.submission !== saved.submission &&
    !!submissionDateProblem(todayKey(), draft.submission);
  const excerpt = draft.purpose.trim()
    ? undefined
    : planExcerpt(data.documents, research.id);
  const canEditAdvisors =
    research.ownerId === user.id ||
    data.members.some(
      (m) =>
        m.researchId === research.id && m.userId === user.id && m.status === "active",
    );

  async function perform(task: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }
  const save = () =>
    perform(async () => {
      const next = await saveResearch({
        ...base.current,
        name: draft.name.trim(),
        description: draft.description.trim(),
        purpose: draft.purpose.trim() || undefined,
        questions: parseQuestions(draft.questions),
        submissionDate: draft.submission || undefined,
        keywords: keywords.length ? keywords : undefined,
        citationStyle: readCitationStyle(draft.citation),
      });
      base.current = next;
      setDraft(draftOf(next));
      guard.clear();
      toast.success(t("연구 정보를 저장했어요."));
    });

  return (
    <>
      {error && (
        <p className="rms-error" role="alert">
          {error}
        </p>
      )}
      <form
        noValidate
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy && dirty && !nameBlank && !badDate) void save();
        }}
      >
        <SettingsGroup>
          <div className="set-fields">
            <FormField
              label={t("연구 이름")}
              error={nameBlank ? t("연구 이름을 입력해 주세요.") : undefined}
            >
              <Input
                value={draft.name}
                onChange={(e) => update({ name: e.target.value })}
                maxLength={120}
                required
              />
            </FormField>
            <FormField label={<Optional>{t("설명")}</Optional>}>
              <Textarea
                rows={3}
                value={draft.description}
                maxLength={3000}
                onChange={(e) => update({ description: e.target.value })}
              />
            </FormField>
          </div>
        </SettingsGroup>
        <SettingsGroup large title={t("연구 방향")}>
          <div className="set-fields">
            <FormField label={<Optional>{t("연구 목적")}</Optional>}>
              <Textarea
                rows={2}
                value={draft.purpose}
                maxLength={PURPOSE_MAX}
                onChange={(e) => update({ purpose: e.target.value })}
                placeholder={t("이 연구로 무엇을 밝히려 하는지 한두 문장으로 적어요.")}
              />
            </FormField>
            {excerpt && (
              <div className="set-field-action">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => update({ purpose: excerpt })}
                >
                  {t("계획서에서 가져오기")}
                </Button>
              </div>
            )}
            <FormField
              label={<Optional>{t("연구 질문")}</Optional>}
              hint={t("한 줄에 하나씩, 5개까지 적어요.")}
            >
              <Textarea
                rows={3}
                value={draft.questions}
                onChange={(e) => update({ questions: e.target.value })}
              />
            </FormField>
            <fieldset disabled={busy} className="set-plain">
              <FormField
                label={<Optional>{t("연구 키워드")}</Optional>}
                hint={t(
                  "Enter나 쉼표로 구분하세요. 최대 {count}개까지, 각 {length}자 이내로 입력해 주세요.",
                  { count: MAX_KEYWORDS, length: KEYWORD_MAX_LENGTH },
                )}
              >
                <TagChips
                  values={draft.keywords}
                  onChange={(next) => update({ keywords: next })}
                  draft={draft.keywordDraft}
                  onDraftChange={(next) => update({ keywordDraft: next })}
                  add={addKeyword}
                  isValid={isKeyword}
                  max={MAX_KEYWORDS}
                  separator={KEYWORD_SEPARATOR}
                  maxLength={KEYWORD_MAX_LENGTH}
                  fullNote={t("키워드는 {count}개까지 적을 수 있어요.", {
                    count: MAX_KEYWORDS,
                  })}
                  placeholder={t("예: 질적 연구, 지도 미팅")}
                />
              </FormField>
            </fieldset>
          </div>
        </SettingsGroup>
        <SettingsGroup large title={t("제출과 인용")}>
          <div className="set-fields set-fields-pair">
            <FormField
              label={<Optional>{t("투고 또는 제출 목표일")}</Optional>}
              hint={t("홈에 남은 날이 보이고, 연구 흐름 계획에 미리 채워져요.")}
              error={badDate ? t("오늘 뒤 5년 안의 날짜만 저장해요.") : undefined}
            >
              <DateField
                value={draft.submission}
                onChange={(next) => update({ submission: next })}
              />
            </FormField>
            <FormField
              label={<Optional>{t("인용 양식")}</Optional>}
              hint={t("연구 정보에만 저장돼요. 원고는 바뀌지 않아요.")}
            >
              <Choice
                value={draft.citation}
                label={t("인용 양식")}
                options={citationStyleOptions()}
                onChange={(next) => update({ citation: next })}
                disabled={busy}
              />
            </FormField>
          </div>
        </SettingsGroup>
      </form>
      <AdvisorSettings
        emails={research.advisorEmails ?? []}
        canEdit={canEditAdvisors}
        busy={busy}
        onSave={(emails) =>
          perform(async () => {
            // 위 입력과 같은 기준값을 써서 서로 덮어쓰지 않게 합니다.
            base.current = await saveResearch({
              ...base.current,
              advisorEmails: emails,
            });
            toast.success(t("지도교수 목록을 저장했어요."));
          })
        }
      />
      <SettingsSaveBar
        show={dirty}
        busy={busy}
        form={formId}
        problem={
          nameBlank
            ? t("연구 이름을 입력해 주세요.")
            : badDate
              ? t("목표일을 확인해 주세요.")
              : undefined
        }
        onCancel={() => {
          base.current = research;
          setDraft(draftOf(research));
        }}
      />
    </>
  );
}

function Optional({ children }: { children: ReactNode }) {
  return (
    <>
      {children} <small>{tc("optional", "선택")}</small>
    </>
  );
}
