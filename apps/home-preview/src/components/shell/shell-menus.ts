import { t, tc } from "@/lib/i18n";

/** 위 메뉴와 휴대폰 아래 탭이 공유하는 연구 화면 이름과 경로입니다. */
export interface ShellMenu {
  key: "home" | "meetings" | "tasks" | "docs";
  /** `/r/:id` 뒤에 붙는 경로. 홈은 빈 문자열. */
  path: string;
  search?: string;
  /** 미리보기 말풍선·단축키 표시에 쓰는 지금 화면 경로 */
  previewPath: string;
  label: string;
  /**
   * 휴대폰 아래 탭에 보이는 이름. 아래 탭은 줄바꿈하지 않으므로(02 §6), 일본어가 칸
   * (360px에서 72px)을 넘으면 사전의 `원문@@tabbar`에 짧은 이름을 둡니다(V14).
   */
  tabLabel: string;
  /** `components/icons.tsx`의 아이콘 이름 */
  icon: string;
  /** 이 메뉴를 켜는 다른 경로(아직 옮기지 않은 화면 포함) */
  alsoActive: readonly string[];
}

export const SHELL_MENUS: readonly ShellMenu[] = [
  {
    key: "home",
    path: "",
    previewPath: "",
    label: t("홈"),
    tabLabel: tc("tabbar", "홈"),
    icon: "home",
    alsoActive: ["/flow", "/planning"],
  },
  {
    key: "meetings",
    path: "meetings",
    previewPath: "meetings",
    label: t("미팅"),
    tabLabel: tc("tabbar", "미팅"),
    icon: "calendar",
    alsoActive: ["/results", "/reviews"],
  },
  {
    key: "tasks",
    path: "tasks",
    previewPath: "tasks",
    label: t("할 일"),
    tabLabel: tc("tabbar", "할 일"),
    icon: "tasks",
    alsoActive: ["/feedback"],
  },
  {
    key: "docs",
    path: "docs",
    search: "?kind=writing",
    previewPath: "writing",
    label: t("원고"),
    tabLabel: tc("tabbar", "원고"),
    icon: "file",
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
