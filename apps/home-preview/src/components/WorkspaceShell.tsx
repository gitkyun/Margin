import { CitationEditorContext, type CitationEditor } from "@/lib/citation-editor";
import { CitationPanel } from "./citations/CitationPanel";
import { t } from "@/lib/i18n";
import { MiniRecorder } from "@/components/recording/MiniRecorder";
import { AccountMenuPanel } from "@/components/AccountMenuPanel";
import { useTheme } from "@/lib/theme";
import { formatDateTime } from "@/lib/domain";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  DOCS_PANEL_WIDTH_KEY,
  PANEL_WIDTH_KEY,
  PanelResizer,
  usePanelWidth,
} from "./margin-panel/PanelResizer";
import { PanelModeContext } from "./margin-panel/PanelModeActions";
import {
  canPushWidePanel,
  clampStoredWideWidth,
  clampWideWidth,
  maxWideWidth,
  widePanelWidthLimit,
  WIDE_DEFAULT_WIDTH,
  WIDE_MIN_WIDTH,
  WIDE_PANEL_WIDTH_KEY,
  type PanelMode,
} from "@/lib/panel-mode";
import type { PanelLayerState } from "@/lib/use-panel-nav";
import { TopBar } from "./shell/TopBar";
import { SideRail } from "./shell/SideRail";
import { useDesign } from "@/variants/store";
import { usePanelMotion } from "@/variants/motion";
import { part } from "@/parts/store";
import { PanelLayerContext } from "./margin-panel/PanelToolbar";
import { VariantBar, VariantFoot } from "@/variants/VariantChrome";
import { DeskBar, DeskInspectorTabs, DeskSidebar, useDeskSidebar } from "@/variants/desk/DeskChrome";
import type { ChromeProps } from "@/variants/nav";
import { shellSurfaceForPath } from "./shell/shell-menus";
import { ProductFeedbackDialog } from "./shell/ProductFeedbackDialog";
import { ItemDetail } from "./item-detail/ItemDetail";
import { TasksPanel } from "./tasks/TasksPanel";
import { LogPanel } from "./log/LogPanel";
import { AssistantSidePanel } from "./assistant/AssistantSidePanel";
import { MaterialsPanel } from "./materials/MaterialsPanel";
import { PaperTranslateSidePanel } from "./translate/PaperTranslateSidePanel";
import {
  ActivePdfProvider,
  useActivePdfController,
} from "@/lib/active-pdf";
import { ResultCreateHost } from "./item-detail/ResultCreateHost";
import { ReviewCreateHost } from "./reviews/ReviewCreateHost";
import { FeedbackCreateHost } from "./feedback/FeedbackCreateHost";
import { PollCreateHost } from "./meetings/PollCreate";
import { useCloseDetail, useDetailRef } from "@/lib/item-detail";
import { usePanelFocus } from "@/lib/panel-focus";
import { useLogout } from "./LogoutDraftsDialog";
import {
  contextualRailItems,
  contextualRailTab,
  initialPanelTab,
  isLayerSegment,
  lastLayerSegment,
  panelRequest,
  rememberLayerSegment,
  lastPanelTab,
  railTabPress,
  rememberPanel,
  withoutPanelRequest,
  writingDocumentId,
  type AssistantOpen,
  type MaterialsOpen,
  type SidePanelTab,
} from "@/lib/side-panel";
import { MobileLayerHead, type AssistantView } from "./shell/MobileLayerHead";
import { pendingSuggestions } from "@/lib/assistant-runs";
import { BottomDock } from "./shell/BottomDock";
import { useMediaQuery } from "@/lib/use-media-query";
import { usePanelSide } from "@/lib/panel-side";
import "./shell/shell.css";
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { Suspense, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Icon } from "./icons";
import { CommandPalette } from "./CommandPalette";
import { ShortcutHelp } from "./ShortcutHelp";
import { SettingsDialog, useOpenSettings } from "./settings/SettingsDialog";

