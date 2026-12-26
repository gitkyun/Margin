import { useEffect, useId, useRef, useState } from "react";
import "./recording.css";

/** Kokonut AIVoice 기준 기본 막대 수(48개 + 오른쪽 대기 1개). */
const DEFAULT_BARS = 48;
/** 조용할 때 유지하는 최소 막대 높이 비율(Kokonut REST_LEVEL = 0.12). */
const REST_LEVEL = 0.12;
/** 새 음량 샘플이 오른쪽에서 들어오는 간격(Kokonut SAMPLE_MS = 70ms). */
const SAMPLE_MS = 70;

interface LiveWaveformProps {
  /** 매 프레임 분석기를 가져와요(녹음이 끝나면 null). */
  analyser: () => AnalyserNode | null;
  /** 일시정지 중이면 막대를 낮추고 스크롤을 멈춰요. */
  active: boolean;
  label: string;
  /** 막대 수(미니 녹음 창처럼 좁은 곳은 적게) */
  bars?: number;
  /** 켜면 놓인 칸의 폭을 재서 막대 수를 맞춰요. 새 소리는 늘 오른쪽 끝에서 들어옵니다. */
  fill?: boolean;
  className?: string;
}

/**
 * Kokonut AIVoice 원본 비율(3px 막대 + 2px 간격 = 5px 피치, 60%/15% 중립 잉크)을 따른 실시간 파형.
 * 동작 줄이기를 켜면 가로 스크롤 없이 4프레임마다 음량 정보만 갱신해요.
 */
export function LiveWaveform({
  analyser,
  active,
  label,
  bars = DEFAULT_BARS,
  fill = false,
  className = "",
}: LiveWaveformProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [fitted, setFitted] = useState(bars);
  const count = fill ? fitted : bars;
  useEffect(() => {
    const host = hostRef.current;
    if (!fill || !host || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.min(240, Math.ceil(entry.contentRect.width / 5));
      if (next > 20) setFitted(next);
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, [fill]);
  const rowRef = useRef<HTMLDivElement>(null);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const activeRef = useRef(active);
  activeRef.current = active;
  const source = useRef(analyser);
  source.current = analyser;

  const totalBars = count + 1;
  const pitch = count <= 20 ? 3.5 : 5;

  useEffect(() => {
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let tick = 0;
    let samples = new Uint8Array(256);
    const history = Array.from({ length: totalBars }, () => REST_LEVEL);
    let phase = 0;
    let smoothLevel = REST_LEVEL;
    let last = performance.now();

    const applyScales = () => {
      barRefs.current.forEach((bar, i) => {
        if (!bar) return;
        const scale = history[i] ?? REST_LEVEL;
        bar.style.transform = `scaleY(${scale.toFixed(3)})`;
      });
    };

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (reduce && tick++ % 4) return;
      const dt = Math.min(now - last, 100);
      last = now;

      const node = source.current();
      let target = REST_LEVEL;
      if (node && activeRef.current) {
        if (samples.length !== node.fftSize) {
          samples = new Uint8Array(node.fftSize);
        }
        node.getByteTimeDomainData(samples);
        let sum = 0;
        for (let i = 0; i < samples.length; i++) {
          const v = (samples[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / samples.length);
        const gated = Math.max(0, rms - 0.006);
        const boosted = Math.min(1, Math.pow(gated * 7.5, 0.72));
        target = Math.max(REST_LEVEL, boosted);
      }

      const coeff = target > smoothLevel ? 0.55 : 0.25;
      smoothLevel += (target - smoothLevel) * coeff;

      if (activeRef.current) {
        if (reduce) {
          // 동작 줄이기: 가로 이동 없이 제자리에서 음량 분포만 보여 줍니다.
          for (let i = 0; i < history.length; i++) {
            const wave =
              0.55 + 0.45 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21));
            history[i] = Math.max(REST_LEVEL, smoothLevel * wave);
          }
          if (rowRef.current) rowRef.current.style.transform = "translateX(0px)";
        } else {
          phase += dt / SAMPLE_MS;
          while (phase >= 1) {
            phase -= 1;
            history.shift();
            history.push(smoothLevel);
          }
          if (rowRef.current) {
            rowRef.current.style.transform = `translateX(${(-phase * pitch).toFixed(2)}px)`;
          }
        }
      } else {
        for (let i = 0; i < history.length; i++) {
          history[i] += (REST_LEVEL - history[i]) * 0.2;
        }
        if (rowRef.current) {
          rowRef.current.style.transform = "translateX(0px)";
        }
      }

      applyScales();
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [totalBars, pitch]);

  return (
    <div
      ref={hostRef}
      className={`live-waveform ${className}`}
      data-compact={count <= 20 || undefined}
      data-fill={fill || undefined}
      role="img"
      aria-label={label}
    >
      <div className="live-waveform-track" ref={rowRef}>
        {Array.from({ length: totalBars }, (_, i) => (
          <span
            key={i}
            ref={(el) => {
              barRefs.current[i] = el;
            }}
          />
        ))}
      </div>
    </div>
  );
}

/** 소리가 들어오기 전의 막대. 움직이는 파형이 쉴 때(REST_LEVEL)와 모양과 간격이 같고, 그림이라 계속 그리지 않아요. */
export function RestingWave() {
  const id = useId();
  return (
    <svg className="resting-wave" height="7" aria-hidden="true">
      <pattern id={id} width="5" height="7" patternUnits="userSpaceOnUse">
        <rect width="3" height="7" rx="1.5" fill="currentColor" />
      </pattern>
      <rect width="100%" height="7" fill={`url(#${id})`} />
    </svg>
  );
}
