import type { ReactNode } from "react";
import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { cn } from "@/lib/utils";
import "./ds.css";

export type AccordionItemData = {
  value: string;
  title: ReactNode;
  content: ReactNode;
};

/**
 * 아코디언. 접힌 항목은 옅은 알약, 펼치면 흰 카드로 떠오릅니다(Liquid Glass UI GlassAccordion의 Part 동작).
 * 자주 묻는 질문, 설정의 자세히 보기처럼 ‘여러 개 중 몇 개를 펼치는’ 곳에 씁니다.
 * 한 덩어리를 접고 펴는 곳은 Disclosure를 씁니다.
 *
 * 키보드·aria-expanded·접힌 내용의 페이지 내 검색은 Base UI Accordion이 맡습니다.
 */
export function Accordion({
  items,
  multiple = false,
  defaultValue,
  className,
}: {
  items: AccordionItemData[];
  /** 여러 개를 동시에 펼칠지 */
  multiple?: boolean;
  defaultValue?: string[];
  className?: string;
}) {
  return (
    <BaseAccordion.Root
      className={cn("ds-accordion", className)}
      multiple={multiple}
      defaultValue={defaultValue}
    >
      {items.map((item) => (
        <BaseAccordion.Item
          key={item.value}
          value={item.value}
          className="ds-accordion-item"
        >
          <BaseAccordion.Header className="ds-accordion-header">
            <BaseAccordion.Trigger className="ds-accordion-trigger">
              {item.title}
              <span className="ds-accordion-sign" aria-hidden="true" />
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel className="ds-accordion-panel" hiddenUntilFound>
            <div>{item.content}</div>
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
}
