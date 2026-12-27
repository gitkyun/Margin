import { t } from "@/lib/i18n";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { BrandMark, BrandWordmark } from "@/components/brand/Brand";
import { Majini } from "@/components/brand/Majini";
import type { MajiniMood } from "@/components/brand/majini-motion";
import { useMediaQuery } from "@/lib/use-media-query";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import {
  TOUR_FEATURES,
  TOUR_SCENE_MS,
  nextTourIndex,
  swipeDirection,
  type FeatureId,
} from "@/lib/feature-tour";
import "./feature-tour.css";

/**
 * 장면마다 안내자 마진이가 바라보는 곳(D-PRD-30). 넓은 화면은 오른쪽 예시 화면을, 좁은 화면은 위의 예시 화면을 봐요.
 * 몸은 가만히 두고 눈만 조금씩 옮겨 장면이 바뀐 것을 거들어요.
 */
const GUIDE_GAZE = [0.12, -0.12, 0.22, -0.04, 0.16, 0];
function guideMood(id: FeatureId, last: boolean): MajiniMood {
  if (last) return "happy";
  // 교수 검토 장면에서는 기뻐하거나 끄덕이는 표정을 쓰지 않아요(교수 판단을 캐릭터가 대신하지 않기).
  return id === "review" ? "idle" : "curious";
}

interface FeatureTourProps {
  /** 끝까지 봤거나 건너뛰었을 때. 이어서 연구 만들기 질문이 나와요. */
  onDone(): void;
  /** 이미 연구가 있으면 '내 연구로 돌아가기'를 보여 줘요(사용 안내에서 다시 볼 때). */
  canLeave?: boolean;
}

