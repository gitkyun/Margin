import { useCallback, useRef, useState } from "react";
import { currentUiScale } from "../../lib/ui-scale";

/**
 * 3열 검토 상세의 오른쪽(교수 응답·댓글) 열 너비. 이 열을 좁히면 가운데 PDF 열이 넓어져요.
 * null이면 화면 너비별 기본값(reviews.css)을 그대로 써요.
 * 응답 열 폭은 큰 화면 배율 1 기준으로 저장하고, 그릴 때 배율을 곱해요. 칸 폭(gridWidth)은 화면에서 잰 px 그대로예요.
 */
export const RESPONSE_MIN_WIDTH = 280;
export const RESPONSE_MAX_WIDTH = 560;
export const RESPONSE_KEY_STEP = 24;
const STORAGE_KEY = "margin-review-response-width";

export function clampResponseWidth(width: number): number {
  return Math.round(
    Math.min(RESPONSE_MAX_WIDTH, Math.max(RESPONSE_MIN_WIDTH, width)),
  );
}

/**
 * 경계선 키보드 조작. ←는 경계를 왼쪽으로(응답 열 넓게), →는 오른쪽으로(PDF 열 넓게).
 * Home은 기본값으로. 다른 키면 undefined(기본 동작 유지).
 */
export function keyResponseWidth(
  current: number,
  key: string,
): number | null | undefined {
  if (key === "ArrowLeft")
    return clampResponseWidth(current + RESPONSE_KEY_STEP);
  if (key === "ArrowRight")
    return clampResponseWidth(current - RESPONSE_KEY_STEP);
  if (key === "Home") return null;
  return undefined;
}

function readStored(): number | null {
  try {
    const raw = Number(localStorage.getItem(STORAGE_KEY));
    return raw ? clampResponseWidth(raw) : null;
  } catch {
    return null;
  }
}

export function useResponseWidth(): [
  number | null,
  (width: number | null) => void,
] {
  const [width, setWidth] = useState<number | null>(readStored);
  const update = useCallback((next: number | null) => {
    const value = next === null ? null : clampResponseWidth(next);
    setWidth(value);
    try {
      if (value === null) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // 저장소를 못 쓰면 이번 화면에서만 유지해요.
    }
  }, []);
  return [width, update];
}

/** 수정 내용(읽기 열)의 최소 글줄 폭. 이보다 좁아지면 응답 열을 아래로 내려요(QA-15). */
export const READING_MIN_WIDTH = 560;
/** 설명 카드 안쪽 여백(좌우 합)과 두 열 사이(경계선 포함) 폭 */
const CARD_PADDING_X = 24 * 2;
const COLUMN_GAP = 24;
const RESIZER_GAP = 12 + 8 * 2;
/** 1200px 미만(경계선 없음)에서 reviews.css가 고정하는 응답 열 폭 */
export const FIXED_RESPONSE_WIDTH = 310;

/** 너비 기본값(reviews.css와 같음): 1600 이상 380, 1200 이상 340, 그 아래 310 */
export function defaultResponseWidth(viewport: number): number {
  return viewport >= 1600 ? 380 : viewport >= 1200 ? 340 : FIXED_RESPONSE_WIDTH;
}

/**
 * 나란히 둘 때 응답 열이 실제로 가질 수 있는 가장 좁은 px. 글자가 커지는 만큼 넓히되 1.5배에서 멈춰,
 * 2560 화면에서 옆 창을 열어도 문서와 응답을 나란히 봐요.
 */
function narrowestResponse(scale: number): number {
  return RESPONSE_MIN_WIDTH * Math.min(scale, 1.5);
}

function reservedForReading(resizable: boolean): number {
  return READING_MIN_WIDTH + CARD_PADDING_X + (resizable ? RESIZER_GAP : COLUMN_GAP);
}

/**
 * 검토 작업 칸 폭에서 두 열(수정 내용 | 교수 응답)을 나란히 두면 읽기 열이 560px보다 좁아지는지.
 * 저장해 둔 응답 열 폭이 아니라 그 배치에서 응답 열이 가질 수 있는 가장 좁은 폭으로 정해요.
 * 경계선이 있으면(1200 이상) 280, 없으면 CSS가 고정한 310. 저장한 폭이 넓어도 그 폭을 줄이지,
 * 아래로 내리지 않아요 → 한 번 넓혀 둔 폭 때문에 다른 검토가 계속 쌓여 보이는 일이 없어요.
 */
export function shouldStackReviewColumns(
  gridWidth: number,
  resizable: boolean,
  scale = 1,
): boolean {
  const narrowest = resizable
    ? narrowestResponse(scale)
    : FIXED_RESPONSE_WIDTH;
  return gridWidth < reservedForReading(resizable) + narrowest;
}

/** 나란히 둘 때 읽기 열 560을 지키며 응답 열이 넓어질 수 있는 한도(280~560 안). */
export function maxResponseWidth(gridWidth: number, scale = 1): number {
  const room = Math.max(
    narrowestResponse(scale),
    gridWidth - reservedForReading(true),
  );
  return Math.round(Math.min(RESPONSE_MAX_WIDTH, room / scale));
}

/** 저장한(또는 기본) 응답 열 폭을 지금 칸에 맞게 줄여요. 저장값 자체는 그대로 둬요. */
export function fitResponseWidth(
  preferred: number,
  gridWidth: number,
  scale = 1,
): number {
  return Math.min(
    clampResponseWidth(preferred),
    maxResponseWidth(gridWidth, scale),
  );
}

/**
 * 읽기 칸 폭을 지켜보다가 두 열이 모자라면 `stacked`를 돌려줘요. 칸 폭(0이면 아직 모름)도 함께 줘요.
 * ResizeObserver가 없으면(테스트) 나란히 둬요.
 */
export function useStackedReading(
  resizable: boolean,
): [(node: HTMLElement | null) => void, boolean, number] {
  const [width, setWidth] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((node: HTMLElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!node || typeof ResizeObserver === "undefined") return;
    const next = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    next.observe(node);
    observer.current = next;
  }, []);
  const stacked = width > 0 && shouldStackReviewColumns(width, resizable, currentUiScale());
  return [ref, stacked, width];
}
