import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons";
import { t } from "@/lib/i18n";
import type { ThemePreference } from "@/lib/theme";
import "./account-menu.css";

/**
 * 계정 메뉴(2026-12-02 재설계, Kokonut ProfileDropdown 대체).
 * 머리(아바타·이름·이메일·요금제) → 짧은 동작 목록 → 화면 테마 → 길게 눌러 로그아웃.
 * 모양은 Montage Menu 규격, 떠 있는 층 유리. 키보드: ↑↓ 이동, ←→ 테마, Esc 닫기.
 * e2e가 쓰는 `.kokonut-profile-trigger`·`.kokonut-profile-panel` 클래스와 menuitem·menuitemradio 역할을 유지해요.
 */
export type AccountMenuEntry = {
  label: string;
  icon: string;
  onSelect?: () => void;
  href?: string;
};

const THEMES: { id: ThemePreference; label: string; icon: string }[] = [
  { id: "light", label: t("라이트"), icon: "sun" },
  { id: "dark", label: t("다크"), icon: "moon" },
  { id: "system", label: t("시스템"), icon: "monitor" },
];

const HOLD_MS = 1000;

export function AccountMenuPanel({
  id,
  name,
  email,
  plan,
  items,
  theme,
  onThemeChange,
  onSignOut,
}: {
  id?: string;
  name: string;
  email: string;
  plan?: string;
  items: AccountMenuEntry[];
  theme: ThemePreference;
  onThemeChange(theme: ThemePreference): void;
  onSignOut(): void;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<CSSProperties | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const initial = name.trim().slice(0, 1) || "?";

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = triggerRef.current?.getBoundingClientRect();
      if (!r) return;
      // 단추에서 화면 가운데 쪽으로 엽니다(위 막대 오른쪽 → 아래로, 사이드바 왼쪽 아래 → 위로).
      const below = r.top < window.innerHeight / 2;
      const fromRight = r.left > window.innerWidth / 2;
      setPos({
        ...(below ? { top: r.bottom + 8 } : { bottom: window.innerHeight - r.top + 8 }),
        ...(fromRight ? { right: Math.max(8, window.innerWidth - r.right) } : { left: Math.max(8, r.left) }),
        transformOrigin: `${fromRight ? "right" : "left"} ${below ? "top" : "bottom"}`,
      });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  // 패널은 자리(pos)를 잰 뒤에야 그려지므로, 첫 항목 초점은 패널이 생긴 다음 한 번만 옮겨요
  // (2026-12-05 통합 검수 QA-02: 키보드로 열면 초점이 단추에 남아 ↓·Esc가 듣지 않았음).
  const focusedOnOpen = useRef(false);
  useEffect(() => {
    if (!open) {
      focusedOnOpen.current = false;
      return;
    }
    if (!pos || focusedOnOpen.current) return;
    const first = panelRef.current?.querySelector<HTMLElement>("[data-menu-item]");
    if (!first) return;
    first.focus({ preventScroll: true });
    focusedOnOpen.current = true;
  }, [open, pos]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function close(refocus = true) {
    setOpen(false);
    if (refocus) triggerRef.current?.focus({ preventScroll: true });
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const all = Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>("[data-menu-item]") ?? [],
    );
    const current = document.activeElement as HTMLElement | null;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "Tab") {
      close(false);
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      if (current?.getAttribute("role") !== "menuitemradio") return;
      event.preventDefault();
      const radios = all.filter((el) => el.getAttribute("role") === "menuitemradio");
      const i = radios.indexOf(current);
      const next = radios[(i + (event.key === "ArrowRight" ? 1 : -1) + radios.length) % radios.length];
      next.focus();
      next.click();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    // 테마 세 칸은 한 줄로 쳐요: 위아래 이동은 선택된 칸에만 멈춰요.
    const rows = all.filter(
      (el) => el.getAttribute("role") !== "menuitemradio" || el.getAttribute("aria-checked") === "true",
    );
    const at = rows.indexOf(
      current?.getAttribute("role") === "menuitemradio"
        ? rows.find((el) => el.getAttribute("role") === "menuitemradio")!
        : (current as HTMLElement),
    );
    const target =
      event.key === "Home"
        ? rows[0]
        : event.key === "End"
          ? rows[rows.length - 1]
          : rows[(at + (event.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length];
    target?.focus();
  }

  return (
    <div id={id} className="account-menu">
      <button
        ref={triggerRef}
        type="button"
        className="kokonut-profile-trigger"
        aria-label={t("계정 메뉴")}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="account-avatar" aria-hidden="true">
          {initial}
        </span>
      </button>
      {open && pos
        ? createPortal(
            <div
              ref={panelRef}
              id={panelId}
              role="menu"
              aria-label={t("계정 메뉴")}
              className="kokonut-profile-panel account-menu-panel"
              style={pos}
              onKeyDown={onKeyDown}
            >
              <div className="account-menu-head">
                <span className="account-avatar" data-size="lg" aria-hidden="true">
                  {initial}
                </span>
                <span className="account-menu-who">
                  <span className="account-menu-name">{name}</span>
                  <span className="account-menu-email">{email}</span>
                </span>
                {plan ? <span className="account-menu-plan">{plan}</span> : null}
              </div>
              <hr className="account-menu-divider" />
              {items.map((item) =>
                item.href ? (
                  <a
                    key={item.label}
                    role="menuitem"
                    data-menu-item
                    tabIndex={-1}
                    className="account-menu-item"
                    href={item.href}
                    onClick={() => close(false)}
                  >
                    <Icon name={item.icon} size={18} />
                    {item.label}
                  </a>
                ) : (
                  <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    data-menu-item
                    tabIndex={-1}
                    className="account-menu-item"
                    onClick={() => {
                      close(false);
                      item.onSelect?.();
                    }}
                  >
                    <Icon name={item.icon} size={18} />
                    {item.label}
                  </button>
                ),
              )}
              <hr className="account-menu-divider" />
              <div className="account-menu-theme">
                <span id={`${panelId}-theme`}>{t("화면 테마")}</span>
                <span
                  className="account-menu-theme-group"
                  role="group"
                  aria-labelledby={`${panelId}-theme`}
                >
                  {THEMES.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitemradio"
                      data-menu-item
                      tabIndex={-1}
                      aria-checked={theme === option.id}
                      aria-label={option.label}
                      title={option.label}
                      className="account-menu-theme-option"
                      onClick={() => onThemeChange(option.id)}
                    >
                      <Icon name={option.icon} size={16} />
                    </button>
                  ))}
                </span>
              </div>
              <hr className="account-menu-divider" />
              <HoldSignOut onComplete={() => {
                setOpen(false);
                onSignOut();
              }} />
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

/** 실수로 나가지 않게 1초 길게 눌러야 로그아웃돼요(마우스·터치·Enter·Space). */
function HoldSignOut({ onComplete }: { onComplete(): void }): ReactNode {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const start = () => {
    if (timer.current !== undefined) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      onComplete();
    }, HOLD_MS);
  };
  const cancel = () => {
    if (timer.current === undefined) return;
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
  };
  return (
    <button
      type="button"
      role="menuitem"
      data-menu-item
      tabIndex={-1}
      className="account-menu-item account-menu-signout"
      data-holding={holding || undefined}
      onPointerDown={(event) => {
        if (event.button === 0) start();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(event) => {
        if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
          event.preventDefault();
          start();
        }
      }}
      onKeyUp={(event) => {
        if (event.key === "Enter" || event.key === " ") cancel();
      }}
      onBlur={cancel}
    >
      <Icon name="logout" size={18} />
      {t("로그아웃")}
      <span className="account-menu-signout-hint">
        {holding ? t("계속 누르세요") : t("길게 누르기")}
      </span>
    </button>
  );
}
