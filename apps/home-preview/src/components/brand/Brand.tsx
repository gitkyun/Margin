import { t } from "@/lib/i18n";
import { Majini } from "./Majini";
import { moodForMascotState } from "./majini-motion";

/**
 * Supplied Margin artwork. The blue symbol is used in both themes so the brand
 * colour survives dark mode; `inverse` is only for blue grounds (closing CTA).
 */
export function BrandMark({
  className = "",
  inverse = false,
}: {
  className?: string;
  inverse?: boolean;
}) {
  return (
    <span className={`margin-brand-mark ${className}`} aria-hidden="true">
      <img
        src={inverse ? "/brand/symbol-white.svg" : "/brand/symbol-blue.svg"}
        alt=""
        width="160"
        height="170"
      />
    </span>
  );
}

export function BrandWordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`margin-wordmark ${className}`}
      role="img"
      aria-label={t("마진(Margin)")}
    >
      <img
        className="margin-theme-light"
        src="/brand/wordmark-blue.svg"
        alt=""
        width="421"
        height="132"
      />
      <img
        className="margin-theme-dark"
        src="/brand/wordmark-white.svg"
        alt=""
        width="421"
        height="132"
      />
    </span>
  );
}

export const mascotImages = {
  idle: "01_idle",
  ready: "02_ready",
  question: "03_question",
  rest: "04_rest",
  working: "05_working",
  thinking: "06_thinking",
  searching: "07_searching",
  idea: "08_idea",
  chatting: "09_chatting",
  processing: "10_processing",
  analyzing: "11_analyzing",
  writing: "12_writing",
  completed: "13_completed",
  happy: "14_happy",
  approved: "15_approved",
  attention: "16_attention",
} as const;
export type MascotState = keyof typeof mascotImages;

/**
 * 연구 도우미 캐릭터 자리. 예전 16장 그림 이름(state)을 그대로 받아 새 마진이의 표정으로 바꿔 그려요.
 * 꾸밈 요소라 화면 읽기 프로그램에는 숨기고, 상태는 언제나 옆의 글자가 알려 줍니다.
 * 56px보다 작은 자리는 한 장만 그려 두고 움직이지 않아요(목록·오류 상자처럼 눈이 머물지 않는 곳).
 */
export function AssistantMascot({
  state = "idle",
  size = 40,
  active = false,
  className = "",
  follow = false,
}: {
  state?: MascotState;
  size?: number;
  active?: boolean;
  className?: string;
  /** 예전 그림 시절 옵션. 이제는 캔버스로 그려 쓰지 않아요. */
  eager?: boolean;
  follow?: boolean;
}) {
  return (
    <Majini
      mood={active ? "thinking" : moodForMascotState(state)}
      size={size}
      animate={active || size >= 56}
      follow={follow}
      className={`margin-mascot ${active ? "is-working" : ""} ${className}`}
    />
  );
}
