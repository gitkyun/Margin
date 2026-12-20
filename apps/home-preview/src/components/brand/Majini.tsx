import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMediaQuery } from "@/lib/use-media-query";
import { useMajiniColor } from "@/lib/majini-color";
import { majiniRenderer, paletteVector } from "./majini-engine";
import { majiniMotion, type ColorChange, type MajiniMood } from "./majini-motion";
import type { MajiniColor } from "./majini-palette";

/* ───────── 모든 마진이가 함께 쓰는 한 개의 프레임 시계 ─────────
   보이는 자리만, 창이 앞에 있을 때만 그려요. 평소에는 초당 30장, 한 번 하는 움직임(회전·반응) 동안만 60장. */

type Slot = { frame: (now: number) => boolean };
const slots = new Set<Slot>();
let raf = 0;

function loop(now: number) {
  raf = 0;
  if (typeof document !== "undefined" && document.hidden) return;
  let again = false;
  for (const slot of slots) if (slot.frame(now)) again = true;
  if (again) raf = requestAnimationFrame(loop);
}
function wake() {
  if (!raf && typeof requestAnimationFrame !== "undefined") raf = requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) wake();
  });
}

/** 평소 30fps. 화면 주기(60Hz면 16.7ms)가 조금만 흔들려도 한 장 건너뛰어 20fps가 되지 않게 2ms 여유를 둬요. */
const IDLE_FRAME_MS = 1000 / 30 - 2;
/** 한 번 하는 움직임(색 바꾸며 돌기 등) 중에는 60fps. 120Hz 화면에서도 60번만 그려요(조금 여유를 둠). */
const BUSY_FRAME_MS = 1000 / 60 - 2;
let seed = 0;

export type MajiniProps = {
  /** 비우면 설정에서 고른 색을 따라가요. */
  color?: MajiniColor;
  mood?: MajiniMood;
  /** 화면에 차지하는 정사각형 한 변(px) */
  size?: number;
  /** false면 한 장만 그려 두고 움직이지 않아요(작은 자리·목록용). */
  animate?: boolean;
  /** 포인터를 눈으로 따라봐요. 크게 보이는 한두 자리에만 씁니다. */
  follow?: boolean;
  /**
   * 정해 둔 곳을 바라봐요([가로, 세로], -1~1, 오른쪽·위가 +). 주면 `follow`보다 앞서요.
   * 값이 바뀌면 눈이 그쪽으로 천천히 옮겨 가요(온보딩에서 장면이 바뀔 때).
   */
  look?: readonly [number, number];
  className?: string;
};

/**
 * 연구 도우미 캐릭터 마진이. 꾸밈 요소라 화면 읽기 프로그램에는 숨기고,
 * 상태는 언제나 옆의 글자가 알려 줘요(캐릭터만으로 상태를 전하지 않기).
 */
