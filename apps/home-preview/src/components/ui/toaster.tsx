import { useEffect, type ComponentProps } from "react";
import { Toaster, toast } from "sonner";
import { t } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { part } from "@/parts/store";

/**
 * 알림(토스트) 자리. sonner 원본의 영어 접근성 이름("Close toast", "Notifications")을
 * 한국어로 넘깁니다(QA-46). 자리(offset)는 부르는 쪽에서 정합니다.
 */
export function MarginToaster(
  props: Omit<ComponentProps<typeof Toaster>, "toastOptions">,
) {
  const { resolvedTheme } = useTheme();
  // 부분 시안 toast: 1·2는 아래 가운데, 3은 위 오른쪽(옆 창 목록을 가리지 않게).
  const look = part("toast");
  // 부분 비교 화면(/lab)에서 알림 띠 칸을 열면 견본 알림을 띄워 둡니다(평소에는 아무것도 하지 않음).
  useEffect(() => {
    const asked = new URL(window.location.href).searchParams.get("parts") ?? "";
    if (!/(^|,)toast:\d/.test(asked)) return;
    const id = toast.success(t("할 일을 추가했어요."), {
      duration: Infinity,
      action: { label: t("되돌리기"), onClick: () => undefined },
    });
    return () => {
      toast.dismiss(id);
    };
  }, []);
  return (
    <Toaster
      position={look === 1 || look === 2 ? "bottom-center" : look === 3 ? "top-right" : "bottom-right"}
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
