import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { SidePanelTab } from "./side-panel";
import { useMediaQuery } from "./use-media-query";

export interface PanelLayerState {
  layer?: string;
  panelViews?: Partial<Record<SidePanelTab, string[]>>;
  panelDepth?: number;
}

/** 탭마다 보기를 쌓습니다. 휴대폰 층에서는 주소를 유지한 채 브라우저 기록도 쌓습니다. */
export function usePanelNav<View extends string>(tab: SidePanelTab) {
  const phone = useMediaQuery("(max-width: 767px)");
  const location = useLocation();
  const navigate = useNavigate();
  const layer = location.state as PanelLayerState | null;
  const inLayer = phone && layer?.layer === "panel";
  const [localStack, setLocalStack] = useState<View[]>([]);
  const stack = inLayer
    ? ((layer.panelViews?.[tab] as View[] | undefined) ?? [])
    : localStack;

  function push(view: View) {
    if (stack.at(-1) === view) return;
    if (!inLayer) {
      setLocalStack((previous) => [...previous, view]);
      return;
    }
    navigate(
      {
        pathname: location.pathname,
        search: location.search,
        hash: location.hash,
      },
      {
        preventScrollReset: true,
        state: {
          ...layer,
          panelViews: { ...layer.panelViews, [tab]: [...stack, view] },
          panelDepth: (layer.panelDepth ?? 0) + 1,
        } satisfies PanelLayerState,
      },
    );
  }

  /** 지금 보기를 다른 보기로 바꿉니다(만들기 → 만든 결과처럼 뒤로 가도 만들기로 돌아가지 않게). */
  function replace(view: View) {
    if (!stack.length) return push(view);
    if (!inLayer) {
      setLocalStack((previous) => [...previous.slice(0, -1), view]);
      return;
    }
    navigate(
      {
        pathname: location.pathname,
        search: location.search,
        hash: location.hash,
      },
      {
        replace: true,
        preventScrollReset: true,
        state: {
          ...layer,
          panelViews: { ...layer.panelViews, [tab]: [...stack.slice(0, -1), view] },
        } satisfies PanelLayerState,
      },
    );
  }

  function back() {
    if (!stack.length) return;
    if (inLayer) navigate(-1);
    else setLocalStack((previous) => previous.slice(0, -1));
  }

  function reset() {
    if (!stack.length) return;
    if (inLayer) navigate(-stack.length);
    else setLocalStack([]);
  }

  return {
    stack,
    view: stack.at(-1),
    push,
    replace,
    back,
    reset,
    canGoBack: stack.length > 0,
  };
}
