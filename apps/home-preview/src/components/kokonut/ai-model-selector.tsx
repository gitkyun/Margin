/**
 * @author: @kokonutui
 * @description: AI Model Selector
 * @version: 1.0.0
 * @date: 2026-10-15
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 *
 * 마진: 색·치수는 패딩 토큰(ai-model-selector.css)을 쓰고, 여는 방향·맞출 쪽·끈 모델·추천 표시를 더했습니다.
 */

import { ChevronDown } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { EASE_STANDARD, MOTION_DURATION } from "@/lib/motion";
import { t } from "@/lib/i18n";
import "./ai-model-selector.css";

export interface EffortLevel {
  id: string;
  label: string;
  /** One line on the trade-off, shown under the track. */
  hint?: string;
}

export interface ModelOption {
  id: string;
  name: string;
  /** 좁은 자리에서 쓰는 짧은 이름. 로고가 제공사를 말해 주므로 앞의 제공사 이름을 뺍니다. */
  shortName?: string;
  description?: string;
  /** A mark shown before the name. */
  icon?: ReactNode;
  /** Effort levels the model supports, lowest first. */
  efforts: EffortLevel[];
  /** Effort to land on when the model is picked fresh. */
  defaultEffort?: string;
  /** 이름 옆 작은 표시(추천) */
  badge?: string;
  disabled?: boolean;
}

export interface ModelSelection {
  model: string;
  effort: string;
}

interface AIModelSelectorProps {
  models: ModelOption[];
  /** Controlled selection. Pair with `onChange`. */
  value?: ModelSelection;
  defaultValue?: ModelSelection;
  onChange?: (value: ModelSelection) => void;
  defaultOpen?: boolean;
  disabled?: boolean;
  className?: string;
  /** 마진 차이: 목록을 여는 방향. 원본은 위("top"). 창 위쪽에 놓일 때 "bottom" */
  placement?: "top" | "bottom";
  /** 마진 차이: 목록을 맞출 쪽. 줄 오른쪽 끝에 놓일 때 "end" */
  align?: "start" | "end";
  /** 마진 차이: 바탕 없이 줄 안에 놓는 모양(연구 도우미 입력창). 목록은 입력창 폭에 맞춥니다. */
  plain?: boolean;
}

const effortIndex = (model: ModelOption, effort: string) =>
  Math.max(
    0,
    model.efforts.findIndex((level) => level.id === effort),
  );

/**
 * The effort to keep when switching models: the same level if the new model
 * has it, otherwise the one at the same relative height on its track.
 */
function carryEffort(from: ModelOption, to: ModelOption, effort: string) {
  if (to.efforts.some((level) => level.id === effort)) return effort;
  const share =
    from.efforts.length > 1
      ? effortIndex(from, effort) / (from.efforts.length - 1)
      : 0;
  const index = Math.round(share * (to.efforts.length - 1));
  return to.efforts[index]?.id ?? to.defaultEffort ?? to.efforts[0]?.id ?? "";
}

/** Rising bars that fill to the current effort, like a signal meter. */
export function EffortGlyph({ count, level }: { count: number; level: number }) {
  return (
    <span aria-hidden="true" className="model-pick-bars">
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          data-on={i <= level || undefined}
          style={{
            height: `${((i + 1) / count) * 100}%`,
            // Bars fill bottom up and empty top down.
            transitionDelay: `${(i <= level ? i : count - 1 - i) * 30}ms`,
          }}
        />
      ))}
    </span>
  );
}

/**
 * A detent track: drag the thumb, click a stop or use the arrow keys. The
 * thumb snaps from stop to stop while dragging, so every position is valid.
 */
