"use client";

/**
 * @author: @dorianbaffier
 * @description: Account Menu
 * @version: 2.0.0
 * @date: 2026-10-14
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import "./kokonut-tokens.css";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CreditCard,
  LogOut,
  Monitor,
  Moon,
  Plus,
  Settings,
  Sun,
  User,
} from "lucide-react";
import {
  animate,
  motion,
  type Transition,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { EASE_STANDARD, MOTION_DURATION } from "@/lib/motion";
import {
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { createPortal } from "react-dom";
import { t } from "@/lib/i18n";
import "./profile-dropdown.css";

export interface Account {
  id: string;
  name: string;
  email: string;
  /** Shown in the avatar. Defaults to the first letters of `name`. */
  initials?: string;
  /** Plain label shown in the menu header, such as "Pro". */
  plan?: string;
}

export type AccountStatus = "online" | "away" | "busy";
export type AccountTheme = "light" | "dark" | "system";

export interface ProfileMenuItem {
  label: string;
  icon?: ReactNode;
  /** Quiet text on the right, such as a plan name or a shortcut. */
  value?: string;
  /** Renders the item as a link. Without it the item is a button. */
  href?: string;
  /** Opens `href` in a new tab. */
  external?: boolean;
  onSelect?: () => void;
}

interface ProfileDropdownProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "onChange"
> {
  accounts: Account[];
  defaultAccountId?: string;
  onAccountChange?: (account: Account) => void;
  onAddAccount?: () => void;
  /** Menu entries between the settings rows and Switch account. */
  items?: ProfileMenuItem[];
  /** Controlled theme. Leave it out to keep the choice in local state. */
  theme?: AccountTheme;
  defaultTheme?: AccountTheme;
  onThemeChange?: (theme: AccountTheme) => void;
  status?: AccountStatus;
  defaultStatus?: AccountStatus;
  onStatusChange?: (status: AccountStatus) => void;
  /** Called once Sign out has been held for `holdDuration` ms. */
  onSignOut?: () => void;
  holdDuration?: number;
  /**
   * 마진 추가(IA v2 02 §3.6): 패널이 여는 버튼의 어느 쪽으로 자라는지.
   * 원본은 사이드바 아래 버튼에서 위로 자라는 "top"이고, 상단 줄 아바타에서는 "bottom".
   */
  placement?: "top" | "bottom";
}

const STATUSES: {
  id: AccountStatus;
  label: string;
  name: string;
  dot: string;
}[] = [
  { id: "online", label: "Online", name: "Online", dot: "bg-[var(--success)]" },
  { id: "away", label: "Away", name: "Away", dot: "bg-[var(--warning)]" },
  {
    id: "busy",
    label: "DND",
    name: "Do not disturb",
    dot: "bg-[var(--danger)]",
  },
];

const THEMES = [
  { id: "light", label: t("라이트"), Icon: Sun },
  { id: "dark", label: t("다크"), Icon: Moon },
  { id: "system", label: t("시스템"), Icon: Monitor },
] as const;

const AVATAR_TONES = [
  "bg-[var(--text)] text-[var(--surface-raised)]  ",
  "bg-[var(--hover-fill)] text-[var(--text-secondary)]  ",
  "bg-[var(--surface-muted)] text-[var(--text-tertiary)] ring-1 ring-[var(--line)] ring-inset   ",
];

const WHITESPACE = /\s+/;
const PANEL_W = 288;
const RADIUS = 16;
const SPRING: Transition = { type: "spring", duration: MOTION_DURATION.page, bounce: 0 };
const INDICATOR_SPRING: Transition = {
  type: "spring",
  duration: MOTION_DURATION.enter,
  bounce: 0,
};
const INSTANT: Transition = { duration: 0 };
const NAV_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
]);

const ITEM_CLASS =
  "flex w-full cursor-default items-center gap-2.5 rounded-(--radius-10) px-2.5 py-2 text-left kn-label1 text-[var(--text-secondary)] outline-none transition-colors duration-(--motion-duration-micro) focus:bg-[var(--surface-muted)] focus:text-[var(--text)]   ";

type Phase = "closed" | "open" | "closing";
type Page = "main" | "accounts";
type Via = "pointer" | "keyboard";

