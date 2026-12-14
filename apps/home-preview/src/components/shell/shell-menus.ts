import { t } from "@/lib/i18n";

/** 위 메뉴가 쓰는 연구 화면 이름과 경로입니다(휴대폰은 아래 탭 없이 홈에서 들어가요, D21 M1). */
export interface ShellMenu {
  key: "home" | "meetings" | "tasks" | "docs";
  /** `/r/:id` 뒤에 붙는 경로. 홈은 빈 문자열. */
  path: string;
  search?: string;
  /** 미리보기 말풍선·단축키 표시에 쓰는 지금 화면 경로 */
  previewPath: string;
  label: string;
  /** 이 메뉴를 켜는 다른 경로(아직 옮기지 않은 화면 포함) */
  alsoActive: readonly string[];
}

export const SHELL_MENUS: readonly ShellMenu[] = [
  {
    key: "home",
    path: "",
    previewPath: "",
    label: t("홈"),
    alsoActive: ["/flow", "/planning"],
  },
  {
    key: "meetings",
    path: "meetings",
    previewPath: "meetings",
    label: t("미팅"),
    alsoActive: ["/results", "/reviews"],
  },
  {
    key: "tasks",
    path: "tasks",
    previewPath: "tasks",
    label: t("할 일"),
    alsoActive: ["/feedback"],
  },
  {
    key: "docs",
    path: "docs",
    search: "?kind=writing",
    previewPath: "writing",
    label: t("원고"),
    alsoActive: ["/writing", "/materials"],
  },
];

function startsWithSegment(rest: string, prefix: string): boolean {
  return rest === prefix || rest.startsWith(`${prefix}/`);
}

/** 지금 주소에서 이 메뉴가 켜져 있는지. 연구 밖 주소면 모두 꺼집니다. */
export function isMenuActive(
  menu: ShellMenu,
  researchId: string,
  pathname: string,
): boolean {
  const base = `/r/${researchId}`;
  if (pathname !== base && !pathname.startsWith(`${base}/`)) return false;
  const rest = pathname.slice(base.length).replace(/\/$/, "");
  if (menu.alsoActive.some((path) => startsWithSegment(rest, path)))
    return true;
  return menu.path ? startsWithSegment(rest, `/${menu.path}`) : rest === "";
}

/**
 * 본문 틀(`.main-shell`)의 표면 방식(시안 A 공통 틀).
 * - `paper`(기본): 원고·편집기·전체 할 일·연구 흐름·연구 목록 등 흰 종이 한 장 위에 놓이는 화면
 * - `canvas`: 홈(카드 여러 장)·미팅(회차 목록 + 종이)처럼 바탕 위에 페이지가 직접 종이를 그리는 화면
 */
export type ShellSurface = "paper" | "canvas";

export function shellSurfaceForPath(pathname: string): ShellSurface {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  if (/^\/r\/[^/]+$/.test(normalized)) return "canvas";
  if (/^\/r\/[^/]+\/meetings(?:\/[^/]+)?$/.test(normalized)) return "canvas";
  return "paper";
}
