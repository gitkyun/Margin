import { t, tc } from "@/lib/i18n";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { BrandMark, BrandWordmark } from "@/components/brand/Brand";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { ChoiceList } from "@/components/ui/choice-list";
import { FormField, Input } from "@/components/ui/input";
import { addAdvisor } from "@/lib/advisors";
import { EmailChips } from "@/components/EmailChips";
import { Icon } from "@/components/icons";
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
import { ZOOM_OUT_MS } from "@/lib/use-zoom-into";
import { part as lookOf } from "@/parts/store";
import { LabeledInput } from "./student/shared";
import "./onboarding.css";

type Question = "name" | "phase" | "intro" | "meeting" | "advisor";
/** 단계마다 묻는 것. 부분 시안(onboarding) 1은 한 번에 하나씩, 3은 한 화면에 모두 묻습니다. */
const TWO_STEPS: Question[][] = [
  ["name", "phase", "intro"],
  ["meeting", "advisor"],
];
const STEPS: Question[][] = {
  0: TWO_STEPS,
  1: [["name", "intro"], ["phase"], ["meeting"], ["advisor"]] as Question[][],
  2: TWO_STEPS,
  3: [["name", "intro", "phase", "meeting", "advisor"]] as Question[][],
}[lookOf("onboarding")];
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

/** 미리보기가 확대해 들어가는 자리(HomePreview의 data-part) */
type PreviewPart = "name" | "phase" | "meeting";

/**
 * 미리보기가 전체 모습으로 물러난 뒤 실제 홈으로 커지게, 물러나는 시간만큼 기다립니다.
 * 화면 전환이 없거나 동작 줄이기 설정이면 바로 넘어갑니다(lib/expand-home과 같은 조건).
 */
