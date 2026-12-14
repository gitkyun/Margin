import { useSyncExternalStore } from "react";
import { useWorkspace } from "./workspace";
import { assertConnected } from "./supabase";

// D13 녹음 동의는 처음 한 번만 확인합니다(07 2절). 동의를 받을지는 사용자가 판단하고,
// 확인한 때와 실시간 받아쓰기 선택을 계정 설정(preferences)에 남겨 다음 녹음부터 바로 시작해요.
// 미리보기는 계정에 저장하지 않으므로 이 브라우저에만 남깁니다.

export const RECORDING_CONSENT_KEY = "recordingConsentAt";
export const RECORDING_LIVE_TEXT_KEY = "recordingLiveText";
const LOCAL_KEY = "margin.recordingConsent";

export interface RecordingConsent {
  /** 처음 확인한 때(ISO). 아직 확인하지 않았으면 null */
  at: string | null;
  /** 실시간 받아쓰기를 켤지 */
  liveText: boolean;
}

// 방금 확인한 값은 계정 저장을 기다리지 않고 바로 씁니다. 다른 계정으로 바뀌면 쓰지 않아요.
let override: { userId: string; value: RecordingConsent } | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readLocal(): RecordingConsent | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<RecordingConsent>;
    return typeof value.at === "string"
      ? { at: value.at, liveText: value.liveText !== false }
      : null;
  } catch {
    return null;
  }
}

export function readRecordingConsent(
  preferences: Record<string, string | boolean> | undefined,
): RecordingConsent {
  const at = preferences?.[RECORDING_CONSENT_KEY];
  return typeof at === "string" && at
    ? { at, liveText: preferences?.[RECORDING_LIVE_TEXT_KEY] !== false }
    : { at: null, liveText: true };
}

/** 기억한 동의를 지웁니다(시험에서 다음 시험으로 넘어갈 때). */
export function forgetRecordingConsent(): void {
  override = null;
  listeners.forEach((listener) => listener());
}

export function useRecordingConsent(): RecordingConsent {
  const { user, mode } = useWorkspace();
  const current = useSyncExternalStore(
    subscribe,
    () => override,
    () => override,
  );
  if (current?.userId === user.id) return current.value;
  if (mode === "preview") return readLocal() ?? { at: null, liveText: true };
  return readRecordingConsent(user.preferences);
}

/**
 * 동의 확인과 받아쓰기 선택을 남깁니다. 화면에는 바로 반영하고, 계정 저장이 실패해도 이번 녹음은
 * 막지 않아요(다음에 다시 한 번 묻게 될 뿐이에요).
 */
export async function saveRecordingConsent(
  mode: "preview" | "connected",
  userId: string,
  value: RecordingConsent,
): Promise<void> {
  override = { userId, value };
  listeners.forEach((listener) => listener());
  if (mode === "preview") {
    try {
      window.localStorage.setItem(LOCAL_KEY, JSON.stringify(value));
    } catch {
      // 저장소를 쓸 수 없는 브라우저면 이 화면에서만 기억해요.
    }
    return;
  }
  const client = assertConnected();
  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  const preferences = data.user?.user_metadata?.preferences ?? {};
  const { error: saveError } = await client.auth.updateUser({
    data: {
      preferences: {
        ...preferences,
        [RECORDING_CONSENT_KEY]: value.at ?? "",
        [RECORDING_LIVE_TEXT_KEY]: value.liveText,
      },
    },
  });
  if (saveError) throw saveError;
}
