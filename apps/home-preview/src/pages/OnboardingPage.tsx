import { t } from "@/lib/i18n";
import { formatClock } from "@/lib/time-format";
import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { BrandMark, BrandWordmark } from "@/components/brand/Brand";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/input";
import { addAdvisor } from "@/lib/advisors";
import { EmailChips } from "@/components/EmailChips";
import {
  PURPOSE_MAX,
  parseQuestions,
  questionLines,
  QUESTIONS_MAX,
  QUESTION_MAX,
} from "@/lib/research-direction";
import { Textarea } from "@/components/ui/textarea";
import {
  ProgressStepIndicator,
  ProgressStepIndicatorItem,
  RadioGroup,
  RadioGroupItem,
} from "@montage-ui/core";
import { Icon } from "@/components/icons";
import { StartGlow } from "@/components/StartGlow";
import { HomePreview } from "@/components/onboarding/HomePreview";
import { IntroStage } from "@/components/onboarding/IntroStage";
import {
  ServiceIntro,
  type IntroScene,
} from "@/components/onboarding/ServiceIntro";
import { AutoHeight } from "@/components/onboarding/AutoHeight";
import { isIntroSeen, markIntroSeen, shouldShowIntro } from "@/lib/intro";
import { useWorkspace } from "@/lib/workspace";
import { friendlyError } from "@/lib/supabase";
import {
  formatDate,
  now,
  phaseTitles,
  recordBase,
  uid,
  type Meeting,
  type Research,
  type ResearchPhase,
} from "@/lib/domain";
import { seoulNowTime, seoulToday } from "@/lib/home-meeting";
import { expandIntoHome } from "@/lib/expand-home";
import {
  onboardingLeadLabel,
  onboardingMeeting,
  type MeetingAnswer,
} from "@/lib/onboarding";
import { LabeledInput } from "./student/shared";
import { submissionDateProblem, todayKey } from "@/lib/roadmap-plan";
import "./onboarding.css";

const STEP_COUNT = 4;
const QUESTIONS = [
  t("연구 이름"),
  t("지금 어느 단계인가요?"),
  t("다음 지도 미팅은 언제인가요?"),
  t("이 연구로 무엇을 밝히려 하나요?"),
];
const MEETING_CHOICES: { kind: MeetingAnswer["kind"]; label: string }[] = [
  { kind: "dated", label: t("날짜를 정했어요") },
  { kind: "undated", label: t("아직 안 잡혔어요") },
  { kind: "just_finished", label: t("방금 미팅을 마쳤어요") },
];

function selectAdjacentChoice(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const choices = [
    ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
      'button[role="radio"]:enabled',
    ),
  ];
  const index = choices.findIndex((choice) => choice === event.target);
  if (index === -1) return;

  // Montage defers arrow focus and can miss selection after a quick key release.
  event.preventDefault();
  const direction = event.key === "ArrowDown" ? 1 : -1;
  const next = choices[(index + direction + choices.length) % choices.length];
  next.focus();
  next.click();
}

/** 저장이 중간에 끊겼다가 다시 시도할 때 같은 기록을 두 번 만들지 않도록 기억합니다. */
interface SaveProgress {
  research?: Research;
  phaseIndex?: number;
  phases: ResearchPhase[];
  phasesSaved: number;
  meeting?: Meeting;
  saving: boolean;
}

function meetingSummary(answer: MeetingAnswer | null, today: string): string {
  const meeting = onboardingMeeting(answer, today);
  if (!meeting) return t("미팅은 나중에 만들게요");
  if (answer?.kind === "just_finished") return t("방금 미팅을 마쳤어요");
  if (!meeting.date) return t("아직 안 잡혔어요");
  return `${formatDate(meeting.date)}${meeting.time ? ` · ${formatClock(meeting.time)}` : ""}`;
}

/**
 * 연구를 처음 만들 때의 화면. 질문 네 개에 답하면 오른쪽 미리보기가 채워지고,
 * 마지막 버튼에서 한 번에 저장한 뒤 미리보기가 실제 연구 홈으로 커집니다.
 * (docs/design/product-design-plan.md 5절)
 */