function untilZoomedOut(since: number): Promise<void> {
  const animated =
    typeof document.startViewTransition === "function" &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const left = ZOOM_OUT_MS + 100 - (performance.now() - since);
  if (!animated || left <= 0) return Promise.resolve();
  return new Promise((resolve) => window.setTimeout(resolve, left));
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

/**
 * 연구를 처음 만들 때의 화면(시안 A, 2026-12-14). 두 단계로 묻습니다.
 *  1) 연구 이름(필수), 지금 단계와 한 줄 소개(선택)
 *  2) 다음 지도 미팅과 지도교수 이메일(선택)
 * 연구 목적·질문·제출 목표일은 여기서 묻지 않고 연구 홈과 연구 설정에서 정합니다.
 * 오른쪽 연구 홈 미리보기는 지금 답하는 자리로 확대해 들어가며 채워지고(이전 작업본 유지,
 * 2026-12-14 사용자 결정), 마지막 버튼에서 한 번에 저장한 뒤 전체 모습으로 물러났다가
 * 실제 연구 홈으로 커집니다.
 */
export function OnboardingPage() {
  const formId = useId();
  const look = lookOf("onboarding");
  // 1·3은 미리보기 없이 한 열로 묻습니다.
  const solo = look === 1 || look === 3;
  // 2는 미리보기를 확대하지 않고 전체를 또렷하게 보여 줍니다.
  const zooms = look === 0;
  const { data, user, save, saveResearch } = useWorkspace();
  const navigate = useNavigate();
  const today = seoulToday();
  const researchId = useRef(uid());
  const progress = useRef<SaveProgress>({
    phases: [],
    phasesSaved: 0,
    saving: false,
  });
  // 저장하는 사이 '내 연구로 돌아가기'로 나가면, 저장은 마치되 끝난 뒤 새 연구로 끌고 가지 않아요.
  const abandoned = useRef(false);
  useEffect(() => {
    abandoned.current = false;
    return () => {
      abandoned.current = true;
    };
  }, []);
  const nameInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  // 처음 열 때는 연구 이름 칸에 초점을 두고, 단계를 옮긴 뒤에만 초점을 다시 놓습니다.
  const moved = useRef(false);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [advisors, setAdvisors] = useState<string[]>([]);
  const [advisorDraft, setAdvisorDraft] = useState("");
  // 칩이 되기 전 입력도 형식이 맞으면 함께 넣어요.
  const advisorEmails = addAdvisor(advisors, advisorDraft);
  // null: 고르지 않음(단계는 연구 홈에서 나중에 정합니다)
  const [phaseIndex, setPhaseIndex] = useState<number | null>(null);
  const [meetingKind, setMeetingKind] = useState<
    MeetingAnswer["kind"] | undefined
  >();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [nameError, setNameError] = useState(false);
  const [pending, setPending] = useState(false);
  // 지금 답하는 칸이 채우는 미리보기 자리
  const [part, setPart] = useState<PreviewPart>("name");
  // 마치는 중이면 그때의 미팅 답(‘나중에 정할게요’면 null). 미리보기를 전체 모습으로 돌립니다.
  const [final, setFinal] = useState<{ answer: MeetingAnswer | null } | null>(
    null,
  );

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
  const questions = STEPS[step];
  const asks = (question: Question) => questions.includes(question);
  const lastStep = step === STEPS.length - 1;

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

  const previewAnswer = final ? final.answer : meetingAnswer;
  const previewMeeting =
    final || meetingAnswer
      ? onboardingMeeting(previewAnswer, today)
      : undefined;
  // 고르지 않은 단계는 첫 단계에서는 뼈대로, 그 뒤로는 ‘나중에 정하기’로 보여 줍니다.
  const phaseTitle =
    phaseIndex !== null ? phaseTitles[phaseIndex] : step > 0 ? null : undefined;

  useEffect(() => {
    if (!moved.current) return;
    // 앞으로 가면 새 질문 제목을 읽어 주고, 첫 단계로 돌아오면 연구 이름 칸에 바로 놓습니다.
    if (step === 0) nameInput.current?.focus();
    else heading.current?.focus();
  }, [step]);

  function moveTo(target: number) {
    if (target === step) return;
    moved.current = true;
    setDirection(target > step ? "forward" : "back");
    setStep(target);
    setPart(STEPS[target].includes("meeting") ? "meeting" : "name");
  }

  /** 초점이 들어온 칸의 `data-preview`로 미리보기가 확대할 자리를 정합니다. */
  function trackPart(event: FocusEvent<HTMLFormElement>) {
    const zone = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-preview]",
    );
    const value = zone?.dataset.preview;
    if (value === "name" || value === "phase" || value === "meeting")
      setPart(value);
  }

  function requireName(): boolean {
    if (name.trim()) return true;
    setNameError(true);
    if (step === 0) nameInput.current?.focus();
    else moveTo(0);
    return false;
  }

  function next(event: FormEvent) {
    event.preventDefault();
    if (!lastStep) {
      if (requireName()) moveTo(step + 1);
      return;
    }
    void finish(meetingAnswer);
  }

  async function finish(answer: MeetingAnswer | null) {
    const saved = progress.current;
    if (saved.saving || !requireName()) return;
    saved.saving = true;
    setPending(true);
    setFinal({ answer });
    const zoomOut = performance.now();
    try {
      if (!saved.research) {
        const stamp = now();
        saved.research = await saveResearch({
          id: researchId.current,
          ownerId: user.id,
          name: name.trim(),
          description: description.trim(),
          advisorEmails,
          questions: [],
          createdAt: stamp,
          updatedAt: stamp,
        });
      }
      const id = saved.research.id;
      // 응답이 끊기기 전에 저장됐을 수 있어, 시도한 기록은 같은 내용과 ID로 다시 보냅니다.
      const author = { createdBy: user.id, updatedBy: user.id };
      if (phaseIndex !== null) saved.phaseIndex ??= phaseIndex;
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
      const meeting = onboardingMeeting(answer, today, seoulNowTime());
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
      if (abandoned.current) return;
      if (zooms) await untilZoomedOut(zoomOut);
      if (abandoned.current) return;
      openHome(id);
    } catch (error) {
      // 입력은 그대로 두고 같은 자리에서 다시 시도할 수 있게 합니다.
      toast.error(friendlyError(error));
      saved.saving = false;
      setPending(false);
      setFinal(null);
    }
  }

  /** 미리보기 창이 가운데의 작은 실제 홈으로 바뀐 뒤 화면 전체로 커집니다(lib/expand-home). */
  function openHome(id: string) {
    void expandIntoHome(() => navigate(`/r/${id}`, { replace: true }));
  }

  const optional = (
    <small className="ob-optional">{tc("optional", "선택")}</small>
  );
  const phaseLabelId = `${formId}-phase`;
  // 한 단계가 묻는 첫 질문이 제목이 됩니다.
  const [title, help] =
    look === 3
      ? [
          t("연구 만들기"),
          t("이름만 적어도 만들 수 있어요. 나머지는 나중에 정해도 돼요."),
        ]
      : asks("name")
        ? [
            t("어떤 연구를 하고 있나요?"),
            t("연구 이름만 입력해도 다음으로 넘어갈 수 있어요."),
          ]
        : asks("phase")
          ? [
              t("지금 어느 단계인가요?"),
              t("고르지 않고 넘어가도 돼요. 연구 흐름에서 바꿀 수 있어요."),
            ]
          : asks("meeting")
            ? [
                t("다음 지도 미팅은 언제인가요?"),
                t("미팅 날짜를 정하면 그날까지 할 일을 모아 볼 수 있어요."),
              ]
            : [
                t("지도교수님은 누구인가요?"),
                t(
                  "검토를 요청할 때 이 주소에서 골라요. 지금은 메일이 가지 않아요.",
                ),
              ];
  const summary = [
    name.trim(),
    phaseIndex === null ? "" : phaseTitles[phaseIndex],
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="ob-page" data-solo={(solo && !intro) || undefined}>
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
            onSubmit={next}
            onFocusCapture={trackPart}
          >
            {STEPS.length > 1 && (
              <div className="ob-progress-row">
                <p className="ob-progress">
                  {step + 1} / {STEPS.length}
                </p>
                <span className="ob-progress-bars" aria-hidden="true">
                  {Array.from({ length: STEPS.length }, (_, index) => (
                    <i key={index} data-on={index <= step || undefined} />
                  ))}
                </span>
              </div>
            )}
            <AutoHeight>
              <div className="ob-step" data-dir={direction} key={step}>
                <h1 ref={heading} tabIndex={-1}>
                  {title}
                </h1>
                <p className="ob-help">{help}</p>
                <div className="ob-fields">
                  {asks("name") && (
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
                        data-preview="name"
                        placeholder={t("예: 대학원생의 연구 도구 사용 경험")}
                      />
                    </FormField>
                  )}
                  {asks("phase") && (
                    <div
                      className="ob-field"
                      role="group"
                      aria-labelledby={phaseLabelId}
                      data-preview="phase"
                    >
                      <span id={phaseLabelId} className="ob-label">
                        {tc("research-phase", "지금 단계")} {optional}
                      </span>
                      {look === 1 ? (
                        <ChoiceList
                          name={`${formId}-phase-choice`}
                          label={tc("research-phase", "지금 단계")}
                          value={phaseIndex === null ? "" : String(phaseIndex)}
                          onChange={(value) => setPhaseIndex(Number(value))}
                          options={phaseTitles.map((title, index) => ({
                            value: String(index),
                            title,
                          }))}
                        />
                      ) : (
                        <div className="ob-phase-chips">
                          {phaseTitles.map((title, index) => (
                            <Chip
                              key={title}
                              selected={phaseIndex === index}
                              onSelectedChange={(selected) => {
                                setPhaseIndex(selected ? index : null);
                                // 누른 단추에 초점이 가지 않는 브라우저(Safari)도 같은 자리로 확대합니다.
                                setPart("phase");
                              }}
                            >
                              {title}
                            </Chip>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {asks("intro") && (
                    <FormField
                      label={
                        <>
                          {t("한 줄 소개")} {optional}
                        </>
                      }
                    >
                      <Input
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        maxLength={3000}
                        placeholder={t("이 연구를 간단히 소개해 주세요.")}
                        data-preview="name"
                      />
                    </FormField>
                  )}
                  {asks("meeting") && (
                    <>
                      <div
                        className="ob-meeting-choices"
                        onKeyDownCapture={selectAdjacentChoice}
                        data-preview="meeting"
                      >
                        {look === 3 && (
                          <span className="ob-row-label" aria-hidden="true">
                            {t("다음 미팅")}
                          </span>
                        )}
                        <ChoiceList
                          name={`${formId}-meeting`}
                          label={t("다음 지도 미팅은 언제인가요?")}
                          value={meetingKind ?? ""}
                          onChange={(value) => {
                            const choice = MEETING_CHOICES.find(
                              (item) => item.kind === value,
                            );
                            if (choice) setMeetingKind(choice.kind);
                            setPart("meeting");
                          }}
                          options={MEETING_CHOICES.map((choice) => ({
                            value: choice.kind,
                            title: choice.label,
                          }))}
                        />
                      </div>
                      {meetingKind === "dated" && (
                        <div className="ob-date-fields" data-preview="meeting">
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
                    </>
                  )}
                  {/* 지도교수 수는 미리보기 머리(연구 이름 옆)에 칩으로 보여요. */}
                  {asks("advisor") && (
                    <div data-preview="name">
                      <FormField
                        label={
                          <>
                            {t("지도교수 이메일")} {optional}
                          </>
                        }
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
                    </div>
                  )}
                </div>
              </div>
            </AutoHeight>
            <div className="ob-actions">
              {step > 0 && (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="lg"
                    disabled={pending}
                    onClick={() => moveTo(step - 1)}
                  >
                    <Icon name="chevron-left" size={18} />
                    {t("이전")}
                  </Button>
                  <span className="ob-actions-gap" />
                </>
              )}
              {step > 0 && lastStep && asks("meeting") && (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  disabled={pending}
                  onClick={() => void finish(null)}
                >
                  {t("나중에 정할게요")}
                </Button>
              )}
              {lastStep ? (
                <Button type="submit" size="lg" disabled={pending}>
                  {pending ? t("만드는 중") : t("연구 시작하기")}
                </Button>
              ) : (
                <Button type="submit" size="lg" disabled={pending}>
                  {t("다음")}
                  <Icon name="arrow-right" variant="thick" size={18} />
                </Button>
              )}
            </div>
            <p className="ob-sr-only" aria-live="polite">
              {step > 0 &&
                !solo &&
                summary &&
                t("미리보기에 반영했어요. {summary}", { summary })}
            </p>
          </form>
        )}
      </div>
      {(!solo || intro) && (
        <div className="ob-preview-side">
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
                  ? onboardingLeadLabel(previewAnswer, today)
                  : undefined
              }
              focus={final || !zooms ? undefined : part}
              advisorCount={advisorEmails.length}
            />
          )}
        </div>
      )}
    </div>
  );
}
