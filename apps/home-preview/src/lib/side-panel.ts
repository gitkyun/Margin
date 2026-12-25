import { t } from "@/lib/i18n";
import type { AIContext } from "@/lib/domain";

/** 사이드 창 열림·마지막 탭 기억(IA v2 02 §4.5). 이 브라우저에만 둡니다. */
export type PermanentSidePanelTab =
  | "assistant"
  | "tasks"
  | "log"
  | "materials";
export type SidePanelTab =
  | PermanentSidePanelTab
  | (typeof CONTEXTUAL_TABS)[number]["tab"];

const OPEN_KEY = "margin-panel-open";
const TAB_KEY = "margin-panel-tab";
/** 기억한 탭이 없을 때 여는 도구 */
const FIRST_TAB: SidePanelTab = "assistant";
const TABS: readonly PermanentSidePanelTab[] = [
  "assistant",
  "tasks",
  "log",
  "materials",
];
interface RailContext {
  pathname: string;
  pdf: boolean;
}

export function writingDocumentId(pathname: string) {
  return /^\/r\/[^/]+\/(?:docs\/w|writing)\/([^/]+)\/?$/.exec(pathname)?.[1];
}

const CONTEXTUAL_TABS = [
  { tab: "citations", when: ({ pathname }: RailContext) => !!writingDocumentId(pathname), icon: "quote", label: () => t("인용"), name: () => t("인용") },
  { tab: "translate", when: ({ pdf }: RailContext) => pdf, icon: "book", label: () => t("번역"), name: () => t("논문 번역") },
] as const;

const ALL_TABS: readonly SidePanelTab[] = [
  ...TABS,
  ...CONTEXTUAL_TABS.map(({ tab }) => tab),
];

export function contextualRailItems(context: RailContext) {
  return CONTEXTUAL_TABS.filter((item) => item.when(context));
}

export type ContextualRailItem = ReturnType<typeof contextualRailItems>[number];

/** S1. 도구가 나타나도 사용자가 연 창은 그대로 둡니다. 도구가 사라질 때만 이전 창으로 돌아갑니다. */
export function contextualRailTab(
  items: ReturnType<typeof contextualRailItems>,
  active: SidePanelTab | null,
  overlay: boolean,
): SidePanelTab | null {
  if (CONTEXTUAL_TABS.some(({ tab }) => tab === active) && !items.some(({ tab }) => tab === active))
    return overlay ? null : lastPanelTab();
  return active;
}

/** 창이 본문을 미는 폭. 그보다 좁으면 열림을 읽지도 쓰지도 않습니다(D15). */
export const PUSH_MIN_WIDTH = 1200;
/** 처음 쓰는 사람에게 열린 채로 보여 주는 폭(D17) */
export const OPEN_BY_DEFAULT_WIDTH = 1440;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 저장소를 못 쓰면 기본값으로 동작합니다(오류를 내지 않음).
  }
}

/**
 * 처음 열 탭. 1200px 미만이면 늘 닫힘. 그 이상이면 기억한 열림, 기억이 없으면 1440px 이상일 때 열림.
 * 탭은 마지막 탭, 없으면 연구 도우미(할 일은 홈과 미팅 준비가 이미 보여 줘요).
 */
export function initialPanelTab(width: number): SidePanelTab | null {
  if (width < PUSH_MIN_WIDTH) return null;
  const open = read(OPEN_KEY);
  const shouldOpen =
    open === "1" ? true : open === "0" ? false : width >= OPEN_BY_DEFAULT_WIDTH;
  if (!shouldOpen) return null;
  const tab = read(TAB_KEY);
  return (TABS as readonly string[]).includes(tab ?? "")
    ? (tab as SidePanelTab)
    : FIRST_TAB;
}

/** 1200px 이상에서만 열림과 마지막 상시 탭을 남깁니다(문맥형 translate 탭은 덮어쓰지 않음). */
export function rememberPanel(width: number, tab: SidePanelTab | null): void {
  if (tab && !CONTEXTUAL_TABS.some((item) => item.tab === tab)) write(TAB_KEY, tab);
  if (width < PUSH_MIN_WIDTH) return;
  write(OPEN_KEY, tab ? "1" : "0");
}

