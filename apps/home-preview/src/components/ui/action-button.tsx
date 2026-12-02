import { t } from "@/lib/i18n";
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { Icon } from "../icons";
import "./ds.css";

export type ActionStatus = "idle" | "pending" | "done" | "error";
const LABEL_KEYS: ActionStatus[] = ["idle", "pending", "done", "error"];

export type ActionButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onClick" | "children"
> & {
  children: ReactNode;
  /**
   * Promise를 돌려주면 끝날 때까지 실행 중으로 보여요. 실패(throw)하면 오류로 바뀌어요.
   * false를 돌려주면 결과 표시 없이 처음 상태로 돌아가요(예: 다른 방법으로 안내한 경우).
   */
  onAction: () => unknown | Promise<unknown>;
  pendingLabel?: ReactNode;
  doneLabel?: ReactNode;
  errorLabel?: ReactNode;
  /** 물방울 안의 아이콘(기본 오른쪽 화살표). Icon 이름 */
  icon?: string;
  variant?: "primary" | "secondary" | "assistive";
  size?: "sm" | "md" | "lg";
  /** 완료·오류 표시를 거둘 때까지(ms). 0이면 그대로 둬요. */
  resetAfter?: number;
};

/**
 * 한 번 실행하고 결과를 버튼에 보여 주는 버튼.
 * Liquid Glass UI GlassActionButton의 동작(유리 물방울 → 본체로 합쳐짐 → 진행·완료 → 실패 시 분리)을
 * CSS 리퀴드 글라스와 Montage 색으로 옮겼습니다.
 * 초대 링크 복사, 보내기, AI 정리처럼 결과가 바로 나오는 행동에 쓰며, **한 화면에 하나만** 둡니다.
 * 저장 폼의 제출은 일반 Button을 씁니다.
 *
 * - 실행 중에는 다시 누를 수 없고(aria-busy), 상태 문구를 화면 낭독기에 알려요.
 * - 끝나면 resetAfter 뒤에 처음 상태로 돌아가요.
 */
export const ActionButton = forwardRef<HTMLButtonElement, ActionButtonProps>(
  function ActionButton(
    {
      children,
      onAction,
      pendingLabel,
      doneLabel,
      errorLabel,
      icon = "arrow-right",
      variant = "primary",
      size = "md",
      resetAfter = 1800,
      className,
      disabled,
      ...rest
    },
    ref,
  ) {
    const [status, setStatus] = useState<ActionStatus>("idle");
    const timer = useRef<number | undefined>(undefined);
    const mounted = useRef(true);
    useEffect(() => {
      mounted.current = true;
      return () => {
        mounted.current = false;
        window.clearTimeout(timer.current);
      };
    }, []);

    async function run() {
      if (status === "pending") return;
      window.clearTimeout(timer.current);
      setStatus("pending");
      let next: ActionStatus = "done";
      try {
        if ((await onAction()) === false) next = "idle";
      } catch {
        next = "error";
      }
      if (!mounted.current) return;
      setStatus(next);
      if (next === "idle") return;
      if (resetAfter > 0) {
        timer.current = window.setTimeout(() => {
          if (mounted.current) setStatus("idle");
        }, resetAfter);
      }
    }

    const labels: Record<ActionStatus, ReactNode> = {
      idle: children,
      pending: pendingLabel ?? children,
      done: doneLabel ?? t("완료했어요"),
      error: errorLabel ?? t("다시 시도해 주세요"),
    };
    const busy = status === "pending";
    // 대기 글자가 없으면 실행 중에도 처음 글자를 그대로 보여요.
    const shown: ActionStatus =
      status === "pending" && pendingLabel === undefined ? "idle" : status;

    return (
      <button
        ref={ref}
        type="button"
        className={cn("ds-action", className)}
        data-status={status}
        data-variant={variant}
        data-size={size}
        aria-busy={busy || undefined}
        disabled={disabled}
        onClick={() => void run()}
        {...rest}
      >
        <span className="ds-action-body">
          {/* 네 글자를 한 칸에 겹쳐 두고 지금 것만 보여요. 버튼 너비가 가장 긴 글자에 맞춰져 흔들리지 않아요. */}
          <span className="ds-action-label">
            {LABEL_KEYS.map((key) => (
              <span key={key} aria-hidden={key === shown ? undefined : true}>
                {labels[key]}
              </span>
            ))}
          </span>
        </span>
        <span className="ds-action-drop" aria-hidden="true">
          <span key={status} className="ds-action-drop-icon">
            {status === "pending" ? (
              <span className="ds-action-spin" />
            ) : status === "done" ? (
              <Icon name="check" />
            ) : status === "error" ? (
              <Icon name="refresh" />
            ) : (
              <Icon name={icon} />
            )}
          </span>
        </span>
        <span className="sr-only" role="status" aria-live="polite">
          {status === "idle" ? "" : labels[status]}
        </span>
      </button>
    );
  },
);
