import { t } from "@/lib/i18n";
import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  type ReactNode,
  type ReactElement,
  type SyntheticEvent,
} from "react";
import {
  FallbackView,
  FallbackViewActionArea,
  FallbackViewContent,
  FallbackViewText,
} from "@montage-ui/core";
import { Link } from "react-router-dom";
import { chainHandlers, useInvalidMessage } from "@/lib/form-validation";
import { Icon } from "./icons";
import { Majini } from "@/components/brand/Majini";
import type { MajiniMood } from "@/components/brand/majini-motion";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Callout } from "@/components/ui/callout";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
/**
 * 화면 머리. 순서와 간격은 docs/design/patterns.md §2 · §2-2(배치 규칙)로 고정합니다:
 * 뒤로 → 제목·상태 배지 | 행동 → 설명 → 메타 → 탭 → 도구 줄.
 * 화면에서 머리 요소를 따로 쌓지 말고 이 자리(back·status·meta·tabs·toolbar)를 씁니다.
 * 배치는 reference.css의 "화면 틀" 구역이 맡고, 화면 CSS에서 다시 덮지 않습니다.
 */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  back,
  status,
  meta,
  tabs,
  toolbar,
  variant = "list",
}: {
  title: string;
  description?: ReactNode;
  /** 오른쪽 행동 버튼(높이 40). solid primary는 하나까지. 767px 이하에서는 설명 아래로 내려갑니다. */
  actions?: ReactNode;
  eyebrow?: string;
  /** 상세 화면의 BackLink. */
  back?: ReactNode;
  /** 제목 옆 상태 배지(여러 개면 조각으로 묶어 넘깁니다). */
  status?: ReactNode;
  /**
   * 설명 아래 메타 줄(현재 단계 · 다음 미팅, 날짜 · 개수, 요약 칩 등).
   * 항목 사이 8px로 감기는 한 줄 묶음입니다. 글자는 보조색 label2입니다.
   */
  meta?: ReactNode;
  /** 다른 내용 묶음으로 가는 탭(Montage Tab). */
  tabs?: ReactNode;
  /** 보기 전환·찾기·거르기 줄. 찾기 칸에는 `page-search` 클래스를 붙입니다. */
  toolbar?: ReactNode;
  /**
   * 화면 꼴(결정 C5, 2026-12-05). 목록·최상위 화면(`list`)은 h1 28/22,
   * 한 건을 여는 상세 화면(`detail`)은 h1 heading2 20/700(IA v2 02 §2). 안쪽 제목은 h1보다 작게 둡니다.
   */
  variant?: "list" | "detail";
}) {
  const titleClass = variant === "detail" ? "page-title page-title-detail" : "page-title";
  const header = (
    <header className={tabs ? "page-header has-tabs" : "page-header"}>
      <div className="page-heading">
        {eyebrow && <div className="page-eyebrow">{eyebrow}</div>}
        {status ? (
          <div className="page-title-row">
            <h1 className={titleClass}>{title}</h1>
            {status}
          </div>
        ) : (
          <h1 className={titleClass}>{title}</h1>
        )}
        {description && <p className="page-description">{description}</p>}
        {meta && <div className="page-meta">{meta}</div>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
  if (!back && !tabs && !toolbar) return header;
  return (
    <>
      {back}
      {header}
      {tabs}
      {toolbar && <div className="page-toolbar">{toolbar}</div>}
    </>
  );
}
/** 빈 상태 문장과 가능한 다음 행동을 Montage FallbackView에 표시합니다. */
export function EmptyState({
  icon,
  character,
  title,
  description,
  points,
  action,
}: {
  /** 아이콘 이름(`@/components/icons`) 또는 직접 그린 요소 */
  icon?: ReactNode;
  /**
   * 아이콘 대신 마진이(D-PRD-30). 할 일을 다 마친 칸은 'sleep'(쉼), 처음 비어 있는 칸은 'curious'처럼
   * 사용자가 오래 머무는 큰 빈 화면에만 씁니다. 오류·검색 결과 없음·알림·교수 검토 자리에는 쓰지 않아요.
   */
  character?: MajiniMood;
  title: string;
  description?: string;
  /** 이 화면에서 하는 일 요점. 두세 개만 적습니다. */
  points?: string[];
  action?: ReactNode;
}) {
  return (
    <FallbackView
      className="empty-state"
      padding="compact"
      width="100%"
      platform="mobile"
      sm={{ platform: "desktop" }}
    >
      <FallbackViewContent>
        {character ? (
          <span className="empty-state-character" aria-hidden="true">
            <Majini mood={character} size={72} className="is-grounded" />
          </span>
        ) : icon && (
          <span className="empty-state-icon" aria-hidden="true">
            {typeof icon === "string" ? <Icon name={icon} size={22} /> : icon}
          </span>
        )}
        <FallbackViewText
          title={title}
          description={description}
          sx={{
            "& [data-role='fallback-view-text-description']:empty": {
              display: "none",
            },
          }}
        />
        {!!points?.length && (
          <ul className="empty-state-points">
            {points.map((point) => (
              <li key={point}>
                <Icon name="check" size={14} />
                {point}
              </li>
            ))}
          </ul>
        )}
      </FallbackViewContent>
      {action && <FallbackViewActionArea>{action}</FallbackViewActionArea>}
    </FallbackView>
  );
}
/**
 * 목록·칸 안의 한 줄 빈 상태. 아이콘·제목이 있는 큰 빈 상태는 `EmptyState`를 씁니다.
 * `panel`은 AI·버전 패널처럼 칸 하나를 다 채우는 여백 넓은 모양입니다.
 */
export function InlineEmpty({
  children,
  action,
  variant = "inline",
}: {
  children: ReactNode;
  /** 문장 뒤에 붙는 작은 행동(예: `TextLink`). */
  action?: ReactNode;
  variant?: "inline" | "panel";
}) {
  return (
    <p
      className={
        variant === "panel" ? "quiet-placeholder" : "student-empty-inline"
      }
    >
      {children}
      {action && <> {action}</>}
    </p>
  );
}
/** 구획 제목 옆 개수(시안 A, 파란 숫자). 0이면 그리지 않아요. 아래 빈 안내가 대신 말해요. */
export function SectionCount({ value }: { value: number }) {
  return value > 0 ? <span className="section-count">{value}</span> : null;
}

/**
 * 글자형 링크(열기 →, 추가 +, 목록 보기). 모양은 styles.css의 `.text-link` 하나입니다.
 * `external`이면 새 탭으로 엽니다.
 */
export function TextLink({
  to,
  state,
  external = false,
  className,
  children,
}: {
  to: string;
  state?: unknown;
  external?: boolean;
  /** 자리 잡기(여백·정렬)만 더할 때 씁니다. 색·글자는 바꾸지 않습니다. */
  className?: string;
  children: ReactNode;
}) {
  const classes = className ? `text-link ${className}` : "text-link";
  if (external)
    return (
      <a className={classes} href={to} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  return (
    <Link className={classes} to={to} state={state}>
      {children}
    </Link>
  );
}
/**
 * 상태 표시. 모양은 마진 Badge(components/ui/badge.tsx)가 맡습니다(2026-12-02).
 * 학생 작업 상태는 옅은 채움(soft), 교수 결과는 선(outline) + 아이콘으로 모양을 나눕니다
 * (docs/design/patterns.md §1, 작업 완료와 교수 결과를 합치지 않음).
 */
export function StatusBadge({
  children,
  tone = "neutral",
  variant = "solid",
  icon,
  className,
}: {
  children: ReactNode;
  className?: string;
  tone?: BadgeTone;
  variant?: "solid" | "outlined";
  icon?: ReactNode;
}) {
  return (
    <Badge
      className={`status-badge tone-${tone}${className ? ` ${className}` : ""}`}
      tone={tone}
      variant={variant === "outlined" ? "outline" : "soft"}
      icon={icon}
    >
      {children}
    </Badge>
  );
}
/**
 * 이름·필수 표시·설명·오류를 한 칸에 묶습니다.
 * `error`가 있으면 칸 바로 아래에 보여 주고, 안쪽 입력에 `aria-invalid`와
 * `aria-describedby`를 붙여 Montage 오류(negative) 모양으로 그려요.
 * 포커스 이동은 저장을 막은 화면이 입력의 ref로 맡습니다.
 */
export function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  const generated = useId(),
    childrenArray = Children.toArray(children);
  const child =
    childrenArray.length === 1 && isValidElement(childrenArray[0])
      ? (childrenArray[0] as ReactElement<{
          id?: string;
          "aria-describedby"?: string;
          "aria-invalid"?: boolean;
          value?: unknown;
          onInvalid?: (event: SyntheticEvent) => void;
          onInput?: (event: SyntheticEvent) => void;
        }>)
      : null;
  // 화면이 준 오류가 먼저, 없으면 브라우저 검사(필수 칸 등) 오류를 칸 아래에 보여 줍니다(QA-43).
  const invalid = useInvalidMessage(child?.props.value);
  const shown = error || invalid.message || undefined;
  const id = child?.props.id ?? generated,
    hintId = `${id}-hint`,
    errorId = `${id}-error`;
  return (
    <div className="field">
      <label htmlFor={child ? id : undefined} className="field-label">
        {label}
        {required && <span className="required-indicator">{t("필수")}</span>}
      </label>
      {child
        ? cloneElement(child, {
            id,
            "aria-describedby":
              [
                child.props["aria-describedby"],
                shown ? errorId : undefined,
                hint ? hintId : undefined,
              ]
                .filter(Boolean)
                .join(" ") || undefined,
            ...(shown ? { "aria-invalid": true } : {}),
            onInvalid: chainHandlers(child.props.onInvalid, invalid.onInvalid),
            onInput: chainHandlers(child.props.onInput, invalid.onInput),
          })
        : children}
      {shown && (
        <p id={errorId} className="field-error" role="alert">
          {shown}
        </p>
      )}
      {hint && (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      )}
    </div>
  );
}
/** 아이콘만 있는 버튼. Montage IconButton(normal)을 씁니다. */
export function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <Button variant="ghost" size="icon-sm" aria-label={label} onClick={onClick}>
      {children}
    </Button>
  );
}
export function LoadingState() {
  return (
    <div className="loading-state" role="status" aria-label={t("불러오는 중")}>
      <Skeleton variant="text" width="40%" height={32} />
      <Skeleton variant="rectangle" width="100%" height={160} radius={16} />
      <Skeleton variant="text" width="100%" />
      <Skeleton variant="text" width="100%" />
      <span className="sr-only">{t("불러오는 중")}</span>
    </div>
  );
}
const SKELETON_NAV_ROWS = 7;
const SKELETON_TASK_ROWS = 3;
function SkeletonLines({
  count,
  height = 16,
}: {
  count: number;
  height?: number;
}) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton
          key={index}
          variant="rectangle"
          width="100%"
          height={height}
          radius={8}
        />
      ))}
    </>
  );
}
function SkeletonLabel() {
  return <Skeleton variant="text" width="40%" />;
}
// Mirrors the shell and the research home bento so the first screen after
// signing in keeps its layout while the workspace loads. 회색 막대는 Montage Skeleton.
export function HomeSkeleton() {
  return (
    <div className="app-shell home-skeleton" role="status" aria-busy="true">
      <span className="sr-only">{t("연구 홈을 불러오는 중")}</span>
      <aside className="sidebar" aria-hidden="true">
        <Skeleton variant="rectangle" width={150} height={34} radius={8} />
        <div className="skeleton-nav">
          <SkeletonLines count={SKELETON_NAV_ROWS} height={36} />
        </div>
      </aside>
      <div className="main-shell" aria-hidden="true">
        <div className="topbar">
          <Skeleton variant="text" width={180} />
          <Skeleton variant="circle" width={30} height={30} />
        </div>
        <div className="workspace-content">
          <div className="page-header">
            <div className="page-heading">
              <Skeleton
                variant="rectangle"
                width={210}
                height={30}
                radius={8}
              />
              <SkeletonLabel />
            </div>
          </div>
          <div className="home-bento">
            <section className="surface home-next">
              <SkeletonLabel />
              <Skeleton
                variant="rectangle"
                width="60%"
                height={28}
                radius={8}
              />
              <Skeleton
                variant="rectangle"
                width="100%"
                height={120}
                radius={12}
              />
            </section>
            <section className="surface home-responses">
              <SkeletonLabel />
              <Skeleton
                variant="rectangle"
                width="100%"
                height={120}
                radius={12}
              />
            </section>
            <section className="surface home-work">
              <SkeletonLabel />
              <SkeletonLines count={SKELETON_TASK_ROWS} height={48} />
            </section>
            <section className="surface home-preparation">
              <SkeletonLabel />
              <SkeletonLines count={2} />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
export function DotStatus({ active = false }: { active?: boolean }) {
  return (
    <span
      className={`dot-status ${active ? "is-active" : ""}`}
      aria-hidden="true"
    >
      {Array.from({ length: 25 }, (_, index) => (
        <i
          key={index}
          style={{ "--dot-index": index } as React.CSSProperties}
        />
      ))}
    </span>
  );
}
export function ErrorNotice({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <Callout
      className="error-notice"
      tone="danger"
      role="alert"
      action={retry && (
        <Button variant="link" onClick={retry}>
          {t("다시 불러오기")}
        </Button>
      )}
    >
      {message}
    </Callout>
  );
}

type Reason = string | false | null | undefined;

/**
 * 버튼이 꺼진 이유 한 줄. 이유가 있을 때만 그립니다.
 * 버튼에는 같은 `id`를 `aria-describedby`로 붙입니다(감사 B2).
 * 목록 안처럼 훅을 쓸 수 없는 곳에서 직접 씁니다.
 */
export function DisabledReason({ id, reason }: { id: string; reason: Reason }) {
  if (!reason) return null;
  return (
    <p id={id} className="disabled-reason">
      {reason}
    </p>
  );
}

/**
 * 꺼진 버튼과 이유 한 줄을 잇습니다.
 * `describedBy`는 버튼의 `aria-describedby`에, `node`는 버튼 아래에 둡니다.
 */
export function useDisabledReason(reason: Reason): {
  describedBy: string | undefined;
  node: ReactNode;
} {
  const id = useId();
  return {
    describedBy: reason ? id : undefined,
    node: <DisabledReason id={id} reason={reason} />,
  };
}
