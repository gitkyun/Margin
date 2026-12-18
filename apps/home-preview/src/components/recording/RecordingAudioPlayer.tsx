import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Slider, ToggleIcon } from "@montage-ui/core";
import { t } from "@/lib/i18n";
import { Icon } from "../icons";
import { ensureGlassRefractFilter } from "../ui/glass";
import "./recording.css";
import "./recording-audio-player.css";

const SPEEDS = [1, 1.25, 1.5, 2] as const;

const formatClock = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

interface RecordingAudioPlayerProps {
  /** SavedTranscript의 구간 이동과 연결되는 audio 요소 ID */
  audioId?: string;
  /** 이미 준비된 오디오 URL (방금 녹음한 미리듣기 등) */
  src?: string;
  /** 처음 재생을 누를 때 비공개 녹음 URL을 받아오는 함수 */
  onLoadSrc?: () => Promise<string>;
  /** 메타데이터가 아직 없을 때 표시할 전체 길이(초) */
  initialDuration?: number;
  preload?: "none" | "metadata";
  label: string;
  /** 재생 불가 시 내려받을 파일명 */
  fileName?: string;
  onPlaybackStart?: () => void;
  onPlaybackTime?: (seconds: number) => void;
}

/**
 * Montage 디자인 토큰과 WCAG 2.2 AA(포커스 표시·이름 일치)를 준수하는 커스텀 오디오 재생기.
 * Safari/Chrome 모두에서 일관된 레이아웃을 유지하며, 코덱 미지원 시 파일 내려받기 대안을 제공해요.
 */
