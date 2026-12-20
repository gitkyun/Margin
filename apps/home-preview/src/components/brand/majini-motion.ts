/**
 * 마진이의 앱 속 움직임. 원본 엔진처럼 시각 t만 받아 그 순간의 자세를 돌려주는 순수 함수예요.
 * 같은 값을 넣으면 언제 그려도 같은 그림이 나와서 테스트하기 쉽습니다.
 *
 * 원칙(제안서 docs/design/majini-app-proposal.md §3)
 *   - 가만히 있을 때는 숨쉬기·깜빡임·안쪽 빛의 출렁임만. 몸 전체가 움직이는 일은 상태가 바뀔 때 한 번뿐이에요.
 *   - 색을 바꾸면 제자리에서 한 바퀴(0.95초) 돌고, 등을 보이는 순간에 색이 바뀝니다.
 *   - 움직임 줄이기를 켠 사람에게는 자세를 고정하고, 색은 0.3초 동안 겹쳐 바꿔요.
 */
import { clamp, easeInOut, mixPalette, REST, type Jelly, type MajiniPose, type PaletteVector } from "./majini-engine";

export const MAJINI_MOODS = ["idle", "curious", "thinking", "happy", "attention", "sleep"] as const;
export type MajiniMood = (typeof MAJINI_MOODS)[number];

/** 한 바퀴 도는 시간(초)과 움직임 줄이기에서 색을 겹쳐 바꾸는 시간(초) */
export const SPIN_SECONDS = 0.95;
export const FADE_SECONDS = 0.3;
/** 상태가 바뀔 때 한 번 하는 반응의 길이(초) */
export const REACTION_SECONDS = 0.8;
/** 평소 얼굴 방향. 원본 기본값(0.5)보다 조금 더 정면을 봐요. */
const BASE_YAW = 0.42;

export type ColorChange = { from: PaletteVector; to: PaletteVector; start: number };

export type MotionInput = {
  /** 초. 자리마다 phase만큼 어긋나 있어 여럿이 한꺼번에 깜빡이지 않아요. */
  t: number;
  phase: number;
  mood: MajiniMood;
  moodSince: number;
  palette: PaletteVector;
  change: ColorChange | null;
  /** 포인터를 바라보는 정도. 각각 -1~1 */
  look: readonly [number, number];
  /** 움직임 줄이기: 자세를 고정하고 회전 없이 색만 겹쳐 바꿔요. */
  still: boolean;
  /** 작은 자리에서는 입자를 줄여 지저분해 보이지 않게 해요. */
  px: number;
};

export type MotionFrame = { pose: MajiniPose; /** 지금 한 번 하는 움직임이 진행 중이면 true(60fps로 그려요) */ busy: boolean };

const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** a~b 사이에서 0 → 1 → 0으로 한 번 부풀었다 가라앉는 값 */
const bump = (p: number, a: number, b: number) => (p <= a || p >= b ? 0 : Math.sin(Math.PI * seg(p, a, b)));
const smooth = (a: number, b: number, x: number) => {
  const p = seg(x, a, b);
  return p * p * (3 - 2 * p);
};

/** 결정적인 난수(0~1). 원본 엔진의 random과 같아요. */
const random = (i: number, s: number) => {
  const x = Math.sin(i * 91.7 + s * 37.3) * 43758.5453;
  return x - Math.floor(x);
};

/** 깜빡임 한 번: 0.09초에 감고 0.03초 머문 뒤 0.15초에 떠요(원본 blinkAt). */
function blinkShape(d: number) {
  if (d < -0.09 || d > 0.18) return 1;
  if (d < 0) return 1 - easeInOut((d + 0.09) / 0.09);
  if (d < 0.03) return 0;
  return easeInOut((d - 0.03) / 0.15);
}

/** 약 3.4초에 한 번, 자리마다 조금씩 다른 때에 깜빡여요. 생각 중에는 조금 드물게. */
export function blinkAt(t: number, phase: number, every = 3.4) {
  const k = Math.round(t / every);
  let e = 1;
  for (let i = k - 1; i <= k + 1; i++) {
    const at = (i + 0.5) * every + (random(i, phase) - 0.5) * 1.3;
    e = Math.min(e, blinkShape(t - at));
  }
  return e;
}

const jellyWith = (tall: number, lean: number): Jelly => ({
  s: (v) => REST.s(v) * tall,
  sh: (v) => lean * v * (0.4 + 0.6 * v),
  fl: REST.fl,
});

