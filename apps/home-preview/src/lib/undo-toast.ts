import { toast } from "sonner";
import { t } from "./i18n";
import { friendlyError } from "./supabase";

/** 6초 동안 [되돌리기]가 달린 알림. 되돌리지 못하면 이유를 알리고, `done`이 있으면 되돌린 뒤에 알려요. */
export function undoToast(message: string, undo: () => unknown, done?: string) {
  toast.success(message, {
    duration: 6000,
    action: {
      label: t("되돌리기"),
      onClick: () =>
        void Promise.resolve()
          .then(undo)
          .then(() => {
            if (done) toast.success(done);
          })
          .catch((error) => toast.error(friendlyError(error))),
    },
  });
}
