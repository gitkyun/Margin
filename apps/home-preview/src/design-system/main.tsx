// 패딩(Padding): 마진 디자인 시스템 문서 진입점(/design-system.html, 배포 빌드 포함)
import "../design/layers.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { installParts } from "@/parts/store";
import "../parts/parts.css";
import "@montage-ui/core/theme.css";
import "../styles.css";
import "../design/tokens.css";
import "../design/glass.css";
import "../design/glass-overlays.css";
import { ThemeProvider, useTheme } from "@/lib/theme";
import "../components/brand/brand.css";
import { DesignSystemApp } from "./App";
import "../design/montage.css";
// 앱(src/main.tsx)과 같은 값과 고른 모양을 써서, 문서의 부품이 실제 화면과 똑같이 보이게 합니다.
import "../design/toss-theme.css";

document.documentElement.lang = "ko";
installParts();

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return <Toaster position="bottom-right" closeButton theme={resolvedTheme} toastOptions={{ className: "margin-toast" }} />;
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <DesignSystemApp />
        <ThemedToaster />
      </ThemeProvider>
    </MotionConfig>
  </React.StrictMode>,
);