export function Majini({
  color,
  mood = "idle",
  size = 64,
  animate = true,
  follow = false,
  look,
  className = "",
}: MajiniProps) {
  const chosen = useMajiniColor();
  const resolved = color ?? chosen;
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hostRef = useRef<HTMLSpanElement>(null);
  const [fallback, setFallback] = useState(false);

  // 그리기에 필요한 값은 ref에 두고 프레임 시계가 읽어요(렌더를 다시 하지 않게).
  const state = useRef({
    phase: (seed = (seed + 1) % 97) * 0.731,
    origin: 0,
    color: resolved,
    palette: paletteVector(resolved),
    /** 마지막으로 그린 색. 도는 중에 또 바꾸면 여기서부터 이어 바꿔요. */
    shown: paletteVector(resolved),
    change: null as ColorChange | null,
    /** 지난 프레임에 한 번 하는 움직임이 진행 중이었는지(그리기 간격을 정해요) */
    busy: false,
    mood,
    moodSince: -10,
    look: [0, 0] as [number, number],
    lookTarget: [0, 0] as [number, number],
    visible: false,
    dirty: true,
    last: 0,
    animate,
    still: reduced,
    size,
  });
  const s = state.current;
  s.animate = animate;
  s.still = reduced;
  s.size = size;

  const now = () => performance.now() / 1000 - s.origin;

  // 색이 바뀌면 한 바퀴 돌며(움직임 줄이기면 겹치며) 바꿔요.
  useEffect(() => {
    if (resolved === s.color) return;
    s.change = { from: s.shown, to: paletteVector(resolved), start: now() };
    s.color = resolved;
    s.palette = paletteVector(resolved);
    s.dirty = true;
    wake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolved]);

  useEffect(() => {
    if (mood === s.mood) return;
    s.mood = mood;
    s.moodSince = now();
    s.dirty = true;
    wake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mood]);

  useEffect(() => {
    s.dirty = true;
    wake();
  }, [animate, reduced, size, s]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    const renderer = majiniRenderer();
    const ctx = canvas.getContext("2d");
    if (!renderer || !ctx) {
      setFallback(true);
      return;
    }
    s.origin = performance.now() / 1000 - s.phase * 3;

    const slot: Slot = {
      frame(ms) {
        if (!s.visible) return false;
        const moving = s.animate && !s.still;
        if (!moving && !s.dirty && !s.change) return false;
        const gap = s.busy || s.change ? BUSY_FRAME_MS : IDLE_FRAME_MS;
        if (moving && !s.dirty && ms - s.last < gap) return true;
        s.last = ms;
        // 포인터 쪽으로 천천히(약 0.25초) 따라가요.
        s.look[0] += (s.lookTarget[0] - s.look[0]) * 0.16;
        s.look[1] += (s.lookTarget[1] - s.look[1]) * 0.16;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const px = s.size * dpr;
        const { pose, busy } = majiniMotion({
          t: now(),
          phase: s.phase,
          mood: s.mood,
          moodSince: s.moodSince,
          palette: s.palette,
          change: s.change,
          look: s.look,
          still: s.still || !s.animate,
          px,
        });
        if (!renderer.draw(pose, px, ctx)) {
          setFallback(true);
          return false;
        }
        s.dirty = false;
        s.busy = busy;
        s.shown = pose.palette;
        if (!busy && s.change && now() - s.change.start > 2) s.change = null;
        const following = Math.abs(s.lookTarget[0] - s.look[0]) + Math.abs(s.lookTarget[1] - s.look[1]) > 0.01;
        return moving || busy || following;
      },
    };
    slots.add(slot);

    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            s.visible = entry.isIntersecting;
            if (s.visible) {
              s.dirty = true;
              wake();
            }
          });
    if (observer) observer.observe(host);
    else s.visible = true;
    wake();
    return () => {
      slots.delete(slot);
      observer?.disconnect();
    };
  }, [s]);

  // 정해 둔 곳 바라보기. 움직임 줄이기에서는 옮겨 가지 않고 바로 그 자리를 봐요.
  const lookX = look?.[0];
  const lookY = look?.[1];
  useEffect(() => {
    if (lookX === undefined || lookY === undefined) return;
    const target: [number, number] = [
      Math.max(-1, Math.min(1, lookX)),
      Math.max(-1, Math.min(1, lookY)),
    ];
    s.lookTarget = target;
    // 한 장만 그리는 자리(움직임 줄이기·작은 크기)는 옮겨 가는 프레임이 없어 바로 그 자리를 봐요.
    if (reduced || !s.animate) s.look = [...target];
    s.dirty = true;
    wake();
  }, [lookX, lookY, reduced, s]);

  // 포인터 따라보기: 캐릭터 중심에서 화면 반 폭쯤 떨어지면 끝까지 돌아봐요.
  useEffect(() => {
    if (lookX !== undefined) return;
    if (!follow || reduced) {
      s.lookTarget = [0, 0];
      return;
    }
    const host = hostRef.current;
    if (!host) return;
    const onMove = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height * 0.45;
      const reach = Math.max(240, window.innerWidth / 3);
      s.lookTarget = [
        Math.max(-1, Math.min(1, (event.clientX - cx) / reach)),
        Math.max(-1, Math.min(1, (cy - event.clientY) / reach)),
      ];
      wake();
    };
    const onLeave = () => {
      s.lookTarget = [0, 0];
      wake();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [follow, reduced, s, lookX]);

  return (
    <span
      ref={hostRef}
      className={`majini ${className}`}
      data-mood={mood}
      data-color={resolved}
      style={{ "--majini-size": `${size}px` } as CSSProperties}
      aria-hidden="true"
    >
      {fallback ? (
        <img
          src={`/brand/majini/${resolved}.webp`}
          alt=""
          width="256"
          height="256"
          decoding="async"
          draggable={false}
        />
      ) : (
        <canvas ref={canvasRef} />
      )}
    </span>
  );
}
