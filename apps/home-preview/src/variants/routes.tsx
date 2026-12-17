import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { HomePage } from "@/pages/HomePage";
import { useDesign } from "./store";
import { CalmHome } from "./calm/CalmHome";
import { CalmCalendar } from "./calm/CalmCalendar";
import { ClearHome } from "./clear/ClearHome";
import { ClearCalendar } from "./clear/ClearCalendar";
import { DeskHome } from "./desk/DeskHome";
import { DeskCalendar } from "./desk/DeskCalendar";

/** 연구 홈. 지금 시안의 홈을 그립니다. */
export function HomeRoute() {
  const design = useDesign();
  if (design === "calm") return <CalmHome />;
  if (design === "clear") return <ClearHome />;
  if (design === "desk") return <DeskHome />;
  return <HomePage />;
}

/** 연구 흐름. 달력 탭이면 지금 시안의 달력을, 단계와 주요 목표는 네 시안이 같은 화면을 씁니다. */
export function FlowRoute({ children }: { children: ReactNode }) {
  const design = useDesign();
  const [params] = useSearchParams();
  if (design === "base" || params.get("tab") !== "calendar") return <>{children}</>;
  if (design === "calm") return <CalmCalendar />;
  if (design === "clear") return <ClearCalendar />;
  return <DeskCalendar />;
}