function EffortTrack({
  levels,
  value,
  onChange,
  labelId,
}: {
  levels: EffortLevel[];
  value: number;
  onChange: (index: number) => void;
  labelId: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const count = levels.length;

  const indexAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect?.width) return value;
    const share = (clientX - rect.left) / rect.width;
    return Math.min(count - 1, Math.max(0, Math.floor(share * count)));
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowLeft: value - 1,
      ArrowDown: value - 1,
      ArrowRight: value + 1,
      ArrowUp: value + 1,
      Home: 0,
      End: count - 1,
    };
    if (event.key in moves) {
      event.preventDefault();
      onChange(Math.min(count - 1, Math.max(0, moves[event.key])));
    }
  };

  return (
    <div
      aria-labelledby={labelId}
      aria-valuemax={count - 1}
      aria-valuemin={0}
      aria-valuenow={value}
      aria-valuetext={[levels[value]?.label, levels[value]?.hint]
        .filter(Boolean)
        .join(", ")}
      className="model-pick-track"
      data-dragging={dragging || undefined}
      onKeyDown={onKeyDown}
      onLostPointerCapture={() => setDragging(false)}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        setDragging(true);
        onChange(indexAt(event.clientX));
      }}
      onPointerMove={(event) => {
        if (!dragging) return;
        const next = indexAt(event.clientX);
        if (next !== value) onChange(next);
      }}
      onPointerUp={() => setDragging(false)}
      role="slider"
      tabIndex={0}
    >
      <div className="model-pick-stops" ref={trackRef}>
        {/* The thumb glides between stops, and resizes when a model has more
          or fewer levels. */}
        <span
          aria-hidden="true"
          className="model-pick-thumb"
          // Moved with translate, which skips layout, rather than left.
          style={{ translate: `${value * 100}% 0`, width: `${100 / count}%` }}
        />
        {levels.map((level, index) => (
          <span
            aria-hidden="true"
            className="model-pick-stop"
            data-on={index === value || undefined}
            key={level.id}
          >
            {level.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function AIModelSelector({
  models,
  value: valueProp,
  defaultValue,
  onChange,
  defaultOpen = false,
  disabled = false,
  className,
  placement = "top",
  align = "start",
  plain = false,
}: AIModelSelectorProps) {
  const first = models[0];
  const [inner, setInner] = useState<ModelSelection>(
    defaultValue ?? {
      model: first.id,
      effort: first.defaultEffort ?? first.efforts[0]?.id ?? "",
    },
  );
  const value = valueProp ?? inner;
  const model = models.find((item) => item.id === value.model) ?? first;
  const level = effortIndex(model, value.effort);
  const effort = model.efforts[level];

  const [open, setOpen] = useState(defaultOpen);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const panelId = useId();
  const effortLabelId = useId();
  const shift = placement === "bottom" ? -4 : 4;

  const commit = (next: ModelSelection) => {
    if (disabled || models.find((item) => item.id === next.model)?.disabled)
      return;
    if (valueProp === undefined) setInner(next);
    onChange?.(next);
  };

  const pickModel = (next: ModelOption) => {
    commit({ model: next.id, effort: carryEffort(model, next, value.effort) });
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // 마진: 설정 창 같은 대화상자 안에서도 Esc는 이 메뉴만 닫습니다(대화상자까지 닫히지 않게).
      event.preventDefault();
      event.stopImmediatePropagation();
      // Only pull focus back when it was in the panel; Escape pressed
      // elsewhere on the page just closes it.
      if (rootRef.current?.contains(document.activeElement))
        triggerRef.current?.focus();
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    // 마진: 대화상자의 Esc 처리보다 먼저 받도록 window 캡처 단계에서 듣습니다.
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  // Up and Down move through the models, like a radio group.
  const onOptionKey = (event: React.KeyboardEvent, index: number) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    let next = index;
    for (let attempt = 0; attempt < models.length; attempt++) {
      next = (next + step + models.length) % models.length;
      if (!models[next].disabled) break;
    }
    optionRefs.current[next]?.focus();
    pickModel(models[next]);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={["model-pick", className].filter(Boolean).join(" ")}
        data-align={align}
        data-placement={placement}
        data-plain={plain || undefined}
        ref={rootRef}
      >
        <button
          aria-controls={open ? panelId : undefined}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={[
            t("AI 모델 · {model}", { model: model.name }),
            effort?.label,
          ]
            .filter(Boolean)
            .join(" · ")}
          className="model-pick-trigger"
          disabled={disabled}
          onClick={() => setOpen((current) => !current)}
          ref={triggerRef}
          type="button"
        >
          {model.icon}
          <span className="model-pick-name" data-long={!!model.shortName || undefined}>
            {model.name}
          </span>
          {model.shortName && (
            <span className="model-pick-name" data-short>
              {model.shortName}
            </span>
          )}
          {effort && (
            <span
              className="model-pick-effort"
              // 가장 좁은 옆 창에서 모델 이름과 단계 이름이 함께 들어가는 길이는 열두 자까지입니다.
              data-long={(model.shortName ?? model.name).length + effort.label.length > 12 || undefined}
            >
              <EffortGlyph count={model.efforts.length} level={level} />
              <span className="model-pick-level">{effort.label}</span>
            </span>
          )}
          <ChevronDown aria-hidden="true" className="model-pick-caret" />
        </button>
        {/* After the trigger in the DOM, so Tab moves from it into the
          panel, which still opens above. */}
        <AnimatePresence>
          {open && (
            <motion.div
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="model-pick-panel"
              exit={{ opacity: 0, scale: 0.97, y: shift }}
              id={panelId}
              role="dialog"
              aria-label={t("AI 모델과 답변 깊이")}
              initial={{ opacity: 0, scale: 0.97, y: shift }}
              transition={{
                duration: MOTION_DURATION.exit,
                ease: EASE_STANDARD,
              }}
            >
              <div
                aria-label={t("AI 모델")}
                className="model-pick-list"
                role="radiogroup"
              >
                {models.map((option, index) => {
                  const selected = option.id === model.id;
                  return (
                    <button
                      aria-checked={selected}
                      className="model-pick-option"
                      disabled={option.disabled}
                      key={option.id}
                      onClick={() => pickModel(option)}
                      onKeyDown={(event) => onOptionKey(event, index)}
                      ref={(node) => {
                        optionRefs.current[index] = node;
                      }}
                      role="radio"
                      tabIndex={selected ? 0 : -1}
                      type="button"
                    >
                      <span className="model-pick-mark">{option.icon}</span>
                      <span className="model-pick-copy">
                        <strong>
                          {option.name}
                          {option.badge && <em>{option.badge}</em>}
                        </strong>
                        {option.description && (
                          <small>{option.description}</small>
                        )}
                      </span>
                      <span className="model-pick-check">
                        {selected && (
                          <svg aria-hidden="true" fill="none" viewBox="0 0 16 16">
                            <motion.path
                              animate={{ pathLength: 1 }}
                              d="M3.5 8.5 6.5 11.5 12.5 4.5"
                              initial={{ pathLength: 0 }}
                              stroke="currentColor"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.75}
                              transition={{
                                duration: MOTION_DURATION.enter,
                                ease: EASE_STANDARD,
                              }}
                            />
                          </svg>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
              {effort && (
                <div className="model-pick-depth">
                  <p className="model-pick-depth-name" id={effortLabelId}>
                    {t("답변 깊이")}
                  </p>
                  <EffortTrack
                    labelId={effortLabelId}
                    levels={model.efforts}
                    onChange={(index) =>
                      commit({
                        model: model.id,
                        effort: model.efforts[index].id,
                      })
                    }
                    value={level}
                  />
                  {/* Fixed height so the panel doesn't jump as hints change. */}
                  <div className="model-pick-hint">
                    <AnimatePresence initial={false} mode="popLayout">
                      <motion.p
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        initial={{ opacity: 0, y: 4 }}
                        key={`${model.id}-${effort.id}`}
                        transition={{
                          duration: MOTION_DURATION.exit,
                          ease: EASE_STANDARD,
                        }}
                      >
                        {effort.hint}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