function initialsOf(account: Account) {
  if (account.initials) {
    return account.initials;
  }
  return account.name
    .split(WHITESPACE)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

function viaOf(event: MouseEvent): Via {
  // A click fired by Enter or Space carries no pointer detail.
  return event.detail === 0 ? "keyboard" : "pointer";
}

function menuItems(root: HTMLElement | null) {
  if (!root) {
    return [];
  }
  return Array.from(root.querySelectorAll<HTMLElement>("[data-menu-item]"));
}

function sideTarget(items: HTMLElement[], current: HTMLElement, step: number) {
  const row = items.filter((item) => item.dataset.row === current.dataset.row);
  if (row.length < 2) {
    return;
  }
  const index = row.indexOf(current);
  return row[(index + step + row.length) % row.length];
}

function rowTarget(items: HTMLElement[], current: HTMLElement, step: number) {
  const rows = [...new Set(items.map((item) => item.dataset.row))];
  const index = rows.indexOf(current.dataset.row);
  const next = rows[(index + step + rows.length) % rows.length];
  const candidates = items.filter((item) => item.dataset.row === next);
  return (
    candidates.find((item) => item.getAttribute("aria-checked") === "true") ??
    candidates[0]
  );
}

/** Where arrow keys move focus: rows go up and down, radios left and right. */
function nextTarget(
  items: HTMLElement[],
  active: Element | null,
  key: string,
): HTMLElement | undefined {
  if (key === "Home") {
    return items[0];
  }
  if (key === "End") {
    return items.at(-1);
  }
  const current = items.find((item) => item === active);
  if (!current) {
    return key === "ArrowUp" ? items.at(-1) : items[0];
  }
  if (key === "ArrowLeft" || key === "ArrowRight") {
    return sideTarget(items, current, key === "ArrowRight" ? 1 : -1);
  }
  return rowTarget(items, current, key === "ArrowDown" ? 1 : -1);
}

function useControllable<T>(
  value: T | undefined,
  fallback: T,
  onChange?: (next: T) => void,
) {
  const [local, setLocal] = useState(fallback);
  const set = (next: T) => {
    setLocal(next);
    onChange?.(next);
  };
  return [value ?? local, set] as const;
}

function Avatar({
  account,
  tone,
  status,
  className,
}: {
  account: Account;
  tone: number;
  status?: AccountStatus;
  className?: string;
}) {
  const dot = STATUSES.find((entry) => entry.id === status)?.dot;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 select-none place-items-center rounded-(--radius-full) font-medium kn-caption2 tracking-wide",
        AVATAR_TONES[tone % AVATAR_TONES.length],
        className,
      )}
    >
      {initialsOf(account)}
      {dot ? (
        <span
          className={cn(
            "absolute right-0 bottom-0 size-2.5 rounded-(--radius-full) ring-2 ring-[var(--line)] transition-colors duration-(--motion-duration-enter) ",
            dot,
          )}
        />
      ) : null}
    </span>
  );
}

/**
 * The avatar, name and email. Rendered in the trigger while the menu is
 * closed and in the menu header while it is open; shared layout ids let the
 * three pieces travel between the two places.
 */
function Identity({
  uid,
  shared,
  account,
  tone,
  status,
  transition,
  stacked,
}: {
  uid: string;
  shared: boolean;
  account: Account;
  tone: number;
  status: AccountStatus;
  transition: Transition;
  stacked: boolean;
}) {
  const hidden = shared ? undefined : "invisible";
  return (
    <span
      className={cn(
        "flex min-w-0",
        stacked ? "flex-col items-start gap-3" : "items-center gap-2.5",
      )}
    >
      <motion.span
        className={cn("relative z-20 block", hidden)}
        key={shared ? "avatar-shared" : "avatar-static"}
        layoutId={shared ? `${uid}-avatar` : undefined}
        transition={transition}
      >
        <Avatar
          account={account}
          className={stacked ? "size-10" : "size-8"}
          status={undefined}
          tone={tone}
        />
      </motion.span>
      <span
        data-kokonut-identity-text
        className="flex min-w-0 flex-col text-left"
      >
        <motion.span
          className={cn(
            "relative z-20 block truncate font-medium kn-fs-label1 text-[var(--text)] leading-5 ",
            hidden,
          )}
          key={shared ? "name-shared" : "name-static"}
          layoutId={shared ? `${uid}-name` : undefined}
          transition={transition}
        >
          {account.name}
        </motion.span>
        <motion.span
          className={cn(
            "relative z-20 block truncate kn-fs-caption1 text-[var(--text-tertiary)] leading-4 ",
            hidden,
          )}
          key={shared ? "email-shared" : "email-static"}
          layoutId={shared ? `${uid}-email` : undefined}
          transition={transition}
        >
          {account.email}
        </motion.span>
      </span>
    </span>
  );
}

