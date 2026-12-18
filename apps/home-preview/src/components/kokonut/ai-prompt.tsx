"use client";
import "./kokonut-tokens.css";
import { t } from "@/lib/i18n";

/**
 * @author: @kokonutui
 * @description: AI Prompt Input
 * @version: 2.0.0
 * @date: 2026-10-15
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  AlignLeft,
  ArrowUp,
  Bot,
  Check,
  ChevronDown,
  Code2,
  FileText,
  Languages,
  Lightbulb,
  Plus,
  Slash,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EASE_STANDARD, MOTION_DURATION } from "@/lib/motion";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/kokonut/primitives/dropdown-menu";
import { Textarea } from "@/components/kokonut/primitives/textarea";
import { useAutoResizeTextarea } from "@/components/kokonut/primitives/use-auto-resize-textarea";
import { cn } from "@/lib/utils";
import { isImeComposing } from "@/lib/ime";
import { koreanScore } from "@/lib/hangul-search";

export interface PromptCommand {
  id: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  /** 바로가기 명령: 선택해도 명령 알약을 붙이거나 입력창을 비우지 않습니다. */
  shortcut?: boolean;
}

export interface PromptAttachment {
  id: string;
  file: File;
}

export interface PromptModel {
  name: string;
  /** One line under the name in the menu. */
  description?: string;
  /**
   * Effort levels, lowest first, e.g. ["Low", "Medium", "High"]. Leave out
   * for a model without a thinking control: the Effort button hides.
   */
  efforts?: string[];
  /** Effort to start on when the model is picked fresh. */
  defaultEffort?: string;
}

interface AIPromptProps {
  modelControls?: React.ReactNode;
  leadingControl?: React.ReactNode;
  attachControl?: React.ReactNode;
  header?: ReactNode;
  /** Extra chips drawn in the tray, e.g. records the page attached. */
  tray?: ReactNode;
  value?: string;
  onValueChange?: (value: string) => void;
  selectedModel?: string;
  onModelChange?: (model: string) => void;
  selectedEffort?: string;
  onEffortChange?: (effort: string) => void;
  selectedCommand?: PromptCommand | null;
  onCommandChange?: (command: PromptCommand | null) => void;
  disabled?: boolean;
  busy?: boolean;
  onQueue?: (text: string, command: PromptCommand | null) => void;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;

  models?: PromptModel[];
  /** Name of the model selected at first. */
  defaultModel?: string;
  placeholder?: string;
  /** One line above the box, e.g. a promo. Pass "" to hide the header. */
  headerText?: string;
  /** Label of the header button, which switches to `promotedModel`. */
  headerAction?: string;
  /** The model the header talks about; its icon leads the header. */
  promotedModel?: string;
  /**
   * Sends the message. Return a promise to show the Stop button until it
   * settles; `signal` aborts when the user presses Stop. Without it, the
   * component plays a short pretend reply so the demo feels alive.
   */
  onSubmit?: (
    value: string,
    model: string,
    options: {
      /** The effort level, or null for a model without one. */
      effort: string | null;
      files: File[];
      signal: AbortSignal;
      command: PromptCommand | null;
    },
  ) => unknown;
  /** Shown when the message starts with "/". Pass [] to turn the menu off. */
  commands?: PromptCommand[];
  /** Called when the user presses Stop while a reply is in progress. */
  onStop?: () => void;
  /** Called with the files picked, dropped or pasted into the prompt. */
  onAttach?: (files: FileList | File[]) => void;
  /** 입력칸의 가장 낮은 높이(px). 한 줄 입력창은 낮춰 씁니다. */
  minHeight?: number;
  className?: string;
}

const DEFAULT_COMMANDS: PromptCommand[] = [
  {
    id: "summarize",
    label: "Summarize",
    description: "Shorten text or files",
    icon: <AlignLeft className="size-4" />,
  },
  {
    id: "translate",
    label: "Translate",
    description: "Into another language",
    icon: <Languages className="size-4" />,
  },
  {
    id: "explain",
    label: "Explain",
    description: "Step by step, in plain words",
    icon: <Lightbulb className="size-4" />,
  },
  {
    id: "code",
    label: "Write code",
    description: "Functions, tests and fixes",
    icon: <Code2 className="size-4" />,
  },
];

const DEFAULT_MODELS: PromptModel[] = [
  {
    name: "Claude Opus 5.5",
    description: "Most capable, for complex work",
    efforts: ["Low", "Medium", "High", "Max"],
    defaultEffort: "High",
  },
  {
    name: "Claude Sonnet 5.5",
    description: "Fast and smart for everyday tasks",
    efforts: ["Low", "Medium", "High", "Max"],
    defaultEffort: "Medium",
  },
  {
    name: "Claude Fable 5.1",
    description: "Newest model, free to try this weekend",
    efforts: ["Low", "Medium", "High"],
    defaultEffort: "Medium",
  },
  {
    name: "Claude Haiku 5.5",
    description: "Fastest, no thinking step",
  },
];

/** Hints for the usual effort names; other names show without one. */
const EFFORT_HINTS: Record<string, string> = {
  Minimal: "Skips reasoning almost entirely",
  Low: "Answers right away",
  Medium: "Thinks briefly first",
  High: "Thinks longer on hard problems",
  Max: "No limit on thinking",
};

