import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigationGuard } from "@/lib/navigation-guard";
import { t } from "@/lib/i18n";

/**
 * 이름은 평소에 큰 글자로 보이고, 연필을 누르면 그 자리에서 바뀝니다.
 * 내 이름과 연구 도우미 이름이 함께 씁니다. Enter 저장, Esc 취소.
 */
export function InlineName({
  value,
  fallback,
  label,
  editLabel,
  hint,
  maxLength,
  required = false,
  align = "start",
  disabled = false,
  onSave,
}: {
  value: string;
  /** 비어 있을 때 보일 이름 */
  fallback?: string;
  /** 입력 칸 이름 */
  label: string;
  /** 연필 단추 이름 */
  editLabel: string;
  /** 바꾸는 동안만 보이는 설명 */
  hint?: string;
  maxLength: number;
  required?: boolean;
  align?: "start" | "center";
  disabled?: boolean;
  /** 저장했으면 true. 실패하면 적던 글을 그대로 둡니다. */
  onSave: (next: string) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const edit = useRef<HTMLButtonElement>(null);
  const back = useRef(false);
  const next = draft.trim();
  const same = next === value.trim();
  const guard = useNavigationGuard({ dirty: editing && !same, busy, label });

  useEffect(() => {
    if (editing) input.current?.select();
    else if (back.current) {
      back.current = false;
      edit.current?.focus();
    }
  }, [editing]);

  function close() {
    back.current = true;
    setDraft(value);
    setEditing(false);
  }
  async function save() {
    if (busy || (required && !next)) return;
    if (same) {
      close();
      return;
    }
    setBusy(true);
    const ok = await onSave(next);
    setBusy(false);
    if (!ok) return;
    guard.clear();
    back.current = true;
    setEditing(false);
  }

  if (!editing)
    return (
      <div className="set-name" data-align={align}>
        <strong className="set-name-value">{value.trim() || fallback}</strong>
        <span className="set-name-edit">
          <Button
            ref={edit}
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={editLabel}
            title={editLabel}
            disabled={disabled}
            onClick={() => {
              setDraft(value);
              setEditing(true);
            }}
          >
            <Icon name="edit" size={16} />
          </Button>
        </span>
      </div>
    );
  return (
    <form
      noValidate
      className="set-name-form"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      onKeyDown={(event) => {
        // 창이 닫히지 않게 이름 바꾸기만 취소합니다.
        if (event.key !== "Escape" || busy) return;
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
    >
      <div className="set-name-line">
        <div className="set-name-input">
          <Input
            ref={input}
            autoFocus
            fieldSize="medium"
            aria-label={label}
            value={draft}
            maxLength={maxLength}
            required={required}
            disabled={busy}
            placeholder={fallback}
            onChange={(event) => setDraft(event.target.value)}
          />
        </div>
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={close}>
          {t("취소")}
        </Button>
        <Button type="submit" size="sm" disabled={busy || (required && !next)}>
          {busy ? t("저장 중") : t("저장")}
        </Button>
      </div>
      {hint && <p className="set-row-hint">{hint}</p>}
    </form>
  );
}
