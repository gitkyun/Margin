import { useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "./icons";
import { StatusBadge } from "./common";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
} from "./ui/dialog";
import { SettingsGroup, SettingsRow } from "./settings/settings-parts";
import "./subscription-plans.css";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { configured } from "@/lib/supabase";

const plans = [
  {
    id: "free",
    name: "Free",
    icon: "book",
    line: t("논문 지도 기록을 시작할 때"),
    features: [
      t("미팅 기록과 다음 미팅 준비"),
      t("원고 작성과 버전 비교"),
      t("피드백과 할 일, 교수 검토"),
      t("볼 수 있는 연구 기록을 모두 읽는 연구 도우미"),
    ],
    note: t("미팅 기록부터 교수 검토까지 기본 기능을 모두 담았어요."),
  },
  {
    id: "pro",
    name: "Pro",
    icon: "sparkles",
    line: t("AI를 더 많이 쓰고 싶을 때"),
    features: [
      t("Free의 모든 기능"),
      t("더 많은 AI 사용량"),
      t("AI로 긴 문서와 자료 함께 읽기"),
      t("깊은 분석용 AI 모델 선택"),
    ],
    note: t("가격과 제공 범위는 출시할 때 안내할게요."),
  },
  {
    id: "team",
    name: "Team",
    icon: "users",
    line: t("연구실 단위로 관리할 때"),
    features: [
      t("Pro의 모든 기능"),
      t("연구실 단위 사용량 관리"),
      t("구성원과 연구 공간 관리"),
      t("팀 운영 지원"),
    ],
    note: t("공동 기록은 Team이 아니어도 공동연구자를 초대하면 쓸 수 있어요."),
  },
];
type Plan = (typeof plans)[number];

/** 설정 › 사용량의 플랜. 지금 쓰는 플랜과 준비 중인 플랜을 줄로 두고, 누르면 들어 있는 기능을 봅니다. */
export function PlanRows() {
  const [detail, setDetail] = useState<Plan | null>(null);
  return (
    <SettingsGroup
      title={t("플랜")}
      note={t("유료 플랜은 준비 중이에요. 지금은 결제되지 않고, 이용 권한도 바뀌지 않아요.")}
    >
      {plans.map((plan) => (
        <SettingsRow
          key={plan.id}
          icon={plan.icon}
          label={plan.name}
          hint={plan.line}
          onOpen={() => setDetail(plan)}
        >
          {plan.id === "free" ? t("지금 플랜") : t("출시 예정")}
        </SettingsRow>
      ))}
      <PlanDetail plan={detail} onClose={() => setDetail(null)} />
    </SettingsGroup>
  );
}

function PlanDetail({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  return (
    <Dialog open={!!plan} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {plan?.id === "free"
              ? plan.name
              : t("{name} 출시 예정", { name: plan?.name })}
          </DialogTitle>
          <DialogDescription>{plan?.line}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <ul className="subscription-detail-list">
            {plan?.features.map((feature) => (
              <li key={feature}>
                <Icon name="check" size={16} />
                {feature}
              </li>
            ))}
          </ul>
          <p className="subscription-detail-note">{plan?.note}</p>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

/** 공개 요금 안내 화면의 플랜 카드 세 장 */
export function SubscriptionPlans({ signedIn = false }: { signedIn?: boolean }) {
  const [detail, setDetail] = useState<Plan | null>(null);
  return (
    <section
      className="subscription-plans subscription-public"
      aria-label={t("구독 플랜 비교")}
    >
      <div className="subscription-grid">
        {plans.map((plan) => (
          <article
            key={plan.id}
            className={`subscription-card subscription-${plan.id}`}
          >
            <div className="subscription-card-top">
              <span className="subscription-icon">
                <Icon name={plan.icon} size={22} />
              </span>
              <StatusBadge>
                {plan.id === "free" ? t("기본 플랜") : t("출시 예정")}
              </StatusBadge>
            </div>
            <h3>{plan.name}</h3>
            <p className="subscription-line">{plan.line}</p>
            <div className="subscription-price">
              {plan.id === "free" ? (
                <>
                  <strong>₩0</strong>
                  <span>{t("/ 월")}</span>
                </>
              ) : (
                <strong className="subscription-coming">
                  {t("출시 예정")}
                </strong>
              )}
            </div>
            {plan.id === "free" ? (
              <Button asChild fullWidth>
                <Link
                  className="subscription-button subscription-button-primary"
                  to={signedIn ? "/r" : "/signup"}
                >
                  {signedIn
                    ? t("내 연구 열기")
                    : configured
                      ? t("가입하기")
                      : t("가입 과정 미리보기")}
                  <Icon name="arrow-right" variant="thick" size={16} />
                </Link>
              </Button>
            ) : (
              <Button variant="link" onClick={() => setDetail(plan)}>
                {t("플랜 자세히 보기")}
                <Icon name="chevron-right" size={16} />
              </Button>
            )}
            <ul>
              {plan.features.map((feature) => (
                <li key={feature}>
                  <Icon name="check" size={16} />
                  {feature}
                </li>
              ))}
            </ul>
            <p className="subscription-note">{plan.note}</p>
          </article>
        ))}
      </div>
      <p className="subscription-disclosure">
        {t(
          "유료 플랜은 준비 중이에요. 지금은 결제되지 않고, 이용 권한도 바뀌지 않아요.",
        )}
      </p>
      <PlanDetail plan={detail} onClose={() => setDetail(null)} />
    </section>
  );
}
