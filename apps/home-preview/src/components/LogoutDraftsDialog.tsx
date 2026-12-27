import { useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { useWorkspace } from "@/lib/workspace";
import {
  usePrepareLeave,
  type DraftExport,
  type LeaveState,
} from "@/lib/navigation-guard";
import { friendlyError } from "@/lib/supabase";
import { useOptionalRecorder } from "@/components/recording/RecordingProvider";
import {
  clearWritingCopies,
  downloadText,
  draftBackupFileName,
  draftBackupText,
  mergeDrafts,
  unsavedWritingCopies,
} from "@/lib/logout-drafts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import "./logout-drafts.css";

interface Unsaved {
  /** 파일로 내려받을 수 있는 초안 */
  entries: DraftExport[];
  /** 파일에 담기지 않는 초안의 이름(설정 칸, 진행 중인 녹음 등) */
  others: string[];
  exported: boolean;
}

/**
 * 계정 메뉴의 로그아웃(O9, 07 기획안).
 * 1) 저장하지 않은 화면의 저장을 먼저 시도합니다. 2) 남은 초안이 없으면 이 기기의 작성본을 지우고 로그아웃합니다.
 * 3) 남았으면 "다시 저장 · 내보내기 · 로그아웃 취소"를 보여 주고, 내려받은 파일을 확인한 뒤에만 지우고 로그아웃합니다.
 */
export function useLogout(): [ReactNode, () => Promise<void>] {
  const { user, data, mode, signOut } = useWorkspace();
  const navigate = useNavigate();
  const prepareLeave = usePrepareLeave();
  const recorder = useOptionalRecorder();
  const [unsaved, setUnsaved] = useState<Unsaved | null>(null);
  const [working, setWorking] = useState(false);
  const running = useRef(false);
  // 확인 창을 띄운 시도는 창이 닫힐 때 끝납니다. 계정 메뉴는 그때 계정 버튼으로 초점을 돌려요.
  const opened = useRef(false);
  const ended = useRef<(() => void) | null>(null);

  function close() {
    opened.current = false;
    setUnsaved(null);
    const end = ended.current;
    ended.current = null;
    end?.();
  }

  function leftovers(state: LeaveState | undefined): Unsaved | null {
    const screens: DraftExport[] = [];
    const others: string[] = [];
    for (const draft of state?.drafts ?? []) {
      const entry = draft.exportDraft?.();
      if (entry) screens.push(entry);
      else others.push(draft.label || t("작성 중인 내용"));
    }
    // 녹음은 화면을 옮겨도 이어져 화면별 초안에 잡히지 않아요. 로그아웃하면 끊기므로 여기서 알립니다.
    if (recorder && recorder.state !== "idle")
      others.push(t("저장하지 않은 녹음"));
    const entries = mergeDrafts(
      screens,
      unsavedWritingCopies(user.id, data.documents),
    );
    return entries.length || others.length
      ? { entries, others: [...new Set(others)], exported: false }
      : null;
  }

  async function run(task: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setWorking(true);
    try {
      await task();
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      running.current = false;
      setWorking(false);
    }
  }

  async function finish(state: LeaveState | undefined) {
    if (mode === "connected") await signOut();
    clearWritingCopies(user.id);
    state?.discard();
    close();
    navigate("/login");
  }

  function logout(retry = false) {
    return run(async () => {
      let state = prepareLeave?.();
      if (state?.busy) {
        toast.info(
          t("아직 저장하는 중이에요. 잠시 뒤 다시 로그아웃해 주세요."),
        );
        return;
      }
      for (const draft of state?.drafts ?? []) {
        if (draft.saveForLogout) await draft.saveForLogout().catch(() => false);
      }
      state = prepareLeave?.();
      const left = leftovers(state);
      if (!left) {
        await finish(state);
        return;
      }
      opened.current = true;
      setUnsaved(left);
      if (retry) toast.error(t("아직 저장하지 못한 내용이 있어요."));
    });
  }

  function exportFile() {
    if (!unsaved?.entries.length) return;
    const at = new Date();
    try {
      downloadText(
        draftBackupText(unsaved.entries, at),
        draftBackupFileName(at),
      );
      setUnsaved({ ...unsaved, exported: true });
    } catch (error) {
      toast.error(friendlyError(error));
    }
  }

  const exportable = !!unsaved?.entries.length;
  const dialog = unsaved && (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !working) close();
      }}
    >
      <DialogContent
        disableOutsideClickClose
        showCloseButton={!working}
        disableEscapeKeyDownClose={working}
      >
        <DialogHeader>
          <DialogTitle>
            {unsaved.exported
              ? t("내려받은 파일을 확인해 주세요")
              : t("저장하지 못한 내용이 있어요")}
          </DialogTitle>
          <DialogDescription>
            {unsaved.exported
              ? t(
                  "파일에 초안이 들어 있는지 확인한 뒤 로그아웃하면 이 기기에 남은 초안을 지워요.",
                )
              : exportable
                ? t("다시 저장하거나 파일로 내보낸 뒤 로그아웃할 수 있어요.")
                : t(
                    "이 내용은 파일로 내보낼 수 없어요. 로그아웃을 취소하고 그 화면에서 저장해 주세요.",
                  )}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <ul className="logout-drafts">
            {unsaved.entries.map((entry) => (
              <li key={entry.key ?? entry.title}>{entry.title}</li>
            ))}
            {unsaved.others.map((label) => (
              <li key={label} data-kind="other">
                {label}
              </li>
            ))}
          </ul>
          {unsaved.others.length > 0 && exportable && (
            <p className="logout-drafts-note">
              {t("파일에 담기지 않는 내용은 로그아웃하면 사라져요: {labels}", {
                labels: unsaved.others.join(", "),
              })}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" disabled={working} onClick={close}>
            {t("로그아웃 취소")}
          </Button>
          {exportable && (
            <Button variant="outline" disabled={working} onClick={exportFile}>
              {unsaved.exported ? t("다시 내보내기") : t("내보내기")}
            </Button>
          )}
          {unsaved.exported ? (
            <Button
              loading={working}
              disabled={working}
              onClick={() => void run(() => finish(prepareLeave?.()))}
            >
              {t("로그아웃")}
            </Button>
          ) : (
            <Button
              loading={working}
              disabled={working}
              onClick={() => void logout(true)}
            >
              {t("다시 저장")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
  /** 로그아웃 시도가 끝나면(로그아웃함·저장 중 안내·오류·확인 창 닫힘) 풀리는 약속을 돌려줍니다. */
  function start() {
    return new Promise<void>((resolve) => {
      void logout().then(() => {
        if (!opened.current) return resolve();
        const previous = ended.current;
        ended.current = () => {
          previous?.();
          resolve();
        };
      });
    });
  }
  return [dialog, start];
}