import { RESEARCH_NAVIGATION, isIncomingOnly } from "@/lib/command-items";
import { useGoShortcuts } from "@/lib/use-go-shortcuts";
import { Button } from "./ui/button";
import { EmptyState, LoadingState } from "./common";
import { useWorkspace } from "@/lib/workspace";
import { canEditResearch } from "@/lib/review-permissions";
import { useAnnounceShell } from "@/lib/shell-presence";
import { friendlyError } from "@/lib/supabase";
import { offlineBannerText } from "@/lib/offline-copy";
import { useExperience } from "@/lib/experience";
import { queryDown } from "@/design/responsive";
import { AnimatedList, Segments } from "./experience";
import {
  reviewNotifications,
  notificationHref,
  activityEnabled,
} from "@/lib/notifications";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "./ui/sheet";
import { DialogBody } from "./ui/dialog";
const navigation = RESEARCH_NAVIGATION;
const activityTitles: Record<string, string> = {
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "새 기록이 추가되었습니다": t("새 기록을 추가했어요"),
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "연구 기록이 변경되었습니다": t("기록을 수정했어요"),
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "공동연구에 참여했습니다": t("공동연구에 참여했어요"),
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "수정 결과를 검토에 공개했습니다": t("검토 요청에 수정 결과를 넣었어요"),
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "새 차수의 재확인을 요청했습니다": t("다시 확인을 요청했어요"),
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "미팅 시간이 확정되었습니다": t("미팅 시간을 정했어요"),
  // i18n-ignore: 서버에 저장된 알림 제목(자료)
  "시간 조율이 취소되었습니다": t("시간 조율을 취소했어요"),
};
function AccountMenu({ incomingOnly, researchId, phone, onFeedback }: { incomingOnly: boolean; researchId?: string; phone: boolean; onFeedback(): void }) {
  const { user } = useWorkspace();
  const navigate = useNavigate();
  const openSettings = useOpenSettings();
  const { theme, setTheme } = useTheme();
  const [attempt, setAttempt] = useState(0);
  const menuId = useId();
  const [logoutDialog, logout] = useLogout();
  useEffect(() => {
    if (!attempt) return;
    const frame = requestAnimationFrame(() => {
      document
        .getElementById(menuId)
        ?.querySelector<HTMLButtonElement>(".kokonut-profile-trigger")
        ?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [attempt, menuId]);
  async function leave() {
    await logout();
    // 로그아웃하지 않고 남았으면(저장 중·초안 확인) 메뉴를 닫고 계정 버튼으로 초점을 돌립니다.
    setAttempt((value) => value + 1);
  }
  return (
    <>
      {logoutDialog}
      {/* 12-02 재설계: 자주 쓰는 셋만 남겼어요. 연구 목록·휴지통은 연구 전환 메뉴와 목록 화면에,
          AI·사용량·화면 배치는 설정 안 탭에 있어요. */}
      <AccountMenuPanel
        key={attempt}
        id={menuId}
        name={user.name}
        email={user.email}
        plan={incomingOnly ? undefined : "Free"}
        theme={theme}
        onThemeChange={setTheme}
        items={[
          ...(phone && researchId && !incomingOnly
            ? [
                {
                  label: t("연구 전환"),
                  icon: "grid",
                  onSelect: () => navigate("/r"),
                },
              ]
            : []),
          {
            label: t("설정"),
            icon: "settings",
            onSelect: () => openSettings("profile"),
          },
          {
            label: t("사용 안내"),
            icon: "help",
            onSelect: () => navigate("/guide"),
          },
          {
            label: t("마진에 의견 보내기"),
            icon: "message",
            onSelect: onFeedback,
          },
          // 작업 화면 바닥글은 12-05에 뺐어요(QA-51). 문의는 위 '의견 보내기', 개인정보 안내는 여기서 열어요.
          { label: t("자료와 개인정보 안내"), icon: "lock", onSelect: () => navigate("/privacy") },
        ]}
        onSignOut={() => void leave()}
      />
    </>
  );
}
/** 사이드 창이 본문을 미는 최소 폭. 이보다 좁으면 본문 위에 겹쳐 뜹니다(IA v2 02 §1.2). */
const OVERLAY_PANEL_QUERY = queryDown("lg");
/** 휴대폰: 아래 탭 없이 홈에서 들어가고(D21 M1), 사이드 창은 위 막대 [연구 도우미]로 여닫는 층(02 §6, D16) */
const PHONE_QUERY = queryDown("sm");
/** 사이드 창이 넓게(440) 열리는 화면: 글 편집, 자료 보기(02 §1.1) */
const WIDE_PANEL_ROUTE =
  /^\/r\/[^/]+\/(writing\/[^/]+|materials\/[^/]+|docs\/[wm]\/[^/]+)/;

function subscribeViewportWidth(notify: () => void) {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
}

/** 스크롤바 자리(html scrollbar-gutter: stable)를 뺀 실제 배치 폭. 윈도·리눅스에서는 innerWidth보다 좁습니다. */
function viewportWidth() {
  return document.body?.clientWidth || window.innerWidth;
}

export function WorkspaceShell({
  children,
  researchOverride,
}: { children?: ReactNode; researchOverride?: string } = {}) {
  const params = useParams();
  const researchId = researchOverride ?? params.researchId;
  const { data, user, mode, markEvent } = useExperience(),
    location = useLocation();
  const navigate = useNavigate();
  const [citationEditor, setCitationEditor] = useState<CitationEditor | null>(null);
  const writingId = writingDocumentId(location.pathname);
  const writingDocument = writingId ? data.documents.find(
    (doc) => doc.id === writingId && doc.researchId === researchId && !doc.archivedAt,
  ) : undefined;
  const research = data.researches.find((r) => r.id === researchId);
  const inResearch = !!research && !!researchId;
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [search, setSearch] = useState(false),
    [shortcutsOpen, setShortcutsOpen] = useState(false),
    [notifications, setNotifications] = useState(false),
    [panelResizing, setPanelResizing] = useState(false);
  const overlayPanel = useMediaQuery(OVERLAY_PANEL_QUERY);
  const phone = useMediaQuery(PHONE_QUERY);
  const width = useSyncExternalStore(subscribeViewportWidth, viewportWidth);
  const mainShell = useRef<HTMLDivElement>(null);
  const panelViewport = useRef<HTMLDivElement>(null);
  const design = useDesign();
  const deskSidebar = useDeskSidebar();
  const [deskDrawer, setDeskDrawer] = useState(false);
  const focusMainWidth = useRef(0);
  const focusReturnMode = useRef<Exclude<PanelMode, "focus">>("default");
  const panelSide = usePanelSide();
  const reviewEvents = reviewNotifications(data, user, researchId);
  const updates = reviewEvents.filter((event) => !event.readAt);
  const widePanel = WIDE_PANEL_ROUTE.test(location.pathname);
  const [panelWidth, setPanelWidth] = usePanelWidth(
    widePanel ? DOCS_PANEL_WIDTH_KEY : PANEL_WIDTH_KEY,
  );
  const [storedWideWidth, setWideWidth] = usePanelWidth(WIDE_PANEL_WIDTH_KEY, clampStoredWideWidth);
  const wideLimit = widePanelWidthLimit(width);
  const effectiveWideWidth = clampWideWidth(storedWideWidth ?? WIDE_DEFAULT_WIDTH, wideLimit);
  const [notificationFilter, setNotificationFilter] = useState("unread");
  const visibleReviewEvents = notificationFilter === "all" ? reviewEvents : updates;
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    if (query.get("notifications") !== "1") return;
    setNotifications(true);
    query.delete("notifications");
    navigate({ pathname: location.pathname, search: query.toString(), hash: location.hash }, { replace: true });
  }, [location.pathname, location.search, location.hash, navigate]);
  const events = data.events.filter(
    (e) =>
      (!researchId || e.researchId === researchId) &&
      activityEnabled(e, user, data),
  );
  const newEvents = events.filter((e) => !e.readAt);
  const totalUnread = updates.length + newEvents.length;
  // 교수 계정(내 연구 없이 받은 검토 요청만 있음)은 메뉴·⌘K를 받은 검토 요청 기준으로 둡니다(감사 F5).
  const incomingOnly = isIncomingOnly(data, user.id);
  const homeLabel = incomingOnly ? t("받은 검토 요청") : t("내 연구");
  useGoShortcuts(research ? researchId : undefined);
  // ?detail= 항목 상세(06 §6)는 사이드 창 자리에 덮여 뜹니다. 창이 닫혀 있어도 엽니다.
  const detail = useDetailRef();
  const closeDetail = useCloseDetail();
  const detailReturn = useRef<{ element: HTMLElement; pathname: string } | null>(null);
  // 상세가 덮인 채 아이콘 줄 탭을 누르면, 상세가 실제로 닫힌 뒤에 그 탭을 엽니다. 닫기를 취소하면
  // (고치던 내용 확인창) 창도 기억도 바뀌지 않아요. 초점은 누른 탭 단추에 남깁니다(2026-12-05 리뷰).
  const pendingRail = useRef<{ tab: SidePanelTab | null; at: number; from: Element | null } | null>(null);
  useLayoutEffect(() => {
    if (detail) {
      const element = document.activeElement;
      if (!detailReturn.current && element instanceof HTMLElement &&
          element !== document.body && !element.closest(".item-detail"))
        detailReturn.current = { element, pathname: location.pathname };
      return;
    }
    const pending = pendingRail.current;
    pendingRail.current = null;
    if (pending && Date.now() - pending.at < 3000) {
      detailReturn.current = null;
      setRailTab(pending.tab, true);
      const from = pending.from;
      // 항목 상세가 닫히며 여는 단추로 초점을 돌리는 것(같은 프레임 예약)보다 뒤에 둡니다.
      window.requestAnimationFrame(() => {
        if (from instanceof HTMLElement && from.isConnected) from.focus({ preventScroll: true });
      });
      return;
    }
    const previous = detailReturn.current;
    detailReturn.current = null;
    if (previous?.pathname === location.pathname && previous.element.isConnected)
      previous.element.focus({ preventScroll: true });
  }, [!!detail, location.pathname]);
  // 아이콘 줄의 탭(연구 도우미·할 일·결정·질문·자료). 한 번에 하나만 엽니다.
  const [railSelection, setRailSelection] = useState<{
    active: SidePanelTab | null;
    closing: SidePanelTab | null;
    mode: PanelMode;
    beforeCitations: SidePanelTab | null;
  }>(() => ({
    // 시안 A·B의 옆 창은 본문 위에 뜨므로 처음에는 닫아 둡니다.
    active: design === "calm" || design === "clear" ? null : initialPanelTab(window.innerWidth),
    closing: null,
    mode: "default",
    beforeCitations: null,
  }));
  const railTab = railSelection.active;
  // 열어 본 탭은 같은 연구 안에서 보존해 작성 내용·필터·스크롤을 이어 씁니다.
  const [visitedPanels, setVisitedPanels] = useState<{
    researchId?: string;
    tabs: SidePanelTab[];
  }>({ researchId, tabs: [] });
  useEffect(() => {
    setVisitedPanels((previous) => {
      if (previous.researchId !== researchId)
        return { researchId, tabs: railTab ? [railTab] : [] };
      if (!railTab || previous.tabs.includes(railTab)) return previous;
      return { researchId, tabs: [...previous.tabs, railTab] };
    });
  }, [researchId, railTab]);
  const [visitedCitationIds, setVisitedCitationIds] = useState<string[]>([]);
  useEffect(() => {
    if (railTab === "citations" && writingDocument) {
      setVisitedCitationIds((previous) =>
        previous.includes(writingDocument.id) ? previous : [...previous, writingDocument.id],
      );
    }
  }, [railTab, writingDocument?.id]);
  const citationDocuments = data.documents.filter((doc) =>
    doc.researchId === researchId && !doc.archivedAt &&
    (visitedCitationIds.includes(doc.id) || (railTab === "citations" && doc.id === writingId)),
  );
  const hasVisited = (tab: SidePanelTab) =>
    railTab === tab ||
    (visitedPanels.researchId === researchId &&
      visitedPanels.tabs.includes(tab));
  // 사람이 여닫은 것만 기억합니다(화면 이동으로 닫힌 것은 남기지 않음, 02 §4.5).
  const setRailTab = (tab: SidePanelTab | null, remember = false) => {
    setRailSelection((previous) =>
      previous.active === tab
        ? previous
        : {
            active: tab,
            closing: tab ? null : previous.active,
            beforeCitations: tab === "citations"
              ? (previous.active && previous.active !== "translate" ? previous.active : lastPanelTab())
              : previous.beforeCitations,
            mode: tab && previous.mode === "wide" ? "wide" : "default",
          },
    );
    if (remember) rememberPanel(window.innerWidth, tab);
  };
  const setPanelMode = (mode: PanelMode) =>
    setRailSelection((previous) => ({ ...previous, mode }));
  const panelMode = phone || detail || !railTab || !inResearch ? "default" : railSelection.mode;
  const focusPanel = panelMode === "focus";
  const baseMode = focusPanel ? focusReturnMode.current : panelMode;
  const wideMode = baseMode === "wide";
  const overlapsMain = wideMode ? !canPushWidePanel(width) : overlayPanel;

  function toggleFocus() {
    if (focusPanel) {
      setPanelMode(focusReturnMode.current);
      return;
    }
    focusMainWidth.current = mainShell.current?.getBoundingClientRect().width ?? 0;
    focusReturnMode.current = wideMode ? "wide" : "default";
    setPanelResizing(false);
    setPanelMode("focus");
  }

  useEffect(() => {
    if (phone) setPanelMode("default");
  }, [phone]);
  useEffect(() => {
    if (panelMode === "default") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.repeat || event.isComposing) return;
      // 팝업이 키 이벤트를 받기 전에 확인해, 같은 Esc로 옆 창까지 바뀌지 않게 합니다.
      const openPopup = Array.from(document.querySelectorAll(
        '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [aria-haspopup][aria-expanded="true"]',
      )).some((element) => element.getClientRects().length && getComputedStyle(element).visibility !== "hidden");
      if (openPopup) return;
      event.preventDefault();
      setPanelMode(focusPanel ? focusReturnMode.current : "default");
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [panelMode, focusPanel]);
  // ] 키로 사이드 창을 여닫습니다(입력 중이거나 조합 키와 함께일 때는 제외, 02 §4).
  const railRef = useRef({ railTab, inResearch: false });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "]" || event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      )
        return;
      const { railTab: open, inResearch: available } = railRef.current;
      if (!available) return;
      setRailTab(open ? null : lastPanelTab(), true);
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // 키보드로 연 사이드 창은 첫 조작 요소로 초점을 옮기고, 닫으면 연 자리로 돌려 놓습니다(02 §9, QA-24).
  usePanelFocus(
    inResearch && railTab && (railTab !== "citations" || writingDocument)
      ? railTab
      : null,
    () => document.getElementById("margin-panel"),
  );
  // 겹쳐 뜬 사이드 창(1199px 이하)은 다른 화면으로 가면 닫힙니다(D15).
  useEffect(() => {
    if (!overlayPanel) return;
    if (!phone && railTab === "citations" && !writingId) {
      setRailTab(railSelection.beforeCitations ?? lastPanelTab());
    } else setRailTab(null);
  }, [location.pathname, overlayPanel]);
  // 할 일 화면에서 사이드 창도 '할 일'이면 같은 목록이 두 번 보여요. 할 일 화면에 들어올 때 결정·질문으로 바꿔 보여 줍니다
  // (들어온 뒤 사람이 다시 '할 일'을 고르면 그대로 둬요. 고른 탭 기억은 바꾸지 않아요).
  const onTasksPage = /^\/r\/[^/]+\/tasks\/?$/.test(location.pathname);
  // 시안 C는 홈이 할 일 표라 홈에서도 같은 규칙을 씁니다.
  const showsTaskList = onTasksPage || (design === "desk" && /^\/r\/[^/]+\/?$/.test(location.pathname));
  useEffect(() => {
    if (showsTaskList && railTab === "tasks") setRailTab("log");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showsTaskList]);
  // 주소의 ?panel=(예전 /assistant 주소, 홈·명령·단축키)로 사이드 창 탭을 엽니다(01 §3.3).
  // 겹쳐 뜬 창이 화면 이동으로 닫힌 뒤에 열도록 위 효과 다음에 둡니다. 연 뒤 주소에서 값을 지웁니다.
  const [assistantRequest, setAssistantRequest] =
    useState<AssistantOpen | null>(null);
  const [materialsRequest, setMaterialsRequest] =
    useState<MaterialsOpen | null>(null);
  const pdfContext = useActivePdfController({
    isTranslateOpen: railTab === "translate",
    onOpenTranslate: () => setRailTab("translate", true),
    onToggleTranslate: () =>
      setRailTab(railTab === "translate" ? null : "translate", true),
    onAskWithContext: (context) => {
      setRailTab("assistant", true);
      setAssistantRequest({ context, at: Date.now() });
    },
  });
  const hasActivePdf = !!pdfContext.activePdf;
  const railContext = contextualRailItems({
    pathname: writingDocument ? location.pathname : "",
    pdf: hasActivePdf,
  });
  const railContextKey = railContext.map(({ tab }) => tab).join(",");
  useEffect(() => {
    const next = railTab === "citations" && !writingId
      ? (phone ? null : railSelection.beforeCitations ?? lastPanelTab())
      : contextualRailTab(railContext, railTab, overlayPanel);
    if (next !== railTab) setRailTab(next);
    // 상시 탭을 직접 고를 때는 자동 전환을 다시 실행하지 않습니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [railContextKey]);
  // 휴대폰 층(02 §6, D16): 위 막대 [연구 도우미]로 열 때 주소를 하나 쌓아(`state.layer = 'panel'`) 뒤로 가기로 닫습니다.
  // 쌓은 주소에서 벗어나면(뒤로 가기·다른 칸) 층을 닫습니다. 마지막에 본 세그먼트를 기억합니다.
  const [assistantView, setAssistantView] = useState<AssistantView>("chat");
  const layerPushed = useRef(false);
  const atLayerEntry = () =>
    (location.state as PanelLayerState | null)?.layer === "panel";
  useEffect(() => {
    if (atLayerEntry()) {
      // 층 자리로 돌아왔는데(층에서 연 상세를 닫음, 층에서 간 화면에서 뒤로) 층이 닫혀 있으면 다시 엽니다.
      // 그래야 뒤로 가기 한 번이 늘 화면 하나를 되돌리고, 빈 단계가 남지 않아요.
      if (phone && !layerPushed.current) {
        layerPushed.current = true;
        setRailTab(lastLayerSegment());
      }
      return;
    }
    if (!layerPushed.current) return;
    layerPushed.current = false;
    // 층을 연 채 창을 데스크톱 폭으로 넓혔으면 그 탭은 이제 데스크톱 옆 창이라 닫지 않아요.
    if (phone) setRailTab(null);
  }, [location.key]);
  useEffect(() => {
    if (phone && isLayerSegment(railTab)) rememberLayerSegment(railTab);
  }, [phone, railTab]);
  const openLayer = () => {
    setRailTab(lastLayerSegment());
    if (layerPushed.current) return;
    layerPushed.current = true;
    // 이미 층 자리(뒤로 와서 닿은 자리)에 있으면 주소를 더 쌓지 않아요.
    if (atLayerEntry()) return;
    navigate(
      {
        pathname: location.pathname,
        search: location.search,
        hash: location.hash,
      },
      {
        state: {
          ...((location.state as object | null) ?? {}),
          layer: "panel",
        },
      },
    );
  };
  const closeLayer = () => {
    // 쌓은 주소 위에 있으면 뒤로 가서 닫습니다(위 효과가 닫음). 아니면 바로 닫습니다.
    if (layerPushed.current && atLayerEntry()) {
      const depth = (location.state as PanelLayerState | null)?.panelDepth ?? 0;
      navigate(-1 - depth);
    }
    else setRailTab(null);
  };
  useEffect(() => {
    const request = panelRequest(location.search);
    if (!request || !research) return;
    // 링크·명령·단축키로 연 것도 사람이 연 것이라 열림과 탭을 기억합니다(새로 고쳐도 같은 창).
    const available = request.tab !== "citations" || !!writingDocument;
    if (available) setRailTab(request.tab, true);
    if (request.tab === "assistant")
      setAssistantRequest({
        view: request.view === "search" ? undefined : request.view,
        at: Date.now(),
      });
    if (request.tab === "materials" && request.view === "search")
      setMaterialsRequest({
        view: "search",
        query: request.query,
        at: Date.now(),
      });
    // 휴대폰에서 층의 세그먼트를 연 주소(홈 바로가기 줄 등)는 그 주소 자리를 층 자리로 바꿔
    // [연구 도우미]로 연 것처럼 뒤로 가기로 닫힙니다(02 §6, D16).
    const asLayer = available && phone && isLayerSegment(request.tab);
    if (asLayer) layerPushed.current = true;
    navigate(
      {
        pathname: location.pathname,
        search: withoutPanelRequest(location.search),
        hash: location.hash,
      },
      {
        replace: true,
        state: asLayer
          ? { ...((location.state as object | null) ?? {}), layer: "panel" }
          : location.state,
      },
    );
  }, [location.search, research?.id]);
  // 겹쳐 뜬 사이드 창은 뒤를 가리지 않고, 바깥을 누르면 닫힙니다(D15).
  // 휴대폰 위 막대의 옆 창 단추는 스스로 여닫으므로 빼요. 빼지 않으면 누를 때 닫혔다가 클릭에서 다시 열려요.
  // 휴대폰 층은 위 막대 아래를 모두 덮어서 바깥이 위 막대뿐이에요. 위 막대를 눌러도 닫지 않고
  // [×]·위 막대 옆 창 단추·뒤로 가기·화면 이동으로만 닫아, 쌓아 둔 주소와 어긋나지 않게 합니다.
  const phoneLayerOpen = !!(phone && inResearch && isLayerSegment(railTab));
  useEffect(() => {
    if (!overlapsMain || !railTab || focusPanel || phoneLayerOpen) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (
        target.closest(
          ".margin-panel, .ia-rail, .ia-tab-assistant, .ia-topbar-panel-trigger, .margin-panel-resizer, [data-radix-popper-content-wrapper], [role='dialog'], [role='menu'], [role='listbox']",
        )
      )
        return;
      setRailTab(null);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [overlapsMain, railTab, focusPanel, phoneLayerOpen]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((s) => !s);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const trashView = location.pathname === "/r" && new URLSearchParams(location.search).get("view") === "trash";
  const current = trashView
    ? t("휴지통")
    : location.pathname.endsWith("/assistant")
    ? t("연구 도우미")
    : location.pathname.includes("/tasks")
      ? t("할 일")
      : location.pathname.includes("/results")
        ? t("수정 결과")
        : location.pathname.includes("/feedback")
          ? t("피드백")
          : location.pathname.includes("/reviews")
            ? t("검토 요청")
            : /\/(writing|docs|materials)(\/|$)/.test(location.pathname)
              ? t("원고")
              : /\/(flow|planning)(\/|$)/.test(location.pathname)
                ? t("연구 흐름")
                : (navigation.find(
                    ([path]) => path && location.pathname.includes("/" + path),
                  )?.[2] ?? (research ? t("홈") : homeLabel));
  useEffect(() => {
    document.title = t("{name} · 마진", {
      name: `${current}${research ? ` · ${research.name}` : ""}`,
    });
  }, [current, research?.name]);
  // 시안의 옆 창 모양. 시안 A는 떠 있는 창(inspector), 시안 B는 아래 시트(sheet)입니다.
  // 글을 쓰며 함께 봐야 하는 원고·자료 화면은 시안 B도 본문 옆에 붙입니다(dock).
  // 부분 시안 phone-sheet 1·3: 휴대폰 옆 창을 아래 시트로 띄웁니다(3은 반만 올라옴).
  const phoneSheet = part("phone-sheet");
  const panelForm =
    design === "calm"
      ? phone ? "sheet" : "inspector"
      : design === "clear"
        ? !phone && !overlayPanel && widePanel ? "dock" : "sheet"
        : phone && (phoneSheet === 1 || phoneSheet === 3) ? "sheet" : "dock";
  const floatingPanel = panelForm !== "dock";
  const panelVisible =
    inResearch && (!!detail || (!!railTab && (railTab !== "citations" || !!writingDocument)));
  const dismissPanel = () => {
    if (detail) closeDetail();
    else if (phone && isLayerSegment(railTab)) closeLayer();
    else setRailTab(null, true);
  };
  usePanelMotion({
    ref: panelViewport,
    axis: panelForm === "inspector" ? "x" : "y",
    open: panelVisible,
    enabled: floatingPanel && !focusPanel,
    rest: panelForm === "sheet" && phone && phoneSheet === 3 ? 0.45 : 0,
    onClose: dismissPanel,
  });
  const dismissRef = useRef(dismissPanel);
  dismissRef.current = dismissPanel;
  useEffect(() => {
    if (!floatingPanel || !panelVisible) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.repeat || event.isComposing) return;
      // 입력칸의 Esc(적던 줄 닫기)는 그 칸이 먼저 씁니다.
      if (event.target instanceof HTMLElement && event.target.matches("input, textarea, [contenteditable='true']")) return;
      const popup = Array.from(document.querySelectorAll(
        '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [aria-haspopup][aria-expanded="true"]',
      )).some((element) => element.getClientRects().length && getComputedStyle(element).visibility !== "hidden");
      if (popup) return;
      event.preventDefault();
      dismissRef.current();
    };
    // 아이콘의 툴팁이 Esc를 먼저 가져가지 않게 앞 단계에서 받습니다.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [floatingPanel, panelVisible]);
  // 시안을 바꾸면 앞 시안에서 열어 둔 창이 본문을 덮지 않게 닫습니다. 시트는 다른 화면으로 가도 닫습니다.
  const shownDesign = useRef(design);
  useEffect(() => {
    if (shownDesign.current === design) return;
    shownDesign.current = design;
    setDeskDrawer(false);
    if (floatingPanel) setRailTab(null);
  }, [design, floatingPanel]);
  const sheetPath = useRef(location.pathname);
  useEffect(() => {
    // 처음 들어온 화면은 주소의 ?panel=이 연 창일 수 있어 그대로 둡니다.
    if (sheetPath.current === location.pathname) return;
    sheetPath.current = location.pathname;
    // 예전 연구 도우미 주소나 명령으로 옮겨 온 화면은 도착한 주소의 ?panel=이 연 창이라 닫지 않습니다.
    if (new URLSearchParams(location.search).has("panel")) return;
    if (panelForm === "sheet" && !phone) setRailTab(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);
  useEffect(() => {
    if (design !== "desk") return;
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key !== "\\") return;
      event.preventDefault();
      deskSidebar.toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [design]);
  if (researchId && (!research || research.deletedAt))
    return (
      <div className="not-found">
        <Icon name="lock" size={32} />
        <h1>{t("이 연구를 열 수 없어요")}</h1>
        <p>{t("휴지통에 있거나 접근 권한이 없는 연구예요.")}</p>
        <Button asChild>
          <Link to="/r">{t("내 연구로 돌아가기")}</Link>
        </Button>
      </div>
    );
  const canComposeReview = canEditResearch(research, user.id, data);
  railRef.current = { railTab, inResearch };
  const detailOpen = inResearch && !!detail;
  const tasksOpen = inResearch && railTab === "tasks";
  const logOpen = inResearch && railTab === "log";
  const assistantOpen = inResearch && railTab === "assistant";
  const materialsOpen = inResearch && railTab === "materials";
  const translateOpen = inResearch && railTab === "translate";
  const railOpen =
    tasksOpen || logOpen || assistantOpen || materialsOpen || translateOpen || (inResearch && railTab === "citations" && !!writingDocument);
  // 휴대폰에서 세그먼트(연구 도우미·결정·질문·자료) 중 하나가 열려 있으면 층입니다.
  const layerSegment = phoneLayerOpen ? railTab : null;
  const panelShown = detailOpen || railOpen;
  // 닫히는 동안 마지막 탭을 그리되, 창 전체는 즉시 조작할 수 없게 합니다.
  const visibleRailTab = inResearch
    ? panelShown
      ? railTab
      : railSelection.closing
    : null;
  const mainSurface = shellSurfaceForPath(location.pathname);
  const pressTab = (tab: SidePanelTab) => {
    const press = railTabPress(railTab, tab, detailOpen);
    if (press.closeDetail) {
      pendingRail.current = { tab: press.next, at: Date.now(), from: document.activeElement };
      closeDetail();
      return;
    }
    setRailTab(press.next, true);
  };
  const togglePanel = () => {
    // 상세가 덮고 있으면 상세만 닫고 창은 그대로 보여 줍니다(QA-61).
    if (detailOpen) {
      closeDetail();
      if (!railOpen) setRailTab(lastPanelTab(), true);
      return;
    }
    setRailTab(railOpen ? null : lastPanelTab(), true);
  };
  const toggleLayer = () => {
    if (detailOpen) closeDetail();
    else if (layerSegment) closeLayer();
    else openLayer();
  };
  const account = <AccountMenu incomingOnly={incomingOnly} researchId={inResearch ? researchId : undefined} phone={phone} onFeedback={() => setFeedbackOpen(true)} />;
  const chrome: ChromeProps = {
    design,
    data,
    userId: user.id,
    userName: user.name,
    researchId: inResearch ? researchId : undefined,
    researchName: research?.name,
    incomingOnly,
    hasReviewUpdates: updates.length > 0,
    totalUnread,
    phone,
    preview: mode === "preview",
    // 시안은 달력을 첫 줄 메뉴로 꺼내므로 화면 이름도 '달력'으로 부릅니다.
    current: /\/flow\/?$/.test(location.pathname) && location.search.includes("tab=calendar") ? t("달력") : current,
    account,
    openTab: panelShown && !detailOpen ? railTab : null,
    contextualItems: railContext,
    onTab: (tab) => {
      if (phone && isLayerSegment(tab)) {
        rememberLayerSegment(tab);
        openLayer();
        setRailTab(tab);
      } else pressTab(tab);
    },
    onSearch: () => setSearch(true),
    onNotifications: () => setNotifications(true),
  };
  const sheetOpen = panelForm === "sheet" && panelShown;
  return (
    <ActivePdfProvider value={pdfContext}>
    <div
      style={{
        "--margin-panel-user-width": panelWidth ? `${panelWidth}px` : undefined,
        "--ia-wide-panel-width": wideMode ? `${effectiveWideWidth}px` : undefined,
        "--ia-wide-spare": wideMode ? `${maxWideWidth(width) - effectiveWideWidth}px` : undefined,
      } as CSSProperties}
      data-panel-mode={panelMode}
      data-panel-base={baseMode}
      data-panel-overlay={wideMode && overlapsMain ? "" : undefined}
      data-panel-side={design === "base" ? panelSide : "right"}
      data-panel-form={design === "base" && panelForm === "dock" ? undefined : panelForm}
      className={`app-shell floating-workspace ia-shell ${inResearch ? "" : "ia-shell-outside"} ${widePanel ? "ia-panel-wide" : ""} ${panelShown ? "margin-panel-open" : ""}`}
    >
      <a className="skip-link" href="#main-content">
        {t("본문으로 이동")}
      </a>
      {design === "base" ? (
      <TopBar
        data={data}
        userId={user.id}
        researchId={inResearch ? researchId : undefined}
        researchName={research?.name}
        incomingOnly={incomingOnly}
        canComposeReview={canComposeReview}
        hasReviewUpdates={updates.length > 0}
        totalUnread={totalUnread}
        onSearch={() => setSearch(true)}
        onNotifications={() => setNotifications(true)}
        account={account}
        assistantOpen={!!layerSegment || detailOpen}
        // 시안 휴대폰 머리: 홈을 포함한 연구 안 모든 화면에서 상단 옆 창 단추로 옆 창 층을 여닫습니다.
        // 항목 상세가 옆 창 자리를 덮고 있으면 단추는 '닫기'이고, 누르면 상세만 닫아요(데스크톱 옆 창 단추와 같은 규칙).
        // 층에서 연 상세였으면 닫힌 뒤 층으로 돌아갑니다(위 층 자리 효과).
        onAssistant={
          inResearch && !incomingOnly && phone
            ? toggleLayer
            : undefined
        }
      />
      ) : (
        <VariantBar {...chrome} inert={sheetOpen} toolsOpen={!!layerSegment || detailOpen} onTools={toggleLayer} />
      )}
      <div className="ia-body workspace-body">
        {design === "desk" && (
          <DeskSidebar
            {...chrome}
            width={deskSidebar.width}
            hidden={phone ? !deskDrawer : deskSidebar.hidden}
            onWidth={deskSidebar.setWidth}
            onClose={() => setDeskDrawer(false)}
          />
        )}
        <div
          className="main-shell"
          data-surface={mainSurface}
          ref={mainShell}
          inert={focusPanel || (sheetOpen && !phone)}
          style={focusPanel ? { width: focusMainWidth.current } : undefined}
        >
          {design === "desk" && (
            <DeskBar
              {...chrome}
              sidebarHidden={phone ? !deskDrawer : deskSidebar.hidden}
              onSidebar={() => (phone ? setDeskDrawer((open) => !open) : deskSidebar.toggle())}
              panelOpen={panelShown}
              onTogglePanel={phone ? toggleLayer : togglePanel}
            />
          )}
          <ShellBanners
            preview={mode === "preview"}
            archived={!!research?.archivedAt}
            researchId={researchId}
          />
          <main id="main-content" className="workspace-content">
            <Suspense fallback={<LoadingState />}>
              <CitationEditorContext.Provider value={setCitationEditor}>
                {children ?? <Outlet />}
              </CitationEditorContext.Provider>
            </Suspense>
          </main>
        </div>
        {panelForm === "sheet" && (
          <div className="vx-scrim" data-shown={panelShown || undefined} aria-hidden="true" onClick={dismissPanel} />
        )}
        <div
          className={`ia-panel-frame ${panelShown ? "is-open" : "is-closed"} ${panelResizing ? "is-resizing" : ""}`}
          data-layer={layerSegment ? "" : undefined}
          aria-hidden={!panelShown}
          inert={!panelShown ? true : undefined}
        >
          {panelShown && !focusPanel && !floatingPanel && (
            <PanelResizer
              panelId="margin-panel"
              side={panelSide}
              width={wideMode ? effectiveWideWidth : panelWidth}
              minWidth={wideMode ? WIDE_MIN_WIDTH : undefined}
              maxWidth={wideMode ? wideLimit : undefined}
              onChange={wideMode
                ? (next) => setWideWidth(next === null ? null : clampWideWidth(next, wideLimit))
                : setPanelWidth}
              onDraggingChange={setPanelResizing}
              currentWidth={() =>
                document.querySelector<HTMLElement>(".margin-panel")
                  ?.offsetWidth ?? 304
              }
            />
          )}
          <div className="ia-panel-viewport" ref={panelViewport}>
            <aside
              id="margin-panel"
              className="margin-panel"
              aria-label={detailOpen ? t("항목 상세") : t("옆 창")}
              tabIndex={-1}
            >
              {panelForm === "sheet" && <span className="vx-grabber" aria-hidden="true" />}
              {design === "desk" && !phone && !detailOpen && (
                <DeskInspectorTabs openTab={railTab} contextualItems={railContext} onTab={(tab) => setRailTab(tab, true)} />
              )}
              <PanelLayerContext.Provider value={!!layerSegment}>
              <PanelModeContext.Provider value={phone || detailOpen || floatingPanel ? null : {
                mode: panelMode,
                toggleFocus,
                toggleWide: () => setPanelMode(wideMode ? "default" : "wide"),
              }}>
                {layerSegment && !detailOpen && (
                  <MobileLayerHead
                    segment={layerSegment}
                    contextualItems={railContext}
                    onSegment={(segment) => setRailTab(segment)}
                    assistantView={assistantView}
                    pending={
                      pendingSuggestions(data.aiCandidates, researchId ?? "")
                        .length
                    }
                    onAssistantView={(view) =>
                      setAssistantRequest({
                        view: view === "chat" ? undefined : view,
                        at: Date.now(),
                      })
                    }
                    // 휴대폰은 아래 탭이 없어(D21 M1) 층 머리에서 닫습니다.
                    onClose={closeLayer}
                  />
                )}
                {/* 각 탭이 자기 스크롤과 입력 상태를 유지합니다(02 §4.2). */}
                {research && citationDocuments.map((doc) => (
                  <div
                    key={doc.id + "-citations"}
                    className="ia-panel-tab"
                    hidden={detailOpen || visibleRailTab !== "citations" || doc.id !== writingId}
                  >
                    <CitationPanel
                      document={doc}
                      citationStyle={research.citationStyle}
                      editor={citationEditor?.documentId === doc.id && doc.id === writingId ? citationEditor.editor : null}
                      active={railTab === "citations" && doc.id === writingId && !detailOpen}
                      onClose={() => phone ? closeLayer() : setRailTab(null, true)}
                      onRevealEditor={() => {
                        if (phone) closeLayer();
                        else if (overlapsMain) setRailTab(null);
                        else if (focusPanel) setPanelMode(focusReturnMode.current);
                      }}
                      onResults={() => {
                        if (phone || panelWidth !== null) return;
                        setRailSelection((previous) =>
                          previous.active === "citations" && previous.mode === "default"
                            ? { ...previous, mode: "wide" }
                            : previous,
                        );
                      }}
                    />
                  </div>
                ))}
                {researchId && hasVisited("translate") && (
                  <div
                    key={researchId + "-translate"}
                    className="ia-panel-tab"
                    hidden={detailOpen || visibleRailTab !== "translate"}
                  >
                    <PaperTranslateSidePanel
                      onClose={() => setRailTab(null, true)}
                    />
                  </div>
                )}
                {researchId && hasVisited("assistant") && (
                  <div
                    key={researchId + "-assistant"}
                    className="ia-panel-tab"
                    hidden={detailOpen || visibleRailTab !== "assistant"}
                  >
                    <AssistantSidePanel
                      researchId={researchId}
                      request={assistantRequest}
                      active={assistantOpen && !detailOpen}
                      onClose={() => setRailTab(null, true)}
                      onViewChange={setAssistantView}
                    />
                  </div>
                )}
                {researchId && hasVisited("tasks") && (
                  <div
                    key={researchId + "-tasks"}
                    className="ia-panel-tab"
                    hidden={detailOpen || visibleRailTab !== "tasks"}
                  >
                    <TasksPanel
                      researchId={researchId}
                      onClose={() => setRailTab(null, true)}
                    />
                  </div>
                )}
                {researchId && hasVisited("log") && (
                  <div
                    key={researchId + "-log"}
                    className="ia-panel-tab"
                    hidden={detailOpen || visibleRailTab !== "log"}
                  >
                    <LogPanel
                      researchId={researchId}
                      onClose={() => setRailTab(null, true)}
                    />
                  </div>
                )}
                {researchId && hasVisited("materials") && (
                  <div
                    key={researchId + "-materials"}
                    className="ia-panel-tab"
                    hidden={detailOpen || visibleRailTab !== "materials"}
                  >
                    <MaterialsPanel
                      researchId={researchId}
                      request={materialsRequest}
                      onClose={() => setRailTab(null, true)}
                      onAsk={(context) => {
                        // 근거 칩을 놓고 연구 도우미 창으로 바꿉니다(06 §5).
                        setRailTab("assistant", true);
                        setAssistantRequest({ context, at: Date.now() });
                      }}
                    />
                  </div>
                )}
              </PanelModeContext.Provider>
              </PanelLayerContext.Provider>
              {detailOpen && detail && researchId && (
                <ItemDetail researchId={researchId} detail={detail} />
              )}
            </aside>
          </div>
        </div>
        {inResearch && design === "base" && (
          <SideRail
            researchId={researchId}
            openTab={railTab}
            contextualItems={railContext}
            onFeedback={() => setFeedbackOpen(true)}
            panelWidth={wideMode ? storedWideWidth : panelWidth}
            onResetPanelWidth={() => wideMode ? setWideWidth(null) : setPanelWidth(null)}
            panelOpen={railOpen}
            onTogglePanel={togglePanel}
            onTab={pressTab}
          />
        )}
      </div>
      {design !== "base" && inResearch && <VariantFoot {...chrome} />}
      {feedbackOpen && <ProductFeedbackDialog onClose={() => setFeedbackOpen(false)} />}
      {/* 휴대폰은 아래 탭 없이(M1, D21) 녹음 막대만 아래에 둡니다. */}
      <BottomDock>
        <MiniRecorder placement="bottom" />
      </BottomDock>
      {/* 어느 화면에서든 `?new=result`로 수정 결과 작성 창을 그 자리에서 엽니다(01 §3.3, 06 §6.6). */}
      {inResearch && researchId && <ResultCreateHost researchId={researchId} />}
      {/* `?new=review&result=`로 검토 요청 만들기 창을 그 자리에서 엽니다(01 §3.3). */}
      {inResearch && researchId && (
        <ReviewCreateHost
          researchId={researchId}
          canCompose={canComposeReview}
        />
      )}
      {/* `?new=feedback`으로 피드백 직접 추가 창을 그 자리에서 엽니다(01 §3.3). */}
      {inResearch && researchId && (
        <FeedbackCreateHost researchId={researchId} />
      )}
      {/* `?new=poll`로 미팅 시간 조율 창을 그 자리에서 엽니다(01 §3.3). */}
      {inResearch && researchId && <PollCreateHost researchId={researchId} />}
      <Sheet open={notifications} onOpenChange={setNotifications}>
        <SheetContent className="notifications-sheet">
          <SheetHeader>
            <SheetTitle>{t("알림")}</SheetTitle>
            <SheetDescription>
              {data.researches.length === 0
                ? t("검토 요청과 댓글, 미팅 시간 조율 알림을 확인하세요.")
                : t(
                    "교수 응답과 댓글, 담당 할 일, 미팅 일정, 공동연구 알림을 확인하세요.",
                  )}
            </SheetDescription>
          </SheetHeader>
          <DialogBody className="notification-content">
            <div className="button-row">
              <Segments
                value={notificationFilter}
                onChange={setNotificationFilter}
                label={t("알림 필터")}
                options={[
                  {
                    value: "unread",
                    label: t("읽지 않음"),
                    count: totalUnread,
                  },
                  { value: "all", label: t("전체") },
                ]}
              />
              <Button
                variant="ghost"
                onClick={() =>
                  void markEvent().catch((e) => toast.error(friendlyError(e)))
                }
              >
                {t("검토 알림 빼고 모두 읽음")}
              </Button>
            </div>
            <AnimatedList>
              {events
                .filter((e) => notificationFilter === "all" || !e.readAt)
                .map((e) => (
                  <Link
                    key={e.id}
                    to={e.href}
                    className="notification-item"
                    onClick={() => {
                      setNotifications(false);
                      void markEvent(e.id).catch((e) =>
                        toast.error(friendlyError(e)),
                      );
                    }}
                  >
                    <span className="notification-event blue">
                      <Icon
                        name={
                          e.kind === "schedule"
                            ? "calendar"
                            : e.kind === "invite"
                              ? "users"
                              : "file"
                        }
                        size={18}
                      />
                    </span>
                    <div>
                      <strong>
                        {e.actorName} · {activityTitles[e.title] ?? e.title}
                      </strong>
                      <p>{e.message}</p>
                      <small>
                        {formatDateTime(e.createdAt)}
                        {e.readAt ? ` · ${t("읽음")}` : ""}
                      </small>
                    </div>
                  </Link>
                ))}
            </AnimatedList>
            {visibleReviewEvents.length ? (
              visibleReviewEvents.map((event) => (
                <Link
                  key={event.id}
                  to={notificationHref(event)}
                  onClick={() => setNotifications(false)}
                  className="notification-item"
                >
                  <span className={`notification-event ${event.tone}`}>
                    <Icon
                      name={
                        event.kind === "round"
                          ? "send"
                          : event.tone === "green"
                            ? "check"
                            : "message"
                      }
                      size={18}
                    />
                  </span>
                  <div>
                    <strong>{event.title}</strong>
                    <p>{event.message}</p>
                    {event.excerpt && <blockquote>{event.excerpt}</blockquote>}
                    <small>
                      {t("{round}차 검토", { round: event.roundNumber })} ·{" "}
                      {formatDateTime(event.createdAt)}
                      {event.readAt ? ` · ${t("읽음")}` : ""}
                    </small>
                  </div>
                </Link>
              ))
            ) : !(notificationFilter === "all"
                ? events.length
                : newEvents.length) ? (
              <EmptyState icon="bell" title={t("확인할 새 알림이 없어요.")} />
            ) : null}
          </DialogBody>
        </SheetContent>
      </Sheet>
      <CommandPalette
        open={search}
        onOpenChange={setSearch}
        researchId={research ? researchId : undefined}
      />
      <ShortcutHelp open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <SettingsDialog researchId={research ? researchId : undefined} />
    </div>
    </ActivePdfProvider>
  );
}

/** 브라우저가 알려 주는 연결 상태(`navigator.onLine`) */
function useOnline(): boolean {
  return useSyncExternalStore(
    (notify) => {
      window.addEventListener("online", notify);
      window.addEventListener("offline", notify);
      return () => {
        window.removeEventListener("online", notify);
        window.removeEventListener("offline", notify);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

/** 상단 줄 아래 띠: 새로 불러오기 실패, 연결 끊김, 보관한 연구, 미리보기 모드(02 §7). */
function ShellBanners({
  preview,
  archived,
  researchId,
}: {
  preview: boolean;
  archived: boolean;
  researchId?: string;
}) {
  const online = useOnline();
  const { refreshError, refresh } = useWorkspace();
  useAnnounceShell();
  // 한 번에 띠 하나만(02 §7): 새로 불러오기 실패 → 연결 끊김 → 보관한 연구 → 미리보기
  if (refreshError)
    return (
      <div className="preview-banner refresh-banner" role="alert">
        <Icon name="warning" size={15} />
        <span>
          {t(
            "최신 기록을 불러오지 못했어요. 지금 화면과 작성 중인 내용은 그대로 있어요.",
          )}
        </span>
        <Button variant="outline" size="sm" onClick={() => void refresh()}>
          {t("다시 불러오기")}
        </Button>
      </div>
    );
  if (!online)
    return (
      <div className="preview-banner offline-banner" role="status">
        <Icon name="warning" size={15} />
        <span>{offlineBannerText(preview)}</span>
      </div>
    );
  return (
    <>
      {preview && !archived && (
        <div className="preview-banner">
          <Icon name="info" size={15} />
          <span>{t("미리보기 · 이 브라우저에만 저장돼요.")}</span>
          <Link to="/login">
            {t("로그인 화면으로")}
            <Icon name="arrow-up-right" size={14} />
          </Link>
        </div>
      )}
      {archived && (
        <div className="archived-banner" role="status">
          <Icon name="folder" size={17} />
          <span>
            {t("보관한 연구예요. 기록과 공유 중인 검토 요청은 그대로예요.")}
          </span>
          <Link
            to={{ search: "?settings=danger" }}
            state={{ settingsOpened: true }}
          >
            {t("연구 복원하기")}
          </Link>
        </div>
      )}
    </>
  );
}
