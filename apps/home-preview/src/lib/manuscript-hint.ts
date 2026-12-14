import { useEffect, useState } from "react";
import { assertConnected, configured } from "./supabase";

const REVIEW_PATH =
  /^\/reviews\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?:[/?#]|$)/i;

/** 주소가 검토 링크(/reviews/<id>)면 요청 id를, 아니면 null을 돌려줍니다. */
export function reviewRequestId(path: string): string | null {
  return path.match(REVIEW_PATH)?.[1] ?? null;
}

/**
 * 첫 원고 링크로 로그인·가입하러 온 사람에게 받는 주소를 가려서 보여 줍니다(예: f•••@example.test).
 * 07 기획안 3-1의 7은 주소를 채워 두라고 했지만, 링크가 다른 사람에게 넘어가도 전체 주소가 드러나지
 * 않게 앞 글자와 도메인만 보여요. 공유가 멈췄거나 첫 원고가 아니면 서버가 null을 돌려줍니다.
 */
export function useManuscriptHint(target: string): string | null {
  const id = reviewRequestId(target);
  const [hint, setHint] = useState<string | null>(null);
  useEffect(() => {
    setHint(null);
    if (!id || !configured) return;
    let live = true;
    void assertConnected()
      .rpc("rms_manuscript_hint", { p_request_id: id })
      .then(({ data, error }) => {
        if (live) setHint(!error && typeof data === "string" ? data : null);
      });
    return () => {
      live = false;
    };
  }, [id]);
  return hint;
}
