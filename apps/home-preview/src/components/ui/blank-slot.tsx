import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/components/icons";
import { Press } from "./press";
import "./blank-slot.css";

/**
 * 비어 있는 칸: 그림과 짧은 말 하나.
 * `to`나 `onClick`이 있으면 그 자리에서 채울 수 있다는 뜻으로 점선 칸이 되고, 없으면 상태만 알립니다.
 */
export function BlankSlot({
  icon,
  to,
  onClick,
  children,
}: {
  icon: string;
  to?: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  const body = (
    <>
      <Icon
        name={icon}
        size={20}
        variant={icon === "sparkles" ? "fill" : "line"}
      />
      <span>{children}</span>
    </>
  );
  if (to)
    return (
      <Link className="blank-slot" data-action="" to={to}>
        {body}
      </Link>
    );
  if (onClick)
    return (
      <Press className="blank-slot" data-action="" onClick={onClick}>
        {body}
      </Press>
    );
  return <p className="blank-slot">{body}</p>;
}
