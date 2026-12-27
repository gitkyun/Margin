import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Hint } from "@/components/ui/hint";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import {
  withDetail,
  type DetailHistoryState,
  type DetailRef,
} from "@/lib/item-detail";
import "./outcome-row.css";

const DETAIL_STATE: DetailHistoryState = { layer: "detail", depth: 1 };

/**
 * 정리 탭의 질문·결정 한 줄: 앞 그림(20) · 문장 · 오른쪽 끝 도구.
 * 문장을 누르면 오른쪽 옆 창에서 상세가 열립니다. 도구는 포인터를 올리거나 초점이 들어왔을 때 나오고, 터치 화면에서는 늘 보입니다.
 */
export function OutcomeRow({
  lead,
  detail,
  muted,
  notes,
  children,
  actions,
}: {
  lead: ReactNode;
  detail: DetailRef;
  /** 해결했거나 나중에 바뀐 것 */
  muted?: boolean;
  notes?: ReactNode;
  children: ReactNode;
  actions: { icon: string; label: string; onClick: () => void }[];
}) {
  const location = useLocation();
  return (
    <li className="outcome-row" data-muted={muted || undefined}>
      <span className="outcome-lead">{lead}</span>
      <div className="outcome-copy">
        <Link
          to={{ search: withDetail(location.search, detail) }}
          state={DETAIL_STATE}
        >
          {children}
        </Link>
        {notes}
      </div>
      {actions.length > 0 && (
        <span className="outcome-actions">
          {actions.map((action) => (
            <Hint key={action.label} label={action.label}>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={action.label}
                onClick={action.onClick}
              >
                <Icon name={action.icon} size={18} />
              </Button>
            </Hint>
          ))}
        </span>
      )}
    </li>
  );
}
