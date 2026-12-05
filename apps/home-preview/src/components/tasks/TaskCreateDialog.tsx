import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { Choice } from "@/components/experience";
import { FormDialog, LabeledInput, ErrorNotice } from "@/pages/student/shared";
import { t } from "@/lib/i18n";
import { recordBase, priorityLabels, type Task } from "@/lib/domain";
import { friendlyError } from "@/lib/supabase";
import { useWorkspace } from "@/lib/workspace";

export interface TaskCreateContext {
  researchId: string;
  documentId?: string;
  documentQuote?: string;
  sectionAnchor?: string;
  feedbackId?: string;
}

export function TaskCreateDialog({
  context,
  initialTitle,
  onClose,
  onSaved,
}: {
  context: TaskCreateContext;
  initialTitle: string;
  onClose(): void;
  onSaved(): void;
}) {
  const { data, save, remove } = useWorkspace();
  const { researchId, feedbackId } = context;
  const [title, setTitle] = useState(initialTitle);
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("normal");
  const [assignee, setAssignee] = useState("");
  const [meeting, setMeeting] = useState("");
  const [documentId, setDocumentId] = useState(context.documentId ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const identity = useRef<ReturnType<typeof recordBase> | undefined>(undefined);
  const live = <T extends { researchId: string; archivedAt?: string }>(
    items: T[],
  ) =>
    items.filter((item) => item.researchId === researchId && !item.archivedAt);
  const documents = live(data.documents);
  const meetings = live(data.meetings).filter(
    (item) => item.status !== "cancelled",
  );
  const members = data.members.filter(
    (m) => m.researchId === researchId && m.status === "active",
  );
  const feedback = live(data.feedback).find((f) => f.id === feedbackId);
  const optional = { value: "", label: t("고르지 않음") };
  const linkedDocument = documents.find((d) => d.id === documentId);
  const documentQuote = linkedDocument?.id === context.documentId ? context.documentQuote : undefined;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    identity.current ??= recordBase(researchId);
    try {
      const task = await save("tasks", {
        ...identity.current,
        title: title.trim(),
        description: "",
        dueDate: dueDate || null,
        priority,
        status: "todo",
        origin: "manual",
        visibility: "private",
        feedbackIds: feedback ? [feedback.id] : [],
        assigneeId: members.some((m) => m.userId === assignee)
          ? assignee
          : undefined,
        documentId: linkedDocument?.id,
        sourceQuote: documentQuote,
        sectionAnchor: linkedDocument?.id === context.documentId ? context.sectionAnchor : undefined,
        sourceRecordId: !documentQuote && meetings.some((m) => m.id === meeting)
          ? meeting
          : undefined,
      });
      toast.success(t("할 일을 추가했어요."), {
        duration: 6000,
        action: {
          label: t("되돌리기"),
          onClick: () =>
            void remove("tasks", task.id).catch((cause) =>
              toast.error(friendlyError(cause)),
            ),
        },
      });
      onSaved();
    } catch (cause) {
      setError(friendlyError(cause));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <FormDialog
      open
      busy={busy}
      onOpenChange={(open) => !open && onClose()}
      title={t("할 일 추가")}
    >
      <form noValidate onSubmit={(event) => void submit(event)}>
        <DialogBody>
          <LabeledInput
            label={t("제목")}
            value={title}
            required
            onChange={(value) => setTitle(value.slice(0, 200))}
          />
          <div className="form-grid">
            <LabeledInput
              label={t("기한")}
              type="date"
              value={dueDate}
              onChange={setDueDate}
            />
            <label className="field">
              <span>{t("우선순위")}</span>
              <Choice
                label={t("우선순위")}
                value={priority}
                onChange={(value) => setPriority(value as Task["priority"])}
                options={Object.entries(priorityLabels).map(
                  ([value, label]) => ({ value, label }),
                )}
              />
            </label>
            {members.length > 1 && (
              <label className="field">
                <span>{t("담당자")}</span>
                <Choice
                  label={t("담당자")}
                  value={assignee}
                  onChange={setAssignee}
                  options={[
                    optional,
                    ...members.map((m) => ({
                      value: m.userId,
                      label: m.name || m.email,
                    })),
                  ]}
                />
              </label>
            )}
            {meetings.length > 0 && !documentQuote && (
              <label className="field">
                <span>{t("출처 기록")}</span>
                <Choice
                  label={t("출처 기록")}
                  value={meeting}
                  onChange={setMeeting}
                  options={[
                    optional,
                    ...meetings.map((m) => ({ value: m.id, label: m.title })),
                  ]}
                />
              </label>
            )}
            {documents.length > 0 && (
              <label className="field">
                <span>{t("고칠 글")}</span>
                <Choice
                  label={t("고칠 글")}
                  value={documentId}
                  onChange={setDocumentId}
                  options={[
                    optional,
                    ...documents.map((doc) => ({
                      value: doc.id,
                      label: doc.title,
                    })),
                  ]}
                />
              </label>
            )}
          </div>
          {feedback && (
            <p>{t("‘{title}’ 피드백에 연결해요.", { title: feedback.title })}</p>
          )}
          <ErrorNotice error={error} />
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onClose}
          >
            {t("취소")}
          </Button>
          <Button type="submit" disabled={busy || !title.trim()}>
            {busy ? t("저장 중") : t("저장")}
          </Button>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
