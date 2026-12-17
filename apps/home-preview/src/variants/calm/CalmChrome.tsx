import { Link, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { t } from "@/lib/i18n";
import { Icon } from "@/components/icons";
import { Hint } from "@/components/ui/hint";
import { Press, PressLink, pressLinkMotion } from "@/components/ui/press";
import { BrandMark } from "@/components/brand/Brand";
import { MiniRecorder } from "@/components/recording/MiniRecorder";
import { ResearchMenu } from "../ResearchMenu";
import { SPRING } from "../motion";
import { activeMenu, useScrolledPast, variantMenus, variantTools, type ChromeProps } from "../nav";

/**
 * 시안 A(애플 계열) 골격. 화면 위에는 얇은 막대 하나만 떠 있고 본문이 그 아래로 지나갑니다.
 * 옆 도구는 따로 줄을 만들지 않고 막대 오른쪽 아이콘이 되어, 누르면 떠 있는 창이 미끄러져 들어옵니다.
 */
export function CalmBar(props: ChromeProps & { onTools(): void; toolsOpen: boolean }) {
  const { data, researchId, researchName, incomingOnly, phone, current, openTab, onTab, totalUnread } = props;
  const { pathname } = useLocation();
  const scrolled = useScrolledPast(4);
  const titled = useScrolledPast(56);
  const inResearch = !!researchId && !!researchName && !incomingOnly;
  const active = activeMenu(researchId, pathname);
  const menus = inResearch ? variantMenus(researchId) : null;
  return (
    <header className="calm-bar" data-scrolled={scrolled || undefined}>
      <div className="calm-bar-start">
        <Link to={inResearch ? `/r/${researchId}` : "/r"} className="calm-brand" aria-label={t("마진 홈")}>
          <BrandMark />
        </Link>
        {inResearch && (
          <ResearchMenu data={data} researchId={researchId} researchName={researchName} className="calm-research" />
        )}
      </div>
      {phone ? (
        <span className="calm-bar-title" data-shown={titled || undefined} aria-hidden="true">
          {current}
        </span>
      ) : (
        menus && (
          <nav className="calm-nav" aria-label={t("주요 메뉴")}>
            {[menus.home, menus.meetings, menus.docs, menus.calendar].map((menu) => (
              <Link
                key={menu.key}
                to={menu.href}
                className="calm-nav-item"
                aria-current={active === menu.key ? "page" : undefined}
              >
                {active === menu.key && (
                  <motion.span layoutId="calm-nav-lens" className="calm-nav-lens" transition={SPRING} />
                )}
                <span>{menu.label}</span>
                {menu.key === "meetings" && props.hasReviewUpdates && (
                  <i className="vx-dot">
                    <span className="sr-only">{t("새 응답 있음")}</span>
                  </i>
                )}
              </Link>
            ))}
          </nav>
        )
      )}
      <div className="calm-bar-end">
        <MiniRecorder placement="top" />
        {inResearch && !phone && (
          <div className="calm-tools" role="toolbar" aria-label={t("옆 창 열기")}>
            {variantTools(props.contextualItems).map((tool) => (
              <Hint key={tool.tab} label={tool.label} position="bottom-center">
                <Press
                  className="calm-icon"
                  aria-label={tool.label}
                  aria-pressed={openTab === tool.tab}
                  aria-controls="margin-panel"
                  depth={0.9}
                  onClick={() => onTab(tool.tab)}
                >
                  <Icon name={tool.icon} size={19} active={openTab === tool.tab} />
                </Press>
              </Hint>
            ))}
          </div>
        )}
        {!phone && (
          <Hint label={t("찾기")} shortcut="⌘K" position="bottom-center">
            <Press className="calm-icon" aria-label={t("찾기")} depth={0.9} onClick={props.onSearch}>
              <Icon name="search" size={19} />
            </Press>
          </Hint>
        )}
        {inResearch && phone && (
          <Press
            className="calm-icon ia-topbar-panel-trigger"
            aria-label={props.toolsOpen ? t("옆 창 닫기") : t("옆 창 열기")}
            depth={0.9}
            onClick={props.onTools}
          >
            <Icon name="panel" size={20} active={props.toolsOpen} />
          </Press>
        )}
        <Hint label={t("알림")} position="bottom-end">
          <Press
            className="calm-icon"
            aria-label={t("새 알림 {count}개 보기", { count: totalUnread })}
            depth={0.9}
            onClick={props.onNotifications}
          >
            <Icon name="bell" size={19} />
            {totalUnread > 0 && <i className="vx-dot" />}
          </Press>
        </Hint>
        {props.account}
      </div>
    </header>
  );
}

/** 휴대폰 아래 탭. 본문 위에 떠 있고, 찾기는 떨어진 동그라미로 둡니다. */
export function CalmTabs({ researchId, onSearch, hasReviewUpdates }: { researchId: string; onSearch(): void; hasReviewUpdates: boolean }) {
  const { pathname } = useLocation();
  const active = activeMenu(researchId, pathname);
  const menus = variantMenus(researchId);
  return (
    <div className="calm-tabs">
      <nav className="calm-tabs-bar" aria-label={t("주요 메뉴")}>
        {[menus.home, menus.meetings, menus.docs, menus.calendar].map((menu) => (
          <PressLink
            key={menu.key}
            to={menu.href}
            className="calm-tab"
            aria-current={active === menu.key ? "page" : undefined}
            {...pressLinkMotion}
          >
            {active === menu.key && (
              <motion.span layoutId="calm-tab-lens" className="calm-tab-lens" transition={SPRING} />
            )}
            <Icon name={menu.icon} size={21} active={active === menu.key} />
            <span>{menu.label}</span>
            {menu.key === "meetings" && hasReviewUpdates && <i className="vx-dot" />}
          </PressLink>
        ))}
      </nav>
      <Press className="calm-tabs-search" aria-label={t("찾기")} depth={0.92} onClick={onSearch}>
        <Icon name="search" size={21} />
      </Press>
    </div>
  );
}
