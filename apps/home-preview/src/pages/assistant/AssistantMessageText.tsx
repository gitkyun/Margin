import { useMemo, type ComponentProps } from "react";
import Markdown from "react-markdown";
import { WebGroundedText, type WebGroundingData } from "./WebGroundedText";
import AICitations from "@/components/kokonut/ai-citations";
import { Icon } from "@/components/icons";
import { t } from "@/lib/i18n";
import { sourcePageLabel } from "@/lib/assistant-source";
import type { AIContext } from "@/lib/domain";
import {
  sourceIcon,
  sourceKindLabel,
  sourceTitle,
} from "@/lib/ai-source-links";
interface AssistantMessageTextProps {
  text: string;
  contexts: AIContext[];
  onOpenSources?: (index?: number) => void;
  /** 근거 기록으로 가는 앱 안 주소. 없으면 링크 없이 보낸 근거 보기로 엽니다. */
  sourceHref?: (context: AIContext) => string | undefined;
  webGrounding?: WebGroundingData;
}
const CITATION_PATTERN = /\[근거\s*(\d+)\]/g;
const CITATION_HREF = /^#cite-(\d+)$/;
const ALLOWED_ELEMENTS = [
  "p",
  "br",
  "strong",
  "em",
  "del",
  "code",
  "pre",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
];
/** 근거 표식 뒤에 온 문장 부호를 앞으로 옮깁니다. '이어져요 [칩].'처럼 마침표가 칩 뒤에 홀로 남지 않게 합니다. */
const CITATION_BEFORE_PUNCTUATION = /[ \t]*((?:\[근거\s*\d+\][ \t]*)+)([.!?。！？]+)/g;
export function citationsToLinks(text: string): string {
  return text.replace(CITATION_BEFORE_PUNCTUATION, "$2 $1").replace(
    CITATION_PATTERN,
    (_, n: string) => `[근거 ${n}](#cite-${n})`, // i18n-ignore: protocol
  ); // i18n-ignore: 모델과 맞춘 표식
}
/** 원본 인용 칩·한 개의 움직이는 미리보기·출처 스택을 실제 근거와 Markdown에 연결합니다. */
export function AssistantMessageText({
  text,
  contexts,
  onOpenSources,
  sourceHref,
  webGrounding,
}: AssistantMessageTextProps) {
  const markdown = useMemo(() => citationsToLinks(text), [text]);
  const cited = [
    ...new Set(
      [...text.matchAll(CITATION_PATTERN)]
        .map((match) => Number(match[1]) - 1)
        .filter((index) => !!contexts[index]),
    ),
  ];
  if (webGrounding)
    return <WebGroundedText text={text} grounding={webGrounding} />;
  return (
    <div className="ai-message-content">
      <div className="ai-message-body">
        <AICitations
          className="max-w-none"
          parts={cited.map((index) => ({ text: "", cite: [String(index)] }))}
          sources={cited.map((index) => {
            const context = contexts[index];
            const kind = sourceKindLabel(context.kind);
            return {
              id: String(index),
              title: sourceTitle(context),
              // 앱 안 기록 주소. 갈 곳이 없으면 빈 주소로 두고 누르면 보낸 근거를 보여 줍니다.
              url: sourceHref?.(context) ?? "",
              site: kind,
              meta: sourcePageLabel(context)
                ? `${kind} · ${sourcePageLabel(context)}`
                : kind,
              icon: <Icon name={sourceIcon(context.kind)} size={12} />,
              snippet: context.text?.trim(),
            };
          })}
          onOpenSource={(id) => onOpenSources?.(Number(id))}
          renderAnswer={(citation) => (
            <div className="ai-markdown">
              <Markdown
                allowedElements={ALLOWED_ELEMENTS}
                unwrapDisallowed
                components={{
                  a({ href, children }: ComponentProps<"a">) {
                    const cite = CITATION_HREF.exec(href ?? "");
                    if (cite) {
                      const index = Number(cite[1]) - 1;
                      const part = cited.indexOf(index);
                      return part < 0 ? (
                        <>{`[근거 ${index + 1}]` /* i18n-ignore: protocol */}</>
                      ) : (
                        citation(part)
                      ); // i18n-ignore: 모델과 맞춘 표식
                    }
                    return (
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        {children}
                      </a>
                    );
                  },
                }}
              >
                {markdown}
              </Markdown>
            </div>
          )}
        />
      </div>
    </div>
  );
}
