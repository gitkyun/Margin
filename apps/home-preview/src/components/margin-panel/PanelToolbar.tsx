import { createContext, useContext, type ReactNode } from "react";
import { queryDown } from "@/design/responsive";
import { useMediaQuery } from "@/lib/use-media-query";

const PHONE_QUERY = queryDown("sm");

/** 휴대폰 층(위 세그먼트가 창 이름을 맡는 옆 창) 안인지. WorkspaceShell이 알려 줍니다. */
export const PanelLayerContext = createContext(false);

/**
 * 옆 창 머리(제목·동작)와 세부 탭 한 벌.
 * 데스크톱은 머리 줄 아래에 탭이 오고, 휴대폰 층은 한 줄에 탭(왼쪽)과 동작(오른쪽)을 둡니다.
 * 키보드 초점이 보이는 순서를 따르도록 휴대폰 층에서는 탭을 먼저 그려요(CSS order로 뒤집지 않음).
 * 층이 아닌 휴대폰 창(할 일 등)은 이름이 머리에만 있으므로 데스크톱처럼 머리를 먼저 둡니다.
 */
export function PanelToolbar({ head, tabs }: { head: ReactNode; tabs: ReactNode }) {
  const phone = useMediaQuery(PHONE_QUERY);
  const layer = useContext(PanelLayerContext);
  const tabsFirst = phone && layer;
  return (
    <div className="panel-toolbar">
      {tabsFirst ? tabs : head}
      {tabsFirst ? head : tabs}
    </div>
  );
}
