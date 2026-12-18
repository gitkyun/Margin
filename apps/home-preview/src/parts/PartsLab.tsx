import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { useWorkspace } from "@/lib/workspace";
import { useTheme } from "@/lib/theme";
import { Press } from "@/components/ui/press";
import { Icon } from "@/components/icons";
import { PART_PICKS } from "./config";
import { PART_GROUPS, PARTS, type PartSpec } from "./registry";
import "./parts-lab.css";

type Columns = 1 | 2 | 4;
type Ids = Record<"r" | "meeting" | "past" | "review" | "doc" | "material", string>;

/** 부분 시안 비교 화면. 한 부분의 지금 모양과 시안 1·2·3을 실제 화면으로 나란히 띄웁니다. */
export default function PartsLab() {
  const { data } = useWorkspace();
  const { resolvedTheme, setTheme } = useTheme();
  const [params, setParams] = useSearchParams();
  const [picks, setPicks] = useState<Record<string, number>>(PART_PICKS);
  const [columns, setColumns] = useState<Columns | null>(() => {
    const asked = Number(params.get("cols"));
    return asked === 1 || asked === 2 || asked === 4 ? asked : null;
  });
  const [phone, setPhone] = useState<boolean | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [partWidth, setPartWidth] = useState(0);
  const [stageWidth, setStageWidth] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const spec = PARTS.find((item) => item.id === params.get("part")) ?? PARTS[0];
  const index = PARTS.indexOf(spec);

  const ids = useMemo<Ids | null>(() => {
    const research = data.researches.find((item) => !item.archivedAt) ?? data.researches[0];
    if (!research) return null;
    const meetings = data.meetings.filter((item) => item.researchId === research.id);
    const today = new Date().toISOString().slice(0, 10);
    const next =
      meetings
        .filter((item) => item.date && item.date >= today && item.status !== "cancelled")
        .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))[0] ?? meetings[0];
    // 정리 탭처럼 내용이 있어야 보이는 부분은 가장 최근에 기록을 마친 미팅으로 봐요.
    const past = meetings
      .filter((item) => item.status === "recorded" && item.recordType !== "written")
      .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))[0];
    const review = data.reviews.find(
      (item) => item.researchId === research.id && item.status !== "draft",
    );
    const doc = data.documents.find((item) => item.researchId === research.id);
    const material = data.materials.find((item) => item.researchId === research.id);
    return {
      r: `/r/${research.id}`,
      meeting: next?.id ?? "",
      past: past?.id ?? next?.id ?? "",
      review: review?.id ?? "",
      doc: doc?.id ?? "",
      material: material?.id ?? "",
    };
  }, [data]);

  const go = useCallback(
    (next: PartSpec) => {
      setColumns(null);
      setPhone(null);
      setPartWidth(0);
      setParams({ part: next.id }, { replace: true });
    },
    [setParams],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea")) return;
      if (event.key === "ArrowDown" || event.key === "j") {
        event.preventDefault();
        go(PARTS[Math.min(PARTS.length - 1, index + 1)]);
      } else if (event.key === "ArrowUp" || event.key === "k") {
        event.preventDefault();
        go(PARTS[Math.max(0, index - 1)]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  useEffect(() => {
    const node = grid.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setStageWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.querySelector(`[data-lab-item="${spec.id}"]`)?.scrollIntoView({ block: "nearest" });
  }, [spec.id]);

  const pick = async (choice: number) => {
    const previous = picks[spec.id];
    setPicks((current) => {
      const next = { ...current };
      if (choice === 0) delete next[spec.id];
      else next[spec.id] = choice;
      return next;
    });
    try {
      const response = await fetch("/__parts/pick", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: spec.id, choice }),
      });
      if (!response.ok) throw new Error(String(response.status));
      toast.success(choice === 0 ? t("지금 모양으로 되돌렸어요.") : t("골랐어요. 앱 전체에 바로 적용돼요."));
    } catch {
      setPicks((current) => ({ ...current, [spec.id]: previous }));
      toast.error(t("개발 서버로 열었을 때만 고를 수 있어요."));
    }
  };

  const usePhone = phone ?? spec.width < 600;
  const width = usePhone ? 390 : spec.width < 600 ? 1440 : spec.width;
  const height = usePhone ? 844 : (spec.height ?? 900);
  // 칸이 부분 폭의 85% 아래로 줄지 않는 가장 많은 칸 수를 고릅니다.
  const fits = (n: Columns) => (stageWidth - 16 * (n - 1)) / n >= partWidth * 0.85;
  const auto: Columns = !partWidth || !stageWidth ? (spec.wide ? 1 : 4) : fits(4) ? 4 : fits(2) ? 2 : 1;
  const cols: Columns = columns ?? auto;
  const chosen = picks[spec.id] ?? 0;
  const count = Object.keys(picks).filter((id) => PARTS.some((item) => item.id === id)).length;

  return (
    <div className="parts-lab">
      <aside className="parts-lab-index" aria-label={t("부분 목록")}>
        <header>
          <strong>{t("부분 시안")}</strong>
          <span>
            {t("{total}개 중 {count}개 고름", { total: PARTS.length, count })}
          </span>
        </header>
        <nav>
          {PART_GROUPS.map((group) => (
            <section key={group}>
              <h2>{group}</h2>
              {PARTS.filter((item) => item.group === group).map((item) => (
                <Press
                  key={item.id}
                  data-lab-item={item.id}
                  className="parts-lab-item"
                  aria-current={item.id === spec.id ? "true" : undefined}
                  onClick={() => go(item)}
                >
                  <span data-wip={item.ready ? undefined : ""}>{item.name}</span>
                  <em data-picked={picks[item.id] ? "" : undefined}>
                    {picks[item.id] ? picks[item.id] : "·"}
                  </em>
                </Press>
              ))}
            </section>
          ))}
        </nav>
        <footer>
          {ids && (
            <Link to={ids.r} target="_blank" className="parts-lab-open">
              {t("고른 것으로 앱 열기")}
              <Icon name="external" size={14} />
            </Link>
          )}
        </footer>
      </aside>

      <main className="parts-lab-stage">
        <header className="parts-lab-head">
          <div>
            <h1>
              {spec.name}
              {!spec.ready && <small className="parts-lab-wip">{t("만드는 중")}</small>}
            </h1>
            <p className="parts-lab-problem">{spec.problem}</p>
          </div>
          <div className="parts-lab-controls">
            <div role="group" aria-label={t("화면 폭")} className="parts-lab-seg">
              <Press aria-pressed={!usePhone} onClick={() => setPhone(false)} disabled={spec.phoneOnly}>
                {t("넓은 화면")}
              </Press>
              <Press aria-pressed={usePhone} onClick={() => setPhone(true)} disabled={spec.desktopOnly}>
                {t("휴대폰")}
              </Press>
            </div>
            <div role="group" aria-label={t("칸 수")} className="parts-lab-seg">
              {([4, 2, 1] as Columns[]).map((value) => (
                <Press key={value} aria-pressed={cols === value} onClick={() => setColumns(value)}>
                  {t("{n}칸", { n: value })}
                </Press>
              ))}
            </div>
            <Press
              className="parts-lab-icon"
              aria-label={resolvedTheme === "dark" ? t("밝게 보기") : t("어둡게 보기")}
              onClick={() => {
                setTheme(resolvedTheme === "dark" ? "light" : "dark");
                setReloadKey((key) => key + 1);
              }}
            >
              <Icon name={resolvedTheme === "dark" ? "sun" : "moon"} size={16} />
            </Press>
            <Press className="parts-lab-icon" aria-label={t("다시 불러오기")} onClick={() => setReloadKey((key) => key + 1)}>
              <Icon name="refresh" size={16} />
            </Press>
          </div>
        </header>

        <div ref={grid} className="parts-lab-grid" data-cols={cols}>
          {([0, 1, 2, 3] as const).map((choice) => (
            <figure key={choice} className="parts-lab-col" data-chosen={chosen === choice ? "" : undefined}>
              <figcaption>
                <b>{choice === 0 ? t("지금") : choice}</b>
                {choice > 0 && <span>{spec.options[choice - 1]}</span>}
              </figcaption>
              {ids ? (
                <PartFrame
                  key={`${spec.id}-${choice}-${width}-${reloadKey}`}
                  spec={spec}
                  choice={choice}
                  ids={ids}
                  width={width}
                  height={height}
                  onMeasure={choice === 0 ? setPartWidth : undefined}
                />
              ) : (
                <div className="parts-lab-frame is-empty">{t("연구가 없어요.")}</div>
              )}
              <Press
                className="parts-lab-pick"
                data-on={chosen === choice ? "" : undefined}
                onClick={() => void pick(choice)}
              >
                {chosen === choice ? t("고른 모양") : choice === 0 ? t("지금 모양 유지") : t("이걸로")}
              </Press>
            </figure>
          ))}
        </div>
        <p className="parts-lab-hint">{t("↑↓로 부분을 옮겨요. 칸 안의 화면은 실제로 눌러 볼 수 있어요.")}</p>
      </main>
    </div>
  );
}

