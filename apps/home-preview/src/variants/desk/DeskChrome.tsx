import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { animate, AnimatePresence, motion, useMotionValue } from "motion/react";
import { t } from "@/lib/i18n";
import { daysUntil, sentReviews } from "@/lib/home-brief";
import { selectNextMeeting, seoulToday } from "@/lib/home-meeting";
import { myRemainingTasks } from "@/lib/task-groups";
import { relativeDay } from "@/lib/datetime";
import { Icon } from "@/components/icons";
import { Press } from "@/components/ui/press";
import { BrandMark } from "@/components/brand/Brand";
import { MiniRecorder } from "@/components/recording/MiniRecorder";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ResearchMenu } from "../ResearchMenu";
import { docRows, type DocRow } from "@/lib/docs-list";
import { SPRING_QUICK } from "../motion";
import { useUiScale } from "../scale";
import { activeMenu, variantMenus, variantTools, type ChromeProps } from "../nav";

const WIDTH_KEY = "margin-desk-sidebar";
const MIN = 188;
const MAX = 340;
const DEFAULT = 232;

/** 사이드바 폭과 접힘. 이 브라우저에 기억합니다. */
export function useDeskSidebar() {
  const [state, setState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(WIDTH_KEY) ?? "null") as { width?: number; hidden?: boolean } | null;
      return { width: Math.min(MAX, Math.max(MIN, saved?.width ?? DEFAULT)), hidden: !!saved?.hidden };
    } catch {
      return { width: DEFAULT, hidden: false };
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(WIDTH_KEY, JSON.stringify(state));
    } catch {
      // 저장소를 쓸 수 없으면 이번 화면에서만 유지합니다.
    }
  }, [state]);
  return {
    ...state,
    setWidth: (width: number) => setState((previous) => ({ ...previous, width: Math.min(MAX, Math.max(MIN, width)) })),
    toggle: () => setState((previous) => ({ ...previous, hidden: !previous.hidden })),
  };
}

/** 시안 C 위 막대(본문 판 위). 지금 화면 이름과 이 화면에서 바로 하는 일만 둡니다. */
export function DeskBar(
  props: ChromeProps & { sidebarHidden: boolean; onSidebar(): void; panelOpen: boolean; onTogglePanel(): void },
) {
  const { researchId, phone, current, totalUnread, incomingOnly } = props;
  const navigate = useNavigate();
  const inResearch = !!researchId && !incomingOnly;
  const base = `/r/${researchId}`;
  return (
    <header className="desk-bar">
      <div className="desk-bar-start">
        {inResearch ? (
          <Press
            className="desk-icon"
            aria-label={props.sidebarHidden ? t("사이드바 보기") : t("사이드바 숨기기")}
            aria-expanded={!props.sidebarHidden}
            title={phone ? undefined : "⌘\\"}
            onClick={props.onSidebar}
          >
            <Icon name={phone ? "menu" : "panel"} size={17} className="desk-flip" />
          </Press>
        ) : (
          <Link to="/r" className="desk-brand" aria-label={t("마진 홈")}>
            <BrandMark />
          </Link>
        )}
        <strong className="desk-title">{current}</strong>
      </div>
      <MiniRecorder placement="top" />
      <div className="desk-bar-end">
        {inResearch && (
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Press className="desk-icon" aria-label={t("새로 만들기")}>
                <Icon name="plus" size={18} />
              </Press>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => navigate(`${base}/meetings?new=1`)}>{t("미팅")}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => navigate(`${base}/meetings?new=1&intent=written`)}>
                {t("서면 피드백")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => navigate(`${base}/meetings?new=review`)}>
                {t("검토 요청")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Press
          className="desk-icon"
          aria-label={t("새 알림 {count}개 보기", { count: totalUnread })}
          onClick={props.onNotifications}
        >
          <Icon name="bell" size={17} />
          {totalUnread > 0 && <i className="vx-dot" />}
        </Press>
        {inResearch && (
          <Press
            className="desk-icon ia-topbar-panel-trigger"
            aria-label={props.panelOpen ? t("옆 창 닫기") : t("옆 창 열기")}
            aria-expanded={props.panelOpen}
            aria-controls="margin-panel"
            title="]"
            onClick={props.onTogglePanel}
          >
            <Icon name="panel" size={17} active={props.panelOpen} />
          </Press>
        )}
        {(phone || !inResearch) && props.account}
      </div>
    </header>
  );
}

/** 옆 창 위의 작은 탭 줄. 넓은 화면에서는 이 줄이 오른쪽 아이콘 줄을 대신합니다. */
export function DeskInspectorTabs({ openTab, contextualItems, onTab }: Pick<ChromeProps, "openTab" | "contextualItems" | "onTab">) {
  const row = useRef<HTMLDivElement>(null);
  const tools = variantTools(contextualItems);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const at = tools.findIndex((tool) => tool.tab === openTab);
    const next = tools[(at + step + tools.length) % tools.length];
    onTab(next.tab);
    row.current?.querySelector<HTMLElement>(`[data-tab="${next.tab}"]`)?.focus({ preventScroll: true });
  };
  return (
    <div className="desk-tabs" role="tablist" aria-label={t("옆 창 보기")} ref={row} onKeyDown={onKeyDown}>
      {tools.map((tool) => (
        <Press
          key={tool.tab}
          role="tab"
          data-tab={tool.tab}
          aria-selected={openTab === tool.tab}
          tabIndex={openTab === tool.tab ? 0 : -1}
          depth={1}
          onClick={() => {
            if (openTab !== tool.tab) onTab(tool.tab);
          }}
        >
          {tool.label}
        </Press>
      ))}
    </div>
  );
}

