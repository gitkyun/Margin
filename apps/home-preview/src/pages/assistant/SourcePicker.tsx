import { useId, useMemo, useState } from "react";
import { t } from "@/lib/i18n";
import {
  formatDate,
  meetingLabels,
  type AIContext,
  type MaterialVersion,
  type WorkspaceData,
} from "@/lib/domain";
import { ATTACHMENT_TEXT_MAX } from "@/lib/attachment-limits";
import { documentTypeLabel, sinceLabel } from "@/lib/docs-labels";
import { koreanScore } from "@/lib/hangul-search";
import { readPDFText } from "@/lib/pdf-text";
import { friendlyError } from "@/lib/supabase";
import { DateChip } from "@/components/log/DateChip";
import { FileGlyph } from "@/components/FileGlyph";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SearchField } from "@/components/ui/input";
import "./source-picker.css";

type Choice = {
  key: string;
  title: string;
  meta: string;
  picture: React.ReactNode;
  /** 서버가 받는 모양의 근거를 만듭니다. PDF는 이때 글자를 읽어요. */
  load(): Promise<AIContext>;
};

/** 이보다 적으면 한눈에 보여 찾기 칸을 두지 않습니다. */
const SEARCH_FROM = 8;

/**
 * 연구 도우미에 붙일 기록 고르기. 자료·글·미팅을 한 창에서 여러 개 고릅니다.
 * 서버는 글과 미팅의 판 번호를 비교하고, PDF는 판·쪽·글자를 함께 받아요.
 * 글자가 없는 것(빈 글, 메모 없는 미팅, PDF가 아닌 자료)은 근거가 되지 못해 목록에 넣지 않습니다.
 */
