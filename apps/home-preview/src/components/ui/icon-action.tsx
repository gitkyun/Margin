import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/components/icons";
import { Press } from "./press";
import "./icon-action.css";

/** 아이콘 단추 묶음. 두 개에서 네 개까지 한 줄에 같은 폭으로 놓습니다. */
export function IconActions({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className="icon-actions" role={label ? "group" : undefined} aria-label={label}>
      {children}
    </div>
  );
}

/**
 * 그림 위, 짧은 이름 아래의 세로 단추. 글자 단추가 두세 줄로 늘어서는 좁은 자리에 씁니다.
 * `label`은 화면에 보이는 짧은 이름, `name`은 낭독에 쓰는 온전한 이름이고 `label`을 품어야 합니다(보이는 이름으로 부를 수 있게).
 */
export function IconAction({
  icon,
  label,
  name,
  to,
  href,
  onClick,
  disabled,
}: {
  icon: string;
  label: string;
  name?: string;
  /** 앱 안 주소 */
  to?: string;
  /** 바깥 주소(새 탭) */
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const body = (
    <>
      <span className="icon-action-face">
        <Icon name={icon} variant="fill" size={20} />
      </span>
      {label}
    </>
  );
  if (to)
    return (
      <Link className="icon-action" aria-label={name} to={to}>
        {body}
      </Link>
    );
  if (href)
    return (
      <a className="icon-action" aria-label={name} href={href} target="_blank" rel="noopener noreferrer">
        {body}
      </a>
    );
  return (
    <Press className="icon-action" aria-label={name} onClick={onClick} disabled={disabled}>
      {body}
    </Press>
  );
}