/**
 * 시안 C 사이드바. 미팅과 원고를 목록째 펼쳐, 화면을 옮기지 않고 바로 엽니다.
 * 휴대폰에서는 왼쪽에서 끌어내는 서랍이 됩니다.
 */
export function DeskSidebar(
  props: ChromeProps & { width: number; hidden: boolean; onWidth(width: number): void; onClose(): void },
) {
  const { phone, hidden, width, onClose } = props;
  const scale = useUiScale();
  if (!props.researchId) return null;
  if (phone) return <Drawer open={!hidden} onClose={onClose}><SidebarBody {...props} /></Drawer>;
  return (
    <motion.div
      className="desk-side-frame"
      initial={false}
      animate={{ width: hidden ? 0 : width * scale }}
      transition={SPRING_QUICK}
      inert={hidden}
    >
      <nav className="desk-side" style={{ width: width * scale }} aria-label={t("연구 탐색")}>
        <SidebarBody {...props} />
      </nav>
      {!hidden && <Splitter width={width} scale={scale} onWidth={props.onWidth} />}
    </motion.div>
  );
}

function Splitter({ width, scale, onWidth }: { width: number; scale: number; onWidth(width: number): void }) {
  const from = useRef<{ x: number; width: number } | null>(null);
  return (
    <div
      className="desk-splitter"
      role="separator"
      aria-orientation="vertical"
      aria-label={t("사이드바 폭")}
      aria-valuenow={width}
      aria-valuemin={MIN}
      aria-valuemax={MAX}
      tabIndex={0}
      onDoubleClick={() => onWidth(DEFAULT)}
      onKeyDown={(event) => {
        const step = event.key === "ArrowRight" ? 12 : event.key === "ArrowLeft" ? -12 : 0;
        if (!step) return;
        event.preventDefault();
        onWidth(width + step);
      }}
      onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
        from.current = { x: event.clientX, width };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (from.current) onWidth(Math.round(from.current.width + (event.clientX - from.current.x) / scale));
      }}
      onPointerUp={() => (from.current = null)}
      onPointerCancel={() => (from.current = null)}
    />
  );
}

function Drawer({ open, onClose, children }: { open: boolean; onClose(): void; children: ReactNode }) {
  const x = useMotionValue(0);
  const location = useLocation();
  const path = useRef(location.pathname + location.search);
  useEffect(() => {
    const now = location.pathname + location.search;
    if (path.current === now) return;
    path.current = now;
    if (open) onClose();
  }, [location.pathname, location.search, open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="desk-drawer-root">
          <motion.div
            className="clear-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.nav
            className="desk-side desk-drawer"
            aria-label={t("연구 탐색")}
            style={{ x }}
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={SPRING_QUICK}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: 0.95, right: 0.04 }}
            onDragEnd={(_, info) => {
              if (info.offset.x + info.velocity.x * 0.25 < -120) onClose();
              else animate(x, 0, SPRING_QUICK);
            }}
          >
            {children}
          </motion.nav>
        </div>
      )}
    </AnimatePresence>
  );
}

function docHref(base: string, row: DocRow): string {
  return `${base}/docs/${row.kind === "writing" ? "w" : "m"}/${row.id}`;
}

