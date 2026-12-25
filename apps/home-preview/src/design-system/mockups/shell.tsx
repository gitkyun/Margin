import type { ReactNode } from "react";
import { BrandMark, BrandWordmark } from "@/components/brand/Brand";
import { Icon } from "@/components/icons";
import { Avatar } from "@/components/ui/avatar";
import { Kbd } from "@/components/ui/patterns";
import { Hint } from "@/components/ui/hint";
import "./mockups.css";

export type ShellTab = "home" | "meeting" | "writing";
export type RailKey = "assistant" | "tasks" | "materials";

/**
 * 페이즈 6 화면 골조(시안). 상단 메뉴 3개(홈·미팅·원고), 오른쪽 레일 60px, 열린 사이드 창.
 * 토스증권 골조(상단 막대·오른쪽 레일·사이드 창)를 따르되 장식을 덜어 냈습니다.
 */
export function MockShell({
  tab,
  rail,
  panel,
  children,
  overlay,
}: {
  tab: ShellTab;
  rail?: RailKey;
  panel?: ReactNode;
  children: ReactNode;
  overlay?: ReactNode;
}) {
  const tabs: [ShellTab, string][] = [
    ["home", "홈"],
    ["meeting", "미팅"],
    ["writing", "원고"],
  ];
  const rails: [RailKey, string, string][] = [
    ["assistant", "sparkles", "도우미"],
    ["tasks", "tasks", "고칠 것"],
    ["materials", "folder", "자료"],
  ];
  return (
    <div className="mk-shell">
      <header className="mk-top">
        <div className="mk-top-start">
          <a className="mk-logo" href="#" aria-label="마진 홈" onClick={(e) => e.preventDefault()}>
            <BrandMark />
            <BrandWordmark />
          </a>
          <button type="button" className="mk-research">
            대학원생 연구 기록 경험
            <Icon name="chevron-down" size={16} />
          </button>
          <nav className="mk-nav" aria-label="주 메뉴">
            {tabs.map(([key, label]) => (
              <a key={key} href="#" aria-current={key === tab ? "page" : undefined} onClick={(e) => e.preventDefault()}>
                {label}
                {key === "meeting" ? <span className="mk-nav-dot" aria-label="새 기록 있음" /> : null}
              </a>
            ))}
          </nav>
        </div>
        <div className="mk-top-end">
          <button type="button" className="mk-search">
            <Icon name="search" size={16} />
            <span>찾기</span>
            <Kbd>⌘K</Kbd>
          </button>
          <button type="button" className="mk-send">
            <Icon name="send" size={16} />
            교수님께 보내기
          </button>
          <Hint label="알림" detail="교수님 답장 1개">
            <button type="button" className="mk-icon" aria-label="알림">
              <Icon name="bell" size={18} />
              <span className="mk-icon-dot" />
            </button>
          </Hint>
          <Avatar me name="김학생" size={32} />
        </div>
      </header>
      <div className="mk-body" data-panel={panel ? true : undefined}>
        <main className="mk-main">{children}</main>
        {panel ? <aside className="mk-panel">{panel}</aside> : null}
        <nav className="mk-rail" aria-label="도구">
          {rails.map(([key, icon, label]) => (
            <button key={key} type="button" aria-pressed={key === rail} className="mk-rail-btn">
              <Icon name={icon} size={20} />
              <span>{label}</span>
            </button>
          ))}
          <span style={{ flex: 1 }} />
          <button type="button" className="mk-rail-btn" aria-label="의견 보내기">
            <Icon name="message" size={20} />
            <span>의견</span>
          </button>
          <button type="button" className="mk-rail-btn" aria-label="설정">
            <Icon name="settings" size={20} />
          </button>
        </nav>
      </div>
      {overlay}
    </div>
  );
}

/** 사이드 창 머리: 제목 + 닫기 */
export function PanelHead({ title, count, children }: { title: string; count?: number; children?: ReactNode }) {
  return (
    <div className="mk-panel-head">
      <h2>
        {title}
        {count !== undefined ? <span>{count}</span> : null}
      </h2>
      {children}
      <button type="button" className="mk-icon" aria-label="창 닫기">
        <Icon name="close" size={18} />
      </button>
    </div>
  );
}
