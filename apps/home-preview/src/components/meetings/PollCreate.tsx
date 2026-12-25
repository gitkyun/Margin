import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { t } from "@/lib/i18n";
import { friendlyError } from "@/lib/supabase";
import { useExperience } from "@/lib/experience";
import { uid, type MeetingPoll } from "@/lib/domain";
import { POLL_OPTION_LIMIT, validatePollDraft } from "@/lib/meeting-poll";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/icons";
import { useDisabledReason } from "@/components/common";
import { DateTimeField } from "@/components/ui/date-field";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** `?new=poll`이면 true(01 §3.3) */
export function newPollRequest(search: string): boolean {
  return new URLSearchParams(search).get("new") === "poll";
}

/** 창을 연 뒤 주소에서 `new=poll`과 초기 `title`을 지운 검색어. 다른 값(보기)은 남깁니다. */
export function withoutNewPoll(search: string): string {
  const params = new URLSearchParams(search);
  params.delete("new");
  params.delete("title");
  const query = params.toString();
  return query ? `?${query}` : "";
}

/**
 * 어느 화면에서든 미팅 시간 조율 창을 그 자리에서 엽니다(01 §3.3 `new=poll`).
 * 미팅 목록의 기록 추가 메뉴와 시간 조율 보기가 이 주소를 씁니다. 만들면 그 조율 화면(`/schedule/:id`)으로 갑니다.
 */
export function PollCreateHost({ researchId }: { researchId: string }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [at, setAt] = useState<number | null>(null);
  const [initialTitle, setInitialTitle] = useState("");
  useEffect(() => {
    if (!newPollRequest(location.search)) return;
    const params = new URLSearchParams(location.search);
    setInitialTitle(params.get("title") ?? "");
    setAt(Date.now());
    navigate(
      {
        pathname: location.pathname,
        search: withoutNewPoll(location.search),
        hash: location.hash,
      },
      { replace: true, state: location.state },
    );
  }, [location.search, researchId]);
  if (at === null) return null;
  return (
    <PollCreate
      key={at}
      open
      initialTitle={initialTitle}
      onClose={() => setAt(null)}
      researchId={researchId}
    />
  );
}

export function PollCreate({
  open,
  onClose,
  researchId,
  initialTitle = "",
}: {
  open: boolean;
  onClose: () => void;
  researchId: string;
  initialTitle?: string;
}) {
  const { action } = useExperience(),
    navigate = useNavigate(),
    [title, setTitle] = useState(initialTitle),
    [emails, setEmails] = useState(""),
    [options, setOptions] = useState([{ id: uid(), start: "", end: "" }]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [titleError, setTitleError] = useState(""),
    [emailError, setEmailError] = useState(""),
    [slotErrors, setSlotErrors] = useState<Record<string, string>>({});
  const optionLimitReason = useDisabledReason(
    options.length >= POLL_OPTION_LIMIT &&
      t("후보 시간은 {count}개까지 넣을 수 있어요.", {
        count: POLL_OPTION_LIMIT,
      }),
  );
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v && !busy) onClose();
      }}
    >
      <DialogContent showCloseButton={false} className="rms-dialog">
        <DialogHeader>
          <DialogTitle>{t("미팅 시간 조율")}</DialogTitle>
          <DialogDescription>
            {t(
              "참석자에게 마진 알림을 보내요. 이메일은 보내지 않아요.",
            )}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          data-own-validation
          onSubmit={async (e) => {
            e.preventDefault();
            const checked = validatePollDraft({ title, emails, options });
            setTitleError(checked.titleError);
            setEmailError(checked.emailError);
            setSlotErrors(checked.slotErrors);
            if (!checked.valid) {
              setError("");
              return;
            }
            setBusy(true);
            setError("");
            try {
              const p = await action<MeetingPoll>("rms_poll_action", {
                action: "create",
                researchId,
                title: title.trim(),
                emails: checked.parsedEmails,
                options: checked.parsedOptions,
              });
              onClose();
              navigate(`/schedule/${p.id}`);
            } catch (e) {
              setError(friendlyError(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <DialogBody>
            <label className="field">
              {t("미팅 제목")}
              <Input
                required
                value={title}
                aria-invalid={titleError ? true : undefined}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (titleError) setTitleError("");
                }}
                maxLength={200}
              />
              {titleError && (
                <p className="rms-error" role="alert">
                  {titleError}
                </p>
              )}
            </label>
            <label className="field">
              {t("참석자 이메일")}
              <Input
                required
                value={emails}
                aria-invalid={emailError ? true : undefined}
                onChange={(e) => {
                  setEmails(e.target.value);
                  if (emailError) setEmailError("");
                }}
                placeholder={t("쉼표로 구분해 입력")}
              />
              <small>
                {t(
                  "마진 계정이 있는 사람만, 20명까지 초대해요. 공동연구자가 아니면 연구 이름과 미팅 제목, 후보 시간과 응답만 보여요.",
                )}
              </small>
              {emailError && (
                <p className="rms-error" role="alert">
                  {emailError}
                </p>
              )}
            </label>
            <p className="schedule-options-head">
              <strong>{t("후보 시간")}</strong>
              {t("한국 시간")}
            </p>
            {options.map((o, i) => (
              <div className="schedule-option-input" key={o.id}>
                {/* 후보가 하나면 이름을 붙일 것이 없어요. */}
                {options.length > 1 && (
                  <div className="schedule-option-head">
                    <strong>{t("후보 {n}", { n: i + 1 })}</strong>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setOptions(options.filter((v) => v.id !== o.id));
                        setSlotErrors((prev) => {
                          const next = { ...prev };
                          delete next[o.id];
                          return next;
                        });
                      }}
                    >
                      {t("후보 제거")}
                    </Button>
                  </div>
                )}
                <div className="schedule-option-field">
                  <span>{t("시작")}</span>
                  <DateTimeField
                    label={t("후보 {n} 시작", { n: i + 1 })}
                    required
                    value={o.start}
                    onChange={(startValue) => {
                      setOptions(
                        options.map((v) =>
                          v.id === o.id ? { ...v, start: startValue } : v,
                        ),
                      );
                      if (slotErrors[o.id]) {
                        setSlotErrors((prev) => {
                          const next = { ...prev };
                          delete next[o.id];
                          return next;
                        });
                      }
                    }}
                  />
                </div>
                <div className="schedule-option-field">
                  <span>{t("종료")}</span>
                  <DateTimeField
                    label={t("후보 {n} 종료", { n: i + 1 })}
                    required
                    value={o.end}
                    onChange={(endValue) => {
                      setOptions(
                        options.map((v) =>
                          v.id === o.id ? { ...v, end: endValue } : v,
                        ),
                      );
                      if (slotErrors[o.id]) {
                        setSlotErrors((prev) => {
                          const next = { ...prev };
                          delete next[o.id];
                          return next;
                        });
                      }
                    }}
                  />
                </div>
                {slotErrors[o.id] && (
                  <p className="rms-error" role="alert">
                    {slotErrors[o.id]}
                  </p>
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              disabled={options.length >= POLL_OPTION_LIMIT}
              aria-describedby={optionLimitReason.describedBy}
              onClick={() =>
                setOptions([...options, { id: uid(), start: "", end: "" }])
              }
            >
              <Icon name="plus" size={16} />
              {t("후보 추가")}
            </Button>
            {optionLimitReason.node}
            {error && (
              <p className="rms-error" role="alert">
                {error}
              </p>
            )}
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
            <Button type="submit" disabled={busy}>
              {busy ? t("보내는 중") : t("응답 요청 보내기")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
