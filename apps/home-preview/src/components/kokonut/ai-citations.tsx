"use client";

/**
 * @author: @kokonutui
 * @description: AI Inline Citations
 * @version: 1.0.0
 * @date: 2026-10-15
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import "./kokonut-tokens.css";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { EASE_STANDARD, MOTION_DURATION } from "@/lib/motion";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export interface CitationSource {
  id: string;
  title: string;
  url: string;
  /** Short site name for the chip, such as `MDN`. Defaults to the host. */
  site?: string;
  /** The passage that backs the claim, shown in the preview. */
  snippet?: string;
  /** Margin: an icon for the record kind, shown instead of the monogram. */
  icon?: React.ReactNode;
  /** Margin: a short label (record kind) shown instead of the host. */
  meta?: string;
}

export interface AnswerPart {
  text: string;
  /** Ids of the sources that back this text. A chip follows it. */
  cite?: string[];
}

interface AICitationsProps {
  /** The answer, split where citations go. Demo content when omitted. */
  parts?: AnswerPart[];
  sources?: CitationSource[];
  className?: string;
  renderAnswer?: (
    citation: (part: number) => React.ReactNode,
  ) => React.ReactNode;
  onOpenSource?: (id: string) => void;
}

const CARD_WIDTH = 288;
const OPEN_DELAY_MS = 120;
const CLOSE_DELAY_MS = 90;
/** After a preview closes, the next one within this window opens at once. */
const WARM_MS = 400;
/** Height to assume for a preview that hasn't been measured yet. */
const CARD_GUESS = 200;
const WWW = /^www\./;
const LAST_WORD = /\S+\s*$/;

const DEMO_SOURCES: CitationSource[] = [
  {
    id: "emil",
    title: "Great animations",
    url: "https://emilkowal.ski/ui/great-animations",
    site: "emilkowal.ski",
    snippet:
      "UI motion should be fast, mostly under 300ms, with an ease-(--motion-ease-standard) curve so movement starts right away. Popovers scale from their trigger.",
  },
  {
    id: "webdev",
    title: "Animations and performance",
    url: "https://web.dev/articles/animations-and-performance",
    site: "web.dev",
    snippet:
      "Stick to transform and opacity where you can. Changing them skips layout and paint, so the compositor can run the animation.",
  },
  {
    id: "mdn-perf",
    title: "CSS and JavaScript animation performance",
    url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/CSS_JavaScript_animation_performance",
    site: "MDN",
    snippet:
      "Properties that trigger layout are expensive to animate. Transforms and opacity can be handed to the GPU.",
  },
  {
    id: "mdn-reduce",
    title: "prefers-reduced-motion",
    url: "https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion",
    site: "MDN",
    snippet:
      "Detects whether the user asked the system to minimize non-essential motion.",
  },
];

const DEMO_PARTS: AnswerPart[] = [
  { text: "Keep the dropdown quick. " },
  {
    text: "Most UI motion should finish in under 300ms, and an ease-(--motion-ease-standard) curve feels faster than ease-(--motion-ease-exit) at the same duration.",
    cite: ["emil"],
  },
  { text: " " },
  {
    text: "Animate only transform and opacity, which the browser can run without layout or paint.",
    cite: ["webdev", "mdn-perf"],
  },
  { text: " " },
  {
    text: "When someone asks for reduced motion, swap the movement for a plain fade.",
    cite: ["mdn-reduce"],
  },
  { text: " Finally, " },
  {
    text: "scale the menu from its trigger rather than its center",
    cite: ["emil"],
  },
  { text: ", so it feels attached to the button that opened it." },
];

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(WWW, "");
  } catch {
    return url;
  }
};
const siteOf = (source: CitationSource) => source.site ?? hostOf(source.url);
/** Margin: record sources show their kind, never an internal href like `#source-1`. */
const metaOf = (source: CitationSource) => source.meta ?? hostOf(source.url);
const isExternal = (url: string) => /^https?:\/\//i.test(url);

function Monogram({
  source,
  className,
}: {
  source: CitationSource;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-(--radius-4) bg-[var(--hover-fill)] font-semibold kn-caption2 text-[var(--text-secondary)] uppercase  ",
        className,
      )}
      data-source-icon={source.icon ? "" : undefined}
    >
      {source.icon ?? siteOf(source).charAt(0)}
    </span>
  );
}

interface Preview {
  /** Index of the cited part the chip belongs to. */
  part: number;
  x: number;
  y: number;
  /** Opens under the chip when there is no room above it on screen. */
  below: boolean;
}