export function OnboardingPage() {
  const choiceId = useId();
  const { data, user, save, saveResearch } = useWorkspace();
  const navigate = useNavigate();
  const today = seoulToday();
  const researchId = useRef(uid());
  const progress = useRef<SaveProgress>({
    phases: [],
    phasesSaved: 0,
    saving: false,
  });
  const nameInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [advisors, setAdvisors] = useState<string[]>([]);
  const [advisorDraft, setAdvisorDraft] = useState("");
  // 칩이 되기 전 입력도 형식이 맞으면 함께 넣어요.
  const advisorEmails = addAdvisor(advisors, advisorDraft);
  const [purpose, setPurpose] = useState("");
  const [questions, setQuestions] = useState("");
  const lines = questionLines(questions);
  const long = lines.findIndex((line) => line.length > QUESTION_MAX);
  const questionError =
    lines.length > QUESTIONS_MAX
      ? t("질문이 {count}개예요. 5개 이하로 줄여 주세요.", {
          count: lines.length,
        })
      : long >= 0
        ? t("{index}번째 질문이 {count}자예요. 200자 이하로 줄여 주세요.", {
            index: long + 1,
            count: lines[long].length,
          })
        : undefined;
  // undefined: 아직 답하지 않음, null: 나중에 정하기
  const [phaseIndex, setPhaseIndex] = useState<number | null | undefined>();
  const [meetingKind, setMeetingKind] = useState<
    MeetingAnswer["kind"] | undefined
  >();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [submission, setSubmission] = useState("");
  const [nameError, setNameError] = useState(false);
  const [pending, setPending] = useState(false);

  const hasResearches = data.researches.some((item) => !item.deletedAt);
  const [params, setParams] = useSearchParams();
  // 처음 한 번만 정합니다. 소개를 보는 동안 연구 목록이 바뀌어도 화면이 갑자기 바뀌지 않게 해요.
  const [intro, setIntro] = useState(() =>
    shouldShowIntro({
      hasResearches,
      seen: isIntroSeen(),
      forced: params.get("intro") === "1",
    }),
  );

  const [scene, setScene] = useState<IntroScene>({
    slide: 0,
    flowIndex: 0,
    run: 0,
  });
  // 마지막 장은 곧 채울 연구 홈 미리보기를 보여 줍니다.
  const staged = intro && scene.slide < 2;

  function endIntro() {
    markIntroSeen();
    setIntro(false);
    if (params.has("intro")) {
      const rest = new URLSearchParams(params);
      rest.delete("intro");
      setParams(rest, { replace: true });
    }
  }
  const meetingAnswer: MeetingAnswer | null =
    meetingKind === undefined
      ? null
      : meetingKind === "dated"
        ? { kind: "dated", date, time }
        : { kind: meetingKind };
  const answeredMeeting = step > 2;
  const reviewing = step === STEP_COUNT;
  const phaseTitle =
    step > 1 || phaseIndex !== undefined
      ? phaseIndex == null
        ? null
        : phaseTitles[phaseIndex]
      : undefined;
  // 세 번째 질문은 고르는 동안에도 미리보기에 바로 반영합니다.
  const previewMeeting =
    meetingAnswer || answeredMeeting
      ? onboardingMeeting(meetingAnswer, today)
      : undefined;

  function moveTo(target: number) {
    setDirection(target >= step ? "forward" : "back");
    setStep(target);
  }

  function requireName(): boolean {
    if (name.trim()) return true;
    setNameError(true);
    moveTo(0);
    nameInput.current?.focus();
    return false;
  }

  /**
   * 단계 막대를 눌러 옮길 때. 뒤로는 바로 가고, 앞으로 건너뛸 때는 '계속'과 같은 검사를 거칩니다:
   * 연구 이름은 꼭 있어야 하고, 지나친 질문은 '나중에 정하기'로 둡니다.
   */
  function pick(target: number) {
    if (pending || target === step) return;
    if (target > step) {
      if (!requireName()) return;
      if (target > 1 && phaseIndex === undefined) setPhaseIndex(null);
      if (target > 2 && meetingKind === undefined) setMeetingKind("skip");
    }
    moveTo(target);
  }

  function next(event: FormEvent) {
    event.preventDefault();
    if (step === 0) {
      void finish({ phaseIndex: phaseIndex ?? null, meeting: meetingAnswer });
      return;
    }
    if (step === 3 && questionError) return;
    if (step === 1 && phaseIndex === undefined) setPhaseIndex(null);
    if (step === 2 && meetingKind === undefined) setMeetingKind("skip");
    moveTo(step + 1);
  }

  async function finish(answers: {
    phaseIndex: number | null;
    meeting: MeetingAnswer | null;
  }) {
    const saved = progress.current;
    if (saved.saving || !requireName()) return;
    if (questionError) {
      moveTo(3);
      return;
    }
    saved.saving = true;
    setPending(true);
    try {
      if (!saved.research) {
        const stamp = now();
        saved.research = await saveResearch({
          id: researchId.current,
          ownerId: user.id,
          name: name.trim(),
          description: description.trim(),
          advisorEmails,
          purpose: purpose.trim() || undefined,
          questions: parseQuestions(questions),
          submissionDate:
            submission && !submissionDateProblem(todayKey(), submission)
              ? submission
              : undefined,
          createdAt: stamp,
          updatedAt: stamp,
        });
      }
      const id = saved.research.id;
      // 응답이 끊기기 전에 저장됐을 수 있어, 시도한 기록은 같은 내용과 ID로 다시 보냅니다.
      const author = { createdBy: user.id, updatedBy: user.id };
      if (answers.phaseIndex !== null) saved.phaseIndex ??= answers.phaseIndex;
      if (saved.phaseIndex !== undefined) {
        for (const [index, title] of phaseTitles.entries()) {
          if (index < saved.phasesSaved) continue;
          const phase = (saved.phases[index] ??= {
            ...recordBase(id),
            ...author,
            title,
            order: index,
            status: index === saved.phaseIndex ? "active" : "planned",
            dependsOn: [],
            dueDate: null,
            visibility: "shared",
          });
          await save("phases", phase);
          saved.phasesSaved = index + 1;
        }
      }
      const meeting = onboardingMeeting(answers.meeting, today, seoulNowTime());
      if (meeting && !saved.meeting) {
        saved.meeting = {
          ...recordBase(id),
          ...author,
          ...meeting,
          status: "preparing",
          goal: "",
          memo: "",
          memoRevision: 1,
          visibility: "private",
          taskIds: [],
          versionIds: [],
          questionIds: [],
        };
      }
      if (saved.meeting) await save("meetings", saved.meeting);
      openHome(id);
    } catch (error) {
      // 입력은 그대로 두고 같은 자리에서 다시 시도할 수 있게 합니다.
      toast.error(friendlyError(error));
      saved.saving = false;
      setPending(false);
    }
  }

  /** 미리보기 창이 가운데의 작은 실제 홈으로 바뀐 뒤 화면 전체로 커집니다(lib/expand-home). */
  function openHome(id: string) {
    void expandIntoHome(() => navigate(`/r/${id}`, { replace: true }));
  }

  const summaries = [
    name.trim(),
    phaseIndex == null ? t("나중에 정할게요") : phaseTitles[phaseIndex],
    meetingSummary(meetingAnswer, today),
    purpose.trim() ||
      parseQuestions(questions)[0] ||
      t("방향은 나중에 적을게요"),
  ];

  return (
    <div className="ob-page">
      <div className="ob-form-side">
        <header className="ob-top">
          <span className="ob-brand">
            <BrandMark />
            <BrandWordmark />
          </span>
          {hasResearches && (
            <Link className="ob-leave" to="/r">
              {t("내 연구로 돌아가기")}
            </Link>
          )}
        </header>
        {intro ? (
          <ServiceIntro onDone={endIntro} onScene={setScene} />
        ) : (
          <form
            noValidate
            className="ob-form"
            onSubmit={
              reviewing
                ? (event) => {
                    event.preventDefault();
                    void finish({
                      phaseIndex: phaseIndex ?? null,
                      meeting: meetingAnswer,
                    });
                  }
                : next
            }
          >
            {step > 0 && (
              <ol className="ob-answers" aria-label={t("답한 내용")}>
                {summaries.slice(0, step).map((summary, index) => (
                  <li
                    key={QUESTIONS[index]}
                    className={
                      index === step - 1 && direction === "forward"
                        ? "ob-filled"
                        : undefined
                    }
                  >
                    <button
                      type="button"
                      onClick={() => moveTo(index)}
                      disabled={pending}
                    >
                      <Icon name="check" size={14} />
                      <span>{summary}</span>
                      <small>{t("고치기")}</small>
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {step > 0 && (
              <div
                className="ob-progress-meter"
                role="group"
                aria-label={t("단계 이동")}
              >
                <ProgressStepIndicator value={String(step)} aria-hidden="true">
                  {QUESTIONS.map((question, index) => (
                    <ProgressStepIndicatorItem
                      key={question}
                      value={String(index)}
                    />
                  ))}
                </ProgressStepIndicator>
                <div className="ob-progress-actions">
                  {QUESTIONS.map((question, index) => (
                    <button
                      key={question}
                      type="button"
                      title={question}
                      aria-label={question}
                      aria-current={step === index ? "step" : undefined}
                      disabled={pending}
                      onClick={() => pick(index)}
                    />
                  ))}
                </div>
              </div>
            )}
            <AutoHeight>
              <div className="ob-step" data-dir={direction} key={step}>
                {reviewing ? (
                  <>
                    <h1 tabIndex={-1}>{t("이렇게 시작할게요")}</h1>
                    <p className="ob-help">
                      {t(
                        "이름, 단계, 미팅, 연구 방향은 나중에 바꿀 수 있어요.",
                      )}
                    </p>
                  </>
                ) : (
                  <>
                    {step > 0 && (
                      <p className="ob-progress">
                        {step + 1} / {STEP_COUNT}
                      </p>
                    )}
                    <h1>{QUESTIONS[step]}</h1>
                  </>
                )}
                {step === 0 && (
                  <div className="ob-fields">
                    <p className="ob-help">
                      {t("이름은 나중에 바꿀 수 있어요.")}
                    </p>
                    <FormField
                      label={t("연구 이름")}
                      required
                      error={
                        nameError ? t("연구 이름을 입력해 주세요.") : undefined
                      }
                    >
                      <Input
                        ref={nameInput}
                        value={name}
                        onChange={(event) => {
                          setName(event.target.value);
                          setNameError(false);
                        }}
                        maxLength={120}
                        autoFocus
                        aria-required="true"
                        placeholder={t("예: 대학원생의 연구 도구 사용 경험")}
                      />
                    </FormField>
                    <details className="ob-optional">
                      <summary>{t("설명과 지도교수 추가")}</summary>
                      <FormField
                        label={t("한 줄 설명")}
                        hint={t("나중에 적어도 돼요.")}
                      >
                        <Textarea
                          value={description}
                          onChange={(event) =>
                            setDescription(event.target.value)
                          }
                          placeholder={t(
                            "예: 대학원생 12명 심층 인터뷰를 바탕으로 한 질적 연구",
                          )}
                        />
                      </FormField>
                      <FormField
                        label={t("지도교수 이메일")}
                        hint={t(
                          "Enter나 쉼표로 한 명씩 넣어요. 나중에 연구 설정에서 바꿀 수 있어요.",
                        )}
                      >
                        <EmailChips
                          emails={advisors}
                          onChange={setAdvisors}
                          draft={advisorDraft}
                          onDraftChange={setAdvisorDraft}
                          placeholder="professor@example.com"
                        />
                      </FormField>
                    </details>
                  </div>
                )}
                {step === 1 && (
                  <RadioGroup
                    className="ob-choices"
                    name="ob-phase"
                    aria-label={QUESTIONS[1]}
                    orientation="vertical"
                    onKeyDownCapture={selectAdjacentChoice}
                    value={
                      phaseIndex === null ? "later" : String(phaseIndex ?? "")
                    }
                    onValueChange={(value) =>
                      setPhaseIndex(value === "later" ? null : Number(value))
                    }
                  >
                    {phaseTitles.map((title, index) => (
                      <label
                        key={title}
                        className="ob-choice"
                        htmlFor={`${choiceId}-phase-${index}`}
                      >
                        <RadioGroupItem
                          id={`${choiceId}-phase-${index}`}
                          size="small"
                          tight
                          value={String(index)}
                        />
                        <span className="ob-choice-number" aria-hidden="true">
                          {index + 1}
                        </span>
                        <span>{title}</span>
                      </label>
                    ))}
                    <label
                      className="ob-choice ob-choice-later"
                      htmlFor={`${choiceId}-phase-later`}
                    >
                      <RadioGroupItem
                        id={`${choiceId}-phase-later`}
                        size="small"
                        tight
                        value="later"
                      />
                      <span>{t("나중에 정할게요")}</span>
                    </label>
                  </RadioGroup>
                )}
                {step === 2 && (
                  <>
                    <RadioGroup
                      className="ob-choices"
                      name="ob-meeting"
                      aria-label={QUESTIONS[2]}
                      orientation="vertical"
                      onKeyDownCapture={selectAdjacentChoice}
                      value={meetingKind ?? ""}
                      onValueChange={(value) => {
                        const choice = MEETING_CHOICES.find(
                          (item) => item.kind === value,
                        );
                        if (choice) setMeetingKind(choice.kind);
                      }}
                    >
                      {MEETING_CHOICES.map((choice) => (
                        <label
                          key={choice.kind}
                          className="ob-choice"
                          htmlFor={`${choiceId}-meeting-${choice.kind}`}
                        >
                          <RadioGroupItem
                            id={`${choiceId}-meeting-${choice.kind}`}
                            size="small"
                            tight
                            value={choice.kind}
                          />
                          <span>{choice.label}</span>
                        </label>
                      ))}
                    </RadioGroup>
                    {meetingKind === "dated" && (
                      <div className="ob-date-fields">
                        <LabeledInput
                          label={t("날짜")}
                          type="date"
                          value={date}
                          onChange={setDate}
                        />
                        <LabeledInput
                          label={t("시각")}
                          type="time"
                          value={time}
                          onChange={setTime}
                          disabled={!date}
                        />
                      </div>
                    )}
                    <div className="ob-date-fields ob-submission">
                      <LabeledInput
                        label={t("투고·제출 목표일")}
                        hint={t(
                          "정하지 않았으면 비워 두세요. 연구 홈에 D-Day로 보여요.",
                        )}
                        error={
                          submission &&
                          submissionDateProblem(todayKey(), submission)
                            ? t("오늘 뒤 5년 안의 날짜만 저장해요.")
                            : undefined
                        }
                        type="date"
                        value={submission}
                        onChange={setSubmission}
                      />
                    </div>
                  </>
                )}
                {step === 3 && (
                  <div className="ob-fields">
                    <p className="ob-help">
                      {t(
                        "아직 정하지 못했으면 비워 둬도 돼요. 나중에 연구 홈에서 적거나 계획서에서 가져올 수 있어요.",
                      )}
                    </p>
                    <FormField label={t("연구 목적")}>
                      <Textarea
                        value={purpose}
                        maxLength={PURPOSE_MAX}
                        onChange={(event) => setPurpose(event.target.value)}
                        placeholder={t(
                          "예: 대학원생이 지도 미팅 뒤 피드백을 어떻게 기록하고 다시 쓰는지 밝힌다",
                        )}
                      />
                    </FormField>
                    <FormField
                      label={t("연구 질문")}
                      hint={t(
                        "한 줄에 하나씩, 질문마다 200자까지 적을 수 있어요. 최대 5개예요.",
                      )}
                      error={questionError}
                    >
                      <Textarea
                        value={questions}
                        onChange={(event) => setQuestions(event.target.value)}
                        placeholder={t(
                          "예: 미팅에서 받은 피드백은 어느 단계에서 사라지는가?",
                        )}
                      />
                    </FormField>
                  </div>
                )}
              </div>
            </AutoHeight>
            <div className="ob-actions">
              {reviewing ? (
                <StartGlow>
                  <Button type="submit" size="lg" disabled={pending}>
                    {pending ? t("만드는 중") : t("내 연구 홈으로")}
                    <Icon name="arrow-right" variant="thick" size={18} />
                  </Button>
                </StartGlow>
              ) : (
                <Button
                  type="submit"
                  size="lg"
                  disabled={pending || (step === 3 && !!questionError)}
                >
                  {pending
                    ? t("만드는 중")
                    : step === 0
                      ? t("연구 시작하기")
                      : t("계속")}
                  <Icon name="arrow-right" variant="thick" size={18} />
                </Button>
              )}
              {!reviewing && (
                <button
                  type="button"
                  className="ob-skip"
                  disabled={pending}
                  onClick={() =>
                    step === 0
                      ? pick(1)
                      : void finish({
                          phaseIndex: phaseIndex ?? null,
                          meeting: meetingAnswer,
                        })
                  }
                >
                  {step === 0
                    ? t("단계와 미팅도 설정하기")
                    : t("여기까지 저장하고 시작")}
                </button>
              )}
            </div>
            <p className="ob-sr-only" aria-live="polite">
              {step > 0 &&
                t("미리보기에 반영했어요. {summary}", {
                  summary: summaries.slice(0, step).join(", "),
                })}
            </p>
          </form>
        )}
      </div>
      <div className={`ob-preview-side ${reviewing ? "ob-preview-full" : ""}`}>
        {staged ? (
          <IntroStage
            key={scene.run}
            slide={scene.slide}
            flowIndex={scene.flowIndex}
          />
        ) : (
          <HomePreview
            name={name}
            description={description}
            phaseTitle={phaseTitle}
            meeting={previewMeeting}
            leadLabel={
              previewMeeting !== undefined
                ? onboardingLeadLabel(meetingAnswer, today)
                : undefined
            }
            focus={(["name", "phase", "meeting"] as const)[step]}
            advisorCount={advisorEmails.length}
          />
        )}
        <p className="ob-preview-note">
          {staged
            ? t("예시 그림이에요. 실제 기록이 아니에요.")
            : t("미리보기예요. 답한 내용이 내 연구 홈에 이렇게 보여요.")}
        </p>
      </div>
    </div>
  );
}
