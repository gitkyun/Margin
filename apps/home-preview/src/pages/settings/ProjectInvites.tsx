import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ErrorNotice,
  InlineEmpty,
  useDisabledReason,
} from "@/components/common";
import { Segments } from "@/components/experience";
import { Icon } from "@/components/icons";
import {
  SettingsGroup,
  SettingsRow,
} from "@/components/settings/settings-parts";
import { Avatar } from "@/components/ui/avatar";
import { CopyAddress } from "@/components/ui/copy-address";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ConfirmDialog";
import { FormField, Input, InputButton } from "@/components/ui/input";
import { formatDateTime } from "@/lib/domain";
import { t } from "@/lib/i18n";
import {
  createProjectInvite,
  listProjectInvites,
  renewProjectInviteLink,
  revokeProjectInvite,
  roleLabel,
  type InviteLinkOutcome,
  type ProjectInvite,
  type ProjectInviteRole,
} from "@/lib/project-invites";
import { friendlyError } from "@/lib/supabase";
import "./project-invites.css";

interface ProjectInvitesProps {
  researchId: string;
  /** 공동연구자 초대는 연구 소유자만 합니다. */
  canInviteEditor: boolean;
  /** 지도교수 초대는 소유자와 활성 참여자가 합니다. */
  canInviteAdvisor: boolean;
}

function statusLabel(status: ProjectInvite["status"]): string {
  if (status === "accepted") return t("수락함");
  if (status === "expired") return t("만료됨");
  if (status === "revoked") return t("취소함");
  return t("수락 대기");
}

