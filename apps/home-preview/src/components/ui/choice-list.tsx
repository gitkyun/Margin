import type { ReactNode } from "react";
import { RadioGroup, RadioGroupItem } from "@montage-ui/core";

export interface ChoiceOption {
  value: string;
  title: ReactNode;
  meta?: ReactNode;
  /** 고를 수 없는 줄(예: 지난 차수에 보낸 파일). 이유는 meta에 적습니다. */
  disabled?: boolean;
}

/**
 * 하나를 고르는 목록(검토받을 PDF 고르기, 이을 할 일 고르기). 줄 전체가 라디오의 이름표이고,
 * 고른 줄은 옅은 브랜드 채움입니다(ds.css `.ds-choices`). 라디오 모양은 Montage RadioGroup이 맡습니다.
 */
export function ChoiceList({
  name,
  label,
  value,
  onChange,
  options,
  disabled = false,
}: {
  /** 같은 화면의 다른 목록과 겹치지 않는 이름. 줄마다 `${name}-${value}` id를 만듭니다. */
  name: string;
  label: string;
  value: string;
  onChange(value: string): void;
  options: ChoiceOption[];
  disabled?: boolean;
}) {
  return (
    <RadioGroup
      name={name}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      aria-label={label}
      className="ds-choices"
    >
      {options.map((option) => {
        const id = `${name}-${option.value}`;
        return (
          <label
            key={option.value}
            htmlFor={id}
            className="ds-choice"
            data-selected={value === option.value || undefined}
            data-disabled={option.disabled || undefined}
          >
            <RadioGroupItem
              id={id}
              value={option.value}
              size="small"
              disabled={disabled || option.disabled}
            />
            <span className="ds-row-body">
              <span className="ds-row-title">{option.title}</span>
              {option.meta ? (
                <span className="ds-row-meta">{option.meta}</span>
              ) : null}
            </span>
          </label>
        );
      })}
    </RadioGroup>
  );
}
