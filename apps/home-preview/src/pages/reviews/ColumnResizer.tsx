import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { t } from "@/lib/i18n";
import { currentUiScale } from "@/lib/ui-scale";
import {
  RESPONSE_MAX_WIDTH,
  RESPONSE_MIN_WIDTH,
  keyResponseWidth,
} from "./column-width";

interface ColumnResizerProps {
  /** 지금 응답 열의 너비(배율 1 기준 px). 끌기 시작점으로 써요. */
  currentWidth(): number;
  width: number | null;
  /** 지금 칸에서 읽기 열 560을 지키는 응답 열 최대 폭. 끌기·키보드가 이 폭을 넘지 않아요. */
  max?: number;
  onChange(width: number | null): void;
}

/**
 * 가운데 문서(PDF) 열과 오른쪽 응답·댓글 열 사이 경계선.
 * 끌거나 ←/→로 조절하고, 두 번 누르거나 Home을 누르면 기본 너비로 돌아가요.
 * 1200px 미만에서는 그리지 않아요(기존 배치 유지).
 */
export function ColumnResizer({
  currentWidth,
  width,
  max = RESPONSE_MAX_WIDTH,
  onChange: save,
}: ColumnResizerProps) {
  // 넘치는 폭은 저장하지 않아요. 넘쳐서 칸이 아래로 쌓이며 경계선이 사라지는 일이 없게 해요.
  const onChange = (next: number | null) =>
    save(next === null ? null : Math.min(next, max));
  const drag = useRef<{ x: number; width: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  function down(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault(); // 끄는 동안 글자가 선택되지 않게
    drag.current = { x: event.clientX, width: currentWidth() };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    // 경계를 왼쪽으로 끌면 오른쪽 열이 넓어져요.
    onChange(
      drag.current.width +
        (drag.current.x - event.clientX) / currentUiScale(),
    );
  }
  function up() {
    drag.current = null;
    setDragging(false);
  }
  function key(event: KeyboardEvent<HTMLDivElement>) {
    const next = keyResponseWidth(width ?? currentWidth(), event.key);
    if (next === undefined) return;
    event.preventDefault();
    onChange(next);
  }
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t("문서 열과 댓글 열 너비 조절")}
      aria-valuemin={RESPONSE_MIN_WIDTH}
      aria-valuemax={max}
      aria-valuenow={width ?? undefined}
      tabIndex={0}
      title={t("끌어서 너비 조절 · 두 번 누르면 기본 너비")}
      className={`review-column-resizer ${dragging ? "dragging" : ""}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onDoubleClick={() => onChange(null)}
      onKeyDown={key}
    />
  );
}
