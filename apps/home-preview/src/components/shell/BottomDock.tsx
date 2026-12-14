import { useEffect, useRef, type ReactNode } from "react";

/**
 * 화면 아래에 붙는 줄(녹음 막대)을 한 묶음으로 쌓습니다(02 §5). 휴대폰도 아래 탭 없이 이 줄만 둡니다(D21 M1).
 * 자기 높이를 셸 뿌리의 `--dock-height`로 내보내 본문·사이드 창이 그만큼 비켜 서게 합니다.
 */
export function BottomDock({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const dock = ref.current;
    const root = dock?.closest<HTMLElement>(".ia-shell");
    if (!dock || !root) return;
    const sync = () => {
      const height = `${dock.offsetHeight}px`;
      root.style.setProperty("--dock-height", height);
      document.documentElement.style.setProperty("--dock-height", height);
    };
    sync();
    // 정리 함수는 ResizeObserver 유무와 관계없이 항상 등록합니다.
    const observer =
      typeof ResizeObserver === "function" ? new ResizeObserver(sync) : null;
    observer?.observe(dock);
    return () => {
      observer?.disconnect();
      root.style.removeProperty("--dock-height");
      document.documentElement.style.removeProperty("--dock-height");
    };
  }, []);
  return (
    <div ref={ref} className="ia-dock">
      {children}
    </div>
  );
}