const effortsOf = (model: PromptModel | undefined) => model?.efforts ?? [];

const startEffort = (model: PromptModel | undefined) => {
  const efforts = effortsOf(model);
  if (efforts.length === 0) {
    return null;
  }
  return model?.defaultEffort && efforts.includes(model.defaultEffort)
    ? model.defaultEffort
    : (efforts.at(-1) ?? null);
};

/**
 * The effort to keep when switching models: the same level if the new model
 * has it, otherwise the one at the same height on its scale.
 */
function carryEffort(
  from: PromptModel | undefined,
  to: PromptModel,
  effort: string | null,
) {
  const next = effortsOf(to);
  if (next.length === 0) {
    return null;
  }
  if (effort && next.includes(effort)) {
    return effort;
  }
  const previous = effortsOf(from);
  if (!effort || previous.length < 2) {
    return startEffort(to);
  }
  const share = previous.indexOf(effort) / (previous.length - 1);
  return next[Math.round(share * (next.length - 1))] ?? startEffort(to);
}

// Decorative: the icon sits next to the model name, which carries the label.
const CLAUDE_ICON = (
  <svg
    aria-hidden="true"
    fill="#D57156"
    height="1em"
    style={{ flex: "none", lineHeight: "1" }}
    viewBox="0 0 256 257"
    width="1em"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="m50.228 170.321 50.357-28.257.843-2.463-.843-1.361h-2.462l-8.426-.518-28.775-.778-24.952-1.037-24.175-1.296-6.092-1.297L0 125.796l.583-3.759 5.12-3.434 7.324.648 16.202 1.101 24.304 1.685 17.629 1.037 26.118 2.722h4.148l.583-1.685-1.426-1.037-1.101-1.037-25.147-17.045-27.22-18.017-14.258-10.37-7.713-5.25-3.888-4.925-1.685-10.758 7-7.713 9.397.649 2.398.648 9.527 7.323 20.35 15.75L94.817 91.9l3.889 3.24 1.555-1.102.195-.777-1.75-2.917-14.453-26.118-15.425-26.572-6.87-11.018-1.814-6.61c-.648-2.723-1.102-4.991-1.102-7.778l7.972-10.823L71.42 0 82.05 1.426l4.472 3.888 6.61 15.101 10.694 23.786 16.591 32.34 4.861 9.592 2.592 8.879.973 2.722h1.685v-1.556l1.36-18.211 2.528-22.36 2.463-28.776.843-8.1 4.018-9.722 7.971-5.25 6.222 2.981 5.12 7.324-.713 4.73-3.046 19.768-5.962 30.98-3.889 20.739h2.268l2.593-2.593 10.499-13.934 17.628-22.036 7.778-8.749 9.073-9.657 5.833-4.601h11.018l8.1 12.055-3.628 12.443-11.342 14.388-9.398 12.184-13.48 18.147-8.426 14.518.778 1.166 2.01-.194 30.46-6.481 16.462-2.982 19.637-3.37 8.88 4.148.971 4.213-3.5 8.62-20.998 5.184-24.628 4.926-36.682 8.685-.454.324.519.648 16.526 1.555 7.065.389h17.304l32.21 2.398 8.426 5.574 5.055 6.805-.843 5.184-12.962 6.611-17.498-4.148-40.83-9.721-14-3.5h-1.944v1.167l11.666 11.406 21.387 19.314 26.767 24.887 1.36 6.157-3.434 4.86-3.63-.518-23.526-17.693-9.073-7.972-20.545-17.304h-1.36v1.814l4.73 6.935 25.017 37.59 1.296 11.536-1.814 3.76-6.481 2.268-7.13-1.297-14.647-20.544-15.1-23.138-12.185-20.739-1.49.843-7.194 77.448-3.37 3.953-7.778 2.981-6.48-4.925-3.436-7.972 3.435-15.749 4.148-20.544 3.37-16.333 3.046-20.285 1.815-6.74-.13-.454-1.49.194-15.295 20.999-23.267 31.433-18.406 19.702-4.407 1.75-7.648-3.954.713-7.064 4.277-6.286 25.47-32.405 15.36-20.092 9.917-11.6-.065-1.686h-.583L44.07 198.125l-12.055 1.555-5.185-4.86.648-7.972 2.463-2.593 20.35-13.999-.064.065Z" />
  </svg>
);

const getModelIcon = (model: string) =>
  model.startsWith("Claude") ? (
    CLAUDE_ICON
  ) : (
    <Bot aria-hidden="true" className="h-4 w-4 opacity-50" />
  );

const DEMO_REPLY_MS = 2400;
const WHITESPACE = /\s/;

const formatSize = (bytes: number) => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const waitFor = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const id = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(id);
        resolve();
      },
      { once: true },
    );
  });

