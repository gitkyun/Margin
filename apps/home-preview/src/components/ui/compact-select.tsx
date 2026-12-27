import { useState, type ComponentProps, type ReactNode } from "react";
import { Popover, Select } from "radix-ui";
import { Command } from "cmdk";
import { t } from "@/lib/i18n";
import { commandFilter } from "@/lib/hangul-search";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/icons";
import { Press } from "./press";
import "./compact-select.css";

const EMPTY_VALUE = "__margin_empty__";

export interface CompactSelectOption {
  value: string;
  label: string;
}

export interface CompactSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly CompactSelectOption[];
  label: string;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  fullWidth?: boolean;
}

/**
 * 사이드 패널(항목 상세·결정·질문)처럼 32px 높이가 필요한 좁은 곳의 선택 상자.
 * Radix Select 기반이며 빈 문자열 값은 내부 센티널로 변환해 안전하게 처리합니다.
 */
export function CompactSelect({
  value,
  onChange,
  options,
  label,
  placeholder = t("선택"),
  disabled = false,
  id,
  className,
  fullWidth = false,
}: CompactSelectProps) {
  const current = options.find((o) => o.value === value);
  const encodedValue = value === "" ? EMPTY_VALUE : value;
  const hasMatchingOption = options.some((o) => o.value === value);

  return (
    <Select.Root
      value={hasMatchingOption ? encodedValue : undefined}
      onValueChange={(next) => onChange(next === EMPTY_VALUE ? "" : next)}
      disabled={disabled}
    >
      <Select.Trigger
        id={id}
        className={cn(
          "compact-select-trigger",
          fullWidth && "is-full",
          className,
        )}
        aria-label={current ? `${label}, ${current.label}` : label}
        data-draft-value={value}
      >
        <span
          className={cn(
            "compact-select-value",
            !current && "is-placeholder",
          )}
        >
          <Select.Value placeholder={placeholder}>
            {current?.label ?? placeholder}
          </Select.Value>
        </span>
        <Select.Icon className="compact-select-chevron" aria-hidden="true">
          <Icon name="chevron-down" size={14} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          className="compact-select-content"
          position="popper"
          sideOffset={8}
          collisionPadding={12}
        >
          <Select.Viewport className="compact-select-viewport">
            {options.map((option) => {
              const itemValue =
                option.value === "" ? EMPTY_VALUE : option.value;
              return (
                <Select.Item
                  key={itemValue}
                  value={itemValue}
                  className="compact-select-item"
                >
                  <Select.ItemText>
                    <span className="compact-select-item-label">
                      {option.label}
                    </span>
                  </Select.ItemText>
                  <Select.ItemIndicator className="compact-select-check">
                    <Icon name="check" size={14} />
                  </Select.ItemIndicator>
                </Select.Item>
              );
            })}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

/**
 * 선택 상자와 나란히 서는 같은 모양의 단추. 목록을 열지 않고 아래를 펼치거나(aria-expanded) 다른 화면으로 갈 때 씁니다.
 */
export function CompactButton({
  icon = "chevron-down",
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Press>, "children"> & { icon?: string; children: ReactNode }) {
  return (
    <Press {...props} className={cn("compact-select-trigger", className)}>
      <span className="compact-select-value">{children}</span>
      <span className="compact-select-chevron" aria-hidden="true">
        <Icon name={icon} size={14} />
      </span>
    </Press>
  );
}

export interface CompactComboboxProps extends CompactSelectProps {
  /** 검색 칸 표시 여부. 기본은 항목이 6개 이상일 때 자동으로 켭니다. */
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
}

/**
 * 항목이 길어지는 좁은 패널 선택 상자(피드백 잇기, 연결 글, 나온 기록, 이전 결정).
 * Radix Popover + cmdk + es-hangul 초성 검색을 씁니다.
 */
export function CompactCombobox({
  value,
  onChange,
  options,
  label,
  placeholder = t("선택"),
  searchPlaceholder = t("찾기"),
  emptyText = t("일치하는 항목이 없어요."),
  disabled = false,
  id,
  className,
  fullWidth = false,
  searchable,
}: CompactComboboxProps) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  const showSearch = searchable ?? options.length >= 6;
  const displayText = current ? current.label : placeholder;
  const isPlaceholder = !current || (value === "" && current.value === "");

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-label={current ? `${label}, ${current.label}` : label}
          disabled={disabled}
          data-draft-value={value}
          className={cn(
            "compact-select-trigger",
            fullWidth && "is-full",
            className,
          )}
        >
          <span
            className={cn(
              "compact-select-value",
              isPlaceholder && "is-placeholder",
            )}
          >
            {displayText}
          </span>
          <span className="compact-select-chevron" aria-hidden="true">
            <Icon name="chevron-down" size={14} />
          </span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="compact-combobox-content"
          align="start"
          sideOffset={8}
          collisionPadding={12}
          onKeyDown={(event) => {
            if (event.key === "Escape") event.stopPropagation();
          }}
        >
          <Command label={searchPlaceholder} filter={commandFilter} loop>
            {showSearch && (
              <div className="compact-combobox-search">
                <Icon name="search" size={14} />
                <Command.Input
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                />
              </div>
            )}
            <Command.List className="compact-combobox-list">
              <Command.Empty className="compact-combobox-empty">
                {emptyText}
              </Command.Empty>
              {options.map((option) => {
                const itemValue =
                  option.value === "" ? EMPTY_VALUE : option.value;
                const selected = option.value === value;
                return (
                  <Command.Item
                    key={itemValue}
                    value={itemValue}
                    keywords={[option.label]}
                    className={cn(
                      "compact-combobox-item",
                      selected && "is-selected",
                    )}
                    onSelect={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                  >
                    <span className="compact-combobox-item-label">
                      {option.label}
                    </span>
                    {selected && (
                      <span className="compact-select-check" aria-hidden="true">
                        <Icon name="check" size={14} />
                      </span>
                    )}
                  </Command.Item>
                );
              })}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
