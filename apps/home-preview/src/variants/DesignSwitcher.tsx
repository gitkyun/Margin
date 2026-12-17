import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Press } from "@/components/ui/press";
import { Icon } from "@/components/icons";
import { DEFAULT_DESIGN, DESIGN_IDS, type DesignId } from "./config";
import { project, SPRING, SPRING_FLICK } from "./motion";
import { clearDesignChoice, isComparing, setDesign, useDesign } from "./store";
import "./switcher.css";

const PLACE_KEY = "margin-design-place";
type Corner = { right: boolean; bottom: boolean };

function designLabel(id: DesignId): { short: string; name: string } {
  return {
    base: { short: t("지금"), name: t("지금 화면") },
    calm: { short: "A", name: t("A 조용한 한 장") },
    clear: { short: "B", name: t("B 또렷한 한 줄기") },
    desk: { short: "C", name: t("C 촘촘한 작업대") },
  }[id];
}

/**
 * 시안 전환기. 화면 위에 떠 있고, 잡아 던지면 가까운 모서리에 붙습니다.
 * ⌥1~4로도 바꿉니다. 개발 서버에서는 [기본으로 쓰기]가 config.ts의 기본값을 바로 바꿉니다.
 */
export function DesignSwitcher() {
  const design = useDesign();
  // 좁은 화면에서는 아래 단추를 가리지 않게 접힌 채 시작합니다.
  const [open, setOpen] = useState(() => window.innerWidth >= 768);
  const [saving, setSaving] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [corner, setCorner] = useState<Corner>(() => {
    try {
      return (JSON.parse(localStorage.getItem(PLACE_KEY) ?? "null") as Corner | null) ?? { right: false, bottom: true };
    } catch {
      return { right: false, bottom: true };
    }
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const index = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(event.code);
      const target = event.target;
      if (index < 0 || (target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea")))) return;
      event.preventDefault();
      setDesign(DESIGN_IDS[index]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!isComparing()) return null;

  async function makeDefault() {
    if (!import.meta.env.DEV) {
      toast.info(t("이 주소에서는 기본값을 바꿀 수 없어요. 개발 서버에서 열거나 명령으로 바꿔 주세요."), {
        description: `node scripts/set-design.mjs ${design}`,
        duration: 12000,
      });
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/__design/default", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ design }),
      });
      if (!response.ok) throw new Error(String(response.status));
      clearDesignChoice();
      toast.success(t("‘{name}’을 기본 화면으로 정했어요.", { name: designLabel(design).name }));
    } catch {
      toast.error(t("기본값을 바꾸지 못했어요. 개발 서버가 켜져 있는지 확인해 주세요."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div
      ref={box}
      className="design-switcher"
      data-right={corner.right || undefined}
      data-top={!corner.bottom || undefined}
      role="group"
      aria-label={t("화면 시안 바꾸기")}
      style={{ x, y }}
      drag
      dragMomentum={false}
      onDragEnd={(_, info) => {
        const rect = box.current?.getBoundingClientRect();
        if (!rect) return;
        // 던진 속도로 도착할 자리를 보고 모서리를 정합니다.
        const landingX = rect.left + rect.width / 2 + project(info.velocity.x, 0.99);
        const landingY = rect.top + rect.height / 2 + project(info.velocity.y, 0.99);
        const next = { right: landingX > window.innerWidth / 2, bottom: landingY > window.innerHeight / 2 };
        setCorner(next);
        try {
          localStorage.setItem(PLACE_KEY, JSON.stringify(next));
        } catch {
          // 저장소를 쓸 수 없으면 이번 화면에서만 유지합니다.
        }
        // 자리(CSS)가 먼저 바뀌므로, 바뀐 만큼 되돌린 곳에서 스프링으로 들어갑니다.
        requestAnimationFrame(() => {
          const now = box.current?.getBoundingClientRect();
          if (!now) return;
          x.jump(x.get() + rect.left - now.left);
          y.jump(y.get() + rect.top - now.top);
          animate(x, 0, { ...SPRING_FLICK, velocity: info.velocity.x });
          animate(y, 0, { ...SPRING_FLICK, velocity: info.velocity.y });
        });
      }}
    >
      {open ? (
        <>
          <div className="design-switcher-row" role="radiogroup" aria-label={t("화면 시안")}>
            {DESIGN_IDS.map((id, index) => (
              <Press
                key={id}
                role="radio"
                aria-checked={design === id}
                aria-label={designLabel(id).name}
                title={`${designLabel(id).name} (⌥${index + 1})`}
                onClick={() => setDesign(id)}
              >
                {design === id && <motion.i layoutId="design-lens" transition={SPRING} />}
                <span>{designLabel(id).short}</span>
              </Press>
            ))}
          </div>
          <Press className="design-switcher-save" disabled={saving || design === DEFAULT_DESIGN} onClick={() => void makeDefault()}>
            {design === DEFAULT_DESIGN ? t("기본 화면") : t("기본으로 쓰기")}
          </Press>
          <Press className="design-switcher-fold" aria-label={t("시안 전환기 접기")} onClick={() => setOpen(false)}>
            <Icon name="minimize" size={14} />
          </Press>
        </>
      ) : (
        <Press className="design-switcher-save" onClick={() => setOpen(true)} aria-label={t("화면 시안 바꾸기")}>
          {t("시안 {name}", { name: designLabel(design).short })}
        </Press>
      )}
    </motion.div>
  );
}
