import { useLocation } from "react-router-dom";
import { CalmBar, CalmTabs } from "./calm/CalmChrome";
import { ClearBar, ClearTabs, ClearTools } from "./clear/ClearChrome";
import { DeskStatus } from "./desk/DeskChrome";
import type { ChromeProps } from "./nav";
import "./variants.css";
import "./calm/calm.css";
import "./clear/clear.css";
import "./desk/desk.css";

/** 화면 위 막대. 시안 C는 막대가 본문 판 안에 있어 여기서는 그리지 않습니다. */
export function VariantBar({
  inert,
  toolsOpen,
  onTools,
  ...chrome
}: ChromeProps & { inert: boolean; toolsOpen: boolean; onTools(): void }) {
  if (chrome.design === "desk") return null;
  return (
    <div className="vx-top" inert={inert && !chrome.phone}>
      {chrome.design === "calm" ? (
        <CalmBar {...chrome} toolsOpen={toolsOpen} onTools={onTools} />
      ) : (
        <ClearBar {...chrome} />
      )}
    </div>
  );
}

/** 화면 아래: 휴대폰 탭, 도구 단추, 상태 줄 */
export function VariantFoot(chrome: ChromeProps) {
  const { design, phone, researchId, incomingOnly } = chrome;
  // 휴대폰에서 글·PDF를 읽는 동안에는 아래 자리를 그 화면의 단추(메모·검토 요청)에 내줍니다.
  const reading = /\/docs\/[wm]\//.test(useLocation().pathname);
  if (!researchId || incomingOnly) return null;
  if (design === "calm")
    return phone && !reading ? (
      <CalmTabs researchId={researchId} onSearch={chrome.onSearch} hasReviewUpdates={chrome.hasReviewUpdates} />
    ) : null;
  if (design === "clear")
    return (
      <>
        {!(phone && reading) && <ClearTools {...chrome} />}
        {phone && !reading && <ClearTabs researchId={researchId} hasReviewUpdates={chrome.hasReviewUpdates} />}
      </>
    );
  return phone ? null : <DeskStatus {...chrome} />;
}
