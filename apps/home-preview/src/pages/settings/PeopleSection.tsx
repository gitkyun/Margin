import { useState } from "react";
import { toast } from "sonner";
import { useDisabledReason } from "@/components/common";
import { useConfirm } from "@/components/ConfirmDialog";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-parts";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FormField, Input, InputButton } from "@/components/ui/input";
import type { Research } from "@/lib/domain";
import { useExperience } from "@/lib/experience";
import { t } from "@/lib/i18n";
import { friendlyError } from "@/lib/supabase";
import { ProjectInvites } from "./ProjectInvites";

/** 설정 › 이 연구 › 함께하는 사람. 참여하는 사람 → 초대 → 보낸 초대 순서입니다. */
export function PeopleSection({ research }: { research: Research }) {
  const { data, user, mode, action } = useExperience();
  const [confirmDialog, confirm] = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const owner = research.ownerId === user.id;
  const members = data.members.filter((m) => m.researchId === research.id);
  const active = members.some((m) => m.userId === user.id && m.status === "active");

  async function perform(task: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await task();
      return true;
    } catch (e) {
      setError(friendlyError(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function remove(member: (typeof members)[number]) {
    const pending = member.status === "pending";
    const yes = await confirm({
      title: pending
        ? t("{name}님의 초대를 취소할까요?", { name: member.name })
        : t("{name}님의 연구 접근을 해제할까요? 작성한 공동 기록은 그대로 남아요.", {
            name: member.name,
          }),
      confirmLabel: pending ? t("초대 취소") : t("접근 해제"),
      destructive: true,
    });
    if (yes)
      await perform(() =>
        action("rms_member_action", {
          researchId: research.id,
          action: "remove",
          userId: member.userId,
        }),
      );
  }

  return (
    <>
      {confirmDialog}
      {error && mode === "connected" && (
        <p className="rms-error" role="alert">
          {error}
        </p>
      )}
      <SettingsGroup
        title={t("참여하는 사람")}
        note={t("공동 기록을 함께 보고 고쳐요. ‘나만 보기’ 기록과 개인 메모, AI 대화는 서로 보이지 않아요.")}
      >
        {members.map((member) => (
          <SettingsRow
            key={member.userId}
            lead={<Avatar me={member.userId === user.id} name={member.name} size={36} />}
            label={member.name}
            hint={member.email}
          >
            {member.role === "owner"
              ? t("소유자")
              : member.status === "pending"
                ? t("수락 대기")
                : t("편집자")}
            {owner && member.userId !== user.id && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void remove(member)}
              >
                {member.status === "pending" ? t("초대 취소") : t("접근 해제")}
              </Button>
            )}
          </SettingsRow>
        ))}
      </SettingsGroup>
      {mode === "connected" ? (
        <ProjectInvites
          researchId={research.id}
          canInviteEditor={owner}
          canInviteAdvisor={owner || active}
        />
      ) : (
        owner && (
          <PreviewInvite
            busy={busy}
            error={error}
            onInvite={(email) =>
              perform(async () => {
                await action("rms_member_action", {
                  researchId: research.id,
                  action: "invite",
                  email,
                });
                toast.success(t("초대했어요. 상대방이 수락하면 공동연구에 참여해요."));
              })
            }
          />
        )
      )}
    </>
  );
}

/** 미리보기에서만 쓰는 이메일 초대 칸 */
function PreviewInvite({
  busy,
  error,
  onInvite,
}: {
  busy: boolean;
  error: string;
  onInvite: (email: string) => Promise<boolean>;
}) {
  const [email, setEmail] = useState("");
  const reason = useDisabledReason(
    !busy && !email.trim() && t("이메일을 입력하면 초대할 수 있어요."),
  );
  return (
    <SettingsGroup large title={t("초대하기")}>
      <form
        noValidate
        className="set-fields"
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy || !email.trim()) return;
          if (await onInvite(email.trim())) setEmail("");
        }}
      >
        <FormField
          label={t("공동연구자 이메일")}
          error={error}
          hint={t("마진 계정이 있는 사람만 초대할 수 있어요.")}
        >
          <Input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t("예: name@example.com")}
            trailingButton={
              <InputButton
                type="submit"
                disabled={busy || !email.trim()}
                aria-describedby={reason.describedBy}
              >
                {t("초대하기")}
              </InputButton>
            }
          />
        </FormField>
        <span className="sr-only">{reason.node}</span>
      </form>
    </SettingsGroup>
  );
}
