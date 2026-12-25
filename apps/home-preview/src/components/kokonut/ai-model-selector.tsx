"use client";

/**
 * @author: @kokonutui
 * @description: AI Model Selector
 * @version: 1.0.0
 * @date: 2026-10-15
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import "./kokonut-tokens.css";
import { Check, ChevronDown } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { EASE_STANDARD, MOTION_DURATION } from "@/lib/motion";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export interface EffortLevel {
  id: string;
  label: string;
  /** One line on the trade-off, shown under the track. */
  hint?: string;
}

export interface ModelOption {
  id: string;
  name: string;
  description?: string;
  /** Effort levels the model supports, lowest first. */
  efforts: EffortLevel[];
  /** Effort to land on when the model is picked fresh. */
  defaultEffort?: string;
  disabled?: boolean;
}

export interface ModelSelection {
  model: string;
  effort: string;
}

interface AIModelSelectorProps {
  models?: ModelOption[];
  /** Controlled selection. Pair with `onChange`. */
  value?: ModelSelection;
  defaultValue?: ModelSelection;
  onChange?: (value: ModelSelection) => void;
  defaultOpen?: boolean;
  disabled?: boolean;
  className?: string;
  /** 마진 차이: 목록을 여는 방향. 원본은 위("top"). 창 위쪽에 놓일 때 "bottom"(kokonut-map.md). */
  placement?: "top" | "bottom";
  /** 마진 차이: 목록을 맞출 쪽. 줄 오른쪽 끝에 놓일 때 "end" */
  align?: "start" | "end";
}


const LOW: EffortLevel = {
  id: "low",
  label: "Low",
  hint: "Answers right away. Best for quick edits and lookups.",
};
const MEDIUM: EffortLevel = {
  id: "medium",
  label: "Medium",
  hint: "Thinks briefly first. A good default for most work.",
};
const HIGH: EffortLevel = {
  id: "high",
  label: "High",
  hint: "Thinks longer on hard problems. Slower, uses more tokens.",
};
const MAX: EffortLevel = {
  id: "max",
  label: "Max",
  hint: "No limit on thinking. For the hardest tasks only.",
};

const DEMO_MODELS: ModelOption[] = [
  {
    id: "opus",
    name: "Claude Opus 5.5",
    description: "Most capable, for complex work",
    efforts: [LOW, MEDIUM, HIGH, MAX],
    defaultEffort: "high",
  },
  {
    id: "sonnet",
    name: "Claude Sonnet 5.5",
    description: "Fast and capable for everyday tasks",
    efforts: [LOW, MEDIUM, HIGH],
    defaultEffort: "medium",
  },
  {
    id: "haiku",
    name: "Claude Haiku 5.5",
    description: "Fastest, for quick answers",
    efforts: [LOW, MEDIUM],
    defaultEffort: "low",
  },
  {
    id: "gpt",
    name: "GPT-5.6",
    description: "Strong at agentic coding",
    efforts: [
      {
        id: "minimal",
        label: "Minimal",
        hint: "Skips reasoning almost entirely. Lowest latency.",
      },
      LOW,
      MEDIUM,
      HIGH,
    ],
    defaultEffort: "medium",
  },
];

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
  if (to.efforts.some((level) => level.id === effort)) {
    return effort;
  }
  const share =
    from.efforts.length > 1
      ? effortIndex(from, effort) / (from.efforts.length - 1)
      : 0;
  const index = Math.round(share * (to.efforts.length - 1));
  return to.efforts[index]?.id ?? to.defaultEffort ?? to.efforts[0]?.id ?? "";
}

