import type { ContextualRailItem, SidePanelTab } from "@/lib/side-panel";
import {
  useLayoutEffect,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";
import { t } from "@/lib/i18n";
import { usePanelSide } from "@/lib/panel-side";
import { Icon } from "../icons";
import { useOpenSettings } from "../settings/SettingsDialog";
import { Hint } from "../ui/hint";

export type RailTab = SidePanelTab;

export interface SideRailProps {
  researchId?: string;
  /** 열린 실제 탭(연구 도우미, 문맥형 논문 번역, 할 일 P2, 결정·질문 P3, 자료 P4)과 여닫기 */
  openTab?: RailTab | null;
  onTab?(tab: RailTab): void;
  /** 열린 문서에 맞춰 번역 또는 인용 탭을 나타냅니다. */
  contextualItems?: readonly ContextualRailItem[];
  /** 사람이 끌어서 바꾼 사이드 창 너비(없으면 기본 너비) */
  panelWidth?: number | null;
  onResetPanelWidth?(): void;
  /** 맨 위 밀기 버튼: 사이드 창이 열려 있는지와 접기·펼치기 */
  panelOpen?: boolean;
  onTogglePanel?(): void;
  onFeedback?(): void;
}

/**
 * IA v2 아이콘 줄(02 §4.1, D14). 아이콘 아래에 이름을 글자로 둡니다.
 * 연구 도우미도 다른 탭처럼 사이드 창을 엽니다(화면 이동 없음). 전체 화면은 창 안에서 엽니다.
 */
export function SideRail({
  researchId,
  openTab = null,
  onTab,
  contextualItems = [],
  onFeedback,
}: SideRailProps) {
  const side = usePanelSide();
  const location = useLocation();
  const openSettings = useOpenSettings();
  const settingsOpen = new URLSearchParams(location.search).has("settings");
  const ref = useRef<HTMLDivElement>(null);

  // 초점 하나만 Tab 순서에 둡니다(02 §4.1). 마지막으로 초점을 받은 버튼을 기억하고,
  // 그 버튼이 사라지면 첫 버튼으로 돌아갑니다.
  const current = useRef<HTMLElement | null>(null);
  const items = () =>
    Array.from(
      ref.current?.querySelectorAll<HTMLElement>(".ia-rail-item") ?? [],
    );
  const rove = (target: HTMLElement | null) => {
    const list = items();
    const keep = target && list.includes(target) ? target : (list[0] ?? null);
    current.current = keep;
    for (const item of list) item.tabIndex = item === keep ? 0 : -1;
  };
  useLayoutEffect(() => rove(current.current));
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).classList.contains("ia-rail-item"))
      rove(event.target as HTMLElement);
  };

  // 세로 툴바: 위·아래 화살표로 버튼 사이를 옮깁니다(02 §4.1).
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    list[(index + step + list.length) % list.length]?.focus();
  };

  return (
    <div
      ref={ref}
      className="ia-rail"
      role="toolbar"
      aria-orientation="vertical"
      aria-label={t("옆 창 열기")}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
    >
      {/* 프레임에는 맨 위 밀기 버튼이 없어요. 창은 창 머리의 닫기(✕)로 닫아요. */}
      {onTab && (
        <>
          <RailButton
            icon="sparkles"
            label={t("도우미")}
            name={t("연구 도우미")}
            pressed={openTab === "assistant"}
            onClick={() => onTab("assistant")}
          />
          {contextualItems.map(({ tab, icon, label, name }) => (
            <RailButton
              key={tab}
              icon={icon}
              label={label()}
              name={name()}
              pressed={openTab === tab}
              onClick={() => onTab(tab)}
            />
          ))}
          {/* 피그마 프레임 993:726: 도우미 · 고칠 것 · 자료. 읽어 주는 이름은 여는 창 제목(할 일 · 원고, QA-12)과 같게 둡니다.
              결정·질문 창은 주소(?panel=log)와 미팅 기록에서 엽니다. */}
          <RailButton
            icon="tasks"
            label={t("고칠 것")}
            name={t("할 일")}
            pressed={openTab === "tasks"}
            onClick={() => onTab("tasks")}
          />
          <RailButton
            icon="folder"
            label={t("자료")}
            name={t("원고")}
            pressed={openTab === "materials"}
            onClick={() => onTab("materials")}
          />
        </>
      )}
      <span className="ia-rail-spacer" />
      {onFeedback ? (
        <button
          type="button"
          className="ia-rail-item"
          aria-label={t("의견 보내기")}
          onClick={onFeedback}
        >
          <RailFace icon="message" label={t("의견")} />
        </button>
      ) : (
        <a
          className="ia-rail-item"
          href="mailto:admin@margin.com"
          aria-label={t("의견 보내기")}
        >
          <RailFace icon="message" label={t("의견")} />
        </a>
      )}
      <div className="ia-rail-squares">
        {researchId && (
          <Hint
            label={t("설정")}
            position={side === "left" ? "right-center" : "left-center"}
          >
            <button
              type="button"
              className={`ia-rail-item ia-rail-square ${settingsOpen ? "on" : ""}`}
              aria-label={t("설정")}
              aria-pressed={settingsOpen}
              onClick={() => openSettings("research")}
            >
              <Icon name="gear" size={18} active={settingsOpen} />
            </button>
          </Hint>
        )}
      </div>
    </div>
  );
}

function RailFace({
  icon,
  label,
  active,
}: {
  icon: string;
  label: string;
  active?: boolean;
}): ReactNode {
  return (
    <>
      <span className="ia-rail-icon">
        <Icon name={icon} size={18} variant="fill" />
      </span>
      <span className="ia-rail-label">{label}</span>
    </>
  );
}

function RailButton({
  icon,
  label,
  name,
  pressed,
  onClick,
  controls = "margin-panel",
}: {
  icon: string;
  /** 아이콘 아래 짧은 이름 */
  label: string;
  /** 읽어 주는 전체 이름(짧은 이름과 다를 때만) */
  name?: string;
  pressed: boolean;
  onClick: () => void;
  /** 누르면 여는 영역 id. 창(대화상자)을 여는 버튼이면 null */
  controls?: string | null;
}) {
  return (
    <button
      type="button"
      className={`ia-rail-item ${pressed ? "on" : ""}`}
      aria-label={name}
      aria-pressed={pressed}
      aria-controls={controls ?? undefined}
      onClick={onClick}
    >
      <RailFace icon={icon} label={label} active={pressed} />
    </button>
  );
}
