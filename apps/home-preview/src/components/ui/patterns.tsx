import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";
import { ProgressIndicator } from "@montage-ui/core";
import { cn } from "@/lib/utils";
import { Icon } from "../icons";
import "./ds.css";

/**
 * 화면에서 자주 반복되던 조각을 부품으로 묶었습니다(2026-12-02).
 * 카드 안에 카드를 겹치지 않고, 제목 크기·여백·선으로 구역을 나눕니다.
 */

/** 구역: 제목 + 개수 + 오른쪽 글자 행동. 아래 내용은 children. */
export function Section({
  title,
  count,
  action,
  children,
  className,
  as: Comp = "section",
  headingLevel = 2,
}: {
  title: ReactNode;
  count?: number;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  as?: ElementType;
  headingLevel?: 2 | 3;
}) {
  const Heading = `h${headingLevel}` as "h2" | "h3";
  return (
    <Comp className={cn("ds-section", className)}>
      <header className="ds-section-head">
        <Heading className="ds-section-title">{title}</Heading>
        {count !== undefined ? (
          <span className="ds-section-count">{count}</span>
        ) : null}
        {action ? <span className="ds-section-action">{action}</span> : null}
      </header>
      {children}
    </Comp>
  );
}

/** 글자만 있는 작은 행동(‘모두 보기 ›’). 링크면 as={Link}. */
export function TextAction<T extends ElementType = "button">({
  as,
  children,
  chevron = true,
  className,
  ...rest
}: {
  as?: T;
  chevron?: boolean;
  children: ReactNode;
  className?: string;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "children" | "className">) {
  const Comp = (as ?? "button") as ElementType;
  return (
    <Comp
      {...(Comp === "button" ? { type: "button" } : {})}
      className={cn("ds-text-action", className)}
      {...rest}
    >
      {children}
      {chevron ? <Icon name="chevron-right" aria-hidden="true" /> : null}
    </Comp>
  );
}

/** 목록 줄. lead(체크박스·아이콘) · title/meta · trail(기한·상태·›) */
export function ListRow({
  lead,
  title,
  meta,
  trail,
  done = false,
  onClick,
  as: Comp,
  className,
  ...rest
}: {
  lead?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  trail?: ReactNode;
  done?: boolean;
  onClick?: () => void;
  as?: ElementType;
  className?: string;
  [key: string]: unknown;
}) {
  const Tag = (Comp ?? (onClick ? "button" : "div")) as ElementType;
  const interactive = Boolean(onClick || Comp);
  return (
    <Tag
      className={cn("ds-row", className)}
      data-interactive={interactive || undefined}
      data-done={done || undefined}
      data-lead={lead ? true : undefined}
      onClick={onClick}
      {...(Tag === "button"
        ? {
            type: "button",
            style: {
              width: "100%",
              border: 0,
              background: "none",
              font: "inherit",
              textAlign: "left",
            },
          }
        : {})}
      {...rest}
    >
      {lead ? <span className="ds-row-lead">{lead}</span> : null}
      <span className="ds-row-body">
        <span className="ds-row-title">{title}</span>
        {meta ? <span className="ds-row-meta">{meta}</span> : null}
      </span>
      {trail !== undefined && trail !== null ? (
        <span className="ds-row-trail">{trail}</span>
      ) : null}
    </Tag>
  );
}

export type StepState = "done" | "current" | "upcoming";

/** 단계 표시(연구 흐름 5단계, 미팅 준비→미팅→기록→정리). 현재 단계는 aria-current="step". */
export function Stepper({
  steps,
  label,
  onSelect,
  className,
}: {
  steps: { key: string; label: ReactNode; state: StepState; note?: ReactNode }[];
  label: string;
  onSelect?: (key: string) => void;
  className?: string;
}) {
  return (
    <ol
      className={cn("ds-stepper", className)}
      aria-label={label}
      data-interactive={onSelect ? true : undefined}
      style={{ "--_n": steps.length } as CSSProperties}
    >
      {steps.map((step, index) => {
        const body = (
          <>
            <span className="ds-step-bar" />
            <span className="ds-step-label">
              <b>{index + 1}</b>
              {step.label}
              {step.note ? (
                <span style={{ color: "var(--brand)", fontWeight: 600 }}>
                  {step.note}
                </span>
              ) : null}
            </span>
          </>
        );
        return (
          <li key={step.key} style={{ display: "contents" }}>
            {onSelect ? (
              <button
                type="button"
                className="ds-step"
                data-state={step.state}
                aria-current={step.state === "current" ? "step" : undefined}
                onClick={() => onSelect(step.key)}
              >
                {body}
              </button>
            ) : (
              <span
                className="ds-step"
                data-state={step.state}
                aria-current={step.state === "current" ? "step" : undefined}
              >
                {body}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** 날짜 칸: 11월 / 28 / 토 */
export function DateTile({ date, locale = "ko-KR" }: { date: Date; locale?: string }) {
  const month = new Intl.DateTimeFormat(locale, { month: "short" }).format(date);
  const week = new Intl.DateTimeFormat(locale, { weekday: "short" }).format(date);
  return (
    <time className="ds-date" dateTime={date.toISOString().slice(0, 10)}>
      <span className="ds-date-month">{month}</span>
      <span className="ds-date-day">{date.getDate()}</span>
      <span className="ds-date-week">{week}</span>
    </time>
  );
}

/** 진행 수: ‘2 / 3 준비’ + 짧은 막대 */
export function Meter({
  value,
  max,
  label,
}: {
  value: number;
  max: number;
  label?: ReactNode;
}) {
  const maximum = Number.isFinite(max) && max > 0 ? max : 1;
  const current =
    Number.isFinite(value) && Number.isFinite(max) && max > 0
      ? Math.max(0, Math.min(maximum, value))
      : 0;
  const percent = (current / maximum) * 100;
  const inlineElement = { as: "span" };
  return (
    <span className="ds-meter" data-complete={percent === 100 || undefined}>
      <ProgressIndicator
        {...inlineElement}
        className="ds-meter-track"
        percent={percent}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={maximum}
        aria-valuenow={current}
        aria-valuetext={undefined}
        aria-label={typeof label === "string" ? label : `${value} / ${max}`}
        sx={{
          width: "var(--spacing-48)",
          height: "var(--spacing-4)",
          borderRadius: "var(--radius-full)",
          "&::after": {
            ...(percent === 100 && {
              backgroundColor: "var(--semantic-foreground-positive-primary)",
            }),
            "@media (prefers-reduced-motion: reduce)": { transition: "none" },
          },
        }}
      />
      <span>
        {value} / {max}
        {label ? <> {label}</> : null}
      </span>
    </span>
  );
}

/** 단축키 표시 */
export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="ds-kbd">{children}</kbd>;
}

/** 사람 표시. 사진이 없으면 이름 첫 글자 */
export function Avatar({
  name,
  size = 32,
  tone = "brand",
}: {
  name: string;
  size?: 24 | 32 | 40;
  tone?: "brand" | "neutral";
}) {
  return (
    <span
      className="ds-avatar"
      data-tone={tone}
      role="img"
      aria-label={name}
      style={{ "--_s": `${size}px` } as CSSProperties}
    >
      {name.trim().slice(0, 1)}
    </span>
  );
}
