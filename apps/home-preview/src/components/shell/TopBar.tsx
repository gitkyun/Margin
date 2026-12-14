import type { ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { t } from "@/lib/i18n";
import { navPreview } from "@/lib/nav-preview";
import { goShortcutLabel } from "@/lib/go-shortcuts";
import type { useExperience } from "@/lib/experience";
import { BrandMark, BrandWordmark } from "../brand/Brand";
import { Icon } from "../icons";
import { Hint } from "../ui/hint";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { SHELL_MENUS, isMenuActive } from "./shell-menus";
import { MiniRecorder } from "../recording/MiniRecorder";

type WorkspaceData = ReturnType<typeof useExperience>["data"];

export interface TopBarProps {
  data: WorkspaceData;
  /** 메뉴 미리보기의 '내 남은 할 일'을 셀 때 씁니다. */
  userId: string;
  researchId?: string;
  researchName?: string;
  incomingOnly: boolean;
  /** 12-02: 상단의 보내기 버튼은 뺐어요(D-PRD-08). 검토 요청은 미팅 목록 › [검토 요청 만들기]에서 만들어요. */
  canComposeReview?: boolean;
  /** 안 읽은 교수 응답·검토 댓글이 있으면 '미팅' 메뉴에 점을 찍습니다(IA v2 02 §3.4). */
  hasReviewUpdates: boolean;
  totalUnread: number;
  onSearch: () => void;
  onNotifications: () => void;
  account: ReactNode;
  /**
   * 휴대폰(M1, D21)은 아래 탭이 없어서 홈이 아닌 화면 왼쪽에 '홈으로'를 둡니다.
   * 넓은 화면은 메뉴가 상단에 있어 이 버튼을 숨깁니다(shell.css).
   */
  phoneBack?: boolean;
  /** 휴대폰에서 연구 도우미 층을 여닫습니다. 넓은 화면은 오른쪽 아이콘 줄에서 엽니다. */
  assistantOpen?: boolean;
  onAssistant?: () => void;
}

/** IA v2 상단 줄(02 §3): 로고 · 연구 이름 · 메뉴 넷 · 찾기 · 만들기 · 알림 · 계정 */
export function TopBar({
  data,
  userId,
  researchId,
  researchName,
  incomingOnly,
  hasReviewUpdates,
  totalUnread,
  onSearch,
  onNotifications,
  account,
  phoneBack = false,
  assistantOpen = false,
  onAssistant,
}: TopBarProps) {
  const location = useLocation();
  const inResearch = !!researchId && !!researchName;
  const searchLabel = inResearch
    ? t("이 연구에서 찾기")
    : incomingOnly
      ? t("검토 요청 찾기")
      : t("연구 찾기");
  return (
    <header className="ia-topbar">
      <div className="ia-topbar-left">
        {inResearch && phoneBack && (
          <span className="ia-phone-only">
            <Button asChild variant="ghost" size="icon-sm">
              <Link to={`/r/${researchId}`} aria-label={t("홈으로")}>
                <Icon name="chevron-left" size={20} />
              </Link>
            </Button>
          </span>
        )}
        <Link
          to={inResearch ? `/r/${researchId}` : "/r"}
          className="brand"
          aria-label={incomingOnly ? t("마진 받은 검토 요청") : t("마진 홈")}
        >
          <BrandMark />
          <BrandWordmark />
        </Link>
        {inResearch && (
          <ResearchSwitcher
            data={data}
            researchId={researchId}
            researchName={researchName}
          />
        )}
        {inResearch && !incomingOnly && (
          <nav className="ia-nav" aria-label={t("주요 메뉴")} data-tour="flow">
            {SHELL_MENUS.filter((menu) => menu.key !== "tasks").map((menu) => {
              const preview = navPreview(
                menu.previewPath,
                menu.label,
                data,
                researchId,
                userId,
              );
              const active = isMenuActive(menu, researchId, location.pathname);
              return (
                <Hint
                  key={menu.key}
                  label={menu.label}
                  detail={preview?.detail}
                  shortcut={goShortcutLabel(menu.path)}
                >
                  <NavLink
                    end={!menu.path}
                    to={`/r/${researchId}${menu.path ? "/" + menu.path : ""}${menu.search ?? ""}`}
                    className={`ia-nav-item ${active ? "active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span>{menu.label}</span>
                    {menu.key === "meetings" && hasReviewUpdates && (
                      <span className="nav-dot">
                        <span className="sr-only">{t("새 응답 있음")}</span>
                      </span>
                    )}
                  </NavLink>
                </Hint>
              );
            })}
          </nav>
        )}
      </div>
      {/* D8: 넓은 화면의 녹음 막대는 상단 막대 가운데에 둡니다(휴대폰은 아래 막대). */}
      <div className="ia-topbar-recorder">
        <MiniRecorder placement="top" />
      </div>
      <div className="ia-topbar-actions">
        <Hint label={searchLabel} shortcut="⌘K" position="bottom-end">
          {/* 피그마 프레임 993:316: 220px 찾기 칸 모양 버튼(눌러서 찾기 창을 엶) + ⌘K 표시 */}
          <button
            type="button"
            className="ia-search"
            onClick={onSearch}
            aria-label={searchLabel}
            aria-keyshortcuts="Meta+K Control+K"
          >
            <Icon name="search" size={16} />
            <span className="ia-search-text" aria-hidden="true">
              {t("찾기")}
            </span>
            <kbd className="ia-search-kbd" aria-hidden="true">
              ⌘K
            </kbd>
          </button>
        </Hint>
        <Hint
          label={t("알림")}
          detail={
            totalUnread
              ? t("새 알림 {count}개", { count: totalUnread })
              : t("새 알림이 없어요.")
          }
          position="bottom-end"
        >
          <button
            type="button"
            className="ia-topbar-icon notification-trigger"
            aria-label={t("새 알림 {count}개 보기", { count: totalUnread })}
            onClick={onNotifications}
          >
            <Icon name="bell" size={18} />
            {totalUnread > 0 && <i />}
          </button>
        </Hint>
        {onAssistant && (
          <span className="ia-phone-only">
            <Button
              variant="ghost"
              size="icon-sm"
              className="ia-topbar-panel-trigger"
              aria-label={t("옆 창 열기")}
              aria-pressed={assistantOpen}
              onClick={onAssistant}
            >
              <Icon name="panel" size={18} active={assistantOpen} />
            </Button>
          </span>
        )}
        {account}
      </div>
    </header>
  );
}

function ResearchSwitcher({
  data,
  researchId,
  researchName,
}: {
  data: WorkspaceData;
  researchId: string;
  researchName: string;
}) {
  const navigate = useNavigate();
  return (
    <DropdownMenu value={researchId}>
      <DropdownMenuTrigger>
        <button className="workspace-switch ia-switch" title={researchName}>
          <strong>{researchName}</strong>
          <Icon name="chevron-down" size={15} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="workspace-menu" align="start">
        <DropdownMenuLabel>{t("연구 전환")}</DropdownMenuLabel>
        <div className="research-switch-list" role="presentation">
          {data.researches
            .filter(
              (r) => !r.deletedAt && (!r.archivedAt || r.id === researchId),
            )
            .map((r) => (
              <DropdownMenuItem
                key={r.id}
                value={r.id}
                onSelect={() => navigate(`/r/${r.id}`)}
              >
                <Icon name="book" size={17} />
                <span className="research-switch-name" title={r.name}>
                  {r.name}
                </span>
              </DropdownMenuItem>
            ))}
          <DropdownMenuItem onSelect={() => navigate("/r/new")}>
            <Icon name="plus" size={17} />
            <span className="research-switch-action">
              {t("새 연구 만들기")}
            </span>
          </DropdownMenuItem>
        </div>
        <div className="research-switch-footer" role="presentation">
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => navigate("/r")}>
            <Icon name="grid" size={17} />
            <span className="research-switch-footer-label">
              {t("모든 연구 보기")}
            </span>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
