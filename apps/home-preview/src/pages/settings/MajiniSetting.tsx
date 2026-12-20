import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { toast } from "sonner";
import { Majini } from "@/components/brand/Majini";
import { SPIN_SECONDS, type MajiniMood } from "@/components/brand/majini-motion";
import { MAJINI_COLORS, MAJINI_PALETTES, type MajiniColor } from "@/components/brand/majini-palette";
import { t } from "@/lib/i18n";
import {
  MAJINI_COLOR_KEY,
  getMajiniColor,
  readMajiniColor,
  setMajiniColor,
  useMajiniColor,
} from "@/lib/majini-color";
import { useWorkspace } from "@/lib/workspace";
import type { usePreferences } from "./use-preferences";
import "./majini-setting.css";

export function majiniColorName(color: MajiniColor): string {
  switch (color) {
    case "blue":
      return t("파랑");
    case "sky":
      return t("하늘");
    case "mint":
      return t("민트");
    case "lime":
      return t("라임");
    case "sand":
      return t("살구");
  }
}

/**
 * 설정 › 연구 도우미 맨 위의 캐릭터 카드. 마진이를 크게 보여 주고 다섯 색 중 하나를 고르게 해요.
 * 고르면 화면의 모든 마진이가 한 바퀴 돌며 바뀌고, 계정에 저장돼 다른 기기에서도 같은 색으로 보여요.
 * 저장에 실패하면 마지막으로 저장된 색으로 되돌리되, 그사이 다른 색을 골랐으면 그 색을 그대로 둬요.
 * 계정 설정을 불러오기 전에는 고를 수 없어요(저장하지 못하는데 저장된다고 말하지 않게). 미리보기에서는 이 기기에만 기억해요.
 */
export function MajiniSetting({
  preferences,
  name,
}: {
  preferences: ReturnType<typeof usePreferences>;
  /** 나만의 연구 도우미 이름. 비어 있으면 '마진이'라고 불러요. */
  name?: string;
}) {
  const { mode } = useWorkspace();
  const color = useMajiniColor();
  const { persist, setPrefs, loaded, prefs } = preferences;
  const waiting = mode !== "preview" && !loaded;
  // 계정에 마지막으로 저장된 색. 저장에 실패하면 여기로 되돌려요.
  const savedColor = useRef<MajiniColor | null>(null);
  if (loaded && savedColor.current === null)
    savedColor.current = readMajiniColor(prefs[MAJINI_COLOR_KEY]) ?? color;
  const groupId = useId();
  const [mood, setMood] = useState<MajiniMood>("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function choose(next: MajiniColor) {
    if (next === color || waiting) return;
    setMajiniColor(next);
    // 다 돌고 나면 마음에 드는지 한 번 웃어요.
    window.clearTimeout(timer.current);
    setMood("idle");
    timer.current = window.setTimeout(() => {
      setMood("happy");
      timer.current = window.setTimeout(() => setMood("idle"), 1600);
    }, SPIN_SECONDS * 1000);
    if (mode === "preview") return;
    if (await persist({ [MAJINI_COLOR_KEY]: next })) {
      savedColor.current = next;
      // 아래 'AI 기본 설정' 저장이 예전 색으로 덮지 않게 함께 들고 있어요.
      setPrefs((current) => ({ ...current, [MAJINI_COLOR_KEY]: next }));
    } else {
      // 그사이 다른 색을 골랐으면 그 선택이 이어서 저장되니 화면을 건드리지 않아요.
      if (getMajiniColor() === next && savedColor.current)
        setMajiniColor(savedColor.current);
      toast.error(t("캐릭터 색을 저장하지 못했어요. 다시 시도해 주세요."));
    }
  }

  const index = MAJINI_COLORS.indexOf(color);
  return (
    <section className="settings-section majini-setting" aria-labelledby={`${groupId}-title`}>
      <h2 id={`${groupId}-title`}>{t("도우미 캐릭터")}</h2>
      <p>
        {t(
          "내 연구 기록을 함께 읽고 다음 할 일을 챙기는 조교예요. 생각할 때는 눈이 위를 향하고, 일을 마치면 눈웃음을 지어요.",
        )}
      </p>
      <div className="majini-picker">
        {/* 알약 모양 토글: 동그란 색 점 다섯 개 위로 흰 동그라미가 고른 색까지 미끄러져요. 캐릭터는 아래에 한 번만 보여요. */}
        <RadioGroup<MajiniColor>
          className="majini-toggle"
          aria-label={t("캐릭터 색")}
          value={color}
          disabled={waiting}
          onValueChange={(next) => void choose(next)}
          style={{ "--majini-toggle-index": Math.max(0, index) } as CSSProperties}
        >
          <span className="majini-toggle-thumb" aria-hidden="true" />
          {MAJINI_COLORS.map((option) => {
            const label = majiniColorName(option);
            const palette = MAJINI_PALETTES[option];
            return (
              <Radio.Root
                key={option}
                value={option}
                className="majini-toggle-item"
                aria-label={label}
                title={label}
                style={
                  {
                    "--swatch-deep": palette.deep,
                    "--swatch-mid": palette.mid,
                    "--swatch-glow": palette.glow,
                  } as CSSProperties
                }
              >
                <span className="majini-toggle-dot" aria-hidden="true" />
              </Radio.Root>
            );
          })}
        </RadioGroup>
        <div className="majini-stage majini-picker-stage">
          <Majini size={112} mood={mood} follow className="is-grounded" />
        </div>
        <p className="majini-picker-name">
          <strong>{name?.trim() || t("마진이")}</strong>
          <span>{t("{color} · 연구 도우미", { color: majiniColorName(color) })}</span>
        </p>
      </div>
      <p className="majini-setting-hint">
        {mode === "preview"
          ? t("고르면 한 바퀴 돌며 바뀌어요. 미리보기에서는 이 기기에만 기억해요.")
          : waiting
            ? t("계정 설정을 불러오면 고를 수 있어요.")
            : t("고르면 한 바퀴 돌며 바뀌고 바로 저장돼요. 다른 기기에서도 같은 색으로 보여요.")}
      </p>
    </section>
  );
}
