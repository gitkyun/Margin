import { useId, useState } from "react";
import { EmailChips } from "@/components/EmailChips";
import { InviteLinkButton } from "@/components/InviteLinkButton";
import { InlineEmpty } from "@/components/common";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-parts";
import { Avatar } from "@/components/ui/avatar";
import { MAX_ADVISORS } from "@/lib/advisors";
import { t } from "@/lib/i18n";

interface AdvisorSettingsProps {
  /** 이 연구에 등록된 지도교수 이메일 */
  emails: string[];
  /** 연구를 고칠 수 있는 사람만 추가·삭제할 수 있습니다. */
  canEdit: boolean;
  busy: boolean;
  onSave: (emails: string[]) => Promise<void>;
}

/**
 * 연구 설정의 지도교수 묶음. 여기서 등록해 두면 검토 요청을 만들 때 고르기만 합니다.
 * 등록만으로는 교수에게 아무것도 보내지 않고, 연구 기록도 공개되지 않습니다.
 */
export function AdvisorSettings({ emails, canEdit, busy, onSave }: AdvisorSettingsProps) {
  const [draft, setDraft] = useState("");
  const hintId = useId();
  const full = emails.length >= MAX_ADVISORS;
  return (
    <SettingsGroup large title={t("지도교수")}>
      {canEdit ? (
        <>
          {/* 저장하는 동안에는 칩을 잠가 두 번 저장하거나 입력이 사라지지 않게 해요. */}
          <fieldset disabled={busy} className="set-plain set-fields">
            <EmailChips
              emails={emails}
              onChange={(next) => void onSave(next)}
              draft={draft}
              onDraftChange={setDraft}
              placeholder="professor@example.com"
              aria-label={t("지도교수 이메일")}
              aria-describedby={hintId}
            />
          </fieldset>
          <p id={hintId} className="set-note set-note-field">
            {full
              ? t("지도교수는 {max}명까지 등록할 수 있어요.", { max: MAX_ADVISORS })
              : t("검토 요청을 보낼 때 골라 써요. 바로 저장되고, 등록만으로는 알림이 가지 않아요.")}
          </p>
        </>
      ) : emails.length > 0 ? (
        emails.map((email) => (
          <SettingsRow key={email} lead={<Avatar name={email} size={36} />} label={email} />
        ))
      ) : (
        <InlineEmpty>{t("아직 등록한 지도교수가 없어요.")}</InlineEmpty>
      )}
      <SettingsRow
        stack
        label={t("가입하지 않은 교수님")}
        hint={t("링크를 직접 보내 주세요. 가입한 이메일로 검토 요청을 보낼 수 있어요.")}
      >
        <InviteLinkButton />
      </SettingsRow>
    </SettingsGroup>
  );
}
