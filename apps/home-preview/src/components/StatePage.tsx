import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { t } from "@/lib/i18n";
import { BrandMark, BrandWordmark } from "@/components/brand/Brand";
import { Icon } from "@/components/icons";
import "./state-page.css";

/**
 * 앱 화면 대신 보이는 안내 한 장: 없는 주소, 열 수 없는 연구, 화면 오류, 불러오기 실패.
 * 어디에 있는지 알 수 있게 늘 로고를 함께 두고, 할 일은 하나나 둘만 보여 줘요.
 */
export function StatePage({
  icon,
  title,
  children,
  actions,
  alert = false,
}: {
  icon: string;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  alert?: boolean;
}) {
  return (
    <div className="state-page" role={alert ? "alert" : undefined}>
      <Link className="state-page-logo" to="/r" aria-label={t("내 연구로 이동")}>
        <BrandMark />
        <BrandWordmark />
      </Link>
      <div className="state-page-body">
        <span className="state-page-mark" aria-hidden>
          <Icon name={icon} variant="fill" size={28} />
        </span>
        <h1>{title}</h1>
        {children}
        {actions && <div className="state-page-actions">{actions}</div>}
      </div>
    </div>
  );
}