function SidebarBody(props: ChromeProps) {
  const { data, researchId = "", researchName = "", userId, phone } = props;
  const location = useLocation();
  const active = activeMenu(researchId, location.pathname);
  const menus = variantMenus(researchId);
  const base = `/r/${researchId}`;
  const meetings = data.meetings
    .filter((item) => item.researchId === researchId && !item.archivedAt && item.status !== "cancelled")
    .sort((a, b) => `${b.date ?? "9999"}${b.time ?? ""}`.localeCompare(`${a.date ?? "9999"}${a.time ?? ""}`));
  const docs = docRows(data, researchId, { kind: "all", folder: "" });
  const waiting = sentReviews(data, researchId, userId, []).filter((item) => item.state === "waiting").length;
  const row = (key: keyof typeof menus, count?: number) => (
    <Link className="desk-row" to={menus[key].href} aria-current={active === key ? "page" : undefined}>
      <Icon name={menus[key].icon} size={16} />
      <span>{menus[key].label}</span>
      {!!count && <b>{count}</b>}
    </Link>
  );
  return (
    <>
      <div className="desk-side-head">
        <ResearchMenu data={data} researchId={researchId} researchName={researchName} className="desk-research" />
      </div>
      <Press className="desk-search" onClick={props.onSearch} depth={0.99} aria-label={t("이 연구에서 찾기")}>
        <Icon name="search" size={14} />
        <span>{t("찾기")}</span>
        {!phone && <kbd>⌘K</kbd>}
      </Press>
      <div className="desk-side-scroll">
        {row("home")}
        {row("calendar")}
        {row("tasks", myRemainingTasks(data, researchId, userId).length)}
        <Link
          className="desk-row"
          to={`${base}/meetings?type=review`}
          aria-current={location.pathname.startsWith("/reviews") || location.search.includes("type=review") ? "page" : undefined}
        >
          <Icon name="send" size={16} />
          <span>{t("검토 요청")}</span>
          {!!waiting && <b>{waiting}</b>}
        </Link>
        <Group id="meetings" label={menus.meetings.label} href={menus.meetings.href} count={meetings.length}>
          {meetings.slice(0, 12).map((meeting) => (
            <Link
              key={meeting.id}
              className="desk-row desk-row-sub"
              to={`${base}/meetings/${meeting.id}`}
              aria-current={location.pathname === `${base}/meetings/${meeting.id}` ? "page" : undefined}
              title={meeting.title}
            >
              <span>{meeting.title}</span>
              <small>{meeting.date ? `${Number(meeting.date.slice(5, 7))}.${Number(meeting.date.slice(8, 10))}` : t("미정")}</small>
            </Link>
          ))}
        </Group>
        <Group id="docs" label={menus.docs.label} href={`${base}/docs`} count={docs.length}>
          {docs.slice(0, 12).map((doc) => (
            <Link
              key={doc.id}
              className="desk-row desk-row-sub"
              to={docHref(base, doc)}
              aria-current={location.pathname === docHref(base, doc) ? "page" : undefined}
              title={doc.title}
            >
              <span>{doc.title || t("제목 없음")}</span>
            </Link>
          ))}
        </Group>
      </div>
      {!phone && (
        <div className="desk-side-foot">
          {props.account}
          <span title={props.userName}>{props.userName}</span>
        </div>
      )}
    </>
  );
}

function Group({ id, label, href, count, children }: { id: string; label: string; href: string; count: number; children: ReactNode }) {
  const key = `margin-desk-group-${id}`;
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(key) !== "0";
    } catch {
      return true;
    }
  });
  const toggle = () => {
    setOpen(!open);
    try {
      localStorage.setItem(key, open ? "0" : "1");
    } catch {
      // 저장소를 쓸 수 없으면 이번 화면에서만 유지합니다.
    }
  };
  return (
    <section className="desk-group">
      <div className="desk-group-head">
        <Press aria-expanded={open} aria-label={open ? t("{name} 접기", { name: label }) : t("{name} 펼치기", { name: label })} onClick={toggle}>
          <motion.span animate={{ rotate: open ? 90 : 0 }} transition={SPRING_QUICK}>
            <Icon name="chevron-right" size={12} />
          </motion.span>
        </Press>
        <Link to={href}>{label}</Link>
        <small>{count}</small>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="desk-group-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={SPRING_QUICK}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/** 맨 아래 상태 줄. 홈에 가지 않아도 다음 일정과 남은 일을 압니다. */
export function DeskStatus({ data, researchId, userId, preview }: ChromeProps) {
  if (!researchId) return null;
  const research = data.researches.find((item) => item.id === researchId);
  const next = selectNextMeeting(
    data.meetings.filter((item) => item.researchId === researchId),
    research?.nextMeetingId,
  );
  const days = next ? daysUntil(next.date, seoulToday()) : null;
  const questions = data.questions.filter(
    (item) => item.researchId === researchId && !item.archivedAt && item.status === "open",
  ).length;
  return (
    <footer className="desk-status">
      {next && days !== null && (
        <Link to={`/r/${researchId}/meetings/${next.id}`}>{t("{when} {title}", { when: relativeDay(next.date) ?? "", title: next.title })}</Link>
      )}
      <Link to={`/r/${researchId}/tasks`}>
        {t("남은 할 일 {count}", { count: myRemainingTasks(data, researchId, userId).length })}
      </Link>
      <span>{t("여쭤볼 질문 {count}", { count: questions })}</span>
      {preview && (
        <span className="desk-status-end">
          {t("미리보기 · 이 브라우저에만 저장돼요.")} <Link to="/login">{t("로그인 화면으로")}</Link>
        </span>
      )}
    </footer>
  );
}
