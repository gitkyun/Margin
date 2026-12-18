import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import { designDefaultPlugin } from "./scripts/set-design.mjs";
import { partPickPlugin } from "./scripts/set-part.mjs";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: {
    outDir: "dist/client",
    rollupOptions: {
      // 공개 디자인 시스템 문서(/design-system.html)를 서비스와 함께 배포합니다(2026-12-02 사용자 요청).
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        "design-system": fileURLToPath(
          new URL("./design-system.html", import.meta.url),
        ),
      },
    },
  },
  optimizeDeps: {
    include: ["react", "react-dom/client"],
  },
  server: {
    host: "127.0.0.1",
    watch: { usePolling: true, interval: 400 },
    allowedHosts: ["terminal.local"],
    warmup: {
      clientFiles: ["./src/main.tsx"],
    },
  },
  plugins: [react(), tailwindcss(), designDefaultPlugin(), partPickPlugin()],
});
