import { useState, type CSSProperties, type ReactNode } from "react";
import { toast } from "sonner";
import AIPrompt, { type PromptCommand } from "@/components/kokonut/ai-prompt";
import AIModelSelector, {
  type ModelOption,
} from "@/components/kokonut/ai-model-selector";
import { Icon } from "@/components/icons";
import { RecordingAudioPlayer } from "@/components/recording/RecordingAudioPlayer";
import { ActionButton } from "@/components/ui/action-button";
import { Asset } from "@/components/ui/asset";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ButtonGroup,
  ButtonGroupItem,
  ButtonGroupSeparator,
} from "@/components/ui/button-group";
import { Callout } from "@/components/ui/callout";
import { Chip, TagGroup } from "@/components/ui/chip";
import { Disclosure } from "@/components/ui/disclosure";
import { FileUploadRow } from "@/components/ui/file-upload";
import { GlassSurface } from "@/components/ui/glass";
import { Hint } from "@/components/ui/hint";
import { Avatar, ListRow, Stepper } from "@/components/ui/patterns";
import { SegmentedControl } from "@/components/ui/segmented";
import { Textarea } from "@/components/ui/textarea";
import type { DocumentVersion } from "@/lib/domain";
import { t } from "@/lib/i18n";
import { MessageFileChips } from "@/pages/assistant/MessageFileChips";
import { CompareView, type CompareMode } from "@/pages/docs/CompareView";
import { SuggestionCard } from "@/pages/reviews/SuggestionCard";
import type { SuggestionStatus } from "@/pages/reviews/suggestion";
import { MaterialUploadField } from "@/pages/student/MaterialUploadField";
import {
  DocPage,
  DocSection,
  NarrowState,
  RelatedDocs,
  SpecTable,
  UsedIn,
} from "../doc";
import "./work-patterns.css";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/* ── 공용 문서 조각: 패턴 예시 무대 · 흐름 단계 · 언제 쓰나/쓰지 않나 ── */

export function PatternStage({
  label = "예시 화면 · 가상 데이터",
  controls,
  caption,
  children,
}: {
  label?: string;
  controls?: ReactNode;
  caption?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="wp-stage" aria-label={label}>
      <div className="wp-stage-bar">
        <p className="wp-stage-eyebrow">{label}</p>
        {controls}
      </div>
      <div className="wp-stage-body">{children}</div>
      {caption ? <p className="wp-stage-caption">{caption}</p> : null}
    </section>
  );
}