function reducedMotion() {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** 키보드로 옮겨 온 조작 요소(단추·링크·체크 칸)에 초점이 있는지. 마우스로 누른 뒤 남은 초점은 빼요. */
function keyboardFocused(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (!target.matches("button, a, [role='checkbox']")) return false;
  try {
    return target.matches(":focus-visible");
  } catch {
    return false;
  }
}

/**
 * 처음 시작할 때 주요 기능 여섯 가지를 움직이는 장면으로 보여 줘요(D-PRD-28).
 * 저절로 넘어가고(예시 화면·진행 막대를 가리키는 동안, 키보드 초점이 조작 요소에 있는 동안은 멈춤),
 * 위 진행 막대를 누르거나 ←/→ 키, 화면을 옆으로 밀어 옮길 수 있어요.
 * 동작 줄이기 설정이면 저절로 넘기지 않고 장면도 멈춘 모습이에요. 아무것도 저장하지 않아요.
 */
export function FeatureTour({ onDone, canLeave = false }: FeatureTourProps) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  // 장면을 옮길 때마다 올려서 같은 장면으로 돌아와도 처음부터 다시 움직이게 해요.
  const [run, setRun] = useState(0);
  const [auto, setAuto] = useState(() => !reducedMotion());
  // 가리키기와 키보드 초점은 따로 셉니다. 하나가 끝나도 다른 하나가 남아 있으면 계속 멈춰요.
  const [pointerHold, setPointerHold] = useState(false);
  const [focusHold, setFocusHold] = useState(false);
  // 저절로 넘어갔을 때만 바뀐 장면을 알림 줄로 읽어 줘요(사람이 옮기면 제목으로 초점이 가요).
  const [announce, setAnnounce] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const feature = TOUR_FEATURES[index];
  const last = index === TOUR_FEATURES.length - 1;
  // 태블릿·휴대폰(991px 이하)은 예시 화면이 설명 위에 와요(feature-tour.css).
  const stacked = useMediaQuery("(max-width: 991px)");
  const timed = auto && !pointerHold && !focusHold && !last;

  useEffect(() => {
    if (!timed) return;
    const timer = window.setTimeout(() => {
      const next = nextTourIndex(index);
      if (next === null) return;
      moved.current = false;
      setAnnounce(true);
      setDirection("forward");
      setIndex(next);
      setRun((n) => n + 1);
    }, TOUR_SCENE_MS);
    return () => window.clearTimeout(timer);
  }, [timed, index, run]);

  // 사람이 옮겼을 때만 새 제목으로 초점을 옮겨 화면 낭독기가 읽게 해요.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [index]);

  function go(next: number) {
    if (next < 0 || next >= TOUR_FEATURES.length) return;
    moved.current = true;
    setAnnounce(false);
    setDirection(next >= index ? "forward" : "back");
    setIndex(next);
    setRun((n) => n + 1);
  }

  // ←/→는 초점이 어디에 있든(처음 열었을 때 포함) 장면을 옮겨요. 보조 키를 함께 누르면
  // 브라우저 단축키(뒤로 가기 등)이므로 건드리지 않아요.
  const goRef = useRef(go);
  goRef.current = go;
  const indexRef = useRef(index);
  indexRef.current = index;
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
        return;
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.("input, textarea, select, [contenteditable]"))
        return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goRef.current(indexRef.current + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goRef.current(indexRef.current - 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className="ft-page"
      onFocusCapture={(event) => setFocusHold(keyboardFocused(event.target))}
      onBlurCapture={() => setFocusHold(false)}
    >
      <header className="ft-top">
        <span className="ft-brand">
          <BrandMark />
          <BrandWordmark />
        </span>
        {canLeave ? (
          <Link className="ft-link" to="/r">
            {t("내 연구로 돌아가기")}
          </Link>
        ) : (
          !last && (
            <Button type="button" variant="ghost" onClick={onDone}>
              {t("소개 건너뛰기")}
            </Button>
          )
        )}
      </header>

      <section className="ft-body" aria-labelledby="ft-heading">
        <div
          className="ft-progress"
          role="group"
          aria-label={t("주요 기능 둘러보기")}
          onPointerEnter={() => setPointerHold(true)}
          onPointerLeave={() => setPointerHold(false)}
        >
          {TOUR_FEATURES.map((item, i) => (
            <button
              key={item.id}
              type="button"
              className="ft-seg"
              data-state={i < index ? "done" : i === index ? "current" : "next"}
              aria-current={i === index ? "step" : undefined}
              aria-label={t("{current} / {total}. {label}", {
                current: i + 1,
                total: TOUR_FEATURES.length,
                label: item.label,
              })}
              onClick={() => go(i)}
            >
              <span
                className="ft-seg-bar"
                data-timed={(timed && i === index) || undefined}
                style={
                  timed && i === index
                    ? ({ "--ft-ms": `${TOUR_SCENE_MS}ms` } as CSSProperties)
                    : undefined
                }
                key={i === index ? run : undefined}
              />
              <span className="ft-seg-label">
                <Icon name={item.icon} size={14} />
                {item.label}
              </span>
            </button>
          ))}
        </div>

        <div className="ft-main">
          <div className="ft-copy-col">
            {/* 안내자 마진이는 장면이 바뀌어도 그 자리에 두고 눈만 옮겨요. 글만 장면마다 새로 그려 들어와요. */}
            <Majini
              className="ft-guide"
              size={stacked ? 40 : 56}
              mood={guideMood(feature.id, last)}
              look={
                stacked
                  ? [GUIDE_GAZE[index % GUIDE_GAZE.length], 0.8]
                  : [0.8, GUIDE_GAZE[index % GUIDE_GAZE.length]]
              }
            />
            {/* 글만 장면마다 새로 그려 들어오게 하고, 단추 줄은 그대로 두어 초점이 사라지지 않게 해요. */}
            <div className="ft-copy" data-dir={direction} key={`copy-${run}`}>
              <p className="ft-eyebrow">
                {t("주요 기능 {current} / {total}", {
                  current: index + 1,
                  total: TOUR_FEATURES.length,
                })}
              </p>
              <h1 id="ft-heading" ref={heading} tabIndex={-1}>
                {feature.title}
              </h1>
              <p className="ft-text">{feature.text}</p>
            </div>
            {/* 이전은 왼쪽, 다음은 오른쪽. 연구 만들기의 단추 줄과 같은 순서예요. */}
            <div className="ft-actions">
              {index > 0 && (
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={() => go(index - 1)}
                >
                  {t("이전")}
                </Button>
              )}
              <Button
                type="button"
                size="lg"
                onClick={last ? onDone : () => go(index + 1)}
              >
                {last
                  ? canLeave
                    ? t("새 연구 만들기")
                    : t("첫 연구 만들기")
                  : t("다음")}
                <Icon name="arrow-right" variant="thick" size={18} />
              </Button>
              {!last && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setAuto((on) => !on)}
                >
                  <Icon name={auto ? "pause" : "play"} size={14} />
                  {auto ? t("자동 넘김 멈추기") : t("자동 넘김 켜기")}
                </Button>
              )}
            </div>
          </div>

          <div
            className="ft-stage"
            onPointerEnter={() => setPointerHold(true)}
            onPointerLeave={() => {
              setPointerHold(false);
              swipe.current = null;
            }}
            onPointerDown={(e) => {
              // 옆으로 밀기는 손가락·펜에서만 받아요. 마우스로 끌기는 글자 고르기 등과 섞이지 않게 둬요.
              swipe.current =
                e.pointerType === "mouse"
                  ? null
                  : { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={(e) => {
              const start = swipe.current;
              swipe.current = null;
              if (!start) return;
              const step = swipeDirection(
                e.clientX - start.x,
                e.clientY - start.y,
              );
              if (step) go(index + step);
            }}
          >
            <div
              className="ft-card"
              data-dir={direction}
              data-scene={feature.id}
              key={`scene-${run}`}
            >
              <Scene id={feature.id} />
            </div>
            <p className="ft-note">
              {t("예시 화면이에요. 실제 기록이 아니에요.")}
            </p>
          </div>
        </div>
        <p className="ft-sr" aria-live="polite">
          {announce &&
            t("{current} / {total}. {title}", {
              current: index + 1,
              total: TOUR_FEATURES.length,
              title: feature.title,
            })}
        </p>
      </section>
    </div>
  );
}

function Scene({ id }: { id: FeatureId }) {
  switch (id) {
    case "meeting":
      return <MeetingScene />;
    case "feedback":
      return <FeedbackScene />;
    case "tasks":
      return <TasksScene />;
    case "manuscript":
      return <ManuscriptScene />;
    case "review":
      return <ReviewScene />;
    case "schedule":
      return <ScheduleScene />;
  }
}

/** 순서대로 나타나는 줄. --i로 지연을 정해요. */
const at = (i: number) => ({ "--ft-i": i }) as CSSProperties;

function MeetingScene() {
  return (
    <div className="ft-scene" aria-hidden="true">
      <div className="ft-row ft-head">
        <span className="ft-rec" />
        <strong>{t("12월 2일 지도 미팅")}</strong>
        <span className="ft-chip">{t("녹음 중")}</span>
      </div>
      <div className="ft-wave">
        {Array.from({ length: 28 }, (_, i) => (
          <i
            key={i}
            style={
              {
                "--ft-i": i,
                "--ft-h": `${30 + ((i * 37) % 60)}%`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <ol className="ft-lines">
        <li className="ft-in" style={at(1)}>
          <time>01:52</time>
          <span className="ft-who">{t("학생")}</span>
          <p>{t("선행연구는 다섯 편 정도 정리해 봤어요.")}</p>
        </li>
        <li className="ft-in" style={at(2)}>
          <time>02:14</time>
          <span className="ft-who is-prof">{t("교수")}</span>
          <p>{t("비교 기준을 더 분명히 해볼까요?")}</p>
        </li>
        <li className="ft-in" style={at(3)}>
          <time>02:41</time>
          <span className="ft-who is-prof">{t("교수")}</span>
          <p>{t("다음 미팅에는 그 기준을 고른 이유도 설명해 주세요.")}</p>
        </li>
      </ol>
    </div>
  );
}

function FeedbackScene() {
  return (
    <div className="ft-scene" aria-hidden="true">
      <div className="ft-row ft-head">
        <Icon name="mic" size={14} />
        <strong>{t("받아쓴 글")}</strong>
      </div>
      <p className="ft-quote">
        <time>02:14</time> {t("목록은 좋아요.")}{" "}
        <mark className="ft-mark">{t("비교 기준을 더 분명히 해볼까요?")}</mark>{" "}
        {t("연구 목적, 자료 수집, 분석 관점으로 나눠 보면 좋겠어요.")}
      </p>
      <div className="ft-fly">
        <span className="ft-label">
          <Icon name="feedback" size={12} />
          {t("피드백 · 02:14")}
        </span>
        <strong>{t("비교 기준을 세 가지로 나눠 분명히 하기")}</strong>
        <span className="ft-chip">{t("시작 전")}</span>
      </div>
    </div>
  );
}

function TasksScene() {
  const [done, setDone] = useState<Record<number, boolean>>({});
  const items = [
    t("비교 기준을 연구 목적·자료 수집·분석 관점으로 나누기"),
    t("기준을 고른 이유를 한 문단으로 정리"),
    t("선행연구 표에 출처 적기"),
  ];
  return (
    <div className="ft-scene">
      <div className="ft-row ft-head" aria-hidden="true">
        <Icon name="tasks" size={14} />
        <strong>{t("할 일")}</strong>
        <span className="ft-chip">{t("피드백에서 3개")}</span>
      </div>
      <ul className="ft-tasks">
        {items.map((item, i) => {
          // 첫 줄은 저절로 체크되는 모습을 보여 주고, 나머지는 눌러 볼 수 있어요.
          const checked = done[i] ?? false;
          return (
            <li
              key={item}
              className={`ft-task ft-in${i === 0 ? " is-auto" : ""}${checked ? " is-done" : ""}`}
              style={at(i + 1)}
            >
              <button
                type="button"
                className="ft-check"
                role="checkbox"
                aria-checked={i === 0 ? undefined : checked}
                aria-hidden={i === 0 || undefined}
                tabIndex={i === 0 ? -1 : 0}
                aria-label={item}
                onClick={() => setDone((d) => ({ ...d, [i]: !checked }))}
              >
                <span className="ft-box">
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3.5 8.5l3 3 6-7" />
                  </svg>
                </span>
              </button>
              {/* 체크 칸 이름과 같은 글이라 화면 낭독기가 두 번 읽지 않게 숨겨요. */}
              <span aria-hidden="true">{item}</span>
            </li>
          );
        })}
      </ul>
      <p className="ft-hint" aria-hidden="true">
        {t("체크 칸을 눌러 보세요")}
      </p>
    </div>
  );
}

function ManuscriptScene() {
  return (
    <div className="ft-scene" aria-hidden="true">
      <div className="ft-row ft-head">
        <Icon name="file" size={14} />
        <strong>{t("2장 연구 방법")}</strong>
        <span className="ft-ver">
          <span>v2</span>
          <Icon name="arrow-right" size={12} />
          <span className="is-new">v3</span>
        </span>
      </div>
      <p className="ft-para">
        {t("선행연구를")}{" "}
        <del className="ft-del">{t("주제별로 정리했다.")}</del>{" "}
        <ins className="ft-ins">
          {t("연구 목적, 자료 수집, 분석 관점의 세 기준으로 비교했다.")}
        </ins>
      </p>
      <div className="ft-reason ft-in" style={at(4)}>
        <span className="ft-label">{t("고친 이유")}</span>
        <p>{t("12월 2일 미팅 피드백: 비교 기준을 분명히 하기")}</p>
      </div>
    </div>
  );
}

function ReviewScene() {
  return (
    <div className="ft-scene" aria-hidden="true">
      <div className="ft-send">
        <span className="ft-label">
          <Icon name="send" size={12} />
          {t("검토 요청")}
        </span>
        <strong>{t("2장 수정 내용을 확인해 주세요")}</strong>
        <span className="ft-plane">
          <Icon name="send" size={16} />
        </span>
      </div>
      <ul className="ft-results">
        <li className="ft-in" style={at(3)}>
          <span>{t("비교 기준 세 가지")}</span>
          <strong className="ft-ok">{t("수정 내용 확인")}</strong>
        </li>
        <li className="ft-in" style={at(4)}>
          <span>{t("기준을 고른 이유")}</span>
          <strong className="ft-more">{t("추가 수정 필요")}</strong>
        </li>
      </ul>
      <p className="ft-follow ft-in" style={at(5)}>
        <Icon name="tasks" size={12} />
        {t("‘추가 수정 필요’는 할 일로 이어져요")}
      </p>
    </div>
  );
}

function ScheduleScene() {
  const days = [t("월"), t("화"), t("수"), t("목"), t("금")];
  return (
    <div className="ft-scene" aria-hidden="true">
      <div className="ft-row ft-head">
        <Icon name="calendar" size={14} />
        <strong>{t("제7차 논문 지도 시간 정하기")}</strong>
        <span className="ft-chip">{t("4명")}</span>
      </div>
      <div className="ft-week">
        {days.map((day, d) => (
          <div key={day} className="ft-day">
            <span>{day}</span>
            {[0, 1, 2].map((slot) => {
              // 추천 칸만 4명 모두, 나머지는 0~3명이에요.
              const votes = (d * 3 + slot * 5) % 4;
              const best = d === 3 && slot === 1;
              return (
                <i
                  key={slot}
                  className={`ft-slot${best ? " is-best" : ""}`}
                  style={
                    {
                      "--ft-v": best ? 4 : votes,
                      "--ft-i": d + slot,
                    } as CSSProperties
                  }
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="ft-pick">
        <span className="ft-label">{t("추천 시간")}</span>
        <strong>{t("12월 24일 (목) 15:00 – 16:00")}</strong>
        <span className="ft-chip is-ok">{t("모두 가능")}</span>
      </div>
    </div>
  );
}
