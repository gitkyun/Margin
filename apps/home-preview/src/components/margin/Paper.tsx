import { createContext, useContext } from "react";
import "./paper.css";

/** 본문에서만 읽는 상태. 도구의 폭, 순서, 열어 둔 내용은 셸이 계속 관리합니다. */
export type PaperMode = "off" | "folded" | "open";
export const PaperContext = createContext<PaperMode>("off");
export const usePaper = () => useContext(PaperContext);
export const TitleSlot = createContext<HTMLDivElement | null>(null);
export const HeaderSlot = createContext<HTMLDivElement | null>(null);
export const ToolbarSlot = createContext<HTMLDivElement | null>(null);

/** 여백을 쓰는 화면은 미팅 하나와 글 하나를 볼 때뿐입니다. 홈과 목록은 옆 창 설정을 그대로 따릅니다(D-DS-33). */
export function isPaperPage(path: string) {
  return /^\/r\/[^/]+\/(?:meetings|docs\/w|writing)\/[^/]+\/?$/.test(path);
}

/** 글꼴의 위쪽 경계가 아니라 실제 첫 줄의 기준선입니다. */
export function Baseline({ source }: { source?: string }) {
  return <span aria-hidden="true" className="paper-baseline" data-note-source={source} />;
}
