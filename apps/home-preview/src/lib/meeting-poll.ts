import { t } from "@/lib/i18n";

export const POLL_OPTION_LIMIT = 12;
export const POLL_EMAIL_LIMIT = 20;

export interface PollOptionDraft {
  id: string;
  start: string;
  end: string;
}

export interface PollValidationResult {
  valid: boolean;
  titleError: string;
  emailError: string;
  slotErrors: Record<string, string>;
  parsedEmails: string[];
  parsedOptions: { id: string; start: string; end: string }[];
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 현재 브라우저의 기준 시간대 이름을 돌려줘요(예: Asia/Seoul). */
export function localTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Seoul";
  } catch {
    return "Asia/Seoul";
  }
}

/**
 * 시간 조율 만들기 입력을 검증해요(POL-01).
 * 후보 1~12개, 참석자 이메일 1~20개, 각 후보의 종료 시각 > 시작 시각을 확인합니다.
 */
export function validatePollDraft(input: {
  title: string;
  emails: string;
  options: readonly PollOptionDraft[];
}): PollValidationResult {
  const titleError = input.title.trim() ? "" : t("미팅 제목을 입력해 주세요.");

  const parsedEmails = Array.from(
    new Set(
      input.emails
        .split(/[,;\s]+/)
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );
  let emailError = "";
  if (!parsedEmails.length) {
    emailError = t("참석자 이메일을 한 명 이상 입력해 주세요.");
  } else if (parsedEmails.length > POLL_EMAIL_LIMIT) {
    emailError = t("이메일은 최대 {count}개까지 입력할 수 있어요.", {
      count: POLL_EMAIL_LIMIT,
    });
  } else {
    const invalid = parsedEmails.find((email) => !EMAIL_PATTERN.test(email));
    if (invalid) {
      emailError = t("이메일 형식을 확인해 주세요: {email}", {
        email: invalid,
      });
    }
  }

  const slotErrors: Record<string, string> = {};
  const parsedOptions: { id: string; start: string; end: string }[] = [];
  for (const option of input.options.slice(0, POLL_OPTION_LIMIT)) {
    if (!option.start || !option.end) {
      slotErrors[option.id] = t("시작 시각과 종료 시각을 모두 입력해 주세요.");
      continue;
    }
    const startMs = Date.parse(option.start);
    const endMs = Date.parse(option.end);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
      slotErrors[option.id] = t("날짜와 시각 형식을 확인해 주세요.");
      continue;
    }
    if (endMs <= startMs) {
      slotErrors[option.id] = t("종료 시각은 시작 시각보다 뒤여야 해요.");
      continue;
    }
    parsedOptions.push({
      id: option.id,
      start: new Date(startMs).toISOString(),
      end: new Date(endMs).toISOString(),
    });
  }

  const valid =
    !titleError &&
    !emailError &&
    Object.keys(slotErrors).length === 0 &&
    parsedOptions.length > 0;

  return {
    valid,
    titleError,
    emailError,
    slotErrors,
    parsedEmails,
    parsedOptions,
  };
}
