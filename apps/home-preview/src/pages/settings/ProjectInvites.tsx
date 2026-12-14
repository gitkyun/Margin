import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ErrorNotice,
  StatusBadge,
  InlineEmpty,
  useDisabledReason,
} from "@/components/common";
import { Segments } from "@/components/experience";
import { Icon } from "@/components/icons";
import { CopyAddress } from "@/components/ui/copy-address";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ConfirmDialog";
import { FormField, Input } from "@/components/ui/input";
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

interface ProjectInvitesProps {
  researchId: string;
  /** 공동연구자 초대는 연구 소유자만 합니다. */
  canInviteEditor: boolean;
  /** 지도교수 초대는 소유자와 활성 참여자가 합니다. */
  canInviteAdvisor: boolean;
}

const STATUS_TONE = {
  pending: "cautionary",
  accepted: "positive",
  expired: "neutral",
  revoked: "neutral",
} as const;

function statusLabel(status: ProjectInvite["status"]): string {
  if (status === "accepted") return t("수락함");
  if (status === "expired") return t("만료됨");
  if (status === "revoked") return t("취소함");
  return t("수락 대기");
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * 초대 링크 만들기와 초대 목록(새 링크·취소). 연구 설정의 공동연구자 탭에서 씁니다.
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

  const list = invites.data ?? [];

  return (
    <div className="project-invites">
      {confirmDialog}
      {roles.length > 0 && (
        <form noValidate onSubmit={submit}>
          <h3>{t("새 초대")}</h3>
          {roles.length > 1 && (
            <Segments
              label={t("초대할 역할")}
              value={role}
              onChange={(next) => setRole(next as ProjectInviteRole)}
              options={roles.map((value) => ({
                value,
                label: roleLabel(value),
              }))}
            />
          )}
          <p className="settings-note">
            {role === "advisor"
              ? t(
                  "지도교수는 마진 계정만 열려요. 연구 기록은 보이지 않고, 검토를 요청한 항목과 연구 방향만 볼 수 있어요.",
                )
              : t(
                  "공동연구자는 이 연구의 공동 기록을 함께 보고 편집해요. 아직 가입하지 않은 사람도 초대할 수 있어요.",
                )}
          </p>
          <FormField label={t("초대할 이메일")} error={problem}>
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
            />
          </FormField>
          <Button
            type="submit"
            disabled={!!busy || !EMAIL.test(typed)}
            aria-describedby={emailReason.describedBy}
          >
            {busy === "send" ? t("만드는 중") : t("초대 링크 만들기")}
          </Button>
          {emailReason.node}
        </form>
      )}
      {latest && (
        <aside className="project-invite-result" role="status">
          <Icon name="check-circle" size={19} />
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
                    "전에 만든 링크는 더 열리지 않아요. 새 링크를 복사해 직접 전달해 주세요.",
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
            variant="outline"
            size="sm"
            onClick={() => void copyLink(latest.link)}
          >
            <Icon name="link" size={16} />
            {t("링크 복사")}
          </Button>
        </aside>
      )}
      <h3>{t("초대 목록")}</h3>
      {invites.isLoading ? (
        <p role="status">{t("초대 목록을 불러오고 있어요.")}</p>
      ) : invites.isError ? (
        <ErrorNotice
          message={friendlyError(invites.error)}
          retry={() => void invites.refetch()}
        />
      ) : list.length === 0 ? (
        <InlineEmpty>{t("아직 만든 초대가 없어요.")}</InlineEmpty>
      ) : (
        <ul className="project-invite-list">
          {list.map((invite) => {
            const open =
              invite.status === "pending" || invite.status === "expired";
            return (
              <li key={invite.id} className="project-invite-row">
                <div className="project-invite-main">
                  <strong>{invite.email}</strong>
                  <small>
                    {roleLabel(invite.role)}
                    {" · "}
                    {t("{name}님이 {when}에 초대", {
                      name: invite.invitedByName ?? t("공동연구자"),
                      when: formatDateTime(invite.createdAt),
                    })}
                  </small>
                  <small>
                    {invite.status === "pending"
                      ? t("{when}까지 수락할 수 있어요", {
                          when: formatDateTime(invite.expiresAt),
                        })
                      : invite.status === "expired"
                        ? t(
                            "{when}에 만료됐어요. 새 링크를 만들면 다시 초대할 수 있어요.",
                            {
                              when: formatDateTime(invite.expiresAt),
                            },
                          )
                        : invite.status === "accepted"
                          ? t("초대를 수락했어요.")
                          : t("취소한 초대예요. 받은 링크는 쓸 수 없어요.")}
                  </small>
                </div>
                <StatusBadge tone={STATUS_TONE[invite.status]}>
                  {statusLabel(invite.status)}
                </StatusBadge>
                {open && invite.canManage && (
                  <div className="project-invite-actions">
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
                      size="sm"
                      disabled={!!busy}
                      onClick={async () => {
                        if (
                          !(await confirm({
                            title: t(
                              "{email}님의 초대를 취소할까요? 전달한 링크는 더 열리지 않아요.",
                              { email: invite.email },
                            ),
                            confirmLabel: t("초대 취소"),
                            destructive: true,
                          }))
                        )
                          return;
                        void run(`revoke:${invite.id}`, async () => {
                          await revokeProjectInvite(invite.id);
                          setLatest((current) =>
                            current?.invite.id === invite.id ? null : current,
                          );
                          toast.success(t("초대를 취소했어요."));
                        });
                      }}
                    >
                      {t("초대 취소")}
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** 연구가 바뀌면 입력과 방금 만든 링크를 비웁니다. */
export function ProjectInvites(props: ProjectInvitesProps) {
  return <ProjectInvitesForTarget key={props.researchId} {...props} />;
}