function resolvePath(spec: PartSpec, ids: Ids, choice: number): string {
  const path = spec.path.replace(/\{(r|meeting|past|review|doc|material)\}/g, (_, key: keyof Ids) => ids[key]);
  const url = new URL(path, window.location.origin);
  url.searchParams.set("parts", `${spec.id}:${choice}`);
  return `${url.pathname}${url.search}${url.hash}`;
}

/** 메뉴는 누르는 순간(pointerdown)에 열리기도 해서, 실제 누름과 같은 순서로 신호를 보냅니다. */
function press(target: HTMLElement) {
  const view = target.ownerDocument.defaultView;
  if (!view) return;
  const rect = target.getBoundingClientRect();
  const at = { bubbles: true, cancelable: true, composed: true, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2, button: 0 };
  target.dispatchEvent(new view.PointerEvent("pointerdown", { ...at, pointerId: 1, pointerType: "mouse", isPrimary: true }));
  target.dispatchEvent(new view.MouseEvent("mousedown", at));
  target.dispatchEvent(new view.PointerEvent("pointerup", { ...at, pointerId: 1, pointerType: "mouse", isPrimary: true }));
  target.dispatchEvent(new view.MouseEvent("mouseup", at));
  target.dispatchEvent(new view.MouseEvent("click", at));
}

