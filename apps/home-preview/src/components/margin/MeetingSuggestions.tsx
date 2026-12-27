import type { ReactNode } from "react";
import type { SuggestionGroup } from "@/lib/organize-suggestions";
import { Baseline, usePaper } from "./Paper";
import { t } from "@/lib/i18n";
import { useNoteAlignment } from "./useNoteAlignment";

/** 새 메모에서 위치가 달라졌다면 인용이 딱 한 번 나올 때만 다시 짚습니다. */
function locate(memo: string, group: SuggestionGroup) {
  const { sourceKind, sourceStart, sourceEnd, sourceQuote } = group.lead.candidate;
  if (sourceKind === "transcript" || !sourceQuote?.trim()) return [];
  const first = memo.indexOf(sourceQuote);
  if (first < 0) return [];
  const exact = sourceStart != null && sourceEnd != null && sourceStart >= 0 &&
    sourceEnd <= memo.length && memo.slice(sourceStart, sourceEnd) === sourceQuote;
  if (!exact && memo.lastIndexOf(sourceQuote) !== first) return [];
  const start = exact ? sourceStart : first;
  return [{ group, start, end: start + sourceQuote.length }];
}

export function MeetingSuggestions({ memo, groups, children }: {
  memo: string;
  groups: SuggestionGroup[];
  children: (group: SuggestionGroup, placed: boolean) => ReactNode;
}) {
  const open = usePaper() === "open";
  const located = open
    ? groups.flatMap((group) => locate(memo, group)).sort((a, b) => a.start - b.start)
    : [];
  const sheet = useNoteAlignment(located.length > 0);
  const rest = groups.filter((item) => !located.some(({ group }) => group === item))
    .map((item) => children(item, false));
  if (!located.length) return open ? <div className="proposal-grid">{rest}</div> : rest;
  const cuts = [...new Set([0, ...located.flatMap(({ start, end }) => [start, end]), memo.length])]
    .sort((a, b) => a - b);
  return (
      <div className="proposal-sheet" ref={sheet}>
        <div>
          <h3>{t("미팅 메모")}</h3>
          <div className="proposal-memo">
            {cuts.slice(0, -1).map((at, index) => {
              const ids = located.filter(({ start }) => start === at).map(({ group }) => group.lead.id);
              const cited = located.some(({ start, end }) => at >= start && at < end);
              const Part = cited ? "mark" : "span";
              return (
                <Part key={at}>
                  {!!ids.length && <Baseline source={ids.join(" ")} />}
                  {memo.slice(at, cuts[index + 1])}
                </Part>
              );
            })}
          </div>
        </div>
        <div className="proposal-notes">
          {located.map(({ group }) => (
            <div key={group.lead.id} data-note-id={group.lead.id}>{children(group, true)}</div>
          ))}
          {rest}
        </div>
      </div>
  );
}