/** Rising bars that fill to the current effort, like a signal meter. */
function EffortGlyph({ count, level }: { count: number; level: number }) {
  return (
    <span aria-hidden="true" className="flex h-3 items-end gap-[2px]">
      {Array.from({ length: count }, (_, i) => (
        <span
          className={cn(
            "w-[3px] rounded-(--radius-4) transition-colors duration-(--motion-duration-enter)",
            i <= level
              ? "bg-[var(--text-secondary)] "
              : "bg-[var(--hover-fill)] ",
          )}
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed bars, never reordered
          key={i}
          style={{ height: `${((i + 1) / count) * 100}%` }}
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
    if (!rect) {
      return value;
    }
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
      aria-valuetext={levels[value]?.label}
      className="h-8 cursor-pointer touch-none select-none rounded-(--radius-12) bg-[var(--surface-muted)] p-0.5 outline-hidden focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--text)_50%,transparent)] "
      onKeyDown={onKeyDown}
      onLostPointerCapture={() => setDragging(false)}
      onPointerDown={(event) => {
        if (event.button !== 0) {
          return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
        onChange(indexAt(event.clientX));
      }}
      onPointerMove={(event) => {
        if (dragging) {
          const next = indexAt(event.clientX);
          if (next !== value) {
            onChange(next);
          }
        }
      }}
      onPointerUp={() => setDragging(false)}
      role="slider"
      tabIndex={0}
    >
      <div className="relative flex h-full" ref={trackRef}>
        {/* The thumb glides between stops, and resizes when a model has more
          or fewer levels. */}
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-y-0 left-0 rounded-(--radius-8) bg-[var(--surface-raised)] ring-1 ring-[color-mix(in_srgb,var(--text)_5%,transparent)] transition-[translate,width] duration-(--motion-duration-enter) ease-(--motion-ease-standard) motion-reduce:transition-none ",
            dragging && "duration-(--motion-duration-micro)",
          )}
          // Moved with translate, which skips layout, rather than left.
          style={{
            translate: `${value * 100}% 0`,
            width: `${100 / count}%`,
          }}
        />
        {levels.map((level, index) => (
          <span
            aria-hidden="true"
            className={cn(
              "relative flex flex-1 items-center justify-center kn-caption1 transition-colors duration-(--motion-duration-micro)",
              index === value
                ? "font-medium text-[var(--text)] "
                : "text-[var(--text-secondary)] ",
            )}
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
  models = DEMO_MODELS,
  value: valueProp,
  defaultValue,
  onChange,
  defaultOpen = false,
  disabled = false,
  className,
  placement = "top",
  align = "start",
}: AIModelSelectorProps) {
  const below = placement === "bottom";
  const end = align === "end";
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

  const commit = (next: ModelSelection) => {
    if (valueProp === undefined) {
      setInner(next);
    }
    if (!disabled && !models.find((item) => item.id === next.model)?.disabled)
      onChange?.(next);
  };

  const pickModel = (next: ModelOption) => {
    commit({
      model: next.id,
      effort: carryEffort(model, next, value.effort),
    });
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // 마진: 설정 창 같은 대화상자 안에서도 Esc는 이 메뉴만 닫습니다(대화상자까지 닫히지 않게).
        event.stopPropagation();
        // Only pull focus back when it was in the panel; Escape pressed
        // elsewhere on the page just closes it.
        if (rootRef.current?.contains(document.activeElement)) {
          triggerRef.current?.focus();
        }
        setOpen(false);
      }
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
    if (step === undefined) {
      return;
    }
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
      <div className={cn(end ? "w-fit max-w-full" : "w-full max-w-sm", className)} ref={rootRef}>
        <div
          className={cn(
            "relative flex items-center",
            // 줄 오른쪽 끝에 설 때는 같은 줄의 작은 조작(높이 32)과 크기를 맞춰요.
            end
              ? "h-(--control-height-small) rounded-(--radius-control) bg-[var(--semantic-surface-neutral-secondary)]"
              : "h-11 rounded-(--radius-16) bg-[color-mix(in_srgb,var(--text)_5%,transparent)] px-1.5",
          )}
        >
          <button
            disabled={disabled}
            aria-controls={panelId}
            aria-expanded={open}
            aria-label={t("AI 모델 · {model}", { model: model.name })}
            className={cn(
              "flex h-8 items-center gap-2 rounded-(--radius-12) px-2 kn-caption1 text-[var(--text-secondary)] outline-hidden transition-colors duration-(--motion-duration-micro) hover:bg-[color-mix(in_srgb,var(--text)_5%,transparent)] focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--text)_50%,transparent)]  ",
              end && "rounded-(--radius-control) px-3",
              open && "bg-[color-mix(in_srgb,var(--text)_5%,transparent)] ",
            )}
            onClick={() => setOpen((current) => !current)}
            ref={triggerRef}
            type="button"
          >
            <span className="font-medium">{model.name}</span>
            <span className="flex items-center gap-1.5 text-[var(--text-tertiary)] ">
              <EffortGlyph count={model.efforts.length} level={level} />
              {effort?.label}
            </span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-3 text-[var(--text-tertiary)] transition-transform duration-(--motion-duration-enter) ease-(--motion-ease-standard)",
                open && "rotate-180",
              )}
            />
          </button>
          {/* After the trigger in the DOM, so Tab moves from it into the
            panel, which still opens above. */}
          <AnimatePresence>
            {open && (
              <motion.div
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className={`absolute ${below ? "top-full mt-2" : "bottom-full mb-2"} ${end ? "right-0" : "left-0"} ${below ? (end ? "origin-top-right" : "origin-top-left") : end ? "origin-bottom-right" : "origin-bottom-left"} z-10 w-72 rounded-(--radius-16) bg-[var(--surface-raised)] p-1 shadow-[var(--shadow-pop)] ring-1 ring-[color-mix(in_srgb,var(--text)_10%,transparent)]`}
                exit={{ opacity: 0, scale: 0.97, y: below ? -4 : 4 }}
                id={panelId}
                initial={{ opacity: 0, scale: 0.97, y: below ? -4 : 4 }}
                transition={{ duration: MOTION_DURATION.exit, ease: EASE_STANDARD }}
              >
                <div aria-label={t("AI 모델")} role="radiogroup">
                  {models.map((option, index) => {
                    const selected = option.id === model.id;
                    return (
                      // biome-ignore lint/a11y/useSemanticElements: a two-line option with a check doesn't fit a native radio input
                      <button
                        disabled={option.disabled}
                        aria-checked={selected}
                        className="flex w-full items-center gap-3 rounded-(--radius-12) px-2.5 py-2 text-left outline-hidden transition-colors duration-(--motion-duration-micro) hover:bg-[var(--surface-muted)] focus-visible:bg-[var(--surface-muted)]  "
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
                        <span className="min-w-0 flex-1">
                          <span className="block kn-label1 text-[var(--text)] ">
                            {option.name}
                          </span>
                          {option.description && (
                            <span className="block truncate kn-caption1 text-[var(--text-tertiary)] ">
                              {option.description}
                            </span>
                          )}
                        </span>
                        <span className="flex size-4 shrink-0 items-center justify-center">
                          {selected && (
                            <Check
                              aria-hidden="true"
                              className="size-4 text-[var(--text)] "
                            />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mx-1.5 my-1 border-[var(--line)] border-t " />

                {model.efforts.length > 0 && (
                  <div className="px-1.5 pt-1.5 pb-2">
                    <div className="mb-2 flex items-baseline justify-between">
                      <p
                        className="font-medium kn-caption1 text-[var(--text)] "
                        id={effortLabelId}
                      >
                        {t("답변 깊이")}
                      </p>
                      <p className="kn-caption2 text-[var(--text-tertiary)]  [@media(hover:none)]:hidden">
                        {t("← →로 조절")}
                      </p>
                    </div>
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
                    <div className="relative mt-2 h-8">
                      <AnimatePresence initial={false} mode="popLayout">
                        <motion.p
                          animate={{ opacity: 1, filter: "blur(0px)" }}
                          className="absolute inset-x-0 top-0 kn-fs-caption1 text-[var(--text-tertiary)] leading-4 "
                          exit={{ opacity: 0, filter: "blur(2px)" }}
                          initial={{ opacity: 0, filter: "blur(2px)" }}
                          key={`${model.id}-${effort?.id}`}
                          transition={{ duration: MOTION_DURATION.exit, ease: EASE_STANDARD }}
                        >
                          {effort?.hint}
                        </motion.p>
                      </AnimatePresence>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
