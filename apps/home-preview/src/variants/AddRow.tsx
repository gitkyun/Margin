import { useRef, useState } from "react";
import { t } from "@/lib/i18n";
import { Icon } from "@/components/icons";
import { Press } from "@/components/ui/press";
import { QuickTaskInput } from "@/components/tasks/TaskRow";

/** 목록 끝에서 바로 적는 할 일 줄. 누르면 그 자리가 입력칸이 되고, 연달아 적을 수 있습니다. */
export function AddRow({ className, onAdd }: { className: string; onAdd(title: string): Promise<void> }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  if (open)
    return (
      <div className={`${className} is-open`}>
        <QuickTaskInput
          onAdd={onAdd}
          onClose={() => {
            setOpen(false);
            requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
          }}
        />
      </div>
    );
  return (
    <Press ref={opener} className={className} onClick={() => setOpen(true)}>
      <Icon name="plus" size={18} />
      {t("할 일 추가")}
    </Press>
  );
}