/** 마우스를 올린 것처럼 알립니다(도움말 말풍선처럼 올려야 뜨는 부분). */
function hover(target: HTMLElement) {
  const view = target.ownerDocument.defaultView;
  if (!view) return;
  const rect = target.getBoundingClientRect();
  const at = { cancelable: true, composed: true, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
  const pointer = { ...at, pointerId: 1, pointerType: "mouse", isPrimary: true };
  target.dispatchEvent(new view.PointerEvent("pointerover", { ...pointer, bubbles: true }));
  target.dispatchEvent(new view.PointerEvent("pointerenter", pointer));
  target.dispatchEvent(new view.MouseEvent("mouseover", { ...at, bubbles: true }));
  target.dispatchEvent(new view.MouseEvent("mouseenter", at));
  target.dispatchEvent(new view.PointerEvent("pointermove", { ...pointer, bubbles: true }));
  target.dispatchEvent(new view.MouseEvent("mousemove", { ...at, bubbles: true }));
}

/** 부분이 화면 아래에 있으면 그 부분을 담은 스크롤 칸만 내립니다(바깥 비교 화면은 움직이지 않게). */
function bringIntoView(target: Element, height: number) {
  const rect = target.getBoundingClientRect();
  if (rect.top >= 0 && rect.bottom <= height) return;
  let node = target.parentElement;
  while (node) {
    const style = node.ownerDocument.defaultView?.getComputedStyle(node);
    if (style && /(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight) {
      node.scrollTop += rect.top - node.getBoundingClientRect().top - 16;
      return;
    }
    node = node.parentElement;
  }
  target.ownerDocument.defaultView?.scrollBy(0, rect.top - 16);
}

/** 실제 화면을 띄우고 부분이 있는 자리만 잘라 보여 줍니다. */
function PartFrame({
  spec,
  choice,
  ids,
  width,
  height,
  onMeasure,
}: {
  spec: PartSpec;
  choice: number;
  ids: Ids;
  width: number;
  height: number;
  onMeasure?: (width: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [view, setView] = useState<{ scale: number; x: number; y: number; w: number; h: number } | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const iframe = frame.current;
    const outer = box.current;
    if (!iframe || !outer) return;
    let stopped = false;
    let observer: ResizeObserver | null = null;
    const pad = spec.pad ?? 16;

    // 선택자에 맞는 보이는 자리를 모두 감싸는 칸을 잽니다(쉼표로 여러 자리를 묶을 수 있어요).
    const measure = (targets: Element[]) => {
      const rects = targets.map((node) => node.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
      if (!rects.length) return;
      const rect = {
        left: Math.min(...rects.map((r) => r.left)),
        top: Math.min(...rects.map((r) => r.top)),
        right: Math.max(...rects.map((r) => r.right)),
        bottom: Math.max(...rects.map((r) => r.bottom)),
      };
      const left = Math.max(0, rect.left - pad);
      const top = Math.max(0, rect.top - pad);
      const w = Math.min(width, rect.right + pad) - left;
      const h = Math.min(height, rect.bottom + pad) - top;
      // 칸 폭은 자기 자신이 아니라 칸 전체(figure)에서 잽니다. 자기 폭으로 재면 잴 때마다 줄어들어요.
      const room = outer.parentElement?.clientWidth ?? outer.clientWidth;
      const scale = Math.min(1, room / Math.max(1, w));
      setView({ scale, x: left, y: top, w: w * scale, h: h * scale });
      onMeasure?.(w);
    };

    const start = async () => {
      const doc = iframe.contentDocument;
      if (!doc) return;
      const visible = (selector: string) =>
        [...doc.querySelectorAll(selector)].filter((node) => {
          const rect = node.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
      const find = async (selector: string) => {
        for (let i = 0; i < 60 && !stopped; i += 1) {
          // 같은 이름이 여럿이면(숨은 탭 등) 화면에 보이는 자리만 씁니다.
          const found = visible(selector);
          if (found.length) return found;
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        return [];
      };
      // 처음 보이는 단추는 불러오는 동안의 뼈대일 수 있어, 잠시 기다렸다가 누르고 안 열리면 한 번 더 누릅니다.
      const runSetup = async () => {
        for (const entry of spec.setup ?? []) {
          // "hover:선택자"는 누르지 않고 마우스만 올립니다.
          const hovering = entry.startsWith("hover:");
          const step = hovering ? entry.slice("hover:".length) : entry;
          // 화면이 다 불러와져 같은 단추가 1초 동안 그대로 있을 때 누릅니다(다시 그려지면 연 창이 닫혀요).
          let [target] = await find(step);
          for (let i = 0; i < 10 && !stopped; i += 1) {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            const [now] = visible(step);
            if (now === target && target?.isConnected) break;
            target = now;
          }
          // 칸 안 화면은 다른 창이라 instanceof HTMLElement로는 가려낼 수 없어요.
          if (target && target.nodeType === 1) (hovering ? hover : press)(target as HTMLElement);
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      };
      if (spec.setup?.length) {
        // 창이 늦게 불러와질 수 있어, 한 번 누른 뒤 3초까지 기다리고 그래도 없을 때만 다시 누릅니다.
        // 첫 번은 늘 합니다(말풍선처럼 둘레가 이미 보이는 부분). 다시 하는 것은 부분이 아직 없을 때만입니다.
        for (let attempt = 0; attempt < 2 && !stopped && (attempt === 0 || !visible(spec.focus).length); attempt += 1) {
          await runSetup();
          for (let i = 0; i < 30 && !stopped && !visible(spec.focus).length; i += 1) {
            await new Promise((resolve) => setTimeout(resolve, 100));
          }
        }
      }
      const targets = await find(spec.focus);
      if (stopped) return;
      if (!targets.length) {
        setMissing(true);
        return;
      }
      bringIntoView(targets[0], height);
      await new Promise((resolve) => setTimeout(resolve, 250));
      measure(visible(spec.focus));
      observer = new ResizeObserver(() => measure(visible(spec.focus)));
      targets.forEach((node) => observer?.observe(node));
      if (outer.parentElement) observer.observe(outer.parentElement);
      // 위쪽 내용(PDF 등)이 늦게 그려지면 부분은 크기 그대로 자리만 밀려요. 잠시 동안 자리를 다시 맞춥니다.
      for (let i = 0; i < 10 && !stopped; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const [first] = visible(spec.focus);
        if (!first) continue;
        bringIntoView(first, height);
        measure(visible(spec.focus));
      }
    };
    const onLoad = () => void start();
    iframe.addEventListener("load", onLoad);
    if (iframe.contentDocument?.readyState === "complete" && iframe.contentWindow?.location.href !== "about:blank") onLoad();
    return () => {
      stopped = true;
      observer?.disconnect();
      iframe.removeEventListener("load", onLoad);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 잰 폭을 알리는 함수가 바뀌어도 화면을 다시 띄우지 않습니다.
  }, [spec, width, height]);

  return (
    <div
      ref={box}
      className="parts-lab-frame"
      data-ready={view ? "" : undefined}
      style={{ height: view ? view.h : Math.min(height, 320), width: view ? view.w : undefined }}
    >
      {missing && <p className="parts-lab-missing">{t("이 화면에서 부분을 찾지 못했어요.")}</p>}
      <div
        className="parts-lab-canvas"
        style={{
          width,
          height,
          transform: view ? `scale(${view.scale}) translate(${-view.x}px, ${-view.y}px)` : undefined,
        }}
      >
        <iframe
          ref={frame}
          title={`${spec.name} ${choice}`}
          src={resolvePath(spec, ids, choice)}
          width={width}
          height={height}
        />
      </div>
    </div>
  );
}