function Separator() {
  return (
    <hr className="mx-2.5 my-1.5 h-px border-0 bg-[var(--surface-muted)] " />
  );
}

function HoldSignOut({
  duration,
  onComplete,
}: {
  duration: number;
  onComplete: (via: Via) => void;
}) {
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);
  const [nudge, setNudge] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const nudgeTimer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(nudgeTimer.current);
    },
    [],
  );

  const start = (via: Via) => {
    if (timer.current !== undefined || done) {
      return;
    }
    window.clearTimeout(nudgeTimer.current);
    setNudge(false);
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      setDone(true);
      onComplete(via);
    }, duration);
  };

  const cancel = () => {
    if (timer.current === undefined) {
      return;
    }
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
    setNudge(true);
    nudgeTimer.current = window.setTimeout(() => setNudge(false), 1400);
  };

  const label = (
    <>
      <LogOut className="size-4" />
      <span className="flex-1">{t("로그아웃")}</span>
      <span className="kn-caption1 opacity-60">
        {nudge ? t("계속 누르면 실행돼요") : t("길게 누르기")}
      </span>
    </>
  );

  return (
    <button
      className={cn(ITEM_CLASS, "relative touch-none select-none")}
      data-menu-item=""
      data-row="sign-out"
      onBlur={cancel}
      onClick={(event) => event.preventDefault()}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (!event.repeat) {
            start("keyboard");
          }
        }
      }}
      onKeyUp={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          cancel();
        }
      }}
      onPointerCancel={cancel}
      onPointerDown={(event) => {
        if (event.button !== 0) {
          return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        start("pointer");
      }}
      onPointerUp={cancel}
      role="menuitem"
      tabIndex={-1}
      type="button"
    >
      {label}
      <span className="sr-only">{t("계속 누르면 실행돼요")}</span>
      {/* The fill: an inverted copy of the row, revealed left to right. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 flex items-center gap-2.5 rounded-(--radius-10) bg-[var(--text)] px-2.5 text-[var(--surface-raised)]  "
        style={{
          clipPath:
            holding || done
              ? "inset(0 0 0 0 round 10px)"
              : "inset(0 100% 0 0 round 10px)",
          transition: holding
            ? `clip-path ${duration}ms linear`
            : "clip-path 240ms cubic-bezier(0.23, 1, 0.32, 1)",
        }}
      >
        {label}
      </span>
    </button>
  );
}

function StatusRow({
  status,
  onChange,
}: {
  status: AccountStatus;
  onChange: (status: AccountStatus) => void;
}) {
  return (
    <fieldset
      aria-label="Status"
      className="m-0 flex min-w-0 items-center justify-between border-0 py-1 pr-1 pl-2.5"
    >
      <span className="kn-label1 text-[var(--text-tertiary)] ">Status</span>
      <span className="flex">
        {STATUSES.map((entry) => {
          const checked = entry.id === status;
          return (
            <button
              aria-checked={checked}
              aria-label={entry.name}
              className="flex items-center gap-1.5 rounded-(--radius-12) px-2 py-1.5 kn-caption1 text-[var(--text-tertiary)] outline-none transition-colors duration-(--motion-duration-micro) focus:bg-[var(--surface-muted)] aria-checked:text-[var(--text)]   "
              data-menu-item=""
              data-row="status"
              key={entry.id}
              onClick={() => onChange(entry.id)}
              role="menuitemradio"
              tabIndex={-1}
              type="button"
            >
              <span
                className={cn(
                  "size-2 rounded-(--radius-full) transition-colors duration-(--motion-duration-enter)",
                  checked ? entry.dot : "bg-[var(--hover-fill)] ",
                )}
              />
              {entry.label}
            </button>
          );
        })}
      </span>
    </fieldset>
  );
}

export function ProfileThemeRow({
  uid,
  theme,
  onChange,
  reduced,
  menu = true,
}: {
  uid: string;
  theme: AccountTheme;
  onChange: (theme: AccountTheme) => void;
  reduced: boolean;
  menu?: boolean;
}) {
  return (
    <fieldset
      aria-label={t("화면 테마")}
      role={menu ? undefined : "radiogroup"}
      className="m-0 flex min-w-0 items-center justify-between border-0 py-1 pr-1 pl-2.5"
    >
      <span className="kn-label1 text-[var(--text-tertiary)] ">
        {t("화면 테마")}
      </span>
      <span className="flex rounded-(--radius-10) bg-[var(--surface-muted)] p-0.5 ">
        {THEMES.map(({ id, label, Icon }) => {
          const checked = id === theme;
          return (
            <button
              aria-checked={checked}
              aria-label={label}
              className="relative grid h-7 w-9 place-items-center rounded-(--radius-12) text-[var(--text-tertiary)] outline-none transition-colors duration-(--motion-duration-micro) hover:text-[var(--text)] focus-visible:ring-2 focus-visible:ring-[var(--line-strong)] aria-checked:text-[var(--text)]   "
              data-menu-item=""
              data-row="theme"
              key={id}
              onClick={() => onChange(id)}
              role={menu ? "menuitemradio" : "radio"}
              tabIndex={menu ? -1 : checked ? 0 : -1}
              onKeyDown={(event) => {
                if (menu || !["ArrowLeft", "ArrowRight"].includes(event.key))
                  return;
                event.preventDefault();
                const index = THEMES.findIndex((option) => option.id === id);
                const next =
                  THEMES[
                    (index +
                      (event.key === "ArrowRight" ? 1 : THEMES.length - 1)) %
                      THEMES.length
                  ];
                onChange(next.id);
                const options = event.currentTarget
                  .closest("fieldset")
                  ?.querySelectorAll<HTMLButtonElement>("[role=radio]");
                options?.[THEMES.indexOf(next)]?.focus();
              }}
              type="button"
            >
              {checked ? (
                <motion.span
                  className="absolute inset-0 rounded-(--radius-12) bg-[var(--surface-raised)] shadow-[0_1px_2px_rgb(var(--semantic-foreground-neutral-primary-rgb)/0.08)] "
                  layoutId={`${uid}-theme`}
                  transition={reduced ? INSTANT : INDICATOR_SPRING}
                />
              ) : null}
              <Icon className="relative size-3.5" />
            </button>
          );
        })}
      </span>
    </fieldset>
  );
}

function LinkItem({
  item,
  index,
  onSelect,
}: {
  item: ProfileMenuItem;
  index: number;
  onSelect: (event: MouseEvent, run?: () => void) => void;
}) {
  const inner = (
    <>
      <span className="text-[var(--text-tertiary)] ">{item.icon}</span>
      <span className="flex-1">{item.label}</span>
      {item.value ? (
        <span className="kn-caption1 text-[var(--text-tertiary)] ">
          {item.value}
        </span>
      ) : null}
    </>
  );
  const common = {
    className: ITEM_CLASS,
    "data-menu-item": "",
    "data-row": `item-${index}`,
    onClick: (event: MouseEvent) => onSelect(event, item.onSelect),
    role: "menuitem",
    tabIndex: -1,
  } as const;
  if (item.href) {
    return (
      <a
        {...common}
        href={item.href}
        {...(item.external && { rel: "noopener noreferrer", target: "_blank" })}
      >
        {inner}
      </a>
    );
  }
  return (
    <button {...common} type="button">
      {inner}
    </button>
  );
}

export default function ProfileDropdown({
  accounts,
  defaultAccountId,
  onAccountChange,
  onAddAccount,
  items = [],
  theme: themeProp,
  defaultTheme = "system",
  onThemeChange,
  status: statusProp,
  defaultStatus = "online",
  onStatusChange,
  onSignOut,
  holdDuration = 1200,
  placement = "top",
  className,
  ...props
}: ProfileDropdownProps) {
  const uid = useId();
  const reduced = useReducedMotion() === true;
  const [phase, setPhase] = useState<Phase>("closed");
  const [instant, setInstant] = useState(false);
  const [page, setPage] = useState<Page>("main");
  const [openSeq, setOpenSeq] = useState(0);
  const [accountId, setAccountId] = useState(
    defaultAccountId ?? accounts[0]?.id,
  );
  const [theme, setTheme] = useControllable(
    themeProp,
    defaultTheme,
    onThemeChange,
  );
  const [status, setStatus] = useControllable(
    statusProp,
    defaultStatus,
    onStatusChange,
  );

  const wrapperRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<{
    left: number;
    top?: number;
    bottom?: number;
    maxHeight: number;
  }>({ left: 8, bottom: 8, maxHeight: 700 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const accountsRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<Phase>("closed");
  phaseRef.current = phase;
  const openIntent = useRef<{
    focus: "first" | "last" | "menu";
    resume: boolean;
  }>({ focus: "menu", resume: false });
  const pageFocus = useRef<"first" | "switch" | null>(null);
  const closeSeq = useRef(0);
  const targetH = useRef(0);

  // The panel's visible box. The two surface layers (border and fill) and the
  // content all clip to it, so the menu grows out of the trigger's own
  // rectangle without any layout work per frame.
  const w = useMotionValue(0);
  const h = useMotionValue(0);
  const pageX = useMotionValue(0);
  const bodyOpacity = useMotionValue(1);
  // 원본: 왼쪽 아래 모서리에 붙어 위로 자람. placement="bottom"이면 오른쪽 위 모서리에 붙어 아래로 자람.
  const outerClipUp = useMotionTemplate`inset(calc(100% - ${h}px) calc(100% - ${w}px) 0px 0px round ${RADIUS}px)`;
  const innerClipUp = useMotionTemplate`inset(calc(100% - ${h}px + 1px) calc(100% - ${w}px + 1px) 1px 1px round ${RADIUS - 1}px)`;
  const outerClipDown = useMotionTemplate`inset(0px 0px calc(100% - ${h}px) calc(100% - ${w}px) round ${RADIUS}px)`;
  const innerClipDown = useMotionTemplate`inset(1px 1px calc(100% - ${h}px + 1px) calc(100% - ${w}px + 1px) round ${RADIUS - 1}px)`;
  const outerClip = placement === "bottom" ? outerClipDown : outerClipUp;
  const innerClip = placement === "bottom" ? innerClipDown : innerClipUp;
  const pageTransform = useMotionTemplate`translate3d(${pageX}px, 0, 0)`;

  const account = accounts.find((entry) => entry.id === accountId) ??
    accounts[0] ?? { id: "guest", name: t("사용자"), email: "" };
  const tone = Math.max(0, accounts.indexOf(account));
  const others = accounts.filter((entry) => entry.id !== account.id);
  const sharedTransition = instant || phase === "closed" ? INSTANT : SPRING;
  const sharedInPanel = phase === "open";
  const menuId = `${uid}-menu`;

  const pageEl = (target: Page) =>
    target === "main" ? mainRef.current : accountsRef.current;

  const openMenu = (via: Via, focus: "first" | "last" | "menu") => {
    if (phaseRef.current === "open") {
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect)
      setAnchor(
        placement === "bottom"
          ? {
              // 버튼의 오른쪽 위 모서리에서 아래로 자랍니다.
              left: Math.max(
                8,
                Math.min(rect.right - PANEL_W, window.innerWidth - PANEL_W - 8),
              ),
              top: rect.top,
              maxHeight: window.innerHeight - rect.top - 8,
            }
          : {
              left: Math.max(
                8,
                Math.min(rect.left, window.innerWidth - PANEL_W - 8),
              ),
              bottom: window.innerHeight - rect.bottom,
              maxHeight: rect.bottom - 8,
            },
      );
    openIntent.current = { focus, resume: phaseRef.current === "closing" };
    closeSeq.current += 1;
    setInstant(via === "keyboard" || reduced);
    setPage("main");
    setPhase("open");
    setOpenSeq((seq) => seq + 1);
  };

  const closeMenu = (via: Via, returnFocus: boolean) => {
    if (phaseRef.current !== "open") {
      return;
    }
    const trigger = triggerRef.current;
    if (returnFocus) {
      trigger?.focus({ preventScroll: true });
    }
    if (via === "keyboard" || reduced || !trigger) {
      setInstant(true);
      setPhase("closed");
      return;
    }
    setInstant(false);
    setPhase("closing");
    const seq = ++closeSeq.current;
    animate(bodyOpacity, 0, { duration: MOTION_DURATION.micro, ease: EASE_STANDARD });
    animate(w, trigger.offsetWidth, SPRING);
    animate(h, trigger.offsetHeight, SPRING).then(() => {
      if (closeSeq.current === seq) {
        setPhase("closed");
      }
    });
  };

  const goTo = (target: Page) => {
    pageFocus.current = target === "accounts" ? "first" : "switch";
    setPage(target);
  };

  const select = (event: MouseEvent, run?: () => void) => {
    run?.();
    closeMenu(viaOf(event), true);
  };

  // Opening: size the clip to the trigger, then spring it out to the menu.
  // A keyboard open skips straight to the end.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per open
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    const main = mainRef.current;
    if (openSeq === 0 || phaseRef.current !== "open" || !trigger || !main) {
      return;
    }
    pageX.jump(0);
    targetH.current = main.offsetHeight;
    if (instant) {
      w.jump(PANEL_W);
      h.jump(targetH.current);
      bodyOpacity.jump(1);
    } else {
      if (!openIntent.current.resume) {
        w.jump(trigger.offsetWidth);
        h.jump(trigger.offsetHeight);
        bodyOpacity.jump(0);
      }
      animate(w, PANEL_W, SPRING);
      animate(h, targetH.current, SPRING);
      animate(bodyOpacity, 1, { duration: MOTION_DURATION.enter, delay: 0.05, ease: EASE_STANDARD });
    }
    const list = menuItems(main);
    const targets = {
      first: list[0],
      last: list.at(-1),
      menu: main.querySelector<HTMLElement>("[role=menu]"),
    };
    targets[openIntent.current.focus]?.focus({ preventScroll: true });
  }, [openSeq]);

  // Switching pages: push sideways and spring the height to the new page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: keyed on page
  useEffect(() => {
    const el = pageEl(page);
    if (phaseRef.current !== "open" || !el) {
      return;
    }
    const x = page === "main" ? 0 : -PANEL_W;
    targetH.current = el.offsetHeight;
    if (reduced) {
      pageX.jump(x);
      h.jump(targetH.current);
    } else {
      animate(pageX, x, SPRING);
      animate(h, targetH.current, SPRING);
    }
    const intent = pageFocus.current;
    pageFocus.current = null;
    if (intent === "first") {
      const list = menuItems(el);
      const checked = list.find(
        (item) => item.getAttribute("aria-checked") === "true",
      );
      (checked ?? list[0])?.focus({ preventScroll: true });
    } else if (intent === "switch") {
      el.querySelector<HTMLElement>("[data-switch]")?.focus({
        preventScroll: true,
      });
    }
  }, [page]);

  // Keep the height in step if a page's content changes size while open.
  // biome-ignore lint/correctness/useExhaustiveDependencies: observers read refs
  useEffect(() => {
    if (phase !== "open") {
      return;
    }
    const observer = new ResizeObserver(() => {
      const el = pageEl(page);
      if (!el || phaseRef.current !== "open") {
        return;
      }
      const next = el.offsetHeight;
      if (Math.abs(next - targetH.current) < 0.5) {
        return;
      }
      targetH.current = next;
      animate(h, next, reduced ? INSTANT : SPRING);
    });
    for (const el of [mainRef.current, accountsRef.current]) {
      if (el) {
        observer.observe(el);
      }
    }
    return () => observer.disconnect();
  }, [phase, page]);

  // A press anywhere outside closes, with the morph.
  // biome-ignore lint/correctness/useExhaustiveDependencies: closeMenu reads refs
  useEffect(() => {
    if (phase !== "open") {
      return;
    }
    const onDown = (event: globalThis.PointerEvent) => {
      if (
        !wrapperRef.current?.contains(event.target as Node) &&
        !portalRef.current?.contains(event.target as Node)
      ) {
        closeMenu("pointer", false);
      }
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [phase]);

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      closeMenu("keyboard", true);
      return;
    }
    if (page === "accounts" && event.key === "Backspace") {
      event.preventDefault();
      goTo("main");
      return;
    }
    if (!NAV_KEYS.has(event.key)) {
      return;
    }
    event.preventDefault();
    const active = document.activeElement;
    const target = nextTarget(menuItems(pageEl(page)), active, event.key);
    if (target) {
      target.focus({ preventScroll: true });
    } else if (page === "accounts" && event.key === "ArrowLeft") {
      goTo("main");
    } else if (
      event.key === "ArrowRight" &&
      active instanceof HTMLElement &&
      active.dataset.switch !== undefined
    ) {
      goTo("accounts");
    }
  };

  // Hovering an item focuses it, so pointer and keyboard share one highlight.
  const onPanelPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") {
      return;
    }
    const item = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-menu-item]",
    );
    if (item && document.activeElement !== item) {
      item.focus({ preventScroll: true });
    }
  };

  return (
    <div
      className={cn(
        "kokonut-profile relative isolate inline-block w-full",
        phase !== "closed" && "z-50",
        className,
      )}
      ref={wrapperRef}
      {...props}
    >
      <button
        aria-controls={sharedInPanel ? menuId : undefined}
        aria-expanded={sharedInPanel}
        aria-haspopup="menu"
        aria-label={t("{name} {email} 계정 메뉴", {
          name: account.name,
          email: account.email,
        })}
        className="kokonut-profile-trigger flex w-full items-center gap-2.5 rounded-(--radius-16) border border-[var(--line)] bg-[var(--surface-raised)] p-2 pr-3 text-left outline-none transition-colors duration-(--motion-duration-micro) hover:border-[var(--line-strong)] hover:bg-[var(--surface-muted)] focus-visible:ring-2 focus-visible:ring-[var(--line-strong)] focus-visible:ring-offset-2 focus-visible:ring-offset-white    dark:focus-visible:ring-offset-zinc-950  "
        onClick={(event) => {
          const via = viaOf(event);
          openMenu(via, via === "keyboard" ? "first" : "menu");
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openMenu("keyboard", event.key === "ArrowDown" ? "first" : "last");
          }
        }}
        ref={triggerRef}
        type="button"
      >
        <span className="min-w-0 flex-1">
          <Identity
            account={account}
            shared={!sharedInPanel}
            stacked={false}
            status={status}
            tone={tone}
            transition={sharedTransition}
            uid={uid}
          />
        </span>
        <ChevronsUpDown
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-[var(--text-tertiary)] transition-opacity duration-(--motion-duration-micro) ",
            phase !== "closed" && "opacity-0",
          )}
        />
      </button>

      {phase === "closed"
        ? null
        : createPortal(
            <div
              ref={portalRef}
              className="kokonut-profile-panel pointer-events-none fixed z-50"
              style={{
                width: PANEL_W,
                left: anchor.left,
                top: anchor.top,
                bottom: anchor.bottom,
                maxHeight: anchor.maxHeight,
              }}
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 [filter:drop-shadow(0_12px_24px_rgb(var(--semantic-foreground-neutral-primary-rgb)/0.08))_drop-shadow(0_2px_4px_rgb(var(--semantic-foreground-neutral-primary-rgb)/0.04))] dark:[filter:drop-shadow(0_12px_28px_rgb(var(--semantic-foreground-neutral-primary-rgb)/0.5))]"
              >
                <motion.div
                  className="absolute inset-0 bg-[var(--hover-fill)] "
                  style={{ clipPath: outerClip }}
                />
                <motion.div
                  className="absolute inset-0 bg-[var(--surface-raised)] "
                  style={{ clipPath: innerClip }}
                />
              </div>
              <motion.div
                className={cn(
                  "relative",
                  sharedInPanel && "pointer-events-auto",
                )}
                onKeyDown={onPanelKeyDown}
                onPointerMove={onPanelPointerMove}
                style={{ clipPath: innerClip }}
              >
                <motion.div
                  className="flex w-max items-start"
                  style={{ transform: pageTransform }}
                >
                  <div
                    className={cn(
                      "shrink-0 p-1.5 transition-opacity duration-(--motion-duration-page) ease-(--motion-ease-standard)",
                      page !== "main" && "opacity-0",
                    )}
                    inert={page !== "main"}
                    ref={mainRef}
                    style={{ width: PANEL_W }}
                  >
                    <div className="flex items-start justify-between px-2.5 pt-2.5 pb-3">
                      <Identity
                        account={account}
                        shared={sharedInPanel}
                        stacked
                        status={status}
                        tone={tone}
                        transition={sharedTransition}
                        uid={uid}
                      />
                      {account.plan ? (
                        <motion.span
                          className="shrink-0 pt-0.5 kn-caption1 text-[var(--text-tertiary)] "
                          style={{ opacity: bodyOpacity }}
                        >
                          {account.plan}
                        </motion.span>
                      ) : null}
                    </div>
                    <motion.div
                      aria-label={account.name}
                      className="outline-none"
                      id={menuId}
                      role="menu"
                      style={{ opacity: bodyOpacity }}
                      tabIndex={-1}
                    >
                      <ProfileThemeRow
                        onChange={setTheme}
                        reduced={reduced}
                        theme={theme}
                        uid={uid}
                      />
                      <Separator />
                      {items.map((item, index) => (
                        <LinkItem
                          index={index}
                          item={item}
                          key={item.label}
                          onSelect={select}
                        />
                      ))}
                      {accounts.length > 1 ? (
                        <button
                          aria-expanded={page === "accounts"}
                          aria-haspopup="menu"
                          className={ITEM_CLASS}
                          data-menu-item=""
                          data-row="switch"
                          data-switch=""
                          onClick={() => goTo("accounts")}
                          role="menuitem"
                          tabIndex={-1}
                          type="button"
                        >
                          <span className="flex -space-x-1.5">
                            {others.slice(0, 2).map((entry) => (
                              <Avatar
                                account={entry}
                                className="size-5 kn-caption2 tracking-normal ring-2 ring-[var(--line)] "
                                key={entry.id}
                                tone={accounts.indexOf(entry)}
                              />
                            ))}
                          </span>
                          <span className="flex-1">{t("계정 전환")}</span>
                          <ChevronRight className="size-4 text-[var(--text-tertiary)] " />
                        </button>
                      ) : null}
                      <Separator />
                      <HoldSignOut
                        duration={holdDuration}
                        onComplete={(via) => {
                          onSignOut?.();
                          closeMenu(via, true);
                        }}
                      />
                    </motion.div>
                  </div>

                  <div
                    className={cn(
                      "shrink-0 p-1.5 transition-opacity duration-(--motion-duration-page) ease-(--motion-ease-standard)",
                      page !== "accounts" && "opacity-0",
                    )}
                    inert={page !== "accounts"}
                    ref={accountsRef}
                    style={{ width: PANEL_W }}
                  >
                    <motion.div
                      aria-label="Switch account"
                      className="outline-none"
                      role="menu"
                      style={{ opacity: bodyOpacity }}
                      tabIndex={-1}
                    >
                      <button
                        className={cn(ITEM_CLASS, "gap-1.5 pl-1.5 font-medium")}
                        data-menu-item=""
                        data-row="back"
                        onClick={() => goTo("main")}
                        role="menuitem"
                        tabIndex={-1}
                        type="button"
                      >
                        <ChevronLeft className="size-4 text-[var(--text-tertiary)] " />
                        <span className="sr-only">{t("뒤로")}</span>
                        Switch account
                      </button>
                      <Separator />
                      {accounts.map((entry, index) => {
                        const checked = entry.id === account.id;
                        return (
                          <button
                            aria-checked={checked}
                            className={ITEM_CLASS}
                            data-menu-item=""
                            data-row={`account-${entry.id}`}
                            key={entry.id}
                            onClick={() => {
                              if (!checked) {
                                setAccountId(entry.id);
                                onAccountChange?.(entry);
                              }
                              goTo("main");
                            }}
                            role="menuitemradio"
                            tabIndex={-1}
                            type="button"
                          >
                            <Avatar
                              account={entry}
                              className="size-7"
                              status={checked ? status : undefined}
                              tone={index}
                            />
                            <span className="flex min-w-0 flex-1 flex-col">
                              <span className="truncate text-[var(--text)] ">
                                {entry.name}
                              </span>
                              <span className="truncate kn-caption1 text-[var(--text-tertiary)] ">
                                {entry.email}
                              </span>
                            </span>
                            {checked ? (
                              <Check className="size-4 text-[var(--text)] " />
                            ) : null}
                          </button>
                        );
                      })}
                      <Separator />
                      <button
                        className={ITEM_CLASS}
                        data-menu-item=""
                        data-row="add"
                        onClick={(event) => select(event, onAddAccount)}
                        role="menuitem"
                        tabIndex={-1}
                        type="button"
                      >
                        <span className="grid size-7 place-items-center rounded-(--radius-full) border border-[var(--line-strong)] border-dashed text-[var(--text-tertiary)]  ">
                          <Plus className="size-3.5" />
                        </span>
                        {t("계정 추가")}
                      </button>
                    </motion.div>
                  </div>
                </motion.div>
              </motion.div>
            </div>,
            document.body,
          )}
    </div>
  );
}
