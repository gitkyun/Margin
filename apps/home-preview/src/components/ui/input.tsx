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
} from "@montage-ui/core";
import { t } from "@/lib/i18n";
import "./search-field.css";

type FieldChildProps = Pick<
  ComponentProps<"input">,
  "id" | "aria-describedby" | "aria-invalid"
>;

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
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = `${id}-error`;
  const describedBy =
    [children.props["aria-describedby"], error && errorId, hintId]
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
        "aria-invalid": error ? true : children.props["aria-invalid"],
      })}
      <FormControlNegativeMessage
        id={errorId}
        role={error ? "alert" : undefined}
        aria-live="polite"
        className={error ? undefined : "sr-only"}
      >
        <span>{error}</span>
      </FormControlNegativeMessage>
      {hint && <FormControlMessage id={hintId}>{hint}</FormControlMessage>}
    </FormControl>
  );
}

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