export function RecordingAudioPlayer({
  audioId,
  src,
  onLoadSrc,
  initialDuration = 0,
  preload = "metadata",
  label,
  fileName,
  onPlaybackStart,
  onPlaybackTime,
}: RecordingAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const seekRef = useRef<HTMLSpanElement>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const observer = useRef({ onPlaybackStart, onPlaybackTime });
  observer.current = { onPlaybackStart, onPlaybackTime };
  const [resolvedSrc, setResolvedSrc] = useState(src ?? "");
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(initialDuration);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [errorText, setErrorText] = useState("");
  const [grabbing, setGrabbing] = useState(false);

  useEffect(() => {
    ensureGlassRefractFilter();
  }, []);

  useEffect(() => {
    if (src !== undefined) {
      setResolvedSrc(src);
      setErrorText("");
      setCurrentTime(0);
      setPlaying(false);
      pendingSeekRef.current = null;
    }
  }, [src]);

  useEffect(() => {
    if (initialDuration > 0 && duration === 0) {
      setDuration(initialDuration);
    }
  }, [initialDuration, duration]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onPlay = () => {
      setPlaying(true);
      setErrorText("");
      observer.current.onPlaybackStart?.();
    };
    const onPause = () => setPlaying(false);
    const onEnded = () => {
      setPlaying(false);
      setCurrentTime(0);
      observer.current.onPlaybackTime?.(audio.duration || audio.currentTime);
    };
    const onTimeUpdate = () => {
      const seconds = audio.currentTime || 0;
      setCurrentTime(seconds);
      observer.current.onPlaybackTime?.(seconds);
    };
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
      if (pendingSeekRef.current !== null) {
        audio.currentTime = pendingSeekRef.current;
        pendingSeekRef.current = null;
      }
    };
    const onError = () => {
      if (!audio.getAttribute("src")) return;
      if (audio.error?.code === MediaError.MEDIA_ERR_ABORTED) return;
      setPlaying(false);
      setErrorText(t("이 브라우저에서 재생할 수 없는 음성 형식이에요."));
    };
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("durationchange", onLoadedMetadata);
    audio.addEventListener("error", onError);
    return () => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("durationchange", onLoadedMetadata);
      audio.removeEventListener("error", onError);
    };
  }, []);

  async function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      return;
    }
    setErrorText("");
    try {
      let nextSrc = resolvedSrc || audio.getAttribute("src") || "";
      if (!nextSrc && onLoadSrc) {
        setLoading(true);
        nextSrc = await onLoadSrc();
        // 주소를 먼저 화면에 확정합니다. 재생을 시작한 뒤 React가 src를 다시 쓰면 브라우저가
        // 새로 불러오느라 방금 시작한 재생을 취소해, 처음 누른 재생이 먹지 않습니다.
        flushSync(() => setResolvedSrc(nextSrc));
      }
      if (!nextSrc) return;
      if (pendingSeekRef.current !== null && audio.readyState >= 1) {
        audio.currentTime = pendingSeekRef.current;
        pendingSeekRef.current = null;
      }
      audio.playbackRate = SPEEDS[speedIndex];
      await audio.play();
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setPlaying(false);
        return;
      }
      const msg = err instanceof Error ? err.message : "";
      if (err instanceof DOMException && err.name === "NotSupportedError") {
        setPlaying(false);
        setErrorText(t("이 브라우저에서 재생할 수 없는 음성 형식이에요."));
      } else {
        setPlaying(false);
        setErrorText(msg || t("음성을 재생하지 못했어요. 잠시 뒤 다시 시도해 주세요."));
      }
    } finally {
      setLoading(false);
    }
  }

  function handleSeek(nextSeconds: number) {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTime(nextSeconds);
    observer.current.onPlaybackTime?.(nextSeconds);
    if (audio.src && audio.readyState >= 1) {
      audio.currentTime = nextSeconds;
      pendingSeekRef.current = null;
    } else {
      pendingSeekRef.current = nextSeconds;
    }
  }

  function cycleSpeed() {
    const next = (speedIndex + 1) % SPEEDS.length;
    setSpeedIndex(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEEDS[next];
    }
  }

  async function downloadFallback() {
    try {
      let href = resolvedSrc;
      if (!href && onLoadSrc) {
        setLoading(true);
        href = await onLoadSrc();
        setResolvedSrc(href);
      }
      if (!href) return;
      const a = document.createElement("a");
      a.href = href;
      a.download = fileName || `${label}.webm`;
      a.click();
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }

  const maxDuration = duration > 0 ? duration : Math.max(currentTime, 1);
  const speed = SPEEDS[speedIndex];
  const seekLabel = t("재생 위치");
  // Montage 4.2.0 rounds small fractional values. Use ticks of 0.1 seconds.
  const maxTick = Math.ceil(maxDuration * 10);
  const tick = Math.min(Math.round(currentTime * 10), maxTick);

  useLayoutEffect(() => {
    const thumb = seekRef.current?.querySelector('[data-role="slider-thumb"]');
    if (!thumb) return;
    thumb.removeAttribute("aria-labelledby");
    thumb.setAttribute("aria-label", seekLabel);
    thumb.setAttribute(
      "aria-valuetext",
      t("{seconds}초", { seconds: tick / 10 }),
    );
    // Keep the glass lens separate from Montage's inline positioning transform.
    thumb
      .querySelector('[data-role="slider-thumb-interaction"]')
      ?.classList.add("recording-player-thumb", "ds-glass-slider-thumb");
  }, [seekLabel, tick]);

  return (
    <div className="recording-player-wrap">
      <audio
        ref={audioRef}
        id={audioId}
        src={resolvedSrc || undefined}
        preload={preload}
        aria-label={label}
        className="sr-only"
      />
      <div className="recording-player" role="group" aria-label={label}>
        <ToggleIcon
          className="recording-player-toggle"
          active={playing}
          size={14}
          activeColor="semantic.foreground.neutral.inverse"
          disabled={loading}
          aria-label={
            loading
              ? t("음성 불러오는 중")
              : playing
                ? t("일시정지")
                : t("재생")
          }
          onActiveChange={() => void togglePlay()}
        >
          <Icon name={playing ? "pause" : "play"} size={14} active={playing} />
        </ToggleIcon>

        <Slider
          ref={seekRef}
          className="recording-player-seek ds-glass-slider"
          min={0}
          max={maxTick}
          step={1}
          value={[tick]}
          disabled={!resolvedSrc && !onLoadSrc}
          data-disabled={!resolvedSrc && !onLoadSrc ? "" : undefined}
          data-grabbing={grabbing ? "true" : undefined}
          onPointerDown={() => {
            if (resolvedSrc || onLoadSrc) setGrabbing(true);
          }}
          onPointerUp={() => setGrabbing(false)}
          onPointerCancel={() => setGrabbing(false)}
          onLostPointerCapture={() => setGrabbing(false)}
          onValueChange={([next]) => {
            if (next !== undefined)
              handleSeek(Math.min(maxDuration, next / 10));
          }}
          onValueChangeComplete={() => setGrabbing(false)}
        />

        <span className="recording-player-time">
          {formatClock(currentTime)} / {formatClock(duration)}
        </span>

        <button
          type="button"
          className="recording-player-speed"
          aria-label={t("재생 속도 {speed}x", { speed })}
          onClick={cycleSpeed}
        >
          {speed}x
        </button>
      </div>
      {errorText && (
        <div className="recording-player-error-row" role="alert">
          <p className="recording-player-error">{errorText}</p>
          {(resolvedSrc || onLoadSrc) && (
            <button
              type="button"
              className="recording-player-download"
              onClick={() => void downloadFallback()}
            >
              {t("음성 내려받기")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