export function FlowSteps({
  steps,
}: {
  steps: { title: string; detail: string }[];
}) {
  return (
    <ol className="wp-flow">
      {steps.map((step) => (
        <li key={step.title}>
          <div className="wp-flow-copy">
            <strong>{step.title}</strong>
            <span>{step.detail}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function UsageSplit({
  whenToUse,
  whenNotToUse,
}: {
  whenToUse: string[];
  whenNotToUse: string[];
}) {
  return (
    <div className="wp-usage">
      <div className="wp-usage-card is-do">
        <h3 className="wp-usage-head">
          <Icon name="check-circle" variant="fill" size={16} />
          이럴 때 써요
        </h3>
        <ul className="wp-usage-list">
          {whenToUse.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <div className="wp-usage-card is-dont">
        <h3 className="wp-usage-head">
          <Icon name="warning" variant="fill" size={16} />
          이럴 때는 쓰지 않아요
        </h3>
        <ul className="wp-usage-list">
          {whenNotToUse.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function UsedInList({
  items,
}: {
  items: { where: string; file: string }[];
}) {
  return (
    <div className="wp-usedin">
      <UsedIn items={items} />
    </div>
  );
}

/* ───────────────────────── 1. 미팅 기록 ───────────────────────── */

const MEETING_STEPS = [
  { key: "prep", label: "준비" },
  { key: "meet", label: "미팅" },
  { key: "record", label: "기록" },
  { key: "wrap", label: "정리" },
] as const;

const WAVE_BARS = [34, 62, 48, 86, 54, 72, 38, 92, 64, 46, 78, 52, 68, 40];

export function MeetingRecordPage() {
  const [view, setView] = useState<"live" | "saved">("live");
  const [stepIndex, setStepIndex] = useState(1);
  const [paused, setPaused] = useState(false);
  const [marks, setMarks] = useState(2);

  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("미팅 기록")}
      description={t(
        "준비부터 정리까지 같은 미팅 화면에서 이어가요. 녹음 파형과 경과 시간을 떠 있는 유리 막대에 함께 표시해요.",
      )}
    >
      <PatternStage
        controls={
          <SegmentedControl
            size="small"
            label="미팅 기록 상태 전환"
            value={view}
            onValueChange={(next) => {
              const mode = next as "live" | "saved";
              setView(mode);
              setStepIndex(mode === "live" ? 1 : 2);
            }}
            options={[
              { value: "live", label: "녹음 중" },
              { value: "saved", label: "저장 후 재생" },
            ]}
          />
        }
        caption={
          view === "live"
            ? "단계를 누르거나 떠 있는 녹음 막대의 일시정지·지금 표시·끝내기 버튼을 눌러 보세요. 본문은 불투명하게 두고 떠 있는 녹음 막대에만 유리를 써요."
            : "예시 음성(/demo/meeting-ko.mp3)을 직접 재생하고, 받아쓴 글 원문 펼치기를 열어 볼 수 있어요."
        }
      >
        <div className="wp-sheet">
          <div className="wp-sheet-head">
            <div className="wp-sheet-title-group">
              <div className="wp-sheet-title-row">
                <h3 className="wp-sheet-title">제7차 논문 지도</h3>
                {view === "live" ? (
                  <Badge tone="active" dot>
                    진행 중
                  </Badge>
                ) : (
                  <Badge tone="positive">기록 저장됨</Badge>
                )}
              </div>
              <p className="wp-sheet-meta">
                <Icon name="calendar" size={14} />
                <span>11월 28일 14:00 · 연구실 302호</span>
                <span className="wp-people">
                  <Avatar name="박교수" size={24} tone="neutral" />
                  <Avatar name="김학생" size={24} />
                </span>
              </p>
            </div>
            <Badge tone="neutral">표시 {marks}개</Badge>
          </div>

          <Stepper
            label="미팅 진행 단계"
            onSelect={(key) => {
              const idx = MEETING_STEPS.findIndex((s) => s.key === key);
              if (idx >= 0) setStepIndex(idx);
            }}
            steps={MEETING_STEPS.map((s, i) => ({
              key: s.key,
              label: s.label,
              state:
                i < stepIndex
                  ? "done"
                  : i === stepIndex
                    ? "current"
                    : "upcoming",
            }))}
          />

          {view === "live" ? (
            <>
              <div className="wp-sheet-sub">
                <h4>미팅 메모</h4>
                <span className="wp-sheet-note">
                  줄마다 회차-순번이 자동으로 붙어요.
                </span>
              </div>
              <ol className="wp-note-list">
                <li>
                  <span className="wp-mono-tag">7-1</span>
                  <span>
                    선행연구 비교 기준은 방법·참여 맥락·자료의 세부 수준 셋으로
                    맞추기
                  </span>
                  <time>03:12</time>
                </li>
                <li>
                  <span className="wp-mono-tag">7-2</span>
                  <span>표 2-1은 2.3 본문 앞으로 올려서 먼저 보여 주기</span>
                  <time>06:40</time>
                </li>
                <li>
                  <span className="wp-mono-tag">7-3</span>
                  <span>
                    다음 미팅 전에 인터뷰 모집 문구 초안을 검토 요청으로 보내기
                  </span>
                  <time>10:05</time>
                </li>
              </ol>

              <ButtonGroup label="메모 분류 도구" material="plain">
                <ButtonGroupItem
                  icon={<Icon name="flag" size={15} />}
                  shortcut="D"
                  onClick={() => toast.info("메모에 결정 표시를 붙였어요.")}
                >
                  결정
                </ButtonGroupItem>
                <ButtonGroupItem
                  icon={<Icon name="tasks" size={15} />}
                  shortcut="T"
                  onClick={() => toast.info("메모를 할 일로 표시했어요.")}
                >
                  할 일
                </ButtonGroupItem>
                <ButtonGroupSeparator />
                <ButtonGroupItem
                  icon={<Icon name="help" size={15} />}
                  onClick={() => toast.info("교수님께 여쭤볼 질문으로 표시했어요.")}
                >
                  질문
                </ButtonGroupItem>
              </ButtonGroup>

              <div className="wp-float-wrap">
                <GlassSurface
                  material="regular"
                  radius={20}
                  className="wp-recorder"
                  role="group"
                  aria-label="떠 있는 녹음 막대"
                >
                  <Badge
                    tone={paused ? "cautionary" : "negative"}
                    live={!paused}
                    dot={paused}
                  >
                    {paused ? "일시정지" : "녹음 중"}
                  </Badge>
                  <span className="wp-timer">12:04</span>
                  <span
                    className="wp-wave"
                    data-paused={paused || undefined}
                    aria-hidden="true"
                  >
                    {WAVE_BARS.map((height, idx) => (
                      <span
                        key={idx}
                        className="wp-wave-bar"
                        style={{ "--wp-bar-h": `${height}%` } as CSSProperties}
                      />
                    ))}
                  </span>
                  <Button
                    variant="glass"
                    size="icon-sm"
                    aria-label={paused ? "계속 녹음" : "일시정지"}
                    onClick={() => setPaused((p) => !p)}
                  >
                    <Icon name={paused ? "play" : "pause"} size={15} />
                  </Button>
                  <Hint label="지금 표시">
                    <Button
                      variant="glass"
                      size="icon-sm"
                      aria-label="지금 표시"
                      onClick={() => {
                        setMarks((m) => m + 1);
                        toast.info("12:04 구간에 표시를 남겼어요.");
                      }}
                    >
                      <Icon name="flag" variant="fill" size={15} />
                    </Button>
                  </Hint>
                  <Button
                    variant="glass-primary"
                    size="sm"
                    onClick={() => {
                      setView("saved");
                      setStepIndex(2);
                    }}
                  >
                    끝내고 정리하기
                  </Button>
                </GlassSurface>
              </div>
            </>
          ) : (
            <>
              <div className="wp-sheet-sub">
                <h4>저장된 녹음 · 받아쓴 글</h4>
                <Badge tone="neutral">나만 보기</Badge>
              </div>
              <RecordingAudioPlayer
                src="/demo/meeting-ko.mp3"
                initialDuration={22}
                preload="metadata"
                label="제7차 논문 지도 녹음 재생"
              />
              <Disclosure summary="받아쓴 글 원문 보기 (수정문과 분리 보관)">
                <div className="wp-transcript-box">
                  <p className="wp-transcript-line">
                    <time>00:04</time>
                    <span>
                      박교수님: 선행연구 비교 기준이 지금은 다섯 개라 독자가
                      한번에 따라가기 어려워요. 핵심 셋으로 묶어 보죠.
                    </span>
                  </p>
                  <p className="wp-transcript-line">
                    <time>00:12</time>
                    <span>
                      김학생: 네, 방법·참여 맥락·자료의 세부 수준으로 줄이고
                      2.3 첫 문단에 선정 이유를 덧붙이겠습니다.
                    </span>
                  </p>
                </div>
              </Disclosure>
            </>
          )}
        </div>
      </PatternStage>

      <DocSection title="흐름">
        <FlowSteps
          steps={[
            {
              title: "미팅 준비 확인",
              detail:
                "가져갈 자료와 지난번 말씀 중 남은 항목을 확인하고 미팅을 시작해요.",
            },
            {
              title: "동의 확인 후 녹음과 받아 적기",
              detail:
                "참석자 동의를 체크한 뒤 녹음을 켜고, 회차 번호가 자동으로 붙는 메모 칸에 바로 적어요.",
            },
            {
              title: "화면 이동 중 떠 있는 녹음 막대 유지",
              detail:
                "다른 화면으로 옮겨 가도 하단 유리 막대가 파형·경과 시간·중요 구간 표시 버튼을 유지해요.",
            },
            {
              title: "원문 분리 저장과 정리",
              detail:
                "녹음을 마치면 음성과 받아쓴 글 원문을 수정문과 분리해 보관하고, 필요한 대목만 피드백·할 일로 옮겨요.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="언제 쓰나 · 쓰지 않나">
        <UsageSplit
          whenToUse={[
            "교수님과 진행하는 정기 미팅을 준비·녹음·정리까지 한 화면 흐름으로 이어 갈 때",
            "녹음 중 다른 화면(원고·자료)을 참고하면서도 경과 시간과 구간 표시를 놓치지 않아야 할 때",
            "받아쓴 글 원문을 보존한 채 수정문과 공개 범위를 따로 관리해야 할 때",
          ]}
          whenNotToUse={[
            "카카오톡·메일처럼 이미 글로 받은 피드백을 옮겨 적을 때(서면 피드백 기록 사용)",
            "참석자 동의 확인 없이 녹음을 자동으로 시작하는 흐름",
            "메모 카드나 받아쓴 글 본문 전체에 유리 재질을 입히는 배치",
          ]}
        />
      </DocSection>

      <DocSection title="쓰는 부품">
        <RelatedDocs
          items={[
            {
              route: "patterns/stepper",
              title: "Stepper",
              description: "준비 → 미팅 → 기록 → 정리 4단계 표시",
            },
            {
              route: "components/surface",
              title: "Glass Surface",
              description: "화면 위에 떠 있는 녹음 막대 틀",
            },
            {
              route: "components/badge",
              title: "Badge",
              description: "녹음 중 live 배지와 진행 상태 표시",
            },
            {
              route: "components/button-group",
              title: "Button Group",
              description: "메모 아래 결정·할 일·질문 분류 막대",
            },
            {
              route: "screens/meeting",
              title: "미팅 화면 시안",
              description: "1440px 전체 미팅 중 메모와 녹음 막대 배치",
            },
          ]}
        />
      </DocSection>

      <DocSection title={t("쓰는 화면")}>
        <UsedInList
          items={[
            {
              where: t("미팅 상세 · 녹음 패널의 실시간 파형"),
              file: "components/RecordingPanel.tsx",
            },
            {
              where: t("작업 공간 · 미팅 화면을 벗어났을 때의 하단 녹음 막대"),
              file: "components/recording/MiniRecorder.tsx",
            },
            {
              where: "미팅 상세 · 저장된 음성 재생기와 유리 슬라이더",
              file: "components/recording/RecordingAudioPlayer.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 2. 검토 요청 ───────────────────────── */

export function ReviewRequestPatternPage() {
  const [roleView, setRoleView] = useState<"student" | "professor">("student");
  const [decision, setDecision] = useState<
    "confirmed" | "changes_requested" | ""
  >("confirmed");
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [savedDecision, setSavedDecision] = useState<
    "confirmed" | "changes_requested" | null
  >(null);

  function submitDecision() {
    if (!decision) return;
    if (decision === "changes_requested" && !reason.trim()) {
      setReasonError("추가 수정이 필요한 이유를 한 문장 이상 적어 주세요.");
      return;
    }
    setReasonError("");
    setSavedDecision(decision);
    toast.success(
      decision === "confirmed"
        ? "‘수정 내용 확인’으로 의견을 남겼어요."
        : "‘추가 수정 필요’와 이유를 남겼어요.",
    );
  }

  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("검토 요청")}
      description={t(
        "교수님께 보여 줄 설명과 파일을 확인한 뒤 검토 링크를 만들어요. 교수님은 항목별로 의견을 남겨요.",
      )}
    >
      <PatternStage
        controls={
          <SegmentedControl
            size="small"
            label="검토 요청 역할 전환"
            value={roleView}
            onValueChange={(next) =>
              setRoleView(next as "student" | "professor")
            }
            options={[
              { value: "student", label: "학생 · 링크 만들기" },
              { value: "professor", label: "교수 · 결과 남기기" },
            ]}
          />
        }
        caption={
          roleView === "student"
            ? "링크를 만드는 동작과 교수님께 전달하는 동작을 구분해요. 아래 ‘검토 링크 만들기’를 눌러 버튼 상태 변화를 확인해 보세요."
            : "교수 결과는 ‘수정 내용 확인’과 ‘추가 수정 필요’ 두 가지뿐이에요. ‘추가 수정 필요’를 고르면 이유 입력이 필수예요."
        }
      >
        {roleView === "student" ? (
          <div className="wp-sheet">
            <div className="wp-sheet-head">
              <div className="wp-sheet-title-group">
                <div className="wp-sheet-title-row">
                  <h3 className="wp-sheet-title">
                    2장 선행연구 비교 기준 검토
                  </h3>
                  <Badge tone="active">공유 전 확인</Badge>
                </div>
                <p className="wp-sheet-meta">
                  <span>받는 교수님</span>
                  <Avatar name="박교수" size={24} tone="neutral" />
                  <span>박교수님 · professor@example.edu</span>
                </p>
              </div>
              <Badge tone="neutral">1차 검토</Badge>
            </div>

            <div className="wp-sheet-sub">
              <h4>지난번 말씀과 반영 요약</h4>
              <span className="wp-sheet-note">3개 중 2개 반영 · 1개 질문</span>
            </div>
            <ol className="wp-recap-list">
              <li>
                <span className="wp-mono-tag">6-1</span>
                <span className="wp-recap-text">
                  비교 기준을 방법·참여 맥락·자료의 세부 수준 셋으로 정리
                </span>
                <Badge tone="positive">반영</Badge>
              </li>
              <li>
                <span className="wp-mono-tag">6-2</span>
                <span className="wp-recap-text">
                  표 2-1 선행연구 출처 연도 12건 보완
                </span>
                <Badge tone="positive">반영</Badge>
              </li>
              <li>
                <span className="wp-mono-tag">6-3</span>
                <span className="wp-recap-text">
                  세 기준을 고른 이유 문단(p.4) 검토 부탁드려요
                </span>
                <Badge tone="cautionary">확인 요청</Badge>
              </li>
            </ol>

            <div className="wp-sheet-sub">
              <h4>교수님이 볼 파일</h4>
              <span className="wp-sheet-note">
                먼저 볼 위치를 지정해도 파일 전체가 보여요.
              </span>
            </div>
            <ListRow
              lead={<Asset icon="file" shape="square" size="sm" />}
              title="2장_이론적_배경_v3.pdf"
              meta="먼저 볼 위치 · p.4 · 1.8MB"
              trail={<Badge tone="neutral">전체 공유</Badge>}
            />

            <div className="wp-sheet-foot">
              <p className="wp-sheet-foot-note">
                링크를 만든 뒤 복사해서 교수님께 직접 전달해 주세요.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast.info("이전 작성 단계로 돌아가요.")}
              >
                이전
              </Button>
              <ActionButton
                size="sm"
                icon="link"
                pendingLabel="만드는 중"
                doneLabel="링크를 만들었어요"
                onAction={async () => {
                  await wait(650);
                  toast.success(
                    "검토 링크를 만들었어요. 복사해서 교수님께 직접 전달해 주세요.",
                  );
                }}
              >
                검토 링크 만들기
              </ActionButton>
            </div>
          </div>
        ) : (
          <div className="wp-sheet">
            <div className="wp-sheet-head">
              <div className="wp-sheet-title-group">
                <div className="wp-sheet-title-row">
                  <h3 className="wp-sheet-title">
                    항목 1 · 2장 선행연구 비교 기준
                  </h3>
                  {savedDecision === "confirmed" ? (
                    <Badge tone="positive" variant="outline">
                      수정 내용 확인
                    </Badge>
                  ) : savedDecision === "changes_requested" ? (
                    <Badge tone="cautionary" variant="outline">
                      추가 수정 필요
                    </Badge>
                  ) : (
                    <Badge tone="neutral">검토 전</Badge>
                  )}
                </div>
                <p className="wp-sheet-meta">
                  <Avatar name="김학생" size={24} />
                  <span>김학생 · 11월 26일 요청 · 1차 검토</span>
                </p>
              </div>
            </div>

            <div className="wp-field-stack">
              <span className="wp-field-label">검토 의견 선택</span>
              <TagGroup label="교수님 검토 의견 선택">
                <Chip
                  selected={decision === "confirmed"}
                  onSelectedChange={() => {
                    setDecision("confirmed");
                    setReasonError("");
                  }}
                  icon={<Icon name="check" size={14} />}
                >
                  수정 내용 확인
                </Chip>
                <Chip
                  selected={decision === "changes_requested"}
                  onSelectedChange={() => setDecision("changes_requested")}
                  icon={<Icon name="edit" size={14} />}
                >
                  추가 수정 필요
                </Chip>
              </TagGroup>
            </div>

            {decision === "changes_requested" ? (
              <div className="wp-field-stack">
                <label className="wp-field-label" htmlFor="wp-review-reason">
                  추가 수정이 필요한 이유 (필수)
                </label>
                <Textarea
                  id="wp-review-reason"
                  rows={3}
                  value={reason}
                  aria-invalid={Boolean(reasonError) || undefined}
                  placeholder="예: 2.3 첫 문단에서 ‘참여 맥락’의 정의를 한 문장 더 구체적으로 적어 주세요."
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (reasonError) setReasonError("");
                  }}
                />
                {reasonError ? (
                  <p className="wp-field-error" role="alert">
                    {reasonError}
                  </p>
                ) : null}
              </div>
            ) : (
              <Callout tone="info">
                ‘수정 내용 확인’은 이번 수정 사항을 확인했다는 뜻이에요. 논문
                최종 승인이나 통과와는 별개예요.
              </Callout>
            )}

            <div className="wp-sheet-foot">
              <p className="wp-sheet-foot-note">
                의견을 남기면 학생에게 알림으로 보이고, 수정 후 다시 확인하면
                2차 검토로 이어져요.
              </p>
              <Button size="sm" onClick={submitDecision}>
                결과 남기기
              </Button>
            </div>
          </div>
        )}
      </PatternStage>

      <DocSection title="흐름">
        <FlowSteps
          steps={[
            {
              title: "수정 결과와 교수 계정 선택",
              detail:
                "검토받을 수정 결과와 첨부 파일을 고르고, 지도교수 이메일을 확인해요.",
            },
            {
              title: "공유 범위 확인 후 링크 생성",
              detail:
                "교수님께 보일 설명과 파일 전체 공개 안내를 확인한 뒤 검토 링크를 만들어요.",
            },
            {
              title: "링크 직접 전달",
              detail:
                "링크 생성만으로 자동 발송되지 않아요. 복사한 링크를 메일이나 메신저로 교수님께 전달해요.",
            },
            {
              title: "항목별 검토 의견과 재확인 차수",
              detail:
                "교수님은 ‘수정 내용 확인’ 또는 ‘추가 수정 필요’(이유 필수)를 남기고, 수정 후 다시 확인하면 새 차수가 열려요.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="언제 쓰나 · 쓰지 않나">
        <UsageSplit
          whenToUse={[
            "수정한 원고와 반영 설명을 묶어 교수님께 공식 검토를 요청할 때",
            "보낸 설명·파일·검토 의견을 차수별로 지우지 않고 보존해야 할 때",
            "‘추가 수정 필요’에 이유 댓글을 필수로 남겨 다음 수정 근거를 확보할 때",
          ]}
          whenNotToUse={[
            "학생의 할 일 완료와 교수님 검토 의견을 같은 상태 값으로 합칠 때",
            "‘수정 내용 확인’을 ‘승인’·‘통과’처럼 최종 결정으로 표기할 때",
            "링크를 만들기만 했는데 ‘교수님께 전송 완료’로 안내할 때",
          ]}
        />
      </DocSection>

      <DocSection title="쓰는 부품">
        <RelatedDocs
          items={[
            {
              route: "components/dialog",
              title: "Dialog",
              description: "검토 요청 작성과 공유 전 확인 대화상자",
            },
            {
              route: "components/action-button",
              title: "Action Button",
              description: "링크 생성·복사 결과를 버튼 안에서 표시",
            },
            {
              route: "components/badge",
              title: "Badge",
              description: "수정 내용 확인·추가 수정 필요 outline 배지",
            },
            {
              route: "patterns/review-comments",
              title: "검토 의견",
              description: "PDF 원문에 핀으로 연결하는 댓글",
            },
            {
              route: "patterns/professor-suggestion",
              title: "교수 수정 제안 카드",
              description: "문장 단위 수정 제안과 학생 반영 표시",
            },
            {
              route: "screens/send",
              title: "교수님께 보내기 시안",
              description: "대화상자와 첫 장 요약의 전체 화면 배치",
            },
          ]}
        />
      </DocSection>

      <DocSection title={t("쓰는 화면")}>
        <UsedInList
          items={[
            {
              where: t("검토 요청 작성 · 설명과 첨부 파일 확인"),
              file: "components/reviews/ReviewComposeDialog.tsx",
            },
            {
              where: t("검토 요청 상세 · 항목별 교수 결과와 의견"),
              file: "pages/reviews/ReviewDetailPage.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 3. 파일 올리기 흐름 ───────────────────────── */

type UploadDemoState = "selected" | "uploading" | "registering" | "failed";

export function FileUploadPatternPage() {
  const [stageMode, setStageMode] = useState<"single" | "queue">("single");
  const [uploadState, setUploadState] = useState<UploadDemoState>("uploading");
  const [stageFile, setStageFile] = useState<File | null>(
    () =>
      new File(
        [new Uint8Array(1_840_000)],
        "2장_선행연구_비교표_v3.pdf",
        { type: "application/pdf" },
      ),
  );
  const [retried, setRetried] = useState(false);

  const [narrowFile, setNarrowFile] = useState<File | null>(
    () =>
      new File(
        [],
        `${t("선행연구 비교 기준과 인터뷰 자료 분석 방법을 정리한 최종 원고")}.pdf`,
        { type: "application/pdf" },
      ),
  );

  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("파일 올리기 흐름")}
      description={t(
        "파일을 고르는 자리, 이름을 확인하는 파일 행, 올리기 진행 상태와 실패 재시도를 순서대로 보여 줘요.",
      )}
    >
      <PatternStage
        controls={
          <SegmentedControl
            size="small"
            label="파일 올리기 보기 전환"
            value={stageMode}
            onValueChange={(next) => setStageMode(next as "single" | "queue")}
            options={[
              { value: "single", label: "단일 파일 선택" },
              { value: "queue", label: "업로드 대기열" },
            ]}
          />
        }
        caption={
          stageMode === "single"
            ? "아래 상태 칩을 눌러 선택됨 → 올리는 중(64%) → 자료 등록 중 → 실패 단계의 실제 MaterialUploadField 화면을 확인해 보세요."
            : "여러 PDF를 올릴 때는 화면 하단 비차단 대기열에서 파일별 진행률과 실패 재시도를 따로 관리해요."
        }
      >
        {stageMode === "single" ? (
          <div className="wp-sheet">
            <div className="wp-sheet-sub">
              <h4>상태 미리보기</h4>
              <TagGroup label="파일 업로드 상태 전환">
                {(
                  [
                    ["selected", "선택됨"],
                    ["uploading", "올리는 중 64%"],
                    ["registering", "등록 중"],
                    ["failed", "실패"],
                  ] as const
                ).map(([key, label]) => (
                  <Chip
                    key={key}
                    size="sm"
                    selected={uploadState === key}
                    onSelectedChange={() => {
                      setUploadState(key);
                      if (!stageFile) {
                        setStageFile(
                          new File(
                            [new Uint8Array(1_840_000)],
                            "2장_선행연구_비교표_v3.pdf",
                            { type: "application/pdf" },
                          ),
                        );
                      }
                    }}
                  >
                    {label}
                  </Chip>
                ))}
              </TagGroup>
            </div>
            <MaterialUploadField
              file={stageFile}
              busy={
                uploadState === "uploading" || uploadState === "registering"
              }
              progress={
                uploadState === "uploading"
                  ? 64
                  : uploadState === "registering"
                    ? 100
                    : null
              }
              pending={uploadState === "registering"}
              uploadError={
                uploadState === "failed"
                  ? "파일을 올리지 못했어요. 네트워크 연결을 확인한 뒤 다시 시도해 주세요."
                  : null
              }
              onSelect={(next) => {
                setStageFile(next ?? null);
                setUploadState("selected");
              }}
              onClear={() => {
                setStageFile(null);
                setUploadState("selected");
              }}
              onAbort={() => {
                setUploadState("selected");
                toast.info("파일 올리기를 중단했어요.");
              }}
            />
          </div>
        ) : (
          <div className="wp-tray" role="region" aria-label="자료 올리기 대기열 예시">
            <div className="wp-tray-head">
              <span className="wp-tray-title">
                <Icon name={retried ? "upload" : "warning"} size={16} />
                {retried
                  ? "자료 올리는 중 (2/3)"
                  : "자료 올리기 (1/3) · 1개 실패"}
              </span>
              {!retried ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setRetried(true);
                    toast.success("실패한 파일을 다시 올렸어요.");
                  }}
                >
                  실패 재시도
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setRetried(false)}
                >
                  실패 상태 다시 보기
                </Button>
              )}
            </div>
            <ul className="wp-tray-list">
              <FileUploadRow
                as="li"
                name="2장_선행연구_비교표_v3.pdf"
                size={2_410_000}
                state={{ kind: "progress", label: "파일 업로드 중", percent: 68 }}
                actions={
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toast.info("업로드를 취소했어요.")}
                  >
                    취소
                  </Button>
                }
              />
              <FileUploadRow
                as="li"
                name="제7차_미팅_발표자료.pdf"
                size={4_180_000}
                state={{ kind: "done", label: "저장됨" }}
                actions={
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toast.info("올린 자료를 열어요.")}
                  >
                    열기
                  </Button>
                }
              />
              <FileUploadRow
                as="li"
                name="인터뷰_질문지_초안.pdf"
                size={890_000}
                state={
                  retried
                    ? { kind: "done", label: "저장됨" }
                    : {
                        kind: "failed",
                        error: "네트워크가 끊겨 올리지 못했어요. 다시 시도해 주세요.",
                        retry: {
                          onClick: () => {
                            setRetried(true);
                            toast.success("인터뷰_질문지_초안.pdf를 다시 올렸어요.");
                          },
                        },
                      }
                }
              />
            </ul>
          </div>
        )}
      </PatternStage>

      <DocSection title="흐름">
        <FlowSteps
          steps={[
            {
              title: "파일 고르기와 끌어 놓기",
              detail:
                "버튼 클릭과 드래그 앤 드롭이 같은 형식·용량(PDF · 500MB 이하) 검사를 거쳐요.",
            },
            {
              title: "파일 행에서 이름·크기 확인",
              detail:
                "선택한 파일은 파일 행으로 바로 보이고, 여러 파일은 정보 확인 창에서 유형·폴더·공개 범위를 맞춰요.",
            },
            {
              title: "전송률과 자료 등록 구분",
              detail:
                "실제 전송 진행률(%)과 서버 등록 단계를 나누어 알리고, 전송 중에는 ‘업로드 중단’을 제공해요.",
            },
            {
              title: "실패 항목만 보존해 재시도",
              detail:
                "실패한 파일은 목록에서 지우지 않고 원인 문구와 ‘다시 시도’·‘등록 다시 시도’ 버튼을 유지해요.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="언제 쓰나 · 쓰지 않나">
        <UsageSplit
          whenToUse={[
            "글·자료에 PDF 논문을 추가하거나 검토 요청에 원고 파일을 첨부할 때",
            "여러 파일을 올리는 동안 다른 화면으로 이동해도 진행 상태를 유지해야 할 때",
            "같은 이름·크기의 파일이 있을 때 새 버전(v2) 추가 여부를 물어봐야 할 때",
          ]}
          whenNotToUse={[
            "서버 전송 진행률을 알 수 없는데 임의 퍼센트를 채워 보여 줄 때",
            "업로드가 실패했을 때 선택한 파일을 지워 처음부터 다시 고르게 할 때",
            "파일 전송 실패와 자료 등록 실패를 같은 메시지로 뭉개어 안내할 때",
          ]}
        />
      </DocSection>

      <NarrowState
        label={t("검토 요청에 첨부할 최신 원고 파일 선택")}
        description={t(
          "예시 파일을 바꾸거나 선택을 해제해 보세요. 파일은 이 미리보기에서만 선택돼요.",
        )}
      >
        <MaterialUploadField
          file={narrowFile}
          busy={false}
          progress={null}
          pending={false}
          onSelect={(next) => setNarrowFile(next ?? null)}
          onClear={() => setNarrowFile(null)}
          onAbort={() => {}}
        />
      </NarrowState>

      <DocSection title="쓰는 부품">
        <RelatedDocs
          items={[
            {
              route: "components/file-upload",
              title: "File Upload",
              description: "FileDropzone과 FileUploadRow 기본 부품",
            },
            {
              route: "components/progress-circle",
              title: "Progress Circle",
              description: "확정 진행률을 보여 주는 원형 표시",
            },
            {
              route: "components/dialog",
              title: "Dialog",
              description: "다중 파일 정보 확인과 중복 파일 처리 창",
            },
            {
              route: "components/callout",
              title: "Callout",
              description: "지원하지 않는 형식이나 용량 초과 안내",
            },
          ]}
        />
      </DocSection>

      <DocSection
        title={t("쓰는 화면")}
        description={t(
          "업로드 대기열은 여러 PDF를 올릴 때 파일별 진행 상태와 재시도 버튼을 보여 줘요.",
        )}
      >
        <UsedInList
          items={[
            {
              where: t("글·자료 · PDF 선택과 끌어 놓기"),
              file: "pages/docs/DocsPage.tsx",
            },
            {
              where: t("작업 공간 하단 · 업로드 대기열"),
              file: "components/materials/UploadQueueTray.tsx",
            },
            {
              where: "검토 요청 · 단일 원고 파일 선택과 상태 표시",
              file: "pages/student/MaterialUploadField.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 4. PDF 보기 ───────────────────────── */

const PDF_PAGES = [
  {
    page: 3,
    section: "2.2 기존 연구 기록 방식의 한계",
    lead: "기존 연구 도구는 미팅 메모, 원고 초안, 교수님 피드백을 서로 다른 파일에 보관해 수정 이유를 다시 찾기 어려웠다.",
    highlight:
      "특히 메신저와 PDF 댓글로 흩어진 의견을 다음 미팅 전에 한곳에서 확인하는 과정에 많은 시간이 들었다.",
  },
  {
    page: 4,
    section: "2.3 선행연구 비교 기준",
    lead: "서로 다른 연구가 참여자의 경험을 어떻게 기록했는지 비교하기 위해 방법, 참여 맥락, 자료의 세부 수준을 기준으로 삼았다.",
    highlight:
      "비교 기준은 방법, 참여 맥락, 자료의 세부 수준 세 가지로 정하고 각 연구가 포착한 경험의 범위를 대조했다.",
  },
  {
    page: 5,
    section: "2.4 비교 결과 요약 (표 2-1)",
    lead: "표 2-1은 12편의 선행연구를 세 기준에 따라 분류한 결과다. 발화 단위로 기록한 연구일수록 수정 근거 추적이 뚜렷했다.",
    highlight:
      "자료 수집 시점과 연구 참여 조건을 함께 기록한 4편의 연구에서는 이후 해석 갈등이 크게 줄었다.",
  },
] as const;

const PDF_ZOOMS = [85, 100, 115] as const;

export function PdfViewPage() {
  const [pageIdx, setPageIdx] = useState(1);
  const [viewMode, setViewMode] = useState<"scroll" | "single">("single");
  const [zoomIdx, setZoomIdx] = useState(1);

  const current = PDF_PAGES[pageIdx];
  const zoom = PDF_ZOOMS[zoomIdx];

  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("PDF 보기")}
      description={t(
        "PDF 도구 막대에서 쪽을 이동하고 보기 방식과 확대 배율을 바꿔요. 문장을 고르면 떠 있는 유리 도구 막대가 열려요.",
      )}
    >
      <PatternStage
        caption="이전·다음 버튼, 보기 방식, 확대·축소와 ‘이 페이지 텍스트 보기’ 펼치기를 직접 눌러 보세요. PDF 본문은 불투명 종이 면으로 두고, 문장 선택 막대에만 유리를 써요. 샘플 파일은 /demo/research-sample.pdf에 있어요."
      >
        <div className="wp-pdf-shell">
          <div className="wp-pdf-toolbar" role="toolbar" aria-label="PDF 도구 막대">
            <span className="wp-pdf-file">
              <Icon name="file" size={16} />
              <span>2장_이론적_배경_v3.pdf</span>
            </span>

            <div className="wp-pdf-controls">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="이전 페이지"
                disabled={pageIdx === 0}
                onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
              >
                <Icon name="chevron-left" size={16} />
              </Button>
              <span className="wp-pdf-readout" role="status">
                {current.page} / 12
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="다음 페이지"
                disabled={pageIdx === PDF_PAGES.length - 1}
                onClick={() =>
                  setPageIdx((i) => Math.min(PDF_PAGES.length - 1, i + 1))
                }
              >
                <Icon name="chevron-right" size={16} />
              </Button>

              <span className="wp-pdf-sep" aria-hidden="true" />

              <Button
                variant="ghost"
                size="xs"
                onClick={() =>
                  setViewMode((m) => (m === "scroll" ? "single" : "scroll"))
                }
              >
                {viewMode === "scroll" ? "연속 보기" : "한 쪽씩"}
              </Button>

              <span className="wp-pdf-sep" aria-hidden="true" />

              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="축소"
                disabled={zoomIdx === 0}
                onClick={() => setZoomIdx((z) => Math.max(0, z - 1))}
              >
                <Icon name="minus" size={15} />
              </Button>
              <Hint label="폭에 맞추기">
                <Button
                  variant="ghost"
                  size="xs"
                  aria-label={`배율 ${zoom}%, 누르면 100%로 맞춰요`}
                  onClick={() => setZoomIdx(1)}
                >
                  {zoom}%
                </Button>
              </Hint>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="확대"
                disabled={zoomIdx === PDF_ZOOMS.length - 1}
                onClick={() =>
                  setZoomIdx((z) => Math.min(PDF_ZOOMS.length - 1, z + 1))
                }
              >
                <Icon name="plus" size={15} />
              </Button>

              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="PDF 내려받기"
                asChild
              >
                <a href="/demo/research-sample.pdf" download="research-sample.pdf">
                  <Icon name="download" size={16} />
                </a>
              </Button>
            </div>
          </div>

          <div className="wp-pdf-canvas">
            <article className="wp-pdf-paper" data-zoom={zoom}>
              <div className="wp-pdf-paper-head">
                <span>2장 이론적 배경 · 가상 원고</span>
                <span>p.{current.page}</span>
              </div>
              <h4>{current.section}</h4>
              <p>{current.lead}</p>
              <p>
                <mark className="wp-pdf-highlight">{current.highlight}</mark>
              </p>

              <div className="wp-pdf-selection-wrap">
                <ButtonGroup label="선택한 문단 도구" material="glass">
                  <ButtonGroupItem
                    icon={<Icon name="book" variant="fill" size={14} />}
                    onClick={() =>
                      toast.info("선택한 문단의 번역·해설 사이드 창을 열어요.")
                    }
                  >
                    번역·해설
                  </ButtonGroupItem>
                  <ButtonGroupItem
                    icon={<Icon name="edit" size={14} />}
                    onClick={() =>
                      toast.info("선택한 문장에 고쳐 쓰기 제안 카드를 열어요.")
                    }
                  >
                    고쳐 쓰기 제안
                  </ButtonGroupItem>
                  <ButtonGroupSeparator />
                  <ButtonGroupItem
                    icon={<Icon name="sparkles" variant="fill" size={14} />}
                    onClick={() =>
                      toast.info("선택한 문단을 연구 도우미 질문 근거로 붙여요.")
                    }
                  >
                    도우미 질문
                  </ButtonGroupItem>
                  <ButtonGroupItem
                    icon={<Icon name="copy" size={14} />}
                    onClick={() => toast.success("선택한 문장을 복사했어요.")}
                  >
                    복사
                  </ButtonGroupItem>
                </ButtonGroup>
              </div>
            </article>
          </div>

          <div className="wp-pdf-disclosure">
            <Disclosure summary="이 페이지 텍스트 보기">
              <p className="wp-pdf-text-body">
                {current.page}쪽에서 읽은 글이에요. 표와 단 배치가 원문과 다를 수
                있어요.
                {" — "}
                {current.lead} {current.highlight}
              </p>
            </Disclosure>
          </div>
        </div>
      </PatternStage>

      <DocSection title="흐름">
        <FlowSteps
          steps={[
            {
              title: "쪽 이동과 배율 조절",
              detail:
                "도구 막대의 이전·다음 버튼, 쪽 번호 입력, 축소·100%·확대 버튼으로 읽는 위치와 크기를 맞춰요.",
            },
            {
              title: "연속 보기와 한 쪽씩 전환",
              detail:
                "긴 논문을 훑을 때는 연속 보기를, 검토 의견을 대조할 때는 한 쪽씩 보기를 골라요.",
            },
            {
              title: "문장 선택 시 떠 있는 유리 도구 표시",
              detail:
                "PDF 본문에서 문장을 드래그하면 번역·해설, 고쳐 쓰기 제안, 도우미 질문, 복사 막대가 바로 떠요.",
            },
            {
              title: "텍스트 펼치기와 스캔 PDF 안내",
              detail:
                "아래 펼치기에서 추출된 텍스트를 확인하고, 글자를 고를 수 없는 스캔 PDF는 Callout으로 안내해요.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="언제 쓰나 · 쓰지 않나">
        <UsageSplit
          whenToUse={[
            "글·자료에 올린 논문·보고서 PDF를 앱 안에서 바로 읽고 검색할 때",
            "검토 요청에서 교수님과 같은 쪽 번호를 보며 핀 댓글·수정 제안을 주고받을 때",
            "PDF 본문 문장을 골라 번역·해설이나 연구 도우미 질문으로 이어 갈 때",
          ]}
          whenNotToUse={[
            "PDF 본문 페이지나 배경 캔버스에 유리 재질을 입힐 때(원문은 항상 불투명)",
            "모바일 좁은 폭에서 도구 막대 버튼이 가로로 넘치거나 쪽 번호가 잘리게 둘 때",
            "텍스트 레이어가 없는 스캔 PDF에서 선택 도구를 억지로 동작시키려 할 때",
          ]}
        />
      </DocSection>

      <NarrowState
        label={t("첨부한 연구 보고서에서 검토 의견이 달린 쪽으로 이동")}
        description={t(
          "좁은 폭에서도 쪽 번호와 쪽 이동 버튼을 함께 읽을 수 있는지 확인해요.",
        )}
      >
        <div className="wp-pdf-controls">
          <Button variant="ghost" size="icon-sm" aria-label="이전 페이지">
            <Icon name="chevron-left" size={16} />
          </Button>
          <span className="wp-pdf-readout">4 / 12</span>
          <Button variant="ghost" size="icon-sm" aria-label="다음 페이지">
            <Icon name="chevron-right" size={16} />
          </Button>
          <Button variant="ghost" size="xs">
            한 쪽씩
          </Button>
          <Button variant="ghost" size="xs">
            100%
          </Button>
        </div>
      </NarrowState>

      <DocSection title="쓰는 부품">
        <RelatedDocs
          items={[
            {
              route: "components/button-group",
              title: "Button Group",
              description: "선택한 문단 위에 떠 있는 유리 도구 막대",
            },
            {
              route: "components/button",
              title: "Button",
              description: "쪽 이동·확대·내려받기 아이콘 버튼",
            },
            {
              route: "components/disclosure",
              title: "Disclosure",
              description: "이 페이지 텍스트 보기 접힘·펼침 영역",
            },
            {
              route: "components/callout",
              title: "Callout",
              description: "스캔 PDF 글자 선택 불가 안내 배너",
            },
            {
              route: "patterns/review-comments",
              title: "검토 의견",
              description: "쪽 번호 링크와 위치 핀으로 PDF에 연결",
            },
          ]}
        />
      </DocSection>

      <DocSection title={t("쓰는 화면")}>
        <UsedInList
          items={[
            {
              where: t("글·자료 · 등록한 PDF 열기"),
              file: "pages/student/MaterialsPage.tsx",
            },
            {
              where: t("검토 요청 · 작성 중 미리보기와 보낸 파일 보기"),
              file: "components/PdfViewer.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 5. 검토 의견 ───────────────────────── */

interface SampleReply {
  id: string;
  author: string;
  time: string;
  body: string;
}

export function ReviewCommentsPage() {
  const [activePin, setActivePin] = useState<1 | 2>(1);
  const [resolved1, setResolved1] = useState(false);
  const [resolved2, setResolved2] = useState(true);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replies, setReplies] = useState<SampleReply[]>([
    {
      id: "r1",
      author: "김학생",
      time: "15:02",
      body: "2.3 첫 문단에 세 기준을 고른 이유를 한 문장으로 덧붙였어요.",
    },
  ]);

  const activePage = activePin === 1 ? 4 : 6;

  function addReply() {
    const body = replyText.trim();
    if (!body) return;
    setReplies((prev) => [
      ...prev,
      { id: `r-${Date.now()}`, author: "김학생", time: "방금", body },
    ]);
    setReplyText("");
    setReplyOpen(false);
    toast.success("예시 답글을 남겼어요.");
  }

  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("검토 의견")}
      description={t(
        "검토 요청에서 PDF 원문에 위치 핀으로 의견을 연결해요. 의견의 쪽 번호를 누르면 해당 쪽으로 이동해요.",
      )}
    >
      <PatternStage
        caption="왼쪽 PDF 원문의 핀이나 오른쪽 댓글의 쪽 번호(p.4 · p.6)를 눌러 연결 동작을 확인하고, ‘해결로 표시’와 ‘답글’을 직접 눌러 보세요."
      >
        <div className="wp-comments-grid">
          <div className="wp-pin-doc">
            <div className="wp-sheet-sub">
              <h4>PDF 원문 위치</h4>
              <Badge tone="active">현재 p.{activePage}</Badge>
            </div>
            <div
              className="wp-pin-passage"
              data-active={activePin === 1 || undefined}
            >
              <div className="wp-pin-passage-head">
                <span className="wp-sheet-meta">
                  <span className="wp-pin-badge" aria-hidden="true">
                    1
                  </span>
                  <strong>2.3 선행연구 비교 기준 · p.4</strong>
                </span>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setActivePin(1)}
                >
                  핀 1 보기
                </Button>
              </div>
              <span>
                비교 기준은 방법, 참여 맥락, 자료의 세부 수준으로 정했다.
              </span>
            </div>

            <div
              className="wp-pin-passage"
              data-active={activePin === 2 || undefined}
            >
              <div className="wp-pin-passage-head">
                <span className="wp-sheet-meta">
                  <span className="wp-pin-badge" aria-hidden="true">
                    2
                  </span>
                  <strong>표 2-1 선행연구 비교표 · p.6</strong>
                </span>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setActivePin(2)}
                >
                  핀 2 보기
                </Button>
              </div>
              <span>12편의 연구별 자료 수집 방법과 출처 연도를 정리했다.</span>
            </div>
          </div>

          <div className="wp-thread-stack">
            <article
              className="wp-thread"
              data-active={activePin === 1 || undefined}
              data-resolved={resolved1 || undefined}
            >
              <div className="wp-thread-head">
                <Avatar name="박교수" size={24} tone="neutral" />
                <strong>박교수님</strong>
                <span>14:18</span>
                <span className="wp-pin-badge" aria-label="PDF 위치 핀 1">
                  1
                </span>
                <Button
                  variant="link"
                  size="xs"
                  onClick={() => {
                    setActivePin(1);
                    toast.info("PDF 4쪽으로 이동했어요.");
                  }}
                >
                  p.4
                </Button>
                {resolved1 ? <Badge tone="neutral">해결됨</Badge> : null}
              </div>

              <p className="wp-thread-body">
                이 문단에서 비교 기준을 세 개로 정한 이유를 한 문장 더 적어
                주세요.
              </p>

              {replies.map((reply) => (
                <div key={reply.id} className="wp-thread-reply">
                  <div className="wp-thread-head">
                    <Avatar name={reply.author} size={24} />
                    <strong>{reply.author}</strong>
                    <span>{reply.time}</span>
                  </div>
                  <p className="wp-thread-body">{reply.body}</p>
                </div>
              ))}

              <div className="wp-thread-actions">
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setReplyOpen((open) => !open)}
                >
                  답글
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setResolved1((r) => !r)}
                >
                  {resolved1 ? "다시 열기" : "해결로 표시"}
                </Button>
              </div>

              {replyOpen ? (
                <div className="wp-reply-form">
                  <Textarea
                    rows={2}
                    aria-label="검토 의견 답글 입력"
                    value={replyText}
                    placeholder="수정한 위치나 확인 사항을 짧게 남겨요."
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                  <div className="wp-thread-actions">
                    <Button size="xs" onClick={addReply}>
                      답글 남기기
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => setReplyOpen(false)}
                    >
                      취소
                    </Button>
                  </div>
                </div>
              ) : null}
            </article>

            <article
              className="wp-thread"
              data-active={activePin === 2 || undefined}
              data-resolved={resolved2 || undefined}
            >
              <div className="wp-thread-head">
                <Avatar name="박교수" size={24} tone="neutral" />
                <strong>박교수님</strong>
                <span>14:25</span>
                <span className="wp-pin-badge" aria-label="PDF 위치 핀 2">
                  2
                </span>
                <Button
                  variant="link"
                  size="xs"
                  onClick={() => {
                    setActivePin(2);
                    toast.info("PDF 6쪽으로 이동했어요.");
                  }}
                >
                  p.6
                </Button>
                {resolved2 ? <Badge tone="neutral">해결됨</Badge> : null}
              </div>
              <p className="wp-thread-body">
                표 2-1 하단에 참고문헌 출처 연도 표기를 본문과 맞춰 주세요.
              </p>
              <div className="wp-thread-actions">
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setResolved2((r) => !r)}
                >
                  {resolved2 ? "다시 열기" : "해결로 표시"}
                </Button>
              </div>
            </article>
          </div>
        </div>
      </PatternStage>

      <DocSection title="흐름">
        <FlowSteps
          steps={[
            {
              title: "PDF 원문에 위치 핀 찍기",
              detail:
                "의견을 남길 자리를 클릭하면 문서 전체에서 겹치지 않는 핀 번호가 자동으로 붙어요.",
            },
            {
              title: "쪽 번호 링크로 원문 이동",
              detail:
                "댓글의 p.4·4쪽 표기를 누르면 가운데 PDF 뷰어가 그 쪽으로 바로 이동해요.",
            },
            {
              title: "답글로 수정 맥락 이어 가기",
              detail:
                "학생과 교수님이 같은 스레드 아래에 답글을 남겨 왜 고쳤는지 함께 보존해요.",
            },
            {
              title: "해결 표시와 교수 결과 분리",
              detail:
                "댓글의 ‘해결됨’은 논의를 정리했다는 표시일 뿐, 교수님의 항목별 검토 의견(‘수정 내용 확인’)와는 별개예요.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="언제 쓰나 · 쓰지 않나">
        <UsageSplit
          whenToUse={[
            "PDF 원문의 특정 문단·표·그림에 질문을 연결해 논의할 때",
            "긴 피드백과 수정 답변을 원문 쪽 번호와 함께 보존해야 할 때",
            "논의가 끝난 댓글만 해결됨으로 접어 남은 의견에 집중할 때",
          ]}
          whenNotToUse={[
            "댓글을 해결됨으로 바꿨다고 교수님 검토 의견이 자동으로 완료되게 할 때",
            "특정 문장의 표현을 직접 고쳐 제안해야 할 때(교수 수정 제안 카드 사용)",
            "삭제한 댓글의 스레드 자리까지 통째로 지워 답글 맥락이 끊기게 둘 때",
          ]}
        />
      </DocSection>

      <NarrowState
        label={t("이 문단에서 비교 기준을 정한 이유를 한 문장 더 적어 주세요.")}
        description={t(
          "긴 의견은 여러 줄로 읽을 수 있게 하고, 위치 핀과 쪽 번호는 의견 본문과 구분해요.",
        )}
      >
        <div className="wp-thread-head">
          <span className="wp-pin-badge" aria-hidden="true">
            1
          </span>
          <Badge tone="active">p.4</Badge>
          <Badge tone="neutral">해결됨</Badge>
        </div>
      </NarrowState>

      <DocSection title="쓰는 부품">
        <RelatedDocs
          items={[
            {
              route: "components/badge",
              title: "Badge",
              description: "해결됨 상태와 쪽 표기 구분",
            },
            {
              route: "components/textarea",
              title: "Textarea",
              description: "의견과 답글 여러 줄 입력칸",
            },
            {
              route: "components/menu",
              title: "Menu",
              description: "댓글 링크 복사·편집·삭제 더보기 메뉴",
            },
            {
              route: "patterns/pdf-view",
              title: "PDF 보기",
              description: "핀과 쪽 번호가 연결되는 원문 뷰어",
            },
            {
              route: "patterns/professor-suggestion",
              title: "교수 수정 제안 카드",
              description: "문장을 직접 고쳐 제안하는 전용 댓글 카드",
            },
          ]}
        />
      </DocSection>

      <DocSection title={t("쓰는 화면")}>
        <UsedInList
          items={[
            {
              where: t("검토 요청 상세 · 원문 댓글, 답글, 해결 표시"),
              file: "pages/reviews/ReviewDetailPage.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 6. 교수 수정 제안 카드 ───────────────────────── */

export function ProfessorSuggestionPage() {
  const original = t("연구마다 참여자의 경험을 기록한 방식을 비교했다.");
  const suggestionText = t(
    "연구마다 참여자의 경험을 기록한 방법과 맥락을 비교했다.",
  );
  const reason = t("무엇을 기준으로 비교했는지 독자가 바로 알 수 있어요.");

  const [viewer, setViewer] = useState<"student" | "professor">("student");
  const [status, setStatus] = useState<SuggestionStatus>("open");
  const [statusReason, setStatusReason] = useState<string | undefined>(
    undefined,
  );

  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("교수 수정 제안 카드")}
      description={t(
        "검토 의견 안에서 원문과 수정 제안을 단어 단위로 비교하고, 학생 처리 상태와 교수 표시를 구분해요.",
      )}
    >
      <PatternStage
        controls={
          <div className="wp-chip-row">
            <SegmentedControl
              size="small"
              label="수정 제안 카드 화면 전환"
              value={viewer}
              onValueChange={(next) =>
                setViewer(next as "student" | "professor")
              }
              options={[
                { value: "student", label: "학생 화면" },
                { value: "professor", label: "교수 화면" },
              ]}
            />
            {status !== "open" ? (
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  setStatus("open");
                  setStatusReason(undefined);
                }}
              >
                상태 초기화
              </Button>
            ) : null}
          </div>
        }
        caption="실제 SuggestionCard 부품이에요. 학생 화면에서 ‘반영했어요’·‘반영하지 않기’·‘원고에서 바꾸기’를 누른 뒤, 교수 화면으로 전환해 표시 차이를 확인해 보세요."
      >
        <div className="wp-suggestion-wrap">
          <SuggestionCard
            suggestion={{
              quote: original,
              replacement: suggestionText,
              reason,
            }}
            page={12}
            status={status}
            statusReason={statusReason}
            studentName="김학생"
            viewer={viewer}
            busy={false}
            canReplace
            onCopy={() => toast.success("제안 문장을 복사했어요.")}
            onReplace={() => {
              setStatus("applied");
              setStatusReason(undefined);
              toast.success("원고의 일치 문장을 제안 문장으로 바꿨어요.");
            }}
            onApply={() => {
              setStatus("applied");
              setStatusReason(undefined);
              toast.success("반영했다고 표시했어요.");
            }}
            onDecline={(declineReason) => {
              setStatus("declined");
              setStatusReason(declineReason.trim() || undefined);
              toast.info("반영하지 않기로 표시했어요.");
            }}
          />
        </div>
      </PatternStage>

      <DocSection title="흐름">
        <FlowSteps
          steps={[
            {
              title: "PDF 문장 선택과 수정 제안 작성",
              detail:
                "교수님이 PDF에서 고칠 문장을 고르면 원문이 인용되고, 고친 문장과 선택 이유를 적어 남겨요.",
            },
            {
              title: "단어 단위 비교(WordDiff) 표시",
              detail:
                "삭제된 낱말과 추가된 낱말을 카드 안에서 바로 비교해 무엇이 바뀌었는지 한눈에 읽어요.",
            },
            {
              title: "학생의 반영 방식 선택",
              detail:
                "학생은 제안 복사, 원고에서 바꾸기, 반영했어요, 반영하지 않기(이유 선택 입력) 중 하나를 골라요.",
            },
            {
              title: "교수 화면의 출처 구분 표시",
              detail:
                "교수 화면에는 학생이 처리한 상태임을 드러내어, 교수 자신의 검토 응답과 섞이지 않게 유지해요.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="언제 쓰나 · 쓰지 않나">
        <UsageSplit
          whenToUse={[
            "교수님이 원고의 특정 문장이나 용어를 직접 고쳐 제안할 때",
            "학생이 수정 제안을 원고에 옮긴 뒤 반영 여부를 기록해야 할 때",
            "원고에 같은 문장이 정확히 하나일 때 안전하게 1:1 치환을 제공할 때",
          ]}
          whenNotToUse={[
            "원고에 같은 문장이 없거나 두 곳 이상 겹치는데 자동으로 문장을 바꿀 때",
            "학생이 ‘반영했어요’를 눌렀다고 교수님의 ‘수정 내용 확인’으로 처리할 때",
            "문장 수정이 아니라 장 구성·방법론 같은 넓은 논의가 필요할 때(검토 의견 사용)",
          ]}
        />
      </DocSection>

      <DocSection title={t("학생 버튼과 처리 상태")}>
        <SpecTable
          head={[t("버튼"), t("동작")]}
          rows={[
            [t("제안 복사"), t("제안 문장을 클립보드에 복사해요.")],
            [t("반영했어요"), t("학생이 반영했다고 표시해요.")],
            [t("반영하지 않기"), t("학생이 반영하지 않기로 했다고 표시해요.")],
            [
              t("원고에서 바꾸기"),
              t(
                "원고에 원문과 정확히 일치하는 문장이 하나일 때만 버튼을 제공해요. 누르면 그 문장을 제안 문장으로 바꿔요.",
              ),
            ],
          ]}
        />
        <SpecTable
          head={[t("화면"), t("표시")]}
          rows={[
            [
              t("학생"),
              <div className="dsx-inline-row">
                <Badge tone="positive">{t("반영함")}</Badge>
                <Badge tone="neutral">{t("반영 안 함")}</Badge>
              </div>,
            ],
            [
              t("교수"),
              <Badge tone="positive">{t("반영함(학생 표시)")}</Badge>,
            ],
          ]}
        />
      </DocSection>

      <DocSection title="쓰는 부품">
        <RelatedDocs
          items={[
            {
              route: "components/button",
              title: "Button",
              description: "제안 복사·원고에서 바꾸기·반영했어요 행동 위계",
            },
            {
              route: "components/badge",
              title: "Badge",
              description: "학생 반영 상태와 교수 화면 표시 구분",
            },
            {
              route: "components/textarea",
              title: "Textarea",
              description: "고친 문장 입력칸",
            },
            {
              route: "patterns/review-comments",
              title: "검토 의견",
              description: "수정 제안 카드가 담기는 원문 댓글 스레드",
            },
            {
              route: "patterns/version",
              title: "원고 버전",
              description: "같은 WordDiff 단어 비교 부품",
            },
          ]}
        />
      </DocSection>

      <DocSection title={t("쓰는 화면")}>
        <UsedInList
          items={[
            {
              where: "검토 요청 상세 · 교수 수정 제안 작성과 카드",
              file: "pages/reviews/SuggestionCard.tsx",
            },
            {
              where: "검토 요청 상세 · 원문 댓글 스레드 연결",
              file: "pages/reviews/ReviewDetailPage.tsx",
            },
            {
              where: "원고 편집 · 단어 단위 비교",
              file: "pages/writing/WordDiff.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 7. 원고 버전 ───────────────────────── */

const SAMPLE_VERSIONS: (DocumentVersion & {
  snapshotVisibility: "private" | "shared";
})[] = [
  {
    id: "v1",
    researchId: "demo-research",
    documentId: "demo-doc",
    title: "2장 이론적 배경 (초안)",
    number: 1,
    createdAt: "2026-11-20T14:00:00+09:00",
    updatedAt: "2026-11-20T14:00:00+09:00",
    visibility: "private",
    snapshotVisibility: "private",
    content: { version: 1 },
    text: "2.3 선행연구 비교 기준\n연구마다 참여자의 경험을 기록한 방식을 비교했다. 기존 연구는 인터뷰와 관찰 자료를 중심으로 경험을 설명했다.",
  },
  {
    id: "v2",
    researchId: "demo-research",
    documentId: "demo-doc",
    title: "2장 이론적 배경",
    number: 2,
    createdAt: "2026-11-24T16:30:00+09:00",
    updatedAt: "2026-11-24T16:30:00+09:00",
    visibility: "shared",
    snapshotVisibility: "shared",
    content: { version: 2 },
    text: "2.3 선행연구 비교 기준\n연구마다 참여자의 경험을 기록한 방법과 맥락을 비교했다. 기존 연구는 인터뷰와 관찰 자료를 중심으로 경험을 설명했다.",
  },
];

const CURRENT_DRAFT_TITLE = "2장 이론적 배경";
const CURRENT_DRAFT_TEXT =
  "2.3 선행연구 비교 기준\n비교 기준은 방법, 참여 맥락, 자료의 세부 수준 셋으로 정했다. 연구마다 참여자의 경험을 기록한 방법과 맥락을 비교해 포착한 경험과 놓친 경험을 함께 살펴보았다.";

export function VersionPatternPage() {
  const [selectedId, setSelectedId] = useState<string>("v2");
  const [compareMode, setCompareMode] = useState<CompareMode>("words");
  const selectedVersion =
    SAMPLE_VERSIONS.find((v) => v.id === selectedId) ?? SAMPLE_VERSIONS[1];

  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("원고 버전")}
      description={t(
        "지금 원고를 버전으로 남기고 이전 버전과 비교해요. 이전 내용을 복원해도 지금 내용은 지우지 않고 새 버전으로 남아요.",
      )}
    >
      <PatternStage
        controls={
          <TagGroup label="비교할 이전 버전 선택">
            {SAMPLE_VERSIONS.map((ver) => (
              <Chip
                key={ver.id}
                size="sm"
                selected={selectedId === ver.id}
                onSelectedChange={() => setSelectedId(ver.id)}
              >
                v{ver.number} · {ver.number === 1 ? "11월 20일" : "11월 24일"}
              </Chip>
            ))}
          </TagGroup>
        }
        caption="실제 CompareView 부품이에요. v1·v2를 바꿔 보거나 ‘단어 비교’와 ‘슬라이더’를 전환해 보세요. 슬라이더 손잡이는 좌우 방향키로도 5%씩 옮길 수 있어요."
      >
        <div className="wp-sheet">
          <CompareView
            version={selectedVersion}
            current={CURRENT_DRAFT_TEXT}
            currentTitle={CURRENT_DRAFT_TITLE}
            currentContent={{ version: "current" }}
            currentVisibility="shared"
            mode={compareMode}
            onMode={setCompareMode}
            busy={false}
            onRestore={() =>
              toast.success(
                `지금 내용을 보존하고 v${selectedVersion.number} 내용을 새 버전(v3)으로 복원했어요.`,
              )
            }
            onClose={() =>
              toast.info("비교 보기를 닫고 원고 편집 화면으로 돌아가요.")
            }
          />
        </div>
      </PatternStage>

      <DocSection title="흐름">
        <FlowSteps
          steps={[
            {
              title: "자동 저장과 버전 남기기 구분",
              detail:
                "글을 쓰는 동안 자동 저장(‘저장됨’)이 일어나고, 비교 시점을 고정할 때만 ‘버전 남기기’를 눌러요.",
            },
            {
              title: "버전 목록에서 비교 대상 고르기",
              detail:
                "이전 버전을 고르면 본문 자리가 비교 보기로 바뀌고 제목·본문·공개 범위 차이를 먼저 요약해 줘요.",
            },
            {
              title: "단어 비교와 슬라이더 전환",
              detail:
                "바뀐 낱말을 바로 읽는 ‘단어 비교’와 두 판을 겹쳐 밀어 보는 ‘슬라이더’를 오가요.",
            },
            {
              title: "지금 내용을 지우지 않는 복원",
              detail:
                "‘이 버전 복원’은 현재 원고를 덮어쓰지 않고 선택한 시점의 내용을 새 버전으로 쌓아 되돌릴 수 있어요.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="언제 쓰나 · 쓰지 않나">
        <UsageSplit
          whenToUse={[
            "교수님께 검토 요청을 보내기 전·후 원고 시점을 명확히 남길 때",
            "이전 초안과 지금 원고에서 무엇이 바뀌었는지 단어·문단 단위로 확인할 때",
            "이전 내용으로 되돌리되 현재 작성본도 잃지 않아야 할 때",
          ]}
          whenNotToUse={[
            "키 입력이나 자동 저장마다 버전을 자동으로 쌓아 목록을 어지럽힐 때",
            "복원을 실행하면서 현재 원고를 백업 없이 영구 덮어쓰기할 때",
            "자동 저장(‘저장됨’)을 ‘버전 생성됨’과 같은 뜻으로 표기할 때",
          ]}
        />
      </DocSection>

      <DocSection title="쓰는 부품">
        <RelatedDocs
          items={[
            {
              route: "components/segmented",
              title: "Segmented Control",
              description: "단어 비교 · 슬라이더 보기 전환",
            },
            {
              route: "components/button",
              title: "Button",
              description: "이 버전 복원과 비교 닫기 버튼",
            },
            {
              route: "components/external-libraries",
              title: "외부 라이브러리",
              description: "react-compare-slider 기반 버전 비교 슬라이더",
            },
            {
              route: "patterns/professor-suggestion",
              title: "교수 수정 제안 카드",
              description: "같은 WordDiff 단어 비교 표시",
            },
          ]}
        />
      </DocSection>

      <DocSection title={t("쓰는 화면")}>
        <UsedInList
          items={[
            {
              where: t("글·자료 → 원고 편집 · 버전 남기기와 버전 목록"),
              file: "pages/WritingPage.tsx",
            },
            {
              where: t("원고 편집 · 저장한 버전과 현재 원고 비교"),
              file: "pages/docs/CompareView.tsx",
            },
            {
              where: "원고 편집 · 슬라이더 비교 판과 키보드 이동",
              file: "components/VersionCompareSlider.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 8. 연구 도우미 입력창 ───────────────────────── */

const ASSISTANT_MODELS: ModelOption[] = [
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    description: "원고 점검과 피드백 정리에 알맞아요.",
    efforts: [
      { id: "low", label: "간단히", hint: "핵심만 빠르게 답해요." },
      { id: "medium", label: "보통", hint: "근거를 정리해 균형 있게 답해요." },
      { id: "high", label: "자세히", hint: "긴 원고와 비교 근거를 깊게 살피고 답해요." },
    ],
    defaultEffort: "medium",
  },
];

const ASSISTANT_COMMANDS: PromptCommand[] = [
  {
    id: "organize_meeting",
    label: "미팅 정리",
    description: "최근 미팅 메모에서 피드백·결정·질문을 정리해요",
    icon: <Icon name="calendar" size={15} />,
  },
  {
    id: "review_writing",
    label: "원고 점검",
    description: "최근 원고의 흐름·근거·문장을 살펴봐요",
    icon: <Icon name="edit" size={15} />,
  },
  {
    id: "check_feedback",
    label: "피드백 반영 확인",
    description: "남은 교수님 의견이 원고에 반영됐는지 확인해요",
    icon: <Icon name="check" size={15} />,
  },
  {
    id: "search_papers",
    label: "논문 찾기",
    description: "자료 창의 논문 검색 화면을 바로 열어요",
    icon: <Icon name="search" size={15} />,
    shortcut: true,
  },
];

const STARTER_PROMPTS = [
  "다음 미팅 전에 끝낼 일을 정리해 줘",
  "2장 비교 기준이 교수님 의견에 맞는지 확인해 줘",
  "/미팅 정리",
];

export function AssistantInputPage() {
  const hint = t(
    "여기서는 질문을 입력해 볼 수 있어요. 연구 도우미에게 전송되지는 않아요.",
  );
  const [draft, setDraft] = useState("");
  const [modelSelection, setModelSelection] = useState({
    model: "gemini-4-neon",
    effort: "medium",
  });
  const [attached, setAttached] = useState(true);

  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("연구 도우미 입력창")}
      description={t(
        "이 연구의 기록을 바탕으로 질문할 때 쓰는 입력창이에요. / 명령, 파일 첨부, 모델과 답변 깊이를 한곳에서 조절해요.",
      )}
    >
      <PatternStage
        caption="입력칸에 ‘/’를 입력하거나 아래 예시 질문 칩을 눌러 보세요. 실제 연구 도우미나 외부 AI로 전송되지 않아요."
      >
        <div className="wp-assistant-shell">
          <div className="wp-assistant-context">
            <Badge tone="active" icon={<Icon name="sparkles" size={12} />}>
              이 연구 기록 전체 참고
            </Badge>
            <span>미팅 7건 · 피드백 12건 · 원고 2장</span>
            {!attached ? (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setAttached(true)}
              >
                예시 PDF 다시 붙이기
              </Button>
            ) : null}
          </div>

          <AIPrompt
            className="max-w-none py-0"
            headerText=""
            value={draft}
            onValueChange={setDraft}
            models={[]}
            commands={ASSISTANT_COMMANDS}
            tray={
              attached ? (
                <MessageFileChips
                  files={[
                    {
                      kind: "attachments",
                      id: "sample-pdf",
                      title: "2장_이론적_배경_v3.pdf",
                      page: 4,
                    },
                  ]}
                  attachments={[{ id: "sample-pdf", size: 1_840_000 }]}
                />
              ) : undefined
            }
            modelControls={
              <AIModelSelector
                models={ASSISTANT_MODELS}
                value={modelSelection}
                onChange={setModelSelection}
                placement="bottom"
              />
            }
            placeholder="지난 미팅과 교수님 의견에서 원고의 비교 기준을 고칠 부분을 찾아 주세요. (/ 로 명령 열기)"
            onAttach={() => {
              setAttached(true);
              toast.info("예시 파일이 입력창 위에 붙었어요.");
            }}
            onSubmit={(value, _model, options) => {
              if (options.command?.shortcut) {
                toast.info(`‘/${options.command.label}’ 바로가기 화면을 열어요.`);
                return;
              }
              toast.info(
                value.trim()
                  ? "예시 입력창이에요. 실제 AI 호출은 일어나지 않아요."
                  : hint,
              );
            }}
          />

          <TagGroup label="예시 질문 빠르게 채우기">
            {STARTER_PROMPTS.map((prompt) => (
              <Chip
                key={prompt}
                size="sm"
                selected={draft === prompt}
                onSelectedChange={() => setDraft(prompt)}
              >
                {prompt}
              </Chip>
            ))}
          </TagGroup>

          <p className="wp-sheet-note">
            도우미가 제안한 항목은 내가 직접 선택하기 전까지 할 일이나 원고에
            반영되지 않아요.
          </p>
        </div>
      </PatternStage>

      <DocSection title="흐름">
        <FlowSteps
          steps={[
            {
              title: "자유 질문 또는 / 명령 열기",
              detail:
                "이 연구에서 내가 볼 수 있는 기록을 자동으로 모두 읽으므로, 따로 기록을 고르지 않고 바로 질문하거나 ‘/’ 명령을 열어요.",
            },
            {
              title: "추가 파일 첨부와 답변 깊이 조절",
              detail:
                "필요한 PDF를 더 붙이고, 모델 선택기에서 답변 깊이(간단히·보통·자세히)를 조절해요.",
            },
            {
              title: "전송·중지와 대기 줄 관리",
              detail:
                "답변이 진행되는 동안 중지하거나 다음 질문을 대기 줄에 올려 순서를 바꿀 수 있어요.",
            },
            {
              title: "근거 확인 후 직접 선택",
              detail:
                "답변에 달린 원문 근거를 확인하고, 필요한 제안만 사용자가 직접 선택해 할 일이나 원고에 반영해요.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="언제 쓰나 · 쓰지 않나">
        <UsageSplit
          whenToUse={[
            "미팅·피드백·원고 기록 전체를 바탕으로 질문하거나 수정 방법을 찾을 때",
            "‘/논문 찾기’·‘/인용 점검’처럼 AI 호출 없이 관련 화면을 바로 열 때",
            "답변 근거와 AI 제안을 원문 기록과 구분해 검토해야 할 때",
          ]}
          whenNotToUse={[
            "질문 전에 읽을 기록을 하나씩 고르는 별도 선택 화면을 만들 때",
            "AI가 연결되지 않았거나 실패했을 때 가짜 진행률·모델·답변을 만들 때",
            "선택하지 않은 AI 제안이나 비공개 개인 대화를 다른 사람과 공유할 때",
          ]}
        />
      </DocSection>

      <NarrowState
        label={t(
          "지난 미팅과 교수님 의견에서 원고의 비교 기준을 고칠 부분을 찾아 주세요.",
        )}
        description={hint}
      >
        <AIPrompt
          className="max-w-none py-0"
          headerText=""
          models={[]}
          modelControls={<></>}
          attachControl={<></>}
          commands={[]}
          placeholder={t(
            "지난 미팅과 교수님 의견에서 원고의 비교 기준을 고칠 부분을 찾아 주세요.",
          )}
          onAttach={() => {}}
          onSubmit={() => toast.info(hint)}
        />
      </NarrowState>

      <DocSection title="쓰는 부품">
        <RelatedDocs
          items={[
            {
              route: "components/ai-prompt",
              title: "AI Prompt",
              description: "질문 입력·슬래시 명령·전송 컨트롤 원본",
            },
            {
              route: "components/ai-model-selector",
              title: "AI Model Selector",
              description: "모델과 답변 깊이 유리 선택기",
            },
            {
              route: "components/ai-attachment",
              title: "AI Attachment",
              description: "첨부 파일 이름과 쪽 수 칩 표시",
            },
            {
              route: "components/ai-message-queue",
              title: "AI Message Queue",
              description: "답변 중 다음 질문 대기 줄",
            },
            {
              route: "components/ai-citations",
              title: "AI Citations",
              description: "답변 문장의 원문 근거 번호와 출처",
            },
          ]}
        />
      </DocSection>

      <DocSection title={t("쓰는 화면")}>
        <UsedInList
          items={[
            {
              where: t("작업 공간 · 연구 도우미 사이드 창의 질문 입력"),
              file: "pages/ResearchAssistant.tsx",
            },
            {
              where: "연구 도우미 · 슬래시 명령·대기 줄·첨부 카드",
              file: "components/ai/ComposerCommands.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
