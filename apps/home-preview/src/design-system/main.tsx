// 패딩(Padding): 마진 디자인 시스템 문서 진입점(/design-system.html, 배포 빌드 포함)
import "../design/layers.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import "@montage-ui/core/theme.css";
import "../styles.css";
import "../design/tokens.css";
import "../design/glass.css";
import { ThemeProvider, useTheme } from "@/lib/theme";
import "../components/brand/brand.css";
import { DesignSystemApp } from "./App";
import "../design/montage.css";

document.documentElement.lang = "ko";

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
