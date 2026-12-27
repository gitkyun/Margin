import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PasswordStrength } from "@/components/PasswordStrength";
import { useDisabledReason } from "@/components/common";
import { SettingsRow } from "@/components/settings/settings-parts";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { changeAccountPassword } from "@/lib/password-change";
import { MIN_PASSWORD_LENGTH, PASSWORD_HELP } from "@/lib/password-policy";
import { assertConnected, friendlyError } from "@/lib/supabase";
import { useWorkspace } from "@/lib/workspace";

type AuthSupport = "checking" | "email" | "social" | "preview";

/** 설정 › 프로필의 비밀번호 한 줄. 평소에는 접혀 있고, '바꾸기'를 누르면 그 자리에서 칸이 펼쳐집니다. */
export function PasswordRow() {
  const { user, mode } = useWorkspace();
  const [support, setSupport] = useState<AuthSupport>(
    mode === "connected" ? "checking" : "preview",
  );
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (mode !== "connected") {
      setSupport("preview");
      return;
    }
    let alive = true;
    void assertConnected()
      .auth.getUser()
      .then(({ data }) => {
        if (!alive) return;
        const authUser = data.user;
        const providers = Array.isArray(authUser?.app_metadata?.providers)
          ? (authUser.app_metadata.providers as string[])
          : [];
        const hasEmailIdentity =
          providers.includes("email") ||
          authUser?.app_metadata?.provider === "email" ||
          (authUser?.identities ?? []).some((i) => i.provider === "email");
        setSupport(hasEmailIdentity ? "email" : "social");
      })
      .catch(() => {
        if (alive) setSupport("email");
      });
    return () => {
      alive = false;
    };
  }, [mode, user.id]);

  const hint =
    support === "preview"
      ? t("미리보기에서는 비밀번호를 바꿀 수 없어요.")
      : support === "social"
        ? t("소셜 로그인 계정은 여기서 비밀번호를 바꿀 수 없어요.")
        : undefined;
  return (
    <>
      <SettingsRow label={t("비밀번호")} hint={hint}>
        {support === "email" && !open && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={t("비밀번호 바꾸기")}
            onClick={() => setOpen(true)}
          >
            {t("바꾸기")}
          </Button>
        )}
      </SettingsRow>
      {support === "email" && open && <PasswordForm onDone={() => setOpen(false)} />}
    </>
  );
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const { user } = useWorkspace();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const missing = !current || !next || !confirmation;
  const formRef = useRef<HTMLFormElement>(null);
  const currentRef = useRef<HTMLInputElement>(null);
  // 첫 칸에 초점을 두되 화면은 꼭 필요한 만큼만 움직여, 위의 프로필 머리가 잘리지 않게 합니다.
  useEffect(() => {
    currentRef.current?.focus({ preventScroll: true });
    formRef.current?.scrollIntoView?.({ block: "nearest" });
  }, []);
  const reason = useDisabledReason(
    !busy && missing && t("세 칸을 모두 입력하면 비밀번호를 바꿀 수 있어요."),
  );

  async function submit() {
    if (busy || missing) return;
    setError("");
    if (next.length < MIN_PASSWORD_LENGTH) {
      setError(t("새 비밀번호는 8자 이상으로 입력해 주세요."));
      return;
    }
    if (next !== confirmation) {
      setError(t("새 비밀번호 확인이 일치하지 않아요."));
      return;
    }
    if (current === next) {
      setError(t("현재 비밀번호와 다른 비밀번호를 입력해 주세요."));
      return;
    }
    setBusy(true);
    try {
      await changeAccountPassword(user, current, next, confirmation);
      toast.success(t("비밀번호를 바꿨어요."));
      onDone();
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  }

  return (
    <form
      ref={formRef}
      noValidate
      className="password-form"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <FormField label={t("현재 비밀번호")}>
        <Input
          ref={currentRef}
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          required
          disabled={busy}
        />
      </FormField>
      <FormField label={t("새 비밀번호")} hint={next ? undefined : PASSWORD_HELP}>
        <Input
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          minLength={MIN_PASSWORD_LENGTH}
          required
          disabled={busy}
        />
      </FormField>
      {next && <PasswordStrength value={next} />}
      <FormField label={t("새 비밀번호 확인")}>
        <Input
          type="password"
          autoComplete="new-password"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          required
          disabled={busy}
        />
      </FormField>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="password-form-actions">
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onDone}>
          {t("취소")}
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={busy || missing}
          aria-describedby={reason.describedBy}
        >
          {busy ? t("변경 중") : t("비밀번호 변경")}
        </Button>
      </div>
      {reason.node}
    </form>
  );
}
