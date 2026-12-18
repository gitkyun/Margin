// 레이어 순서를 가장 먼저 정합니다(design/layers.css).
import "./design/layers.css";
import React, { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  RouterProvider,
  ScrollRestoration,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App } from "./RmsApp";
import { AppCrash } from "./components/AppCrash";
import { currentLang } from "./lib/i18n";
import { ThemeProvider } from "./lib/theme";
import { MarginToaster } from "./components/ui/toaster";
import { NavigationGuardProvider } from "./lib/navigation-guard";
import { installFormValidation } from "./lib/form-validation";
import { installUiScale } from "./lib/ui-scale";
import { installDesign } from "./variants/store";
import { installParts } from "./parts/store";
import "./parts/parts.css";
import "@montage-ui/core/theme.css";
import "./styles.css";
import "./design/tokens.css";
import "./design/glass.css";
import "./design/glass-overlays.css";
import "./experience.css";
// 화면 언어를 문서에 알립니다(줄바꿈 규칙, 화면 낭독기 발음).
document.documentElement.lang = currentLang();
const client = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
});
// 화면 골격은 지금 모양(base)으로 고정하고, 부분 시안 선택을 화면을 그리기 전에 적용합니다.
installDesign();
installParts();
const router = createBrowserRouter([
  {
    path: "*",
    errorElement: <AppCrash />,
    element: (
      <NavigationGuardProvider>
        <ScrollRestoration />
        <App />
        <MarginToaster
          offset={{ bottom: "calc(24px + var(--dock-height, 0px))" }}
          mobileOffset={{ bottom: "calc(16px + var(--vx-foot, 0px) + var(--dock-height, 0px))" }}
        />
      </NavigationGuardProvider>
    ),
  },
]);
installFormValidation();
installUiScale();
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <RouterProvider router={router} />
        </ThemeProvider>
      </MotionConfig>
    </QueryClientProvider>
  </React.StrictMode>,
);

import "./expansion.css";
import "./pages/assistant.css";
import "./pages/writing.css";
import "./pages/screens.css";
import "./reference.css";

import "./pages/public-site.css";
import "./components/brand/brand.css";

// Montage·외부 부품 조정은 레이어 밖이라 마지막에 불러옵니다.
import "./design/montage.css";
// 토스 테마 값(D23)은 모든 스타일 뒤에서 같은 이름의 변수를 덮어씁니다.
import "./design/toss-theme.css";
