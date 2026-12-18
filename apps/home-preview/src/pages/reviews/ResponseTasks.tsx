import { useState } from "react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import {
  formatDate,
  taskLabels,
  type Task,
  type TaskReviewRef,
} from "@/lib/domain";
import { useWorkspace } from "@/lib/workspace";
import { useBusyKey } from "@/lib/use-busy-key";
import { keepParticle } from "@/lib/keep-particle";
import { feedbackTask, responseTask } from "@/lib/review-task";
import { Button } from "@/components/ui/button";
import { ChoiceList } from "@/components/ui/choice-list";
import { Icon } from "@/components/icons";
import { TextLink } from "@/components/common";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { errorText } from "./helpers";

/**
 * 교수님 의견을 할 일로 옮기는 버튼(07 기획안 3-1의 10). 새 할 일을 만들거나 열린 할 일 하나에 이어요.
 * 한 응답은 할 일 하나로만 이어서, 두 번 눌러도 할 일이 둘 생기지 않아요. 이은 뒤에는 그 할 일로 가는 링크만 남아요.
 */
export function ResponseTasks({
  researchId,
  reference,
  title,
  description,
  feedbackIds,
}: {
  researchId: string;
  reference: TaskReviewRef;
  /** 새 할 일 이름 */
  title: string;
  description: string;
  feedbackIds: string[];
}) {
  const { data, save, remove } = useWorkspace();
  const { busy, run } = useBusyKey();
  const [picking, setPicking] = useState(false);
  const [chosen, setChosen] = useState("");
  const linked = responseTask(data.tasks, reference.responseId);
  // 이미 다른 의견에 이어진 할 일과 끝낸 할 일은 고르지 않아요.
  const candidates = data.tasks
    .filter(
      (task) =>
        task.researchId === researchId &&
        !task.archivedAt &&
        task.status !== "done" &&
        !task.reviewRef,
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  if (linked)
    return (
      <p className="review-task-linked">
        <Icon name="check-circle" variant="fill" size={15} />
        <span>{t("할 일로 옮겼어요")}</span>
        <TextLink to={`/r/${researchId}/tasks/${linked.id}`}>
          {linked.title}
        </TextLink>
      </p>
    );

  const create = () =>
    void run("create", async () => {
      try {
        const saved = await save(
          "tasks",
          feedbackTask(researchId, {
            title,
            description,
            feedbackIds,
            reviewRef: reference,
          }),
        );
        toast.success(t("할 일을 만들었어요."), {
          duration: 6000,
          action: {
            label: t("되돌리기"),
            onClick: () =>
              void remove("tasks", saved.id).catch((failure) =>
                toast.error(errorText(failure)),
              ),
          },
        });
      } catch (failure) {
        toast.error(errorText(failure));
      }
    });

  const link = () =>
    void run("link", async () => {
      const task = candidates.find((entry) => entry.id === chosen);
      if (!task) return;
      try {
        const saved = await save("tasks", { ...task, reviewRef: reference });
        setPicking(false);
        toast.success(
          keepParticle(t("‘{title}’에 연결했어요.", { title: task.title })),
          {
            duration: 6000,
            action: {
              label: t("되돌리기"),
              onClick: () => {
                const { reviewRef: _removed, ...rest } = saved;
                void save("tasks", rest as Task).catch((failure) =>
                  toast.error(errorText(failure)),
                );
              },
            },
          },
        );
      } catch (failure) {
        toast.error(errorText(failure));
      }
    });

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        disabled={!!busy}
        loading={busy === "create"}
        onClick={create}
      >
        <Icon name="plus" size={14} />
        {t("새 할 일")}
      </Button>
      {candidates.length > 0 && (
        <Button
          variant="outline"
          size="sm"
          disabled={!!busy}
          onClick={() => {
            setChosen("");
            setPicking(true);
          }}
        >
          <Icon name="link" size={14} />
          {t("기존 할 일에 연결")}
        </Button>
      )}
      <Dialog
        open={picking}
        onOpenChange={(open) => {
          if (!busy) setPicking(open);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("연결할 할 일을 골라 주세요")}</DialogTitle>
            <DialogDescription>
              {t(
                "할 일에서 이 의견과 교수님이 본 쪽으로 바로 돌아올 수 있어요.",
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <ChoiceList
              name="response-task"
              label={t("연결할 할 일")}
              value={chosen}
              onChange={setChosen}
              disabled={!!busy}
              options={candidates.map((task) => ({
                value: task.id,
                title: task.title,
                meta: task.dueDate
                  ? t("{status} · {date}까지", {
                      status: taskLabels[task.status],
                      date: formatDate(task.dueDate),
                    })
                  : taskLabels[task.status],
              }))}
            />
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={!!busy}
              onClick={() => setPicking(false)}
            >
              {t("취소")}
            </Button>
            <Button
              disabled={!chosen || !!busy}
              loading={busy === "link"}
              onClick={link}
            >
              {t("잇기")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
