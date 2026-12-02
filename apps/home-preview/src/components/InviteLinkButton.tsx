import { toast } from "sonner";
import { ActionButton } from "@/components/ui/action-button";
import { t } from "@/lib/i18n";
import { inviteLink } from "@/lib/invites";
import { playCue } from "@/lib/ui-sound";
import { assertConnected, friendlyError } from "@/lib/supabase";

interface InviteLinkButtonProps {
  label?: string;
  size?: "sm" | "default";
}

/**
 * 마진 가입 초대 링크를 만들어 클립보드에 복사합니다.
 * 메일은 보내지 않으므로, 복사한 링크를 메신저나 메일로 직접 전해야 합니다.
 */
export function InviteLinkButton({
  label = t("초대 링크 복사"),
  size = "sm",
}: InviteLinkButtonProps) {
  // 2026-12-02: 결과가 버튼 위에 나타나는 실행 버튼(ActionButton)으로 바꿨어요.
  // 링크 만료(14일) 안내는 버튼에 담기 길어서 알림으로 함께 보여요.
  async function copy() {
    try {
      const { data, error } = await assertConnected().rpc("rms_create_invite");
      if (error) throw new Error(error.message);
      const link = inviteLink(window.location.origin, String(data.code));
      try {
        await navigator.clipboard.writeText(link);
        playCue("copy");
        toast.success(t("초대 링크를 복사했어요. 14일 동안 쓸 수 있어요."));
      } catch {
        // 클립보드를 못 쓰는 브라우저에서는 링크를 보여 주고 직접 복사하게 합니다.
        toast.message(t("초대 링크를 직접 복사해 주세요."), {
          description: link,
          duration: 20000,
        });
        return false;
      }
    } catch (failure) {
      toast.error(friendlyError(failure));
      throw failure;
    }
  }

  return (
    <ActionButton
      variant="assistive"
      size={size === "sm" ? "sm" : "md"}
      icon="link"
      doneLabel={t("복사했어요")}
      onAction={copy}
    >
      {label}
    </ActionButton>
  );
}
