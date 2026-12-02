import { useCallback, useRef, useState, type ReactNode } from "react";
import {
  Alert,
  AlertActionArea,
  AlertActionAreaButton,
  AlertContainer,
  AlertContent,
  AlertDescription,
  AlertDimmer,
  AlertHeading,
} from "@montage-ui/core";
import { t } from "@/lib/i18n";
import { useFocusReturn } from "@/components/ui/dialog";

export interface ConfirmOptions {
  title: string;
  description?: string;
  /** 확인 버튼 이름. 무엇을 하는지 동사로 씁니다(예: '초대 취소'). */
  confirmLabel: string;
  /** 되돌리기 어려운 동작이면 빨간 버튼으로 둡니다. */
  destructive?: boolean;
  /** 취소 버튼 이름. 기본은 '취소'입니다(예: '계속 작성'). */
  cancelLabel?: string;
}

/**
 * 확인 창 본체(Montage Alert). `useConfirm`이 쓰고, 이미 열림 상태를 따로 들고 있는
 * 화면(예: FormDialog의 '저장하지 않고 닫을까요?')은 이것을 직접 씁니다.
 * 닫히는 동안에도 마지막 문구를 보여 줘서 내용이 먼저 사라지지 않게 합니다.
 *
 * 버튼은 [취소](assistive) [동사](기본 또는 negative), 오른쪽 끝 정렬입니다.
 * 유리 재질과 열림·닫힘 움직임은 design/glass-overlays.css가 data-slot="alert-content"로 입힙니다.
 */
export function ConfirmAlert({
  open,
  options,
  onResult,
}: {
  open: boolean;
  options: ConfirmOptions | null;
  /** true는 확인 버튼, false는 취소 버튼·Esc·바깥 누르기입니다. */
  onResult: (confirmed: boolean) => void;
}) {
  const lastOptions = useRef<ConfirmOptions | null>(null);
  if (options) lastOptions.current = options;
  const shown = options ?? lastOptions.current;
  useFocusReturn(open);
  return (
    <Alert
      open={open}
      onOpenChange={(next) => {
        if (!next) onResult(false);
      }}
    >
      <AlertContainer
        data-slot="alert-content"
        dimmer={<AlertDimmer className="glass-overlay-dimmer" />}
      >
        <AlertContent>
          <AlertHeading>{shown?.title}</AlertHeading>
          {shown?.description && (
            <AlertDescription>{shown.description}</AlertDescription>
          )}
        </AlertContent>
        <AlertActionArea>
          <AlertActionAreaButton
            variant="assistive"
            onClick={() => onResult(false)}
          >
            {shown?.cancelLabel ?? t("취소")}
          </AlertActionAreaButton>
          <AlertActionAreaButton
            variant={shown?.destructive ? "negative" : "normal"}
            onClick={() => onResult(true)}
          >
            {shown?.confirmLabel}
          </AlertActionAreaButton>
        </AlertActionArea>
      </AlertContainer>
    </Alert>
  );
}

/**
 * 브라우저 기본 confirm 대신 쓰는 확인 창(감사 B6).
 * `const [confirmDialog, confirm] = useConfirm();` 후 화면에 `{confirmDialog}`를 두고
 * `if (!(await confirm({...}))) return;`처럼 씁니다.
 */
export function useConfirm(): [
  ReactNode,
  (options: ConfirmOptions) => Promise<boolean>,
] {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);
  const close = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  }, []);
  const ask = useCallback((next: ConfirmOptions) => {
    resolver.current?.(false);
    setOptions(next);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);
  const element = (
    <ConfirmAlert open={options !== null} options={options} onResult={close} />
  );
  return [element, ask];
}
