import {
  createContext,
  useContext,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented";
import { Textarea } from "@/components/ui/textarea";
import { t } from "@/lib/i18n";
import { ComparePreview } from "./MarketingEffects";
import "./intro-demo.css";
import {
  DEMO_FEEDBACK,
  DEMO_FILE,
  DEMO_HIDDEN,
  DEMO_ITEMS,
  DEMO_METHODS,
  DEMO_SOURCE,
  DEMO_TRANSCRIPT,
  demoMethod,
  type DemoMethodId,
} from "./demo-case";

/**
 * 소개 화면 체험(설계안 5-A). 방문자가 고른 피드백·수정 방법·할 일·교수 응답을
 * 탭과 섹션 사이에 함께 씁니다. 서버·AI 호출·저장 없이 이 화면 안에서만 바뀝니다.
 */
export type DemoScene = 0 | 1 | 2 | 3;
export type DemoResponse = "ok" | "more" | null;

interface DemoState {
  /** 기능 상세처럼 한 단계만 보여 줄 때: 다른 단계로 옮기는 버튼을 감춥니다. */
  standalone: boolean;
  scene: DemoScene;
  setScene(scene: DemoScene): void;
  picked: boolean;
  pick(): void;
  method: DemoMethodId;
  setMethod(method: DemoMethodId): void;
  /** 할 일을 만든 방법(방법을 바꾸면 새로 만들 수 있어요) */
  taskFor: DemoMethodId | null;
  makeTask(): void;
  view: "student" | "professor";
  setView(view: "student" | "professor"): void;
  response: DemoResponse;
  setResponse(response: DemoResponse): void;
  reason: string;
  setReason(reason: string): void;
}

const DemoContext = createContext<DemoState | null>(null);

export function IntroDemoProvider({
  children,
  initialScene = 0,
  standalone = false,
}: {
  children: ReactNode;
  initialScene?: DemoScene;
  standalone?: boolean;
}) {
  const [scene, setScene] = useState<DemoScene>(initialScene);
  const [picked, setPicked] = useState(false);
  const [method, setMethod] = useState<DemoMethodId>("table");
  const [taskFor, setTaskFor] = useState<DemoMethodId | null>(null);
  const [view, setView] = useState<"student" | "professor">("student");
  const [response, setResponse] = useState<DemoResponse>(null);
  const [reason, setReason] = useState("");
  const value = useMemo<DemoState>(
    () => ({
      standalone,
      scene,
      setScene,
      picked,
      pick: () => setPicked(true),
      method,
      setMethod,
      taskFor,
      makeTask: () => {
        setPicked(true);
        setTaskFor(method);
      },
      view,
      setView,
      response,
      setResponse,
      reason,
      setReason,
    }),
    [standalone, scene, picked, method, taskFor, view, response, reason],
  );
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useIntroDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("IntroDemoProvider is required");
  return value;
}

export const DEMO_STEPS = [
  { label: t("미팅 기록"), icon: "mic" },
  { label: t("수정 방법"), icon: "sparkles" },
  { label: t("원고 작성"), icon: "edit" },
  { label: t("교수 검토"), icon: "check-circle" },
] as const;

function openDemoScene(demo: DemoState, scene: DemoScene) {
  demo.setScene(scene);
  document.getElementById(`lp-demo-tab-${scene}`)?.focus();
}

/** 출처 표시: 학생 화면에서만 원래 발화로 돌아갈 수 있어요. */
function SourceChip({ onOpen }: { onOpen?: () => void }) {
  if (!onOpen)
    return (
      <span className="lp-source">
        <Icon name="mic" size={13} />
        {DEMO_SOURCE}
      </span>
    );
  return (
    <button type="button" className="lp-source" onClick={onOpen}>
      <Icon name="mic" size={13} />
      {DEMO_SOURCE}
      <Icon name="arrow-up-right" size={12} />
    </button>
  );
}

function MeetingScene() {
  const demo = useIntroDemo();
  const task = demo.taskFor ? demoMethod(demo.taskFor).task : null;
  return (
    <div className="lp-scene lp-scene-meeting" data-picked={demo.picked || undefined}>
      <div className="lp-scene-col">
        <p className="lp-scene-eyebrow">
          {t("피드백을 눌러 보세요")}
        </p>
        <ul className="lp-picked-list">
          {DEMO_ITEMS.filter((item) => demo.standalone || item.kind === "feedback").map((item) =>
            item.kind === "feedback" ? (
              <li key={item.kind}>
                <button
                  type="button"
                  className="lp-pick"
                  aria-pressed={demo.picked}
                  onClick={demo.pick}
                >
                  <span className="lp-pick-kind">
                    <Icon name={item.icon} size={14} />
                    {item.label} · {item.time}
                  </span>
                  <span className="lp-pick-text">{item.text}<Icon name="arrow-right" size={16} /></span>
                  {task && (
                    <span className="lp-pick-link">
                      <Icon name="tasks" size={13} />
                      {t("연결된 할 일")} · {task}
                    </span>
                  )}
                </button>
              </li>
            ) : (
              <li key={item.kind} className="lp-pick lp-pick-static">
                <span className="lp-pick-kind">
                  <Icon name={item.icon} size={14} />
                  {item.label} · {item.time}
                </span>
                <span className="lp-pick-text">{item.text}</span>
              </li>
            ),
          )}
        </ul>
        {demo.picked && !demo.standalone && (
          <Button size="sm" variant="outline" onClick={() => openDemoScene(demo, 1)}>
            {t("이 피드백의 수정 방법 보기")}
            <Icon name="arrow-right" size={14} />
          </Button>
        )}
      </div>
      <div className="lp-scene-col">
        <p className="lp-scene-eyebrow">{t("12월 2일 미팅 · 받아쓴 글")}</p>
        <ol className="lp-transcript">
          {DEMO_TRANSCRIPT.map((line) => (
            <li
              key={line.time}
              data-source={line.source || undefined}
              data-active={(line.source && demo.picked) || undefined}
            >
              <span className="lp-transcript-time">{line.time}</span>
              <span>
                <strong>{line.speaker}</strong>
                {line.text}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function MethodScene() {
  const demo = useIntroDemo();
  const reduced = useReducedMotion();
  const name = useId();
  const method = demoMethod(demo.method);
  const made = demo.taskFor === demo.method;
  return (
    <div className="lp-scene lp-scene-method">
      <div className="lp-scene-col">
        <p className="lp-scene-eyebrow">{t("고른 피드백")}</p>
        <div className="lp-feedback-chip">
          <span>{DEMO_FEEDBACK}</span>
          <SourceChip onOpen={demo.standalone ? undefined : () => openDemoScene(demo, 0)} />
        </div>
        <p className="lp-scene-eyebrow" id={name}>
          {t("연구 도우미가 제안한 방법 두 가지")}
        </p>
        <div className="lp-method-list" role="radiogroup" aria-labelledby={name}>
          {DEMO_METHODS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={demo.method === item.id}
              className="lp-method-option"
              onClick={() => demo.setMethod(item.id)}
            >
              <span>{t("방법 {n}", { n: index + 1 })}</span>
              <strong>{item.name}</strong>
            </button>
          ))}
        </div>
        <p className="lp-demo-flag">{t("준비된 예시예요. 실제 AI 결과가 아니에요.")}</p>
      </div>
      <div className="lp-scene-col">
        {/* 나가는 애니메이션 없이 들어오기만: 바뀌는 중에 옛 방법의 버튼이 눌리지 않게 합니다. */}
        <motion.div
            key={method.id}
            className="lp-method-detail"
            initial={{ opacity: 0, y: reduced ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.22 }}
          >
            <dl>
              <div>
                <dt>{t("방법")}</dt>
                <dd>{method.summary}</dd>
              </div>
              <div>
                <dt>{t("확인할 가정")}</dt>
                <dd>{method.assumption}</dd>
              </div>
              <div>
                <dt>{t("할 일 초안")}</dt>
                <dd>
                  <ul>
                    {method.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            </dl>
            {made ? (
              <div className="lp-task-card" role="status">
                <span className="lp-task-check" aria-hidden="true" />
                <span>
                  <strong>{method.task}</strong>
                  <small>
                    {t("피드백")} · {DEMO_SOURCE}
                  </small>
                </span>
                <span className="lp-task-state">{t("할 일")}</span>
              </div>
            ) : (
              <Button size="sm" onClick={demo.makeTask}>
                <Icon name="plus" size={14} />
                {t("이 방법으로 할 일 만들기")}
              </Button>
            )}
        </motion.div>
      </div>
    </div>
  );
}

function WritingScene() {
  const demo = useIntroDemo();
  const method = demoMethod(demo.method);
  return (
    <div className="lp-scene lp-scene-writing">
      <div className="lp-scene-head">
        <span>
          <Icon name="file" size={14} />
          {t("연구 계획서 · 2. 선행연구 비교")}
        </span>
        <span className="lp-demo-flag">
          {t("준비된 예시예요(실제 원고를 자동으로 고친 결과가 아니에요)")}
        </span>
      </div>
      <ComparePreview
        key={method.id}
        className="lp-scene-compare"
        before={method.before}
        after={method.after}
        beforeLabel={t("버전 {number}", { number: 1 })}
        afterLabel={t("버전 {number}", { number: 2 })}
        beforeTitle={t("기준 없이 나열한 문단")}
        afterTitle={method.name}
      />
      <div className="lp-reason">
        <span className="lp-scene-eyebrow">{t("바꾼 이유")}</span>
        <p>{method.reason}</p>
        <SourceChip onOpen={demo.standalone ? undefined : () => openDemoScene(demo, 0)} />
      </div>
    </div>
  );
}

function ReviewScene() {
  const demo = useIntroDemo();
  const method = demoMethod(demo.method);
  const professor = demo.view === "professor";
  const reasonId = useId();
  return (
    <div className="lp-scene lp-scene-review">
      <div className="lp-scene-head">
        <SegmentedControl
          size="small"
          label={t("보는 사람")}
          value={demo.view}
          onValueChange={(value) => demo.setView(value as "student" | "professor")}
          options={[
            { value: "student", label: t("학생 화면") },
            { value: "professor", label: t("교수 화면") },
          ]}
        />
        <span className="lp-preview-tag">
          <Icon name="lock" size={13} />
          {t("지정 교수에게만 공개")}
        </span>
      </div>
      <div className="lp-review-card">
        <p className="lp-scene-eyebrow">{t("검토 항목 1")}</p>
        <strong className="lp-review-title">{t("선행연구 비교표 수정")}</strong>
        <p>{method.note}</p>
        <div className="lp-review-file">
          <Icon name="file" size={20} />
          <span>
            {DEMO_FILE}
            <small>{t("볼 위치 4~5쪽 · 보낸 파일 전체가 공유돼요")}</small>
          </span>
        </div>
        {professor ? (
          <div className="lp-review-respond">
            <div role="radiogroup" aria-label={t("항목 검토 의견")} className="lp-respond-options">
              {(
                [
                  ["ok", t("수정 내용 확인")],
                  ["more", t("추가 수정 필요")],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={demo.response === value}
                  onClick={() => demo.setResponse(value)}
                >
                  <Icon name={value === "ok" ? "check-circle" : "edit"} size={15} />
                  {label}
                </button>
              ))}
            </div>
            {demo.response === "more" && (
              <label className="lp-respond-reason" htmlFor={reasonId}>
                <span>{t("추가로 고칠 이유")}</span>
                <Textarea
                  id={reasonId}
                  rows={2}
                  value={demo.reason}
                  placeholder={t("예: 세 번째 기준을 고른 이유를 한 문장 더 적어 주세요.")}
                  onChange={(event) => demo.setReason(event.target.value)}
                />
              </label>
            )}
          </div>
        ) : (
          <div className="lp-review-student">
            <span>
              <SourceChip onOpen={demo.standalone ? undefined : () => demo.setScene(0)} />
            </span>
            <p>
              <Icon name="link" size={14} />
              {t("링크를 만든 뒤 복사해서 교수님께 직접 전달해요. 자동으로 보내지지 않아요.")}
            </p>
          </div>
        )}
      </div>
      <p className="lp-hidden-note">
        <Icon name="lock" size={13} />
        {professor
          ? t("교수 화면에는 보이지 않아요: {items}", { items: DEMO_HIDDEN.join(", ") })
          : t("교수님께는 이 항목과 설명, 파일만 보여요.")}
      </p>
    </div>
  );
}

export function DemoSceneView({ scene }: { scene: DemoScene }) {
  if (scene === 0) return <MeetingScene />;
  if (scene === 1) return <MethodScene />;
  if (scene === 2) return <WritingScene />;
  return <ReviewScene />;
}

/** 홈 히어로의 연구 예시: 단계 탭 넷 + 같은 사례 창 */
export function IntroDemo() {
  const demo = useIntroDemo();
  const reduced = useReducedMotion();
  return (
    <div className="lp-hero-demo" id="demo" tabIndex={-1}>
      <div
        className="lp-demo-tabs"
        role="tablist"
        aria-label={t("연구 예시 단계")}
        onKeyDown={(event) => {
          const count = DEMO_STEPS.length;
          const previous = (demo.scene + count - 1) % count;
          const next = (demo.scene + 1) % count;
          const targets: Record<string, number> = {
            ArrowLeft: previous,
            ArrowRight: next,
            Home: 0,
            End: count - 1,
          };
          const index = targets[event.key];
          if (index === undefined) return;
          event.preventDefault();
          demo.setScene(index as DemoScene);
          event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=tab]")[index]?.focus();
        }}
      >
        {DEMO_STEPS.map((item, index) => (
          <button
            key={item.label}
            type="button"
            role="tab"
            id={`lp-demo-tab-${index}`}
            aria-controls="lp-demo-panel"
            aria-selected={demo.scene === index}
            tabIndex={demo.scene === index ? 0 : -1}
            onClick={() => demo.setScene(index as DemoScene)}
          >
            <span className="lp-demo-step" aria-hidden="true">
              {index + 1}
            </span>
            {item.label}
          </button>
        ))}
      </div>
      <div className="lp-product-window">
        <div className="lp-window-top">
          <span className="lp-window-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>{t("연구 도구 사용 경험")}</span>
          <span className="lp-window-example">{t("연구 예시 · 저장되지 않아요")}</span>
        </div>
        <div
          className="lp-window-body"
          role="tabpanel"
          id="lp-demo-panel"
          aria-labelledby={`lp-demo-tab-${demo.scene}`}
        >
          <motion.div
            className="lp-window-content"
            key={demo.scene}
            initial={{ opacity: 0, y: reduced ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
          >
            <DemoSceneView scene={demo.scene} />
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/** 홈 '수정 근거': 한 문단을 크게, 바꾼 이유와 원래 발화를 옆에 */
export function EvidenceSection() {
  const demo = useIntroDemo();
  const method = demoMethod(demo.method);
  const source = DEMO_TRANSCRIPT.find((line) => line.source)!;
  return (
    <div className="lp-evidence">
      <ComparePreview
        key={method.id}
        className="lp-evidence-compare"
        before={method.before}
        after={method.after}
        beforeLabel={t("버전 {number}", { number: 1 })}
        afterLabel={t("버전 {number}", { number: 2 })}
        beforeTitle={t("기준 없이 나열한 문단")}
        afterTitle={method.name}
      />
      <aside className="lp-evidence-side">
        <div>
          <span className="lp-scene-eyebrow">{t("바꾼 이유")}</span>
          <p>{method.reason}</p>
        </div>
        <blockquote>
          <span className="lp-scene-eyebrow">
            {t("원래 발화")} · {DEMO_SOURCE}
          </span>
          <p>{source.text}</p>
        </blockquote>
        <SegmentedControl
          size="small"
          fill
          label={t("수정 방법")}
          value={demo.method}
          onValueChange={(value) => demo.setMethod(value as DemoMethodId)}
          options={DEMO_METHODS.map((item) => ({ value: item.id, label: item.name }))}
        />
      </aside>
    </div>
  );
}

/** 홈 '교수 검토': 같은 요청을 두 사람이 어떻게 보는지 나란히 */
export function ReviewRoles() {
  const demo = useIntroDemo();
  const method = demoMethod(demo.method);
  return (
    <div className="lp-roles">
      <section className="lp-role" aria-labelledby="lp-role-student">
        <h3 id="lp-role-student">
          <Icon name="user" size={18} />
          {t("학생이 보내는 것")}
        </h3>
        <ul>
          <li>
            <strong>{t("수정 설명")}</strong>
            {method.note}
          </li>
          <li>
            <strong>{t("파일과 볼 위치")}</strong>
            {DEMO_FILE} · {t("4~5쪽")}
          </li>
        </ul>
      </section>
      <section className="lp-role lp-role-professor" aria-labelledby="lp-role-professor">
        <h3 id="lp-role-professor">
          <Icon name="users" size={18} />
          {t("교수님께 보이는 것")}
        </h3>
        <ul>
          <li>
            <strong>{t("보이지 않는 것")}</strong>
            {DEMO_HIDDEN.join(", ")}
          </li>
          <li>
            <strong>{t("검토 의견")}</strong>
            <span className="lp-role-chips">
              <span>{t("수정 내용 확인")}</span>
              <span>{t("추가 수정 필요")}</span>
            </span>
          </li>
        </ul>
      </section>
    </div>
  );
}