function AttachmentChip({
  attachment,
  onRemove,
}: {
  attachment: PromptAttachment;
  onRemove: () => void;
}) {
  const { file } = attachment;
  const isImage = file.type.startsWith("image/");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Object URLs are created after mount and revoked on unmount, so a
  // removed chip doesn't keep its image in memory.
  useEffect(() => {
    if (!isImage) {
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file, isImage]);

  return (
    <motion.li
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      className="flex h-11 max-w-52 items-center gap-2 rounded-(--radius-16) bg-[color-mix(in_srgb,var(--text)_3%,transparent)] py-1 pr-1.5 pl-1 ring-1 ring-[color-mix(in_srgb,var(--text)_5%,transparent)]  "
      exit={{
        opacity: 0,
        filter: "blur(2px)",
        transition: { duration: MOTION_DURATION.micro, ease: EASE_STANDARD },
      }}
      initial={{ opacity: 0, y: 4, filter: "blur(2px)" }}
      layout="position"
      transition={{ duration: MOTION_DURATION.enter, ease: EASE_STANDARD }}
    >
      <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-(--radius-8) bg-[color-mix(in_srgb,var(--text)_5%,transparent)] text-[var(--text-tertiary)]  ">
        {previewUrl ? (
          // biome-ignore lint/performance/noImgElement: object URL preview, nothing to optimise
          <img
            alt=""
            className="size-full object-cover"
            height={36}
            src={previewUrl}
            width={36}
          />
        ) : (
          <FileText aria-hidden="true" className="size-4" />
        )}
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-[var(--text)] kn-caption1 ">
          {file.name}
        </span>
        <span className="block kn-caption2 text-[var(--text-tertiary)] tabular-nums ">
          {formatSize(file.size)}
        </span>
      </span>
      <button
        aria-label={t("{name} 첨부 해제", { name: file.name })}
        className="flex size-6 shrink-0 items-center justify-center rounded-(--radius-8) text-[var(--text-tertiary)] transition-colors duration-(--motion-duration-micro) hover:bg-[color-mix(in_srgb,var(--text)_5%,transparent)] hover:text-[var(--text)] focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-[var(--brand)]   "
        onClick={onRemove}
        type="button"
      >
        <X aria-hidden="true" className="size-3.5" />
      </button>
    </motion.li>
  );
}

/** Bolds the part of the label the user has typed after "/". */
function MatchedLabel({ label, query }: { label: string; query: string }) {
  const start = query ? label.toLowerCase().indexOf(query) : -1;
  if (start < 0) {
    return <>{label}</>;
  }
  const end = start + query.length;
  return (
    <>
      {label.slice(0, start)}
      <span className="font-medium text-[var(--text)] ">
        {label.slice(start, end)}
      </span>
      {label.slice(end)}
    </>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-4 min-w-4 items-center justify-center rounded-(--radius-4) bg-[color-mix(in_srgb,var(--text)_5%,transparent)] px-1 font-sans kn-caption2 text-[var(--text-secondary)]  ">
      {children}
    </kbd>
  );
}

function CommandMenu({
  id,
  commands,
  query,
  activeIndex,
  onHover,
  onSelect,
}: {
  id: string;
  commands: PromptCommand[];
  query: string | null;
  activeIndex: number;
  onHover: (index: number) => void;
  onSelect: (command: PromptCommand) => void;
}) {
  // Opened by typing, so it only fades: nothing travels between the
  // keystroke and the list.
  return (
    <motion.div
      animate={{ opacity: 1 }}
      className="absolute inset-x-0 bottom-full z-10 mb-2 rounded-(--radius-16) bg-[var(--surface-raised)] p-1 shadow-[0_8px_24px_-8px_rgb(var(--semantic-foreground-neutral-primary-rgb)/0.18)] ring-1 ring-[color-mix(in_srgb,var(--text)_10%,transparent)]  "
      exit={{ opacity: 0, transition: { duration: MOTION_DURATION.micro } }}
      initial={{ opacity: 0 }}
      transition={{ duration: MOTION_DURATION.micro, ease: EASE_STANDARD }}
    >
      {/* The highlight follows the keyboard instantly, without a transition. */}
      <div
        aria-label={t("요청 종류")}
        className="max-h-[min(420px,52dvh)] overflow-y-auto"
        id={id}
        role="listbox"
      >
        {commands.map((command, i) => (
          // biome-ignore lint/a11y/useKeyWithClickEvents: options are driven from the textarea with the arrow keys
          <div
            aria-selected={i === activeIndex}
            className={cn(
              "flex min-h-9 cursor-pointer items-start gap-2 rounded-(--radius-12) px-2 py-1.5",
              i === activeIndex &&
                "bg-[color-mix(in_srgb,var(--text)_5%,transparent)] ",
            )}
            id={`${id}-${command.id}`}
            key={command.id}
            onClick={() => onSelect(command)}
            onMouseDown={(e) => e.preventDefault()}
            onPointerMove={() => onHover(i)}
            role="option"
            tabIndex={-1}
          >
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center text-[var(--text-tertiary)]  [&_svg]:size-4">
              {command.icon ?? <Slash />}
            </span>
            <span className="flex min-w-0 flex-1 flex-col leading-snug">
              <span className="text-[var(--text-secondary)] kn-label1 ">
                <MatchedLabel label={command.label} query={query ?? ""} />
              </span>
              {command.description && (
                <span className="break-keep text-[var(--text-tertiary)] kn-caption1 ">
                  {command.description}
                </span>
              )}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1 flex items-center gap-3 border-[color-mix(in_srgb,var(--text)_5%,transparent)] border-t px-2 pt-1.5 pb-1 kn-caption2 text-[var(--text-tertiary)]  ">
        <span className="flex items-center gap-1">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          {t("이동")}
        </span>
        <span className="flex items-center gap-1">
          <Kbd>↵</Kbd>
          {t("선택")}
        </span>
        <span className="flex items-center gap-1">
          <Kbd>esc</Kbd>
          {t("닫기")}
        </span>
      </div>
    </motion.div>
  );
}

function CommandPill({
  command,
  onRemove,
}: {
  command: PromptCommand;
  onRemove: () => void;
}) {
  return (
    <motion.li
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      className="flex h-8 items-center gap-1.5 rounded-(--radius-full) bg-[color-mix(in_srgb,var(--brand)_10%,transparent)] pr-1.5 pl-2.5 font-medium text-[var(--brand)] kn-caption1 ring-1 ring-[color-mix(in_srgb,var(--brand)_20%,transparent)]"
      exit={{
        opacity: 0,
        filter: "blur(2px)",
        transition: { duration: MOTION_DURATION.micro, ease: EASE_STANDARD },
      }}
      initial={{ opacity: 0, y: 4, filter: "blur(2px)" }}
      layout="position"
      transition={{ duration: MOTION_DURATION.enter, ease: EASE_STANDARD }}
    >
      {command.icon ? (
        <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center [&_svg]:size-3.5">
          {command.icon}
        </span>
      ) : (
        <span aria-hidden="true" className="opacity-60">
          /
        </span>
      )}
      <span className="truncate">{command.label}</span>
      <button
        aria-label={t("{label} 선택 해제", { label: command.label })}
        className="flex size-5 items-center justify-center rounded-(--radius-full) transition-colors duration-(--motion-duration-micro) hover:bg-[color-mix(in_srgb,var(--brand)_12%,transparent)] focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-[var(--brand)]"
        onClick={onRemove}
        type="button"
      >
        <X aria-hidden="true" className="size-3" />
      </button>
    </motion.li>
  );
}

function SendButton({
  responding,
  canSend,
  onSend,
  onStop,
}: {
  responding: boolean;
  canSend: boolean;
  onSend: () => void;
  onStop: () => void;
}) {
  // One button with two faces. The faces crossfade with a little blur, so
  // Send turning into Stop reads as the same control changing state.
  const face =
    "absolute inset-0 flex items-center justify-center transition-[opacity,filter] duration-(--motion-duration-enter) ease-(--motion-ease-standard)";
  return (
    <button
      data-slot="ai-prompt-send"
      aria-label={responding ? t("답변 중단") : t("질문 보내기")}
      className={cn(
        "relative size-8 shrink-0 rounded-(--radius-full)",
        "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--brand)_60%,transparent)]",
        "transition-[background-color,color] duration-(--motion-duration-micro) ease-(--motion-ease-standard)",
        // Fills in once there is something to send, so the button says
        // "ready" before it is pressed. Stop keeps the same fill.
        responding || canSend
          ? "bg-[var(--text)] text-[var(--surface-raised)] hover:bg-[color-mix(in_srgb,var(--text)_80%,transparent)]   "
          : "bg-[color-mix(in_srgb,var(--text)_5%,transparent)] text-[var(--text-tertiary)]  ",
      )}
      disabled={!(responding || canSend)}
      onClick={responding ? onStop : onSend}
      type="button"
    >
      <span
        aria-hidden="true"
        className={cn(
          face,
          responding ? "opacity-0 blur-[2px]" : "opacity-100 blur-0",
        )}
      >
        <ArrowUp className="size-4" strokeWidth={2.25} />
      </span>
      <span
        aria-hidden="true"
        className={cn(
          face,
          responding ? "opacity-100 blur-0" : "opacity-0 blur-[2px]",
        )}
      >
        <span className="size-2.5 rounded-(--radius-4) bg-current" />
      </span>
    </button>
  );
}

export function PromoHeader({
  model,
  text,
  action,
  canSwitch,
  inUse,
  onAction,
}: {
  model: string;
  text: ReactNode;
  action: string;
  /** False when the promoted model is not in the menu: no button then. */
  canSwitch: boolean;
  inUse: boolean;
  onAction: () => void;
}) {
  return (
    <div className="flex h-9 items-center gap-2 pr-1.5 pl-3 kn-caption1">
      <span className="flex size-3.5 shrink-0 items-center justify-center text-[var(--text)]  [&_svg]:size-3.5">
        {getModelIcon(model)}
      </span>
      <p className="min-w-0 flex-1 truncate text-[var(--text-secondary)] ">
        {text}
      </p>
      {action && canSwitch && (
        <button
          className={cn(
            "flex h-6 shrink-0 items-center gap-1 rounded-(--radius-8) px-2 font-medium",
            "transition-[background-color,color] duration-(--motion-duration-micro) ease-(--motion-ease-standard)",
            "focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-[var(--brand)]",
            inUse
              ? "text-[var(--text-tertiary)] "
              : "text-[var(--text)] hover:bg-[color-mix(in_srgb,var(--text)_5%,transparent)]  ",
          )}
          disabled={inUse}
          onClick={onAction}
          type="button"
        >
          {inUse ? (
            <>
              <Check aria-hidden="true" className="size-3" />
              {t("사용 중")}
            </>
          ) : (
            action
          )}
        </button>
      )}
    </div>
  );
}

/** Rising bars, filled up to the current effort, like a signal meter. */
function EffortBars({ count, level }: { count: number; level: number }) {
  return (
    <span aria-hidden="true" className="flex h-3 items-end gap-[2px]">
      {Array.from({ length: count }, (_, i) => (
        <span
          className={cn(
            "w-[3px] rounded-(--radius-4) transition-colors duration-(--motion-duration-enter)",
            i <= level
              ? "bg-[color-mix(in_srgb,var(--text)_80%,transparent)] "
              : "bg-[color-mix(in_srgb,var(--text)_15%,transparent)] ",
          )}
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed bars, never reordered
          key={i}
          style={{ height: `${((i + 1) / count) * 100}%` }}
        />
      ))}
    </span>
  );
}

const ghostButton = cn(
  "flex h-8 items-center gap-1.5 rounded-(--radius-full) px-2.5 text-[var(--text-secondary)] kn-caption1 ",
  "hover:bg-[color-mix(in_srgb,var(--text)_5%,transparent)] hover:text-[var(--text)] data-[state=open]:bg-[color-mix(in_srgb,var(--text)_5%,transparent)] data-[state=open]:text-[var(--text)]",
  "   ",
  "transition-[background-color,color] duration-(--motion-duration-micro) ease-(--motion-ease-standard)",
  "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--brand)_60%,transparent)]",
);

const menuPanel =
  "origin-(--radix-dropdown-menu-content-transform-origin) rounded-(--radius-16) border-[color-mix(in_srgb,var(--text)_10%,transparent)] p-1 shadow-[0_8px_24px_-8px_rgb(var(--semantic-foreground-neutral-primary-rgb)/0.18)]  ";

function ModelMenu({
  models,
  selected,
  onSelect,
}: {
  models: PromptModel[];
  selected: string;
  onSelect: (model: PromptModel) => void;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className={cn(ghostButton, "glass-model-trigger group min-w-0 pr-2")} title={selected} type="button">
          <span className="flex items-center [&_svg]:size-3.5">
            {getModelIcon(selected)}
          </span>
          {/* Only the name swaps; the chevron stays put. */}
          <span className="relative inline-grid min-w-0">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                animate={{ opacity: 1, filter: "blur(0px)" }}
                className="col-start-1 row-start-1 truncate font-medium"
                exit={{ opacity: 0, filter: "blur(2px)" }}
                initial={{ opacity: 0, filter: "blur(2px)" }}
                key={selected}
                transition={{ duration: reduceMotion ? 0 : MOTION_DURATION.exit, ease: EASE_STANDARD }}
              >
                {selected}
              </motion.span>
            </AnimatePresence>
          </span>
          <ChevronDown
            aria-hidden="true"
            className="size-3 opacity-50 transition-transform duration-(--motion-duration-enter) ease-(--motion-ease-standard) group-data-[state=open]:rotate-180"
          />
        </button>
      </DropdownMenuTrigger>
      {/* Opens upward, as the prompt sits at the bottom of a chat, and
          grows out of its trigger. */}
      <DropdownMenuContent
        align="start"
        className={cn(menuPanel, "glass-model-menu w-72")}
        side="top"
        sideOffset={8}
      >
        <DropdownMenuLabel className="px-2 pt-1.5 pb-1 font-normal kn-caption2 text-[var(--text-tertiary)] ">
          {t("모델")}
        </DropdownMenuLabel>
        {models.map((model) => (
          <DropdownMenuItem
            className="flex items-center gap-2.5 rounded-(--radius-12) px-2 py-1.5"
            key={model.name}
            onSelect={() => onSelect(model)}
          >
            <span className="flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5">
              {getModelIcon(model.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[var(--text)] kn-caption1 ">
                {model.name}
              </span>
              {model.description && (
                <span className="glass-model-detail block truncate kn-caption2 text-[var(--text-tertiary)] ">
                  {model.description}
                </span>
              )}
            </span>
            <Check
              aria-hidden="true"
              className={cn(
                "size-3.5 shrink-0 text-[var(--text)] ",
                model.name !== selected && "invisible",
              )}
            />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * How hard the model thinks. A separate control from the model, so it can
 * be turned up for one hard question without opening the model list.
 */
function EffortMenu({
  efforts,
  value,
  onChange,
}: {
  efforts: string[];
  value: string;
  onChange: (effort: string) => void;
}) {
  const level = Math.max(0, efforts.indexOf(value));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          aria-label={t("답변 깊이: {value} · 바꾸기", { value })}
          className={cn(ghostButton, "shrink-0")}
          type="button"
        >
          <EffortBars count={efforts.length} level={level} />
          <span className="tabular-nums">{value}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className={cn(menuPanel, "w-60")}
        side="top"
        sideOffset={8}
      >
        <DropdownMenuLabel className="px-2 pt-1.5 pb-1 font-normal kn-caption2 text-[var(--text-tertiary)] ">
          {t("답변 깊이")}
        </DropdownMenuLabel>
        {/* Highest first, so the list reads like the bars: up is more. */}
        <DropdownMenuRadioGroup onValueChange={onChange} value={value}>
          {[...efforts].reverse().map((effort) => {
            const index = efforts.indexOf(effort);
            return (
              <DropdownMenuRadioItem
                className="flex items-center gap-2.5 rounded-(--radius-12) py-1.5 pr-2 pl-2 [&>span:first-child]:hidden"
                key={effort}
                value={effort}
              >
                <EffortBars count={efforts.length} level={index} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[var(--text)] kn-caption1 ">
                    {effort}
                  </span>
                  {EFFORT_HINTS[effort] && (
                    <span className="block truncate kn-caption2 text-[var(--text-tertiary)] ">
                      {EFFORT_HINTS[effort]}
                    </span>
                  )}
                </span>
                <Check
                  aria-hidden="true"
                  className={cn(
                    "size-3.5 shrink-0 text-[var(--text)] ",
                    effort !== value && "invisible",
                  )}
                />
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function AI_Prompt({
  modelControls,
  leadingControl,
  attachControl,
  header,
  tray,
  value: controlledValue,
  onValueChange,
  selectedModel: controlledModel,
  onModelChange,
  selectedEffort: controlledEffort,
  onEffortChange,
  selectedCommand: controlledCommand,
  onCommandChange,
  disabled = false,
  busy = false,
  onQueue,
  inputRef,
  models = DEFAULT_MODELS,
  defaultModel = "Claude Opus 5.5",
  placeholder = "Ask anything. Type / for commands",
  headerText = "Claude Fable 5.1 is free this weekend",
  headerAction = "Try it",
  promotedModel = "Claude Fable 5.1",
  onSubmit,
  onStop,
  onAttach,
  commands = DEFAULT_COMMANDS,
  minHeight = 56,
  className,
}: AIPromptProps) {
  const [localValue, setLocalValue] = useState("");
  const value = controlledValue ?? localValue;
  const setValue = (next: string) => {
    setLocalValue(next);
    onValueChange?.(next);
  };
  const [localCommand, setLocalCommand] = useState<PromptCommand | null>(null);
  const command =
    controlledCommand === undefined ? localCommand : controlledCommand;
  const setCommand = (next: PromptCommand | null) => {
    setLocalCommand(next);
    onCommandChange?.(next);
  };
  const [menuIndex, setMenuIndex] = useState(0);
  const [menuDismissed, setMenuDismissed] = useState(false);
  const menuId = useId();
  const [attachments, setAttachments] = useState<PromptAttachment[]>([]);
  const [localResponding, setResponding] = useState(false);
  const responding = busy || localResponding;
  const [isDragging, setIsDragging] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const nextIdRef = useRef(0);
  // The last message sent, for ↑ in an empty prompt (as in a terminal).
  const lastSentRef = useRef("");
  const { textareaRef, adjustHeight } = useAutoResizeTextarea({
    minHeight,
    maxHeight: 280,
  });
  // A default that is not in `models` would show a model the menu can't pick.
  const [localModel, setLocalModel] = useState(() =>
    models.some((m) => m.name === defaultModel)
      ? defaultModel
      : (models[0]?.name ?? defaultModel),
  );
  const selectedModel = controlledModel ?? localModel;
  const setSelectedModel = (next: string) => {
    setLocalModel(next);
    onModelChange?.(next);
  };
  const currentModel = models.find((m) => m.name === selectedModel);
  const [localEffort, setLocalEffort] = useState(() =>
    startEffort(currentModel),
  );
  const effort = controlledEffort ?? localEffort;
  const setEffort = (next: string | null) => {
    setLocalEffort(next);
    if (next) onEffortChange?.(next);
  };
  const textareaId = useId();
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    if (inputRef) inputRef.current = textareaRef.current;
  }, [inputRef, textareaRef]);

  const pickModel = (next: PromptModel) => {
    setEffort(carryEffort(currentModel, next, effort));
    setSelectedModel(next.name);
  };

  const addFiles = (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) {
      return;
    }
    if (onAttach) {
      onAttach(files);
      return;
    }
    setAttachments((current) => [
      ...current,
      ...list.map((file) => {
        nextIdRef.current += 1;
        return { id: `attachment-${nextIdRef.current}`, file };
      }),
    ]);
  };

  const removeAttachment = (id: string) => {
    setAttachments((current) => current.filter((a) => a.id !== id));
    textareaRef.current?.focus();
  };

  // "/" at the very start opens the menu; the text after it filters it.
  const slashText =
    !command && value.startsWith("/") && !value.includes("\n")
      ? value.slice(1)
      : null;
  const slashQuery =
    slashText !== null && !WHITESPACE.test(slashText)
      ? slashText.toLowerCase()
      : null;
  const matches = (() => {
    if (slashText === null) return [];
    if (slashQuery !== null) {
      return slashQuery === ""
        ? commands
        : commands
            .map((c, order) => ({
              c,
              order,
              score: Math.max(
                koreanScore(c.label, slashQuery),
                c.description ? koreanScore(c.description, slashQuery) * 0.5 : 0,
              ),
            }))
            .filter((entry) => entry.score > 0)
            .sort((a, b) => b.score - a.score || a.order - b.order)
            .map((entry) => entry.c);
    }
    const trimmed = slashText.trimStart();
    if (!trimmed) return [];
    const lower = trimmed.toLowerCase();
    return commands.filter((c) => {
      const label = c.label.toLowerCase();
      const compact = label.replace(/\s+/g, "");
      if (label.startsWith(lower)) return true;
      if (!c.shortcut) return false;
      return lower.startsWith(`${label} `) || lower.startsWith(`${compact} `);
    });
  })();
  const menuOpen = matches.length > 0 && !menuDismissed;
  const activeIndex = Math.min(menuIndex, matches.length - 1);

  const pickCommand = (picked: PromptCommand) => {
    if (picked.shortcut) {
      setMenuDismissed(true);
      setMenuIndex(0);
      onCommandChange?.(picked);
      return;
    }
    setCommand(picked);
    setValue("");
    setMenuIndex(0);
    adjustHeight(true);
    textareaRef.current?.focus();
  };

  // A dropped screenshot with no text is still a message.
  const canSend =
    (value.trim().length > 0 || attachments.length > 0) &&
    !responding &&
    !disabled;

  const submit = async () => {
    if (!canSend) {
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    const files = attachments.map((a) => a.file);
    const sentCommand = command;
    lastSentRef.current = value;
    setValue("");
    setAttachments([]);
    setCommand(null);
    adjustHeight(true);
    setResponding(true);
    try {
      await (onSubmit
        ? onSubmit(value, selectedModel, {
            effort,
            files,
            signal: controller.signal,
            command: sentCommand,
          })
        : waitFor(DEMO_REPLY_MS, controller.signal));
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setResponding(false);
      }
    }
  };

  const stop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setResponding(false);
    onStop?.();
    textareaRef.current?.focus();
  };

  const handleMenuKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      setMenuIndex((activeIndex + step + matches.length) % matches.length);
      return true;
    }
    if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      pickCommand(matches[activeIndex]);
      return true;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setMenuDismissed(true);
      return true;
    }
    return false;
  };

  // ↑ in an empty prompt brings the last message back to edit.
  const recallLast = () => {
    setValue(lastSentRef.current);
    // After React writes the value: grow to fit, caret at the end.
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      adjustHeight();
      el?.setSelectionRange(el.value.length, el.value.length);
    });
  };

  const handleEmptyKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "ArrowUp" && lastSentRef.current) {
      e.preventDefault();
      recallLast();
      return true;
    }
    // Backspace in an empty prompt takes the command off first.
    if (e.key === "Backspace" && command) {
      e.preventDefault();
      setCommand(null);
      return true;
    }
    return false;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter during IME composition confirms the candidate; it must not submit.
    if (isImeComposing(e)) {
      return;
    }
    if (menuOpen && handleMenuKey(e)) {
      return;
    }
    if (value === "" && handleEmptyKey(e)) {
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (responding && value.trim() && onQueue) {
        onQueue(value, command);
        setValue("");
      } else submit();
    } else if (e.key === "Escape" && responding) {
      e.preventDefault();
      stop();
    }
  };

  const hasFiles = (e: React.DragEvent) =>
    Array.from(e.dataTransfer.types).includes("Files");

  const efforts = effortsOf(currentModel);
  const hasTray = attachments.length > 0 || command !== null || !!tray;

  return (
    <div className={cn("w-full max-w-lg py-4", className)}>
      {/* 12-03: 머리 띠(명령·안내)가 있을 때만 회색 판으로 감싸요. 없으면 입력칸 하나만. */}
      <div
        className={cn(
          (header || headerText) &&
            "rounded-(--radius-16) bg-[color-mix(in_srgb,var(--text)_4%,transparent)] p-1",
        )}
      >
        {header ??
          (headerText && (
            <PromoHeader
              action={headerAction}
              canSwitch={models.some((m) => m.name === promotedModel)}
              inUse={selectedModel === promotedModel}
              model={promotedModel}
              onAction={() => {
                const promoted = models.find((m) => m.name === promotedModel);
                if (promoted) {
                  pickModel(promoted);
                }
                textareaRef.current?.focus();
              }}
              text={headerText}
            />
          ))}
        {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/noNoninteractiveElementInteractions: drop target for files; keyboard users have the attach button */}
        <div
          data-slot="ai-prompt-box"
          className={cn(
            "relative flex flex-col rounded-(--radius-16) bg-[var(--surface-raised)] ring-1 ring-[color-mix(in_srgb,var(--text)_8%,transparent)]  ",
            "shadow-[0_1px_2px_rgb(var(--semantic-foreground-neutral-primary-rgb)/0.04),0_6px_20px_-10px_rgb(var(--semantic-foreground-neutral-primary-rgb)/0.12)]",
            "transition-shadow duration-(--motion-duration-micro) has-[textarea:focus-visible]:ring-[color-mix(in_srgb,var(--text)_20%,transparent)] ",
            isDragging &&
              "ring-[color-mix(in_srgb,var(--brand)_60%,transparent)] ",
          )}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsDragging(false);
            }
          }}
          onDragOver={(e) => {
            if (hasFiles(e)) {
              e.preventDefault();
              setIsDragging(true);
            }
          }}
          onDrop={(e) => {
            if (!hasFiles(e)) {
              return;
            }
            e.preventDefault();
            setIsDragging(false);
            addFiles(e.dataTransfer.files);
          }}
        >
          <AnimatePresence initial={false}>
            {hasTray && (
              <motion.div
                animate={{ height: "auto", opacity: 1 }}
                className="overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                initial={{ height: 0, opacity: 0 }}
                transition={{
                  duration: shouldReduceMotion ? 0 : MOTION_DURATION.enter,
                  ease: EASE_STANDARD,
                }}
              >
                <ul
                  aria-label={t("첨부 자료")}
                  className="flex flex-wrap gap-2 px-3 pt-3"
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    {command && (
                      <CommandPill
                        command={command}
                        key={`command-${command.id}`}
                        onRemove={() => {
                          setCommand(null);
                          textareaRef.current?.focus();
                        }}
                      />
                    )}
                    {attachments.map((attachment) => (
                      <AttachmentChip
                        attachment={attachment}
                        key={attachment.id}
                        onRemove={() => removeAttachment(attachment.id)}
                      />
                    ))}
                  </AnimatePresence>
                  {tray}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
          <label className="sr-only" htmlFor={textareaId}>
            {t("연구 도우미에게 질문")}
          </label>
          <AnimatePresence>
            {menuOpen && (
              <CommandMenu
                activeIndex={activeIndex}
                commands={matches}
                id={menuId}
                onHover={setMenuIndex}
                onSelect={pickCommand}
                query={slashQuery ?? slashText?.trimStart().toLowerCase() ?? null}
              />
            )}
          </AnimatePresence>
          <Textarea
            aria-activedescendant={
              menuOpen ? `${menuId}-${matches[activeIndex].id}` : undefined
            }
            aria-autocomplete="list"
            aria-label={t("연구 도우미에게 질문")}
            // No aria-expanded: a textbox does not support it. The menu is
            // announced through aria-controls and the active option.
            aria-controls={menuOpen ? menuId : undefined}
            // shadow-none and md:text-(length:--typography-body2-fontSize) md:leading-(--typography-body2-lineHeight) beat the shadow-xs and
            // md:text-sm of the current shadcn Textarea. Touch screens get 16px so
            // iOS does not zoom into the field on focus.
            className="min-h-[56px] w-full resize-none rounded-(--radius-0) border-none bg-transparent px-4 pt-3.5 pb-1 kn-fs-body2 text-[var(--text)] leading-relaxed shadow-none placeholder:text-[var(--text-tertiary)] focus-visible:ring-0 focus-visible:ring-offset-0 md:text-(length:--typography-body2-fontSize) md:leading-(--typography-body2-lineHeight) dark:bg-transparent   [@media(pointer:coarse)]:text-base"
            id={textareaId}
            disabled={disabled}
            maxLength={2000}
            onBlur={() => setMenuDismissed(true)}
            onChange={(e) => {
              setValue(e.target.value);
              setMenuDismissed(false);
              setMenuIndex(0);
              adjustHeight();
            }}
            onFocus={() => setMenuDismissed(false)}
            onKeyDown={handleKeyDown}
            onPaste={(e) => {
              if (e.clipboardData.files.length > 0) {
                e.preventDefault();
                addFiles(e.clipboardData.files);
              }
            }}
            placeholder={
              responding
                ? t("답변 중 · Esc 중단 또는 다음 질문")
                : placeholder
            }
            ref={textareaRef}
            value={value}
          />

          <div
            data-slot="ai-prompt-tools"
            className="flex flex-nowrap items-center gap-1 px-2.5 pt-1 pb-2.5"
          >
            {leadingControl}
            {attachControl ?? (
              <label
                className={cn(
                  "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-(--radius-full) ring-1 ring-[color-mix(in_srgb,var(--text)_10%,transparent)] ",
                  "text-[var(--text-secondary)] hover:bg-[color-mix(in_srgb,var(--text)_5%,transparent)] hover:text-[var(--text)]   ",
                  "has-focus-visible:ring-2 has-focus-visible:ring-[color-mix(in_srgb,var(--brand)_60%,transparent)]",
                  "transition-[background-color,color] duration-(--motion-duration-micro) ease-(--motion-ease-standard)",
                )}
                title={t("파일을 첨부하거나 끌어 놓으세요")}
              >
                <input
                  aria-label={t("파일 첨부")}
                  className="sr-only"
                  multiple
                  disabled={disabled}
                  accept=".pdf,.txt,.md"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      addFiles(e.target.files);
                    }
                    // Cleared so picking the same file again still fires.
                    e.target.value = "";
                  }}
                  type="file"
                />
                <Plus aria-hidden="true" className="size-4" />
              </label>
            )}
            {modelControls ?? (
              <>
                <ModelMenu
                  models={models}
                  onSelect={pickModel}
                  selected={selectedModel}
                />
                {efforts.length > 0 && effort && (
                  <EffortMenu
                    efforts={efforts}
                    onChange={setEffort}
                    value={effort}
                  />
                )}
              </>
            )}
            <div data-slot="ai-prompt-space" className="min-w-0 flex-1" />
            <SendButton
              canSend={canSend}
              onSend={submit}
              onStop={stop}
              responding={responding}
            />
          </div>

          {/* Shown while files are dragged over the prompt. */}
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 flex items-center justify-center rounded-(--radius-16) border border-[color-mix(in_srgb,var(--brand)_50%,transparent)] border-dashed bg-[color-mix(in_srgb,var(--surface-raised)_85%,transparent)] text-[var(--brand)] kn-caption1 transition-opacity duration-(--motion-duration-micro)  ",
              isDragging ? "opacity-100" : "opacity-0",
            )}
          >
            {t("파일을 놓으면 첨부해요")}
          </div>
        </div>
      </div>
    </div>
  );
}
