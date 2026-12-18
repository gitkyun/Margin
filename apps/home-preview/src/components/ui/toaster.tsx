import type { ComponentProps } from "react";
import { Toaster } from "sonner";
import { t } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

/**
 * 알림(토스트) 자리. sonner 원본의 영어 접근성 이름("Close toast", "Notifications")을
 * 한국어로 넘깁니다(QA-46). 자리(offset)는 부르는 쪽에서 정합니다.
 */
export function MarginToaster(
  props: Omit<ComponentProps<typeof Toaster>, "toastOptions">,
) {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      position="bottom-center"
      closeButton
      theme={resolvedTheme}
      containerAriaLabel={t("알림")}
      {...props}
      toastOptions={{
        className: "margin-toast",
        closeButtonAriaLabel: t("알림 닫기"),
      }}
    />
  );
}
