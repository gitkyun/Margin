import type { ReactNode } from "react";
import { queryDown } from "@/design/responsive";
import { useMediaQuery } from "@/lib/use-media-query";

const PHONE_QUERY = queryDown("sm");

/**
 * 옆 창 머리(제목·동작)와 세부 탭 한 벌.
 * 데스크톱은 머리 줄 아래에 탭이 오고, 휴대폰 층은 한 줄에 탭(왼쪽)과 동작(오른쪽)을 둡니다.
 * 키보드 초점이 보이는 순서를 따르도록 휴대폰에서는 탭을 먼저 그려요(CSS order로 뒤집지 않음).
 */
export function PanelToolbar({ head, tabs }: { head: ReactNode; tabs: ReactNode }) {
  const phone = useMediaQuery(PHONE_QUERY);
  return (
    <div className="panel-toolbar">
      {phone ? tabs : head}
      {phone ? head : tabs}
    </div>
  );
}
