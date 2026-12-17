import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { t } from "@/lib/i18n";
import { Icon } from "@/components/icons";
import { Press, PressLink, pressLinkMotion } from "@/components/ui/press";
import { BrandMark } from "@/components/brand/Brand";
import { MiniRecorder } from "@/components/recording/MiniRecorder";
import { myRemainingTasks } from "@/lib/task-groups";
import { ResearchMenu } from "../ResearchMenu";
import { SPRING, SPRING_FLICK } from "../motion";
import { activeMenu, variantMenus, variantTools, type ChromeProps } from "../nav";

/**
 * 시안 B(토스·당근 계열) 골격. 큰 글자 메뉴와 화면마다 하나뿐인 주 행동으로 어디를 봐야 할지 분명하게 합니다.
 * 옆 도구는 오른쪽 아래 단추 하나에 모으고, 고르면 아래에서 시트로 올라옵니다.
 */
export function ClearBar(props: ChromeProps) {
  const { data, researchId, researchName, incomingOnly, phone, totalUnread } = props;
  const { pathname } = useLocation();
  const inResearch = !!researchId && !!researchName && !incomingOnly;
  const active = activeMenu(researchId, pathname);
  const menus = inResearch ? variantMenus(researchId) : null;
  return (
    <header className="clear-bar">
      <div className="clear-bar-inner">
        {!(phone && inResearch) && (
          <Link to={inResearch ? `/r/${researchId}` : "/r"} className="clear-brand" aria-label={t("마진 홈")}>
            <BrandMark />
          </Link>
        )}
        {inResearch && (
          <ResearchMenu data={data} researchId={researchId} researchName={researchName} className="clear-research" />
        )}
        {menus && !phone && (
          <nav className="clear-nav" aria-label={t("주요 메뉴")}>
            {[menus.home, menus.meetings, menus.docs, menus.calendar, menus.tasks].map((menu) => (
              <Link key={menu.key} to={menu.href} aria-current={active === menu.key ? "page" : undefined}>
                {menu.label}
                {menu.key === "meetings" && props.hasReviewUpdates && <i className="vx-dot" />}
              </Link>
            ))}
          </nav>
        )}
        <div className="clear-bar-end">
          <MiniRecorder placement="top" />
          <Press className="clear-icon" aria-label={t("찾기")} depth={0.9} onClick={props.onSearch}>
            <Icon name="search" size={22} />
          </Press>
          <Press
            className="clear-icon"
            aria-label={t("새 알림 {count}개 보기", { count: totalUnread })}
            depth={0.9}
            onClick={props.onNotifications}
          >
            <Icon name="bell" size={22} />
            {totalUnread > 0 && <i className="vx-dot" />}
          </Press>
          {props.account}
        </div>
      </div>
    </header>
  );
}

/** 휴대폰 아래 탭. 이름을 늘 함께 보여 줍니다. */
export function ClearTabs({ researchId, hasReviewUpdates }: { researchId: string; hasReviewUpdates: boolean }) {
  const { pathname } = useLocation();
  const active = activeMenu(researchId, pathname);
  const menus = variantMenus(researchId);
  return (
    <nav className="clear-tabs" aria-label={t("주요 메뉴")}>
      {[menus.home, menus.meetings, menus.docs, menus.calendar, menus.tasks].map((menu) => (
        <PressLink
          key={menu.key}
          to={menu.href}
          aria-current={active === menu.key ? "page" : undefined}
          {...pressLinkMotion}
        >
          <Icon name={menu.icon} size={24} active={active === menu.key} />
          <span>{menu.label}</span>
          {menu.key === "meetings" && hasReviewUpdates && <i className="vx-dot" />}
        </PressLink>
      ))}
    </nav>
  );
}

/** 오른쪽 아래 도구 단추. 누르면 단추가 그 자리에서 목록으로 펼쳐집니다. */
export function ClearTools(props: ChromeProps) {
  const { data, researchId = "", userId, phone, openTab, onTab } = props;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      root.current?.querySelector<HTMLElement>(".clear-fab")?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);
  const counts: Partial<Record<string, number>> = {
    tasks: myRemainingTasks(data, researchId, userId).length,
    log: data.questions.filter((item) => item.researchId === researchId && !item.archivedAt && item.status === "open").length,
  };
  // 시트가 올라와 있으면 시트 머리에서 닫으므로 단추를 숨깁니다.
  if (openTab) return null;
  return (
    <div className="clear-tools" ref={root}>
      <AnimatePresence>
        {open && (
          <motion.ul
            className="clear-tools-menu"
            initial={{ opacity: 0, scale: 0.7, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 16 }}
            transition={SPRING_FLICK}
            aria-label={t("연구 도구")}
          >
            {variantTools(props.contextualItems).map((tool) => (
              <li key={tool.tab}>
                <Press
                  onClick={() => {
                    setOpen(false);
                    // 휴대폰의 할 일은 아래 탭에 화면이 따로 있습니다.
                    if (phone && tool.tab === "tasks") navigate(`/r/${researchId}/tasks`);
                    else onTab(tool.tab);
                  }}
                >
                  <Icon name={tool.icon} size={22} variant="fill" />
                  <span>{tool.label}</span>
                  {!!counts[tool.tab] && <b>{counts[tool.tab]}</b>}
                </Press>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
      <Press
        className="clear-fab"
        depth={0.92}
        aria-expanded={open}
        aria-label={open ? t("연구 도구 닫기") : t("연구 도구 열기")}
        onClick={() => setOpen((value) => !value)}
      >
        <motion.span animate={{ rotate: open ? 45 : 0 }} transition={SPRING}>
          <Icon name={open ? "plus" : "grid"} size={24} variant={open ? "line" : "fill"} />
        </motion.span>
        {!open && <span>{t("도구")}</span>}
      </Press>
    </div>
  );
}
