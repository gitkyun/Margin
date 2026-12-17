import { useRef } from "react";
import { toast } from "sonner";
import type { Meeting } from "./domain";
import { togglePrepared } from "./home-brief";
import { friendlyError } from "./supabase";
import { useWorkspace } from "./workspace";

/**
 * 준비함 체크. 미팅에만 남기고 할 일 상태·질문 상태는 바꾸지 않아요(HP-04, 07 3단계).
 *
 * 체크는 모두 같은 미팅 기록을 고칩니다. 앞 저장이 끝나기 전에 다른 항목을 누르면 앞 변경이 빠진
 * 같은 기록으로 저장해 충돌하므로, 누른 순서대로 하나씩 저장하고 앞 저장이 돌려준 기록에서 이어 고쳐요.
 * 체크를 잠그지 않아 키보드 초점도 그대로 남아요.
 */
export function usePreparedToggle(next: Meeting | undefined): (itemId: string) => void {
  const { save } = useWorkspace();
  const preparing = useRef<Promise<void>>(Promise.resolve());
  const lastSaved = useRef<Meeting | undefined>(undefined);
  const shown = useRef(next);
  shown.current = next;

  return (itemId) => {
    // 누른 그 미팅에만 반영해요. 줄 선 사이 다음 미팅이 바뀌어도(연구 전환·배경 갱신) 새 미팅을 고치지 않습니다.
    const clicked = next;
    if (!clicked) return;
    const run = preparing.current.then(async () => {
      // 그 미팅의 가장 새 기록에서 이어 고쳐요: 앞 저장이 돌려준 기록 → 화면의 기록 → 누를 때의 기록 순.
      const base =
        lastSaved.current?.id === clicked.id
          ? lastSaved.current
          : shown.current?.id === clicked.id
            ? shown.current
            : clicked;
      try {
        lastSaved.current = await save("meetings", togglePrepared(base, itemId));
      } catch (error) {
        lastSaved.current = undefined;
        toast.error(friendlyError(error));
      }
    });
    preparing.current = run;
    // 줄 선 저장이 모두 끝나면 다음 체크부터는 화면의 기록을 기준으로 해요.
    void run.then(() => {
      if (preparing.current === run) lastSaved.current = undefined;
    });
  };
}
