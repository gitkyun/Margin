"use client";

/**
 * @author: @dorianbaffier
 * @description: Clip Trimmer
 * @version: 1.0.0
 * @date: 2026-10-16
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import "./kokonut-tokens.css";
import { Pause, Play } from "lucide-react";

import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

function Image({
  fill,
  unoptimized: _unoptimized,
  ...props
}: ComponentProps<"img"> & { fill?: boolean; unoptimized?: boolean }) {
  if (!props.src)
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center text-[var(--text-secondary)]",
          props.className,
        )}
      >
        {props.alt}
      </div>
    );
  return (
    <img
      {...props}
      className={cn(fill && "absolute inset-0 h-full w-full", props.className)}
    />
  );
}

const FRAMES = 10;
// Handles pull to whole seconds within this many px.
const SNAP_PX = 5;

type Part = "start" | "end" | "range" | "seek";

export interface ClipRange {
  start: number;
  end: number;
}

export interface ClipTrimmerProps {
  /**
   * A wide image the demo pans across to stand in for footage. Swap the
   * preview and filmstrip for your own video and frame grabs.
   */
  src?: string;
  alt?: string;
  /** Clip length in seconds. */
  duration?: number;
  defaultRange?: ClipRange;
  /** The shortest clip you can trim to, in seconds. */
  minLength?: number;
  onRangeChange?: (range: ClipRange) => void;
  className?: string;
  disabled?: boolean;
  onReset?: () => void;
  media?: {
    time: number;
    playing: boolean;
    onSeek(time: number): void;
    onToggle(): void;
  };
}

const PANORAMA =
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=2400&h=800&fit=crop&auto=format&q=80";

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