export function majiniMotion(input: MotionInput): MotionFrame {
  const { phase: s, mood, still, look } = input;
  // 움직임 줄이기에서는 시각을 멈춰 같은 자세를 유지해요. 색 바꾸기만 실제 시각으로 진행합니다.
  const t = still ? s * 7 : input.t;
  const live = still ? 0 : 1;

  let yaw = BASE_YAW + live * (0.03 * Math.sin(t * 0.95 + s * 2) + 0.018 * Math.sin(t * 1.63 + s));
  let pitch = live * 0.016 * Math.sin(t * 1.21 + s * 3);
  let tall = 1 + live * 0.008 * Math.sin(t * 2.3 + s);
  let lean = 0;
  let eye = 1;
  let smile = 0;
  let lum = 1 + live * 0.1 * Math.sin((t + s) * 2.1);
  let liq: [number, number] = [live * 0.03 * Math.sin(t * 0.7 + s), -0.1 + live * 0.02 * Math.sin(t * 1.1 + s)];
  let gaze: [number, number] = [0, 0];
  const feet: [number, number, number, number] = [0, 0, 0, 0];
  let blinkEvery = 3.4;
  let busy = false;

  // 상태가 바뀐 뒤 흐른 시간(초). 상태마다 처음 한 번만 반응해요.
  const since = input.t - input.moodSince;
  const q = still ? 1 : clamp(since / REACTION_SECONDS);
  if (q < 1) busy = true;

  switch (mood) {
    case "curious":
      // 무엇을 물어볼지 기다리는 얼굴: 살짝 올려다보고 눈동자가 왼쪽 위로
      yaw -= 0.12;
      pitch -= 0.05;
      gaze = [-0.035, 0.04];
      tall *= 1 + 0.03 * bump(q, 0, 0.7);
      break;
    case "thinking":
      // 생각 중: 눈은 위를 보고, 안쪽 빛이 천천히 돌며 조금 더 밝게 맥박쳐요
      gaze = [0.05, 0.06];
      yaw += live * 0.1 * Math.sin(t * 0.55 + s);
      pitch -= 0.03;
      liq = [live * 0.13 * Math.cos(t * 1.5 + s), -0.06 + live * 0.08 * Math.sin(t * 1.5 + s)];
      lum = 1.05 + live * 0.22 * (0.5 + 0.5 * Math.sin(t * 2.6 + s));
      blinkEvery = 4.6;
      break;
    case "happy":
      // 끝났을 때: 눈웃음과 한 번 통통 튀는 눌림
      smile = still ? 1 : easeInOut(clamp(since / 0.22));
      tall *= 1 - 0.06 * bump(q, 0, 0.25) + 0.045 * bump(q, 0.25, 0.62) - 0.015 * bump(q, 0.62, 1);
      lum += 0.15 * bump(q, 0.2, 1);
      break;
    case "attention":
      // 확인이 필요할 때: 눈을 조금 크게 뜨고 앞으로 살짝 기울여 사용자를 봐요(빨강 같은 경고 색은 쓰지 않아요)
      eye = 1.1;
      pitch -= 0.06;
      lean = 0.025;
      tall *= 1 + 0.035 * bump(q, 0, 0.6);
      break;
    case "sleep":
      // 쉬는 중: 눈을 감고 느리고 깊게 숨쉬어요
      eye = 0;
      tall = 1 + live * 0.018 * Math.sin(t * 1.25 + s);
      lum = 0.78 + live * 0.08 * Math.sin(t * 1.25 + s);
      break;
    case "idle":
      break;
  }

  // 포인터 따라보기: 눈동자가 먼저, 몸은 그 절반쯤만 돌아요.
  yaw += look[0] * 0.32;
  pitch -= look[1] * 0.1;
  gaze = [gaze[0] + look[0] * 0.07, gaze[1] + look[1] * 0.05];

  if (mood !== "sleep") eye *= still ? 1 : blinkAt(t, s, blinkEvery);

  // 색 바꾸기
  let palette = input.palette;
  const change = input.change;
  if (change) {
    if (still) {
      const p = clamp((input.t - change.start) / FADE_SECONDS);
      palette = mixPalette(change.from, change.to, easeInOut(p));
      if (p < 1) busy = true;
    } else {
      const p = clamp((input.t - change.start) / SPIN_SECONDS);
      if (p < 1) {
        busy = true;
        // 제자리에서 발을 번갈아 들며 한 바퀴. 등을 보이는 가운데(p 0.3~0.7)에서 색이 바뀌어요.
        yaw += 2 * Math.PI * easeInOut(p);
        palette = mixPalette(change.from, change.to, smooth(0.3, 0.7, p));
        tall *= 1 - 0.055 * bump(p, 0, 0.16) + 0.035 * bump(p, 0.16, 0.7) - 0.02 * bump(p, 0.7, 0.86) + 0.008 * bump(p, 0.86, 1);
        feet[0] = 0.05 * bump(p, 0.15, 0.45);
        feet[2] = 0.05 * bump(p, 0.42, 0.72);
        lum += 0.22 * bump(p, 0.3, 0.8);
        // 돌기 직전에 한 번 깜빡여요(사람도 고개를 크게 돌릴 때 눈을 감아요).
        eye = Math.min(eye, blinkShape(p * SPIN_SECONDS - 0.1));
      } else {
        palette = change.to;
      }
    }
  }

  const lump: [number, number, number] = [0, live * 0.02 * Math.sin(t * 3.1 + s), live * 0.02 * Math.sin(t * 2.3 + s * 2)];

  return {
    busy,
    pose: {
      t,
      yaw,
      pitch,
      eye,
      smile,
      gaze,
      liq,
      lum,
      grain: input.px < 140 ? 0.03 : 0.05,
      lump,
      feet,
      jelly: jellyWith(tall, lean),
      wobble: live,
      palette,
    },
  };
}

/** 예전 16가지 마스코트 그림 이름 → 새 마진이의 여섯 표정 */
export function moodForMascotState(state: string): MajiniMood {
  switch (state) {
    case "question":
      return "curious";
    case "working":
    case "thinking":
    case "searching":
    case "processing":
    case "analyzing":
    case "writing":
    case "chatting":
      return "thinking";
    case "idea":
    case "completed":
    case "happy":
    case "approved":
      return "happy";
    case "attention":
      return "attention";
    case "rest":
      return "sleep";
    default:
      return "idle";
  }
}