/**
 * Opens a preview after a short hover, and lets it glide from chip to chip
 * without re-entering while the user moves along a sentence.
 */
function usePreview() {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [warm, setWarm] = useState(false);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastClosed = useRef(0);

  const clear = useCallback(() => {
    if (openTimer.current) {
      clearTimeout(openTimer.current);
    }
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
    }
  }, []);

  const show = useCallback(
    (next: Preview, immediate = false) => {
      clear();
      const isWarm =
        preview !== null || Date.now() - lastClosed.current < WARM_MS;
      if (immediate || isWarm) {
        setWarm(preview !== null);
        setPreview(next);
        return;
      }
      openTimer.current = setTimeout(() => {
        setWarm(false);
        setPreview(next);
      }, OPEN_DELAY_MS);
    },
    [preview, clear],
  );

  const hide = useCallback(
    (immediate = false) => {
      clear();
      const close = () => {
        lastClosed.current = Date.now();
        setPreview(null);
      };
      if (immediate) {
        close();
        return;
      }
      closeTimer.current = setTimeout(close, CLOSE_DELAY_MS);
    },
    [clear],
  );

  useEffect(() => clear, [clear]);

  return { preview, warm, show, hide };
}

export default function AICitations({
  parts = DEMO_PARTS,
  sources = DEMO_SOURCES,
  className,
  renderAnswer,
  onOpenSource,
}: AICitationsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { preview, warm, show, hide } = usePreview();
  const [hoveredSource, setHoveredSource] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const previewId = useId();
  const listId = useId();

  const byId = new Map(sources.map((source) => [source.id, source]));
  // Sources numbered in the order the answer first cites them.
  const order: string[] = [];
  for (const part of parts) {
    for (const id of part.cite ?? []) {
      if (!order.includes(id) && byId.has(id)) {
        order.push(id);
      }
    }
  }
  const cited = order
    .map((id) => byId.get(id))
    .filter((source): source is CitationSource => Boolean(source));

  const cardRef = useRef<HTMLDivElement>(null);
  const cardHeight = useRef(CARD_GUESS);
  const place = (index: number, chip: HTMLElement): Preview => {
    const root = rootRef.current?.getBoundingClientRect();
    const rect = chip.getBoundingClientRect();
    const width = Math.min(CARD_WIDTH, root?.width ?? CARD_WIDTH);
    const left = rect.left - (root?.left ?? 0) + rect.width / 2 - width / 2;
    const max = (root?.width ?? width) - width;
    // A chip on the first line of a chat sits under its header: open below
    // rather than get clipped.
    const below = rect.top < cardHeight.current + 16;
    return {
      part: index,
      x: Math.min(Math.max(0, left), Math.max(0, max)),
      y: below
        ? rect.bottom - (root?.top ?? 0) + 8
        : rect.top - (root?.top ?? 0) - 8,
      below,
    };
  };

  // Remember how tall the open preview is, to decide the next one's side.
  useLayoutEffect(() => {
    if (preview && cardRef.current) {
      cardHeight.current = cardRef.current.offsetHeight;
    }
  });

  const active = preview ? parts[preview.part] : null;
  const activeSources = (active?.cite ?? [])
    .map((id) => byId.get(id))
    .filter((source): source is CitationSource => Boolean(source));

  // Escape, or a press anywhere but a chip, closes a preview opened by
  // keyboard or tap. iOS doesn't focus a tapped button, so blur alone would
  // leave a tapped preview open.
  useEffect(() => {
    if (!preview) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        hide(true);
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (!(
        event.target instanceof Element &&
        event.target.closest("[data-citation-chip]")
      )) {
        hide(true);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [preview, hide]);

  const renderCitation = (index: number) => {
    const part = parts[index];
    if (!part) return null;

    const partSources = (part.cite ?? [])
      .map((id) => byId.get(id))
      .filter((source): source is CitationSource => Boolean(source));
    if (partSources.length === 0) {
      // biome-ignore lint/suspicious/noArrayIndexKey: parts are an ordered, static answer
      return <span key={index}>{part.text}</span>;
    }
    const first = partSources[0];
    const isActive = preview?.part === index;
    const isLinked = partSources.some((source) => source.id === hoveredSource);
    // The claim a chip supports lights up while it's previewed.
    const claim = cn(
      "rounded-(--radius-4) decoration-1 underline-offset-4 transition-[background-color,text-decoration-color] duration-(--motion-duration-micro)",
      isActive || isLinked
        ? "bg-[color-mix(in_srgb,var(--selected-fill)_80%,transparent)] underline decoration-[var(--brand)]  dark:decoration-[var(--brand)]"
        : "bg-transparent underline decoration-transparent",
    );
    // The last word rides with the chip, so a chip never starts a
    // line on its own.
    const tail = part.text.match(LAST_WORD)?.[0].trimEnd() ?? "";
    const head = part.text.slice(0, part.text.length - tail.length);
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: parts are an ordered, static answer
      <span key={index}>
        {head && <span className={claim}>{head}</span>}
        <span className="whitespace-nowrap">
          {tail && <span className={claim}>{tail}</span>}
          {"\u00a0"}
          <button
            aria-describedby={isActive ? previewId : undefined}
            aria-label={t("근거: {sources}", {
              sources: partSources.map(siteOf).join(", "),
            })}
            className={cn(
              "inline-flex h-5 translate-y-[-1px] items-center gap-1 rounded-(--radius-full) py-0 pr-1.5 pl-0.5 align-middle font-medium kn-caption2 outline-hidden transition-colors duration-(--motion-duration-micro) focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--brand)_50%,transparent)]",
              isActive || isLinked
                ? "bg-[var(--text)] text-[var(--surface-raised)]  "
                : "bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:bg-[var(--hover-fill)]   ",
            )}
            data-citation-chip=""
            onBlur={() => hide(true)}
            // Focus already opened it for mouse and keyboard; a tap
            // on touch opens it here. Blur or Escape closes it.
            onClick={(event) => show(place(index, event.currentTarget), true)}
            onFocus={(event) => show(place(index, event.currentTarget), true)}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") {
                show(place(index, event.currentTarget));
              }
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") {
                hide();
              }
            }}
            type="button"
          >
            <Monogram className="size-4 rounded-(--radius-full)" source={first} />
            {siteOf(first)}
            {partSources.length > 1 && (
              <span className="opacity-60">+{partSources.length - 1}</span>
            )}
          </button>
        </span>
      </span>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("relative w-full max-w-lg", className)} ref={rootRef}>
        <div className="kn-fs-body2 text-[var(--text)] leading-7 ">
          {renderAnswer
            ? renderAnswer(renderCitation)
            : parts.map((_, index) => renderCitation(index))}
        </div>

        {/* One preview for every chip. It glides between chips once open,
            and fades in fresh after a pause. */}
        <AnimatePresence>
          {preview && activeSources.length > 0 && (
            <motion.div
              animate={{
                opacity: 1,
                scale: 1,
                x: preview.x,
                y: preview.y,
              }}
              className="pointer-events-none absolute top-0 left-0 z-10"
              exit={{ opacity: 0, scale: 0.97 }}
              id={previewId}
              initial={{ opacity: 0, scale: 0.97, x: preview.x, y: preview.y }}
              role="tooltip"
              style={{
                // This box's top edge is the side facing the chip: the
                // card's bottom when it hangs above, its top when below.
                // Either way it grows from there, toward the chip.
                transformOrigin: "50% 0%",
                width: Math.min(
                  CARD_WIDTH,
                  rootRef.current?.offsetWidth ?? CARD_WIDTH,
                ),
              }}
              transition={{
                opacity: { duration: MOTION_DURATION.micro, ease: EASE_STANDARD },
                scale: { duration: MOTION_DURATION.micro, ease: EASE_STANDARD },
                x: warm ? { duration: MOTION_DURATION.enter, ease: EASE_STANDARD } : { duration: 0 },
                y: warm ? { duration: MOTION_DURATION.enter, ease: EASE_STANDARD } : { duration: 0 },
              }}
            >
              <div
                className={cn(
                  "rounded-(--radius-16) bg-[var(--surface-raised)] p-1 shadow-[0_8px_24px_-8px_rgb(var(--semantic-foreground-neutral-primary-rgb)/0.2)] ring-1 ring-[color-mix(in_srgb,var(--text)_10%,transparent)]  ",
                  !preview.below && "-translate-y-full",
                )}
                ref={cardRef}
              >
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.div
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, filter: "blur(2px)" }}
                    initial={{ opacity: 0, filter: "blur(2px)" }}
                    key={preview.part}
                    transition={{ duration: MOTION_DURATION.exit, ease: EASE_STANDARD }}
                  >
                    {activeSources.map((source) => (
                      <div className="rounded-(--radius-12) p-2.5" key={source.id}>
                        <div className="flex items-center gap-1.5 kn-caption1 text-[var(--text-tertiary)] ">
                          <Monogram source={source} />
                          <span className="truncate">{metaOf(source)}</span>
                          <span className="ml-auto shrink-0 tabular-nums">
                            {order.indexOf(source.id) + 1}
                          </span>
                        </div>
                        <p className="mt-1.5 font-medium kn-fs-label1 text-[var(--text)] leading-snug ">
                          {source.title}
                        </p>
                        {source.snippet && (
                          <p className="mt-1 line-clamp-3 kn-fs-caption1 text-[var(--text-tertiary)] leading-relaxed ">
                            {source.snippet}
                          </p>
                        )}
                      </div>
                    ))}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {cited.length > 0 && (
          <div className="mt-4">
            <button
              aria-controls={listId}
              aria-expanded={listOpen}
              className="group/sources flex items-center gap-2 rounded-(--radius-full) py-1 pr-2.5 pl-1 kn-caption1 text-[var(--text-secondary)] outline-hidden transition-colors duration-(--motion-duration-micro) hover:bg-[var(--surface-muted)] focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--brand)_50%,transparent)]  "
              onClick={() => setListOpen((open) => !open)}
              type="button"
            >
              <span className="flex -space-x-1">
                {cited.slice(0, 4).map((source) => (
                  <Monogram
                    className="size-5 rounded-(--radius-full) ring-2 ring-[var(--line)] "
                    key={source.id}
                    source={source}
                  />
                ))}
              </span>
              {t("근거 {count}개", { count: cited.length })}
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "size-3.5 text-[var(--text-tertiary)] transition-transform duration-(--motion-duration-enter) ease-(--motion-ease-standard)",
                  listOpen && "rotate-180",
                )}
              />
            </button>
            <AnimatePresence initial={false}>
              {listOpen && (
                <motion.ol
                  animate={{ height: "auto", opacity: 1 }}
                  className="overflow-hidden"
                  exit={{ height: 0, opacity: 0 }}
                  id={listId}
                  initial={{ height: 0, opacity: 0 }}
                  transition={{ duration: MOTION_DURATION.enter, ease: EASE_STANDARD }}
                >
                  {cited.map((source, index) => (
                    <li className="pt-1 first:pt-2" key={source.id}>
                      <a
                        className="group/source flex items-center gap-2.5 rounded-(--radius-12) px-2 py-1.5 outline-hidden transition-colors duration-(--motion-duration-micro) hover:bg-[var(--surface-muted)] focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--brand)_50%,transparent)] "
                        // Margin: 갈 주소가 없는 근거(첨부 파일·지운 기록)는 목록 안 자리표로 두고, 누르면 보낸 근거를 엽니다.
                        href={source.url || `#${listId}-${index + 1}`}
                        onClick={(event) => {
                          // Margin: ⌘/Ctrl·Shift 클릭은 브라우저가 새 탭·창으로 열게 둡니다.
                          if (
                            source.url.startsWith("/") &&
                            (event.metaKey || event.ctrlKey || event.shiftKey)
                          )
                            return;
                          if (onOpenSource) {
                            event.preventDefault();
                            onOpenSource(source.id);
                          }
                        }}
                        onBlur={() => setHoveredSource(null)}
                        onFocus={() => setHoveredSource(source.id)}
                        onPointerEnter={() => setHoveredSource(source.id)}
                        onPointerLeave={() => setHoveredSource(null)}
                        rel={isExternal(source.url) ? "noopener noreferrer" : undefined}
                        target={isExternal(source.url) ? "_blank" : undefined}
                      >
                        <span className="w-3 shrink-0 text-right kn-caption1 text-[var(--text-tertiary)] tabular-nums">
                          {index + 1}
                        </span>
                        <Monogram source={source} />
                        <span className="min-w-0 flex-1 truncate kn-label1 text-[var(--text)] ">
                          {source.title}
                        </span>
                        <span className="hidden shrink-0 kn-caption1 text-[var(--text-tertiary)] sm:inline ">
                          {metaOf(source)}
                        </span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-[var(--text-tertiary)] transition-colors duration-(--motion-duration-micro) group-hover/source:text-[var(--text-secondary)]  dark:group-hover/source:text-[var(--text-tertiary)]"
                        />
                      </a>
                    </li>
                  ))}
                </motion.ol>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