/** 주소로 여는 사이드 창(01 §3.3, 02 §4.5): `?panel=assistant|tasks|log|materials|translate|citations`, 연구 도우미는 `&panelView=suggestions|runs`, 자료는 `&panelView=search&panelQuery=…` */
export interface PanelRequest {
  tab: SidePanelTab;
  view?: "suggestions" | "runs" | "search";
  query?: string;
}

export function panelRequest(search: string): PanelRequest | null {
  const params = new URLSearchParams(search);
  const tab = params.get("panel");
  if (!(ALL_TABS as readonly string[]).includes(tab ?? "")) return null;
  const view = params.get("panelView");
  const query = params.get("panelQuery");
  return {
    tab: tab as SidePanelTab,
    ...(tab === "assistant" && (view === "suggestions" || view === "runs")
      ? { view }
      : {}),
    ...(tab === "materials" && view === "search"
      ? { view, ...(query ? { query } : {}) }
      : {}),
  };
}

/**
 * 창을 연 뒤 주소에서 `panel`·`panelView`·`panelQuery`를 지운 검색어(`?…` 또는 빈 문자열).
 * 열림은 주소가 아니라 창이 들고 있어서, 닫은 뒤 새로 고쳐도 다시 열리지 않습니다.
 */
export function withoutPanelRequest(search: string): string {
  const params = new URLSearchParams(search);
  params.delete("panel");
  params.delete("panelView");
  params.delete("panelQuery");
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** 접었다 다시 펼 때 열 탭: 마지막으로 연 탭, 없으면 연구 도우미 */
export function lastPanelTab(): SidePanelTab {
  const tab = read(TAB_KEY);
  return (TABS as readonly string[]).includes(tab ?? "")
    ? (tab as SidePanelTab)
    : FIRST_TAB;
}

/**
 * 연구 도우미 창을 열 때 함께 넘기는 것: 보여 줄 보기와 놓을 근거 칩(자료 창의 [연구 도우미에게 묻기], 06 §5).
 * `at`이 바뀔 때마다 한 번 적용합니다.
 */
export interface AssistantOpen {
  view?: "suggestions" | "runs";
  context?: AIContext;
  at: number;
}

/** 자료 창을 열 때 함께 넘기는 것: '논문 찾기' 보기 전환과 미리 넣을 검색어. `at`이 바뀔 때마다 한 번 적용합니다. */
export interface MaterialsOpen {
  view?: "search";
  query?: string;
  at: number;
}

/** 휴대폰 층(02 §6, D16)의 세그먼트. 할 일은 휴대폰 홈의 남은 할 일에서 목록으로 들어가므로 빠집니다(D21 M1). */
export const LAYER_SEGMENTS = ["assistant", "log", "materials"] as const;
export type LayerSegment = (typeof LAYER_SEGMENTS)[number] | (typeof CONTEXTUAL_TABS)[number]["tab"];
const LAYER_KEY = "margin-phone-layer";

export function isLayerSegment(tab: string | null): tab is LayerSegment {
  return (
    CONTEXTUAL_TABS.some((item) => item.tab === tab) ||
    (LAYER_SEGMENTS as readonly string[]).includes(tab ?? "")
  );
}

/** 위 막대 [연구 도우미]로 층을 열 때 보일 세그먼트: 마지막에 본 상시 세그먼트, 없으면 연구 도우미 */
export function lastLayerSegment(): LayerSegment {
  const segment = read(LAYER_KEY);
  return (LAYER_SEGMENTS as readonly string[]).includes(segment ?? "")
    ? (segment as LayerSegment)
    : "assistant";
}

export function rememberLayerSegment(segment: LayerSegment): void {
  if (LAYER_SEGMENTS.some((tab) => tab === segment)) write(LAYER_KEY, segment);
}

/**
 * 아이콘 줄 탭을 눌렀을 때(QA-61, 02 §4.3). 항목 상세가 사이드 창 자리를 덮고 있으면
 * 상세를 닫고 그 탭을 보여 줍니다(이미 열린 탭이어도 닫지 않음). 상세가 없으면 열린 탭은 닫고
 * 다른 탭은 엽니다.
 */
export function railTabPress(
  open: SidePanelTab | null,
  pressed: SidePanelTab,
  detailOpen: boolean,
): { closeDetail: boolean; next: SidePanelTab | null } {
  if (detailOpen) return { closeDetail: true, next: pressed };
  return { closeDetail: false, next: open === pressed ? null : pressed };
}
