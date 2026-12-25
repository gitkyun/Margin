import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-parts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Research } from "@/lib/domain";
import { t } from "@/lib/i18n";
import { moveResearchToTrash } from "@/lib/research-card-actions";
import { friendlyError } from "@/lib/supabase";
import { useWorkspace } from "@/lib/workspace";

type Step = "archive" | "restore" | "trash";

/** 확인 창의 문구와, 마치고 갈 곳 */
const STEPS: Record<
  Step,
  { title: string; text: string; action: string; busy: string; to: string }
> = {
  archive: {
    title: t("연구를 보관할까요?"),
    text: t(
      "진행 중인 연구 목록에서 숨겨요. 기록, 공동연구자의 접근, 공유 중인 검토 요청은 그대로이고, 보관함에서 복원할 수 있어요.",
    ),
    action: t("보관"),
    busy: t("보관하는 중"),
    to: "/r?view=archived",
  },
  restore: {
    title: t("연구를 복원할까요?"),
    text: t("진행 중인 연구 목록에 다시 보여요."),
    action: t("복원"),
    busy: t("복원하는 중"),
    to: "/r",
  },
  trash: {
    title: t("연구를 휴지통으로 옮길까요?"),
    text: t(
      "공동연구자가 이 연구에 접근할 수 없고, 공유 중인 검토 요청이 중지돼 교수님도 볼 수 없어요. 휴지통에서 복원할 수 있지만, 검토 요청 공유는 자동으로 다시 시작되지 않아요.",
    ),
    action: t("휴지통으로 옮기기"),
    busy: t("옮기는 중"),
    to: "/r?view=trash",
  },
};

/** 설정 › 이 연구 › 보관 및 삭제. 무엇이 달라지는지 자세한 설명은 확인 창에서 한 번만 합니다. */
export function LifecycleSection({ research }: { research: Research }) {
  const { user, saveResearch } = useWorkspace();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step | null>(null);
  // 창이 닫히는 동안 문구가 비지 않게 마지막 단계를 들고 있습니다.
  const [shown, setShown] = useState<Step>("archive");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const owner = research.ownerId === user.id;
  const copy = STEPS[shown];

  function ask(next: Step) {
    setError("");
    setShown(next);
    setStep(next);
  }
  async function run() {
    if (!owner || busy || !step) return;
    setBusy(true);
    setError("");
    try {
      if (step === "trash") await moveResearchToTrash(research, saveResearch);
      else
        await saveResearch({
          ...research,
          archivedAt: step === "archive" ? new Date().toISOString() : undefined,
        });
      navigate(STEPS[step].to);
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  }

  return (
    <>
      <SettingsGroup
        note={
          owner ? undefined : t("연구 소유자만 보관하거나 휴지통으로 옮길 수 있어요.")
        }
      >
        <SettingsRow
          stack
          icon="archive"
          label={research.archivedAt ? t("보관한 연구") : t("연구 보관")}
          hint={
            research.archivedAt
              ? t("진행 중인 연구 목록에 다시 보여요.")
              : t("진행 중인 연구 목록에서만 숨겨요.")
          }
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!owner || busy}
            onClick={() => ask(research.archivedAt ? "restore" : "archive")}
          >
            {research.archivedAt ? t("복원") : t("보관")}
          </Button>
        </SettingsRow>
        <SettingsRow
          stack
          icon="trash"
          label={t("휴지통")}
          hint={t("공유가 멈춰요. 저절로 지워지지 않고, 언제든 복원할 수 있어요.")}
        >
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={!owner || busy}
            onClick={() => ask("trash")}
          >
            {t("휴지통으로 옮기기")}
          </Button>
        </SettingsRow>
      </SettingsGroup>
      <Dialog open={!!step} onOpenChange={(open) => !open && !busy && setStep(null)}>
        <DialogContent className="rms-dialog" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{copy.title}</DialogTitle>
            <DialogDescription>{copy.text}</DialogDescription>
          </DialogHeader>
          {error && (
            <p className="rms-error" role="alert">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setStep(null)}>
              {t("취소")}
            </Button>
            <Button
              variant={shown === "trash" ? "destructive" : "default"}
              disabled={busy || !owner}
              onClick={() => void run()}
            >
              {busy ? copy.busy : copy.action}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