const formatClock = (s: number, showTenths = true) => {
  const tenths = Math.round(s * 10);
  const whole = Math.floor(tenths / 10);
  const clock = `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  return showTenths ? `${clock}.${tenths % 10}` : clock;
};

export default function ClipTrimmer({
  src = PANORAMA,
  alt = "A valley road at dusk",
  duration = 12,
  defaultRange = { start: 2.4, end: 9 },
  minLength = 1,
  onRangeChange,
  className,
  disabled = false,
  onReset,
  media,
}: ClipTrimmerProps) {
  const [range, setRange] = useState<ClipRange>(defaultRange);
  const [localTime, setTime] = useState(defaultRange.start);
  const time = media?.time ?? localTime;
  const [localPlaying, setPlaying] = useState(false);
  const playing = media?.playing ?? localPlaying;
  const [active, setActive] = useState<Part | null>(null);
  const [snapped, setSnapped] = useState<number | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const rangeRef = useRef(range);
  const timeRef = useRef(time);
  const drag = useRef<{
    part: Part;
    x: number;
    from: ClipRange;
    moved: boolean;
  } | null>(null);

  rangeRef.current = range;

  useEffect(() => {
    onRangeChange?.(range);
  }, [range, onRangeChange]);

  // Playback loops inside the kept range.
  useEffect(() => {
    if (!playing || media) {
      return;
    }
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const { start, end } = rangeRef.current;
      let next = timeRef.current + (now - last) / 1000;
      last = now;
      if (next >= end || next < start) {
        next = start;
      }
      timeRef.current = next;
      setTime(next);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, media]);

  const seek = (t: number) => {
    const next = clamp(t, rangeRef.current.start, rangeRef.current.end);
    timeRef.current = next;
    setTime(next);
    media?.onSeek(next);
  };

  const pxPerSecond = () =>
    (stripRef.current?.getBoundingClientRect().width ?? 1) / duration;

  const secondsAt = (clientX: number) => {
    const rect = stripRef.current?.getBoundingClientRect();
    if (!rect) {
      return 0;
    }
    return clamp(((clientX - rect.left) / rect.width) * duration, 0, duration);
  };

  // A handle near a whole second pulls onto it, like a magnet.
  const snap = (t: number) => {
    const whole = Math.round(t);
    if (Math.abs(whole - t) * pxPerSecond() < SNAP_PX) {
      setSnapped(whole);
      return whole;
    }
    setSnapped(null);
    return t;
  };

  const moveHandle = (part: "start" | "end", t: number) => {
    const { start, end } = rangeRef.current;
    const next =
      part === "start"
        ? { start: clamp(snap(t), 0, end - minLength), end }
        : { start, end: clamp(snap(t), start + minLength, duration) };
    rangeRef.current = next;
    setRange(next);
    // The preview shows the frame you're cutting at.
    const at = part === "start" ? next.start : next.end;
    timeRef.current = at;
    setTime(at);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (!event.isPrimary || event.button !== 0 || drag.current) {
      return;
    }
    const target = event.target as HTMLElement;
    const part = (target.closest("[data-part]")?.getAttribute("data-part") ??
      "seek") as Part;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { part, x: event.clientX, from: range, moved: false };
    setActive(part);
    if (part === "start" || part === "end") {
      setPlaying(false);
    } else if (part === "seek") {
      seek(secondsAt(event.clientX));
    }
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) {
      return;
    }
    const dx = event.clientX - d.x;
    if (Math.abs(dx) > 3) {
      d.moved = true;
    }
    if (d.part === "start" || d.part === "end") {
      moveHandle(d.part, d.from[d.part] + dx / pxPerSecond());
    } else if (d.part === "range" && d.moved) {
      const length = d.from.end - d.from.start;
      const start = clamp(
        d.from.start + dx / pxPerSecond(),
        0,
        duration - length,
      );
      const next = { start, end: start + length };
      rangeRef.current = next;
      setRange(next);
      seek(timeRef.current);
    } else if (d.part === "seek") {
      seek(secondsAt(event.clientX));
    }
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) {
      return;
    }
    // A tap inside the kept range moves the playhead.
    if (d.part === "range" && !d.moved) {
      seek(secondsAt(event.clientX));
    }
    if (d.part === "start" || d.part === "end") {
      seek(rangeRef.current.start);
    }
    drag.current = null;
    setActive(null);
    setSnapped(null);
  };

  const handleKeyDown =
    (part: "start" | "end") => (event: KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      const step = event.shiftKey ? 1 : 0.1;
      const moves: Record<string, number> = {
        ArrowLeft: -step,
        ArrowDown: -step,
        ArrowRight: step,
        ArrowUp: step,
        Home: -duration,
        End: duration,
      };
      const move = moves[event.key];
      if (move === undefined) {
        return;
      }
      event.preventDefault();
      const { start, end } = rangeRef.current;
      const from = part === "start" ? start : end;
      const t = Math.round((from + move) * 10) / 10;
      const next =
        part === "start"
          ? { start: clamp(t, 0, end - minLength), end }
          : { start, end: clamp(t, start + minLength, duration) };
      rangeRef.current = next;
      setRange(next);
      seek(part === "start" ? next.start : next.end);
    };

  const togglePlay = () => {
    if (media) {
      media.onToggle();
      return;
    }
    if (!playing && timeRef.current >= range.end - 0.05) {
      seek(range.start);
    }
    setPlaying((p) => !p);
  };

  const pct = (t: number) => (t / duration) * 100;
  const kept = range.end - range.start;
  const trimming = active === "start" || active === "end";
  const tickStep = Math.max(1, Math.ceil(duration / 60));
  const ticks = Array.from(
    { length: Math.floor(duration / tickStep) + 1 },
    (_, i) => i * tickStep,
  );
  const labelEvery = tickStep * 10;

  return (
    <div
      className={cn(
        "w-full max-w-lg select-none rounded-(--radius-24) border border-[var(--line)] bg-[var(--surface-raised)] p-4 text-[var(--text)]   ",
        className,
      )}
    >
      <div className="relative aspect-video overflow-hidden rounded-(--radius-16) bg-[var(--surface-muted)] ">
        <Image
          alt={alt}
          className="pointer-events-none object-cover"
          draggable={false}
          fill
          sizes="(max-width: 512px) 100vw, 512px"
          src={src}
          style={{ objectPosition: `${pct(time)}% 50%` }}
          unoptimized
        />
        <span className="absolute bottom-3 left-3 rounded-(--radius-full) bg-[color-mix(in_srgb,var(--text)_55%,transparent)] px-2.5 py-1 font-medium kn-caption2 text-[var(--surface-raised)] tabular-nums">
          {formatClock(time)}
        </span>
        <button
          aria-label={playing ? t("녹음 구간 정지") : t("녹음 구간 재생")}
          className="absolute right-3 bottom-3 flex size-8 items-center justify-center rounded-(--radius-full) bg-[color-mix(in_srgb,var(--text)_55%,transparent)] text-[var(--surface-raised)] outline-none transition-colors duration-(--motion-duration-micro) ease-(--motion-ease-standard) hover:bg-[color-mix(in_srgb,var(--text)_70%,transparent)] focus-visible:ring-2 focus-visible:ring-[var(--line)]"
          disabled={disabled}
          onClick={togglePlay}
          type="button"
        >
          {playing ? (
            <Pause aria-hidden className="size-3.5" fill="currentColor" />
          ) : (
            <Play
              aria-hidden
              className="size-3.5 translate-x-px"
              fill="currentColor"
            />
          )}
        </button>
      </div>

      <div className="mt-5 px-4">
        <div
          className="relative h-14 cursor-pointer touch-none"
          onLostPointerCapture={endDrag}
          onPointerCancel={endDrag}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          ref={stripRef}
        >
          {/* Filmstrip: one wide shot, cut into frames. */}
          <div className="absolute inset-0 flex overflow-hidden rounded-(--radius-12) bg-[var(--hover-fill)] ">
            {Array.from({ length: FRAMES }, (_, i) => (
              <div
                className="relative h-full flex-1 border-[color-mix(in_srgb,var(--text)_10%,transparent)] border-r last:border-r-0"
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed frame slots
                key={i}
              >
                <Image
                  alt=""
                  className="pointer-events-none object-cover"
                  draggable={false}
                  fill
                  sizes="64px"
                  src={src}
                  style={{
                    objectPosition: `${(i / (FRAMES - 1)) * 100}% 50%`,
                  }}
                  unoptimized
                />
              </div>
            ))}
          </div>

          {/* What gets cut is dimmed. Full-width layers moved by transform. */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-(--radius-12)">
            <div
              className="absolute inset-0 bg-[color-mix(in_srgb,var(--surface-raised)_75%,transparent)] "
              style={{ transform: `translateX(${pct(range.start) - 100}%)` }}
            />
            <div
              className="absolute inset-0 bg-[color-mix(in_srgb,var(--surface-raised)_75%,transparent)] "
              style={{ transform: `translateX(${pct(range.end)}%)` }}
            />
          </div>

          {/* Playhead */}
          <div
            className={cn(
              "pointer-events-none absolute -inset-y-1 left-0 w-full transition-opacity duration-(--motion-duration-micro) ease-(--motion-ease-standard)",
              trimming ? "opacity-0" : "opacity-100",
            )}
            style={{ transform: `translateX(${pct(time)}%)` }}
          >
            <div className="relative h-full w-px -translate-x-1/2 bg-[var(--text)] ">
              <span className="absolute -top-0.5 left-1/2 size-[7px] -translate-x-1/2 rounded-(--radius-full) bg-[var(--text)] " />
            </div>
          </div>

          {/* Kept range: the frame, its two handles and the drag area. */}
          <div
            className={cn(
              "absolute inset-y-0 border-[var(--brand)] border-y-[3px]",
              active === "range" ? "cursor-grabbing" : "cursor-grab",
            )}
            data-part="range"
            style={{
              left: `${pct(range.start)}%`,
              width: `${pct(kept)}%`,
            }}
          >
            {(["start", "end"] as const).map((part) => (
              <div
                aria-label={part === "start" ? t("시작 위치") : t("끝 위치")}
                aria-valuemax={duration}
                aria-valuemin={0}
                aria-valuenow={Math.round(range[part] * 10) / 10}
                aria-valuetext={t("{seconds}초", {
                  seconds: range[part].toFixed(1),
                })}
                className={cn(
                  "group absolute -inset-y-[3px] flex w-4 cursor-ew-resize items-center justify-center bg-[var(--brand)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--line-strong)] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950",
                  part === "start"
                    ? "-left-4 rounded-l-(--radius-12)"
                    : "-right-4 rounded-r-(--radius-12)",
                )}
                data-part={part}
                key={part}
                onKeyDown={handleKeyDown(part)}
                role="slider"
                tabIndex={disabled ? -1 : 0}
                aria-disabled={disabled || undefined}
              >
                <span
                  className={cn(
                    "h-5 w-[3px] rounded-(--radius-full) bg-[color-mix(in_srgb,var(--surface-raised)_60%,transparent)] transition-colors duration-(--motion-duration-micro) ease-(--motion-ease-standard)",
                    active === part && "bg-[var(--surface-raised)]",
                  )}
                />
                {/* The exact cut point, while trimming. */}
                <span
                  className={cn(
                    "pointer-events-none absolute -top-8 rounded-(--radius-10) bg-[var(--text)] px-1.5 py-0.5 kn-caption2 text-[var(--surface-raised)] tabular-nums transition-opacity duration-(--motion-duration-micro) ease-(--motion-ease-standard)  ",
                    active === part ? "opacity-100" : "opacity-0",
                  )}
                >
                  {formatClock(range[part])}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Ruler: whole seconds, the one a handle snapped to lights up. */}
        <div aria-hidden className="clip-ruler relative mt-2 h-5">
          {ticks.map((s) => (
            <span
              className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
              key={s}
              style={{ left: `${pct(s)}%` }}
            >
              <span
                className={cn(
                  "w-px transition-colors duration-(--motion-duration-micro) ease-(--motion-ease-standard)",
                  s % labelEvery === 0 ? "h-2" : "h-1",
                  snapped === s
                    ? "bg-[var(--brand)]"
                    : "bg-[var(--hover-fill)] ",
                )}
              />
              {s % labelEvery === 0 && (
                <span
                  className={cn(
                    "clip-ruler-label mt-0.5 kn-caption2 tabular-nums transition-colors duration-(--motion-duration-micro) ease-(--motion-ease-standard)",
                    s % (labelEvery * 2) !== 0 && "is-dense",
                    snapped === s
                      ? "text-[var(--brand)] "
                      : "text-[var(--text-tertiary)] ",
                  )}
                >
                  {formatClock(s, false)}
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 px-1 kn-label1">
        <p className="text-[var(--text-tertiary)] tabular-nums ">
          <span className="font-medium text-[var(--text)] ">
            {formatClock(kept)}
          </span>{" "}
          / {formatClock(duration)}
        </p>
        <button
          className="rounded-(--radius-full) px-3 py-1 kn-caption1 text-[var(--text-tertiary)] outline-none transition-colors duration-(--motion-duration-micro) ease-(--motion-ease-standard) hover:bg-[var(--surface-muted)] hover:text-[var(--text)] focus-visible:ring-2 focus-visible:ring-[var(--line-strong)] disabled:pointer-events-none disabled:opacity-40   "
          disabled={range.start === 0 && range.end === duration}
          onClick={() => {
            const full = { start: 0, end: duration };
            rangeRef.current = full;
            setRange(full);
            seek(0);
            onReset?.();
          }}
          type="button"
        >
          {t("구간 초기화")}
        </button>
      </div>
    </div>
  );
}
