import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { useId } from "react";
import type { PanelSide } from "@/lib/panel-side";
import type { ThemePreference } from "@/lib/theme";

type View = ThemePreference | PanelSide;

/** 작은 그림에서도 마진의 상단 탭, 본문, 도구 레일의 순서를 유지합니다. */
function Thumbnail({ view }: { view: View }) {
  const split = useId();
  if (view === "left" || view === "right") {
    // 테마 그림과 같은 화면 축소판에 옆 창만 파랗게 칠해, 본문의 어느 쪽에 붙는지 바로 보이게 해요.
    // 왼쪽은 실제 화면처럼 아이콘 줄 → 옆 창 → 본문 순서로 뒤집어요(shell.css row-reverse).
    // 예전 그림은 색 점 목록만 좌우로 옮겨 두 칸이 거의 같아 보였어요.
    const left = view === "left";
    const main = left ? 25 : 3;
    const panel = left ? 9 : 33;
    const rail = left ? 5 : 51;
    return (
      <svg
        viewBox="0 0 56 40"
        aria-hidden="true"
        className="display-thumbnail display-current"
      >
        <rect width="56" height="40" fill="var(--sample-canvas)" />
        <rect x="4" y="4" width="4" height="3" rx="1" fill="currentColor" />
        <path
          d="M12 5.5h6m3 0h6m3 0h6"
          stroke="currentColor"
          strokeWidth="1.5"
          opacity=".45"
        />
        <rect
          x={main}
          y="10"
          width="28"
          height="27"
          rx="2.5"
          fill="var(--sample-paper)"
        />
        <path
          d={`M${main + 3} 15h13`}
          stroke="currentColor"
          strokeWidth="2.5"
          opacity=".72"
        />
        <path
          d={`M${main + 3} 21h21M${main + 3} 25h18M${main + 3} 29h12`}
          stroke="currentColor"
          strokeWidth="1.5"
          opacity=".24"
        />
        <rect
          x={panel}
          y="10"
          width="14"
          height="27"
          rx="2.5"
          fill="var(--brand)"
          fillOpacity=".18"
        />
        <path
          d={`M${panel + 3} 15h8M${panel + 3} 20h6M${panel + 3} 25h7`}
          stroke="var(--brand)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d={`M${rail} 14v.1M${rail} 21v.1M${rail} 28v.1`}
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="3"
          opacity=".6"
        />
      </svg>
    );
  }
  const screen = (dark: boolean) => (
    <g className={dark ? "display-dark" : "display-light"}>
      <rect width="56" height="40" fill="var(--sample-canvas)" />
      <rect x="4" y="4" width="4" height="3" rx="1" fill="currentColor" />
      <path
        d="M12 5.5h6m3 0h6m3 0h6"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity=".45"
      />
      <rect
        x="3"
        y="10"
        width="28"
        height="27"
        rx="2.5"
        fill="var(--sample-paper)"
      />
      <rect
        x="33"
        y="10"
        width="14"
        height="27"
        rx="2.5"
        fill="var(--sample-paper)"
      />
      <path
        d="M6 15h13"
        stroke="currentColor"
        strokeWidth="2.5"
        opacity=".72"
      />
      <path
        d="M6 21h21M6 25h18M6 29h12M36 15h8M36 19h6"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity=".24"
      />
      <rect x="35" y="30" width="10" height="4" rx="1.5" fill="var(--brand)" />
      <path
        d="M51 14v.1M51 21v.1M51 28v.1"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="3"
        opacity=".6"
      />
    </g>
  );
  return (
    <svg viewBox="0 0 56 40" aria-hidden="true" className="display-thumbnail">
      {screen(view === "dark")}
      {view === "system" && (
        <>
          <clipPath id={split}>
            <path d="M28 0H56V40H28Z" />
          </clipPath>
          <g clipPath={`url(#${split})`}>{screen(true)}</g>
        </>
      )}
    </svg>
  );
}

export function DisplayOptions<T extends View>({
  label,
  value,
  onChange,
  options,
  busy = false,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  busy?: boolean;
}) {
  const groupId = useId();
  return (
    <div className="display-options">
      <h3 id={groupId}>{label}</h3>
      <RadioGroup<T>
        className="display-choices"
        aria-labelledby={groupId}
        aria-busy={busy}
        readOnly={busy}
        value={value}
        onValueChange={(next) => {
          if (!busy) onChange(next);
        }}
      >
        {options.map((option) => (
          <Radio.Root
            className="display-choice"
            key={option.value}
            value={option.value}
          >
            <Thumbnail view={option.value} />
            <span>{option.label}</span>
          </Radio.Root>
        ))}
      </RadioGroup>
    </div>
  );
}