export function SourcePicker({
  open,
  onOpenChange,
  data,
  researchId,
  attached,
  max,
  openFile,
  onAttach,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  data: Pick<WorkspaceData, "documents" | "materials" | "versions" | "meetings">;
  researchId: string;
  /** 이미 붙인 근거 */
  attached: readonly AIContext[];
  max: number;
  openFile(version: MaterialVersion): Promise<Blob>;
  onAttach(contexts: AIContext[]): void;
}) {
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const baseId = useId();
  const groups = useMemo(
    () => (open ? choices(data, researchId, openFile) : []),
    [open, data, researchId, openFile],
  );
  const all = groups.flatMap((group) => group.items);
  const has = new Set(attached.map((item) => `${item.kind}:${item.id}`));
  const room = max - attached.length;
  const shown = groups
    .map((group) => ({
      ...group,
      items: query.trim()
        ? group.items.filter((item) => koreanScore(item.title, query) > 0)
        : group.items,
    }))
    .filter((group) => group.items.length > 0);

  function close() {
    if (loading) return;
    onOpenChange(false);
    setPicked([]);
    setQuery("");
    setError("");
  }
  async function attach() {
    if (loading || !picked.length) return;
    setLoading(true);
    setError("");
    try {
      const contexts: AIContext[] = [];
      for (const key of picked) {
        const choice = all.find((item) => item.key === key);
        if (choice) contexts.push(await choice.load());
      }
      onAttach(contexts);
      onOpenChange(false);
      setPicked([]);
      setQuery("");
    } catch (failure) {
      setError(friendlyError(failure));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : close())}>
      <DialogContent className="rms-dialog source-picker-dialog">
        <DialogHeader>
          <DialogTitle>{t("연구 자료 첨부")}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          {all.length > SEARCH_FROM && (
            <SearchField
              className="source-picker-search"
              aria-label={t("붙일 자료 찾기")}
              placeholder={t("이름으로 찾기")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onReset={() => setQuery("")}
            />
          )}
          {shown.map((group) => (
            <section
              key={group.id}
              className="source-picker-group"
              aria-labelledby={`${baseId}-${group.id}`}
            >
              <h3 id={`${baseId}-${group.id}`}>{group.name}</h3>
              <ul>
                {group.items.map((item) => {
                  const already = has.has(item.key);
                  const on = already || picked.includes(item.key);
                  const full = !on && picked.length >= room;
                  return (
                    <li key={item.key}>
                      <label
                        className="source-picker-row"
                        data-selected={on || undefined}
                        data-disabled={already || full || undefined}
                      >
                        <span className="source-picker-picture">
                          {item.picture}
                        </span>
                        <span className="source-picker-copy">
                          <strong>{item.title}</strong>
                          <small>{already ? t("이미 붙였어요") : item.meta}</small>
                        </span>
                        <Checkbox
                          checked={on}
                          disabled={already || full || loading}
                          aria-label={item.title}
                          onCheckedChange={(next) =>
                            setPicked((keys) =>
                              next === true
                                ? [...keys, item.key]
                                : keys.filter((key) => key !== item.key),
                            )
                          }
                        />
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {!shown.length && (
            <p className="source-picker-empty">
              {all.length
                ? t("찾는 이름의 자료가 없어요.")
                : t("붙일 수 있는 글이나 기록이 아직 없어요.")}
            </p>
          )}
        </DialogBody>
        {all.length > 0 && (
          <DialogFooter>
            <p className="source-picker-status" role="status">
              {error ? (
                <span className="rms-error">{error}</span>
              ) : picked.length >= room ? (
                t("기록과 파일은 {max}개까지 붙일 수 있어요.", { max })
              ) : (
                ""
              )}
            </p>
            <Button disabled={!picked.length || loading} onClick={() => void attach()}>
              {loading
                ? t("내용 읽는 중")
                : picked.length
                  ? t("{count}개 첨부", { count: picked.length })
                  : t("첨부")}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

function choices(
  data: Pick<WorkspaceData, "documents" | "materials" | "versions" | "meetings">,
  researchId: string,
  openFile: (version: MaterialVersion) => Promise<Blob>,
): { id: string; name: string; items: Choice[] }[] {
  const mine = <T extends { researchId: string; archivedAt?: string }>(rows: T[]) =>
    rows.filter((row) => row.researchId === researchId && !row.archivedAt);
  const newest = <T extends { updatedAt: string }>(rows: T[]) =>
    [...rows].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return [
    {
      id: "materials",
      name: t("자료"),
      items: newest(mine(data.materials)).flatMap((material): Choice[] => {
        const latest = data.versions
          .filter((version) => version.materialId === material.id && !version.archivedAt)
          .sort((a, b) => b.number - a.number)[0];
        if (!latest || !/\.pdf$/i.test(latest.fileName)) return [];
        const title = `${material.title} v${latest.number}`;
        return [
          {
            key: `versions:${latest.id}`,
            title: material.title,
            meta:
              latest.number > 1
                ? `${t("버전 {number}", { number: latest.number })} · ${sinceLabel(latest.createdAt)}`
                : sinceLabel(latest.createdAt),
            picture: <FileGlyph fileName={latest.fileName} />,
            load: async () => ({
              kind: "versions",
              id: latest.id,
              title,
              page: 1,
              text: (await readPDFText(await openFile(latest), ATTACHMENT_TEXT_MAX)).text,
            }),
          },
        ];
      }),
    },
    {
      id: "documents",
      name: t("글"),
      items: newest(mine(data.documents))
        .filter((document) => document.text.trim())
        .map((document) => ({
          key: `documents:${document.id}`,
          title: document.title,
          meta: `${documentTypeLabel(document.type)} · ${sinceLabel(document.updatedAt)}`,
          picture: <FileGlyph kind="writing" />,
          load: async () => ({
            kind: "documents",
            id: document.id,
            title: document.title,
            revision: document.revision,
          }),
        })),
    },
    {
      id: "meetings",
      name: t("미팅"),
      items: mine(data.meetings)
        .filter((meeting) => meeting.memo.trim())
        .sort((a, b) =>
          (b.date ?? b.createdAt).localeCompare(a.date ?? a.createdAt),
        )
        .map((meeting) => ({
          key: `meetings:${meeting.id}`,
          title: meeting.title,
          meta: [
            meeting.date ? formatDate(meeting.date, { weekday: "long" }) : "",
            meeting.recordType === "written"
              ? t("서면 피드백")
              : meetingLabels[meeting.status],
          ]
            .filter(Boolean)
            .join(" · "),
          picture: meeting.date ? (
            <DateChip date={meeting.date} />
          ) : (
            <FileGlyph kind="writing" />
          ),
          load: async () => ({
            kind: "meetings",
            id: meeting.id,
            title: meeting.title,
            revision: meeting.memoRevision,
          }),
        })),
    },
  ].filter((group) => group.items.length > 0) as {
    id: string;
    name: string;
    items: Choice[];
  }[];
}