/** 줄 아래 한 줄: 언제까지 받을 수 있는지, 끝난 초대는 어떻게 됐는지 */
function inviteDetail(invite: ProjectInvite): string {
  if (invite.status === "pending")
    return t("{when}까지 수락할 수 있어요", {
      when: formatDateTime(invite.expiresAt),
    });
  if (invite.status === "expired")
    return t("{when}에 만료됐어요", { when: formatDateTime(invite.expiresAt) });
  return t("{name}님이 {when}에 초대", {
    name: invite.invitedByName ?? t("공동연구자"),
    when: formatDateTime(invite.createdAt),
  });
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * 초대 링크 만들기와 초대 목록(새 링크·취소). 설정 › 함께하는 사람에서 씁니다.
 * 마진은 메일을 보내지 않아요. 만든 링크를 복사해 직접 전합니다.
 */
function ProjectInvitesForTarget({
  researchId,
  canInviteEditor,
  canInviteAdvisor,
}: ProjectInvitesProps) {
  const client = useQueryClient();
  const [confirmDialog, confirm] = useConfirm();
  const queryKey = ["project-invites", researchId];
  const invites = useQuery({
    queryKey,
    queryFn: () => listProjectInvites(researchId),
    staleTime: 15000,
  });
  const roles: ProjectInviteRole[] = [
    ...(canInviteEditor ? (["editor"] as const) : []),
    ...(canInviteAdvisor ? (["advisor"] as const) : []),
  ];
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ProjectInviteRole>(roles[0] ?? "advisor");
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  const [latest, setLatest] = useState<
    (InviteLinkOutcome & { renewed: boolean }) | null
  >(null);
  const [manualLink, setManualLink] = useState("");
  async function copyLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setManualLink("");
      toast.success(t("링크를 복사했어요. 초대할 분께 직접 전달해 주세요."));
    } catch {
      setManualLink(link);
    }
  }
  const typed = email.trim();
  const emailReason = useDisabledReason(
    !busy &&
      !EMAIL.test(typed) &&
      (typed
        ? t("이메일 주소를 확인해 주세요.")
        : t("이메일을 입력하면 초대 링크를 만들 수 있어요.")),
  );

  async function run(key: string, task: () => Promise<void>) {
    if (busy) return;
    setBusy(key);
    setProblem("");
    try {
      await task();
    } catch (failure) {
      setProblem(friendlyError(failure));
    } finally {
      setBusy("");
      void client.invalidateQueries({ queryKey });
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!EMAIL.test(typed)) return;
    void run("send", async () => {
      const outcome = await createProjectInvite({
        researchId,
        email: typed,
        role,
      });
      setLatest({ ...outcome, renewed: false });
      setEmail("");
    });
  }

  async function revoke(invite: ProjectInvite) {
    const yes = await confirm({
      title: t(
        "{email}님의 초대를 취소할까요? 전달한 링크는 더 이상 열리지 않아요.",
        { email: invite.email },
      ),
      confirmLabel: t("초대 취소"),
      destructive: true,
    });
    if (!yes) return;
    void run(`revoke:${invite.id}`, async () => {
      await revokeProjectInvite(invite.id);
      setLatest((current) =>
        current?.invite.id === invite.id ? null : current,
      );
      toast.success(t("초대를 취소했어요."));
    });
  }

  const list = invites.data ?? [];

  return (
    <div className="project-invites">
      {confirmDialog}
      {roles.length > 0 && (
        <SettingsGroup large title={t("초대하기")}>
          <form noValidate className="set-fields" onSubmit={submit}>
            {roles.length > 1 && (
              <Segments
                size="small"
                label={t("초대할 역할")}
                value={role}
                onChange={(next) => setRole(next as ProjectInviteRole)}
                options={roles.map((value) => ({
                  value,
                  label: roleLabel(value),
                }))}
              />
            )}
            <FormField
              label={t("초대할 이메일")}
              error={problem}
              hint={
                problem
                  ? undefined
                  : typed && !EMAIL.test(typed)
                    ? t("이메일 주소를 확인해 주세요.")
                    : role === "advisor"
                      ? t(
                          "지도교수에게는 이 연구 기록이 보이지 않아요. 검토를 요청한 항목과 연구 방향만 볼 수 있어요.",
                        )
                      : t("아직 가입하지 않은 사람도 초대할 수 있어요.")
              }
            >
              <Input
                type="email"
                required
                maxLength={254}
                autoComplete="off"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setProblem("");
                }}
                placeholder={t("예: name@example.com")}
                disabled={busy === "send"}
                trailingButton={
                  <InputButton
                    type="submit"
                    disabled={!!busy || !EMAIL.test(typed)}
                    aria-describedby={emailReason.describedBy}
                  >
                    {busy === "send" ? t("만드는 중") : t("초대 링크 만들기")}
                  </InputButton>
                }
              />
            </FormField>
            <span className="sr-only">{emailReason.node}</span>
          </form>
          {latest && (
            <aside className="project-invite-result" role="status">
              <span className="set-row-tile">
                <Icon name="link" size={18} />
              </span>
              <div>
                <strong>
                  {latest.renewed
                    ? t("{email} 초대 링크를 새로 만들었어요.", {
                        email: latest.invite.email,
                      })
                    : t("{email} 초대 링크를 만들었어요.", {
                        email: latest.invite.email,
                      })}
                </strong>
                <p>
                  {latest.renewed
                    ? t(
                        "전에 만든 링크는 더 이상 열리지 않아요. 새 링크를 복사해 직접 전달해 주세요.",
                      )
                    : t(
                        "링크를 복사해 직접 전달해 주세요. 이 이메일로 로그인해야 수락할 수 있어요.",
                      )}
                </p>
                {manualLink === latest.link && (
                  <label className="invite-manual-link">
                    {t("초대 링크를 직접 복사해 주세요.")}
                    <CopyAddress
                      label={t("초대 링크를 직접 복사해 주세요.")}
                      url={latest.link}
                    />
                  </label>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => void copyLink(latest.link)}
              >
                {t("링크 복사")}
              </Button>
            </aside>
          )}
        </SettingsGroup>
      )}
      <SettingsGroup large title={t("보낸 초대")}>
        {invites.isLoading ? (
          <p className="set-note" role="status">
            {t("초대 목록을 불러오고 있어요.")}
          </p>
        ) : invites.isError ? (
          <ErrorNotice
            message={friendlyError(invites.error)}
            retry={() => void invites.refetch()}
          />
        ) : list.length === 0 ? (
          <InlineEmpty>{t("아직 만든 초대가 없어요.")}</InlineEmpty>
        ) : (
          list.map((invite) => {
            const open =
              invite.status === "pending" || invite.status === "expired";
            return (
              <SettingsRow
                key={invite.id}
                className="project-invite-row"
                stack
                lead={<Avatar name={invite.email} size={36} />}
                label={invite.email}
                hint={`${roleLabel(invite.role)} · ${inviteDetail(invite)}`}
              >
                {statusLabel(invite.status)}
                {open && invite.canManage && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!!busy}
                      onClick={() =>
                        void run(`renew:${invite.id}`, async () =>
                          setLatest({
                            ...(await renewProjectInviteLink(invite.id)),
                            renewed: true,
                          }),
                        )
                      }
                    >
                      {busy === `renew:${invite.id}`
                        ? t("만드는 중")
                        : t("새 링크 만들기")}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("초대 취소")}
                      title={t("초대 취소")}
                      disabled={!!busy}
                      onClick={() => void revoke(invite)}
                    >
                      <Icon name="close" size={16} />
                    </Button>
                  </>
                )}
              </SettingsRow>
            );
          })
        )}
      </SettingsGroup>
    </div>
  );
}

/** 연구가 바뀌면 입력과 방금 만든 링크를 비웁니다. */
export function ProjectInvites(props: ProjectInvitesProps) {
  return <ProjectInvitesForTarget key={props.researchId} {...props} />;
}
