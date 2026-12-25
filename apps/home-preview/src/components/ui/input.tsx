import {
  cloneElement,
  useId,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  FormControl,
  FormControlLabel,
  FormControlMessage,
  FormControlNegativeMessage,
  SearchField as MontageSearchField,
  TextField,
  TextFieldButton,
} from "@montage-ui/core";
import { t } from "@/lib/i18n";
import { chainHandlers, useInvalidMessage } from "@/lib/form-validation";
import "./search-field.css";

type FieldChildProps = Pick<
  ComponentProps<"input">,
  "id" | "aria-describedby" | "aria-invalid" | "onInvalid" | "onInput"
> & { value?: unknown; maxLength?: number };

/** 한도의 90%를 넘기면 남은 길이를 알려요. 붙여 넣은 글이 조용히 잘리지 않게 합니다. */
function lengthNote({ value, maxLength }: FieldChildProps) {
  if (!maxLength || typeof value !== "string") return undefined;
  if (value.length < maxLength * 0.9) return undefined;
  return value.length < maxLength
    ? t("{count}자까지 쓸 수 있어요. 지금 {now}자예요.", {
        count: maxLength.toLocaleString(),
        now: value.length.toLocaleString(),
      })
    : t("{count}자까지만 쓸 수 있어요. 넘친 글은 들어가지 않아요.", {
        count: maxLength.toLocaleString(),
      });
}

export function FormField({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactElement<FieldChildProps>;
}) {
  const generated = useId();
  const id = children.props.id ?? generated;
  const limit = lengthNote(children.props);
  const hintId = hint || limit ? `${id}-hint` : undefined;
  const errorId = `${id}-error`;
  // 화면이 준 오류가 먼저, 없으면 브라우저 검사(필수 칸 등) 오류를 칸 아래에 보여 줍니다(QA-43).
  const invalid = useInvalidMessage(children.props.value);
  const shown = error || invalid.message || undefined;
  const describedBy =
    [children.props["aria-describedby"], shown && errorId, hintId]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <FormControl className="field">
      <FormControlLabel htmlFor={id} className="field-label">
        {label}
        {required && (
          <span aria-hidden="true" className="required-mark">
            {" "}
            *
          </span>
        )}
      </FormControlLabel>
      {cloneElement(children, {
        id,
        "aria-describedby": describedBy,
        "aria-invalid": shown ? true : children.props["aria-invalid"],
        onInvalid: chainHandlers(children.props.onInvalid, invalid.onInvalid),
        onInput: chainHandlers(children.props.onInput, invalid.onInput),
      })}
      <FormControlNegativeMessage
        id={errorId}
        role={shown ? "alert" : undefined}
        aria-live="polite"
        className={shown ? undefined : "sr-only"}
      >
        <span>{shown}</span>
      </FormControlNegativeMessage>
      {(hint || limit) && (
        <FormControlMessage id={hintId}>{limit ?? hint}</FormControlMessage>
      )}
    </FormControl>
  );
}

/** 입력 칸 안 오른쪽 단추. 꺼진 이유는 칸 아래 안내로 알립니다. */
export const InputButton = TextFieldButton;

function configureSearchReset(wrapper: HTMLDivElement | null) {
  // Montage 4.2.0 does not expose accessibility props for its reset button.
  const reset = wrapper?.querySelector<HTMLButtonElement>(
    '[data-role="search-field-reset"] button',
  );
  if (!reset) return;
  reset.setAttribute("aria-label", t("검색어 지우기"));
  reset.tabIndex = 0;
}

export function SearchField(
  props: Omit<ComponentProps<typeof MontageSearchField>, "wrapperRef">,
) {
  return (
    <MontageSearchField
      size="medium"
      variant="outlined"
      {...props}
      wrapperRef={configureSearchReset}
    />
  );
}

/**
 * 마진 공통 한 줄 입력. 모양은 Montage TextField(높이 48)가 맡습니다.
 *
 * - `className`·`style`은 바깥 테두리(wrapper)에, 나머지 속성은 안쪽
 *   `<input>`에 붙습니다. 화면 CSS에서 입력 자체가 아니라 상자 배치만
 *   다룹니다.
 * - `aria-invalid`가 참이면 Montage의 오류(negative) 상태로 그립니다.
 * - 안쪽은 그대로 네이티브 `<input>`이라 FormNavigationGuard·IME 처리와
 *   폼 제출 동작이 바뀌지 않습니다.
 */
export function Input({
  ref,
  size: _size,
  fieldSize = "large",
  ...props
}: ComponentProps<"input"> & {
  /** Montage 크기: large 48px(폼 기본), medium 40px(목록 위 도구 줄) */
  fieldSize?: "large" | "medium";
  /** 칸 오른쪽에 붙는 단추(InputButton). 이 칸 하나만 보내는 짧은 폼에 씁니다. */
  trailingButton?: ReactNode;
}) {
  const invalid =
    props["aria-invalid"] === true || props["aria-invalid"] === "true";
  return (
    <TextField
      ref={ref}
      size={fieldSize}
      status={invalid ? "negative" : "normal"}
      data-slot="input"
      {...(props as Record<string, unknown>)}
    />
  );
}
