import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { FileGlyph } from "@/components/FileGlyph";
import { PanelIntro, PaperPair } from "@/components/margin-panel/PanelIntro";
import { PanelModeContext } from "@/components/margin-panel/PanelModeActions";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Checkbox } from "@montage-ui/core";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/icons";
import { t } from "@/lib/i18n";
import { uid, type Comparison, type ComparisonColumn, type ID } from "@/lib/domain";
import { useWorkspace } from "@/lib/workspace";
import {
  cellLabel,
  cellText,
  COMPARE_MAX_COLUMNS,
  COMPARE_MAX_PAPERS,
  COMPARE_MIN_PAPERS,
  comparableMaterials,
  comparisonCsv,
  comparisonDocument,
  extractRow,
  failRow,
  mergeRow,
  newComparison,
  nextColumnId,
  paperTitle,
  pendingRows,
  uploadedPdf,
  type ComparisonRowExtract,
} from "@/lib/scholar/compare";
import "./comparison.css";

/** 저장한 비교표 목록 */
export function ComparisonList({
  researchId,
  onOpen,
  onCreate,
}: {
  researchId: ID;
  onOpen(id: ID): void;
  onCreate(): void;
}) {
  const { data } = useWorkspace();
  const items = data.comparisons
    .filter((item) => item.researchId === researchId && !item.archivedAt)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <div className="reference-stack compare-stack">
      {items.length ? (
        <ul className="compare-list" aria-label={t("비교표 목록")}>
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => onOpen(item.id)}>
                <CompareTile item={item} />
                <span>
                  <strong>{item.title}</strong>
                  <small>
                    {pendingRows(item).length
                      ? t("논문 {papers}편 · {left}편 비어 있음", {
                          papers: item.rows.length,
                          left: pendingRows(item).length,
                        })
                      : t("논문 {papers}편 · 열 {columns}개", {
                          papers: item.rows.length,
                          columns: item.columns.length,
                        })}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <PanelIntro
          art={
            <>
              <PaperPair />
              <Icon name="arrow-right" size={20} />
              <FileGlyph kind="table" size="lg" />
            </>
          }
          title={t("논문을 나란히 비교해요")}
          text={t("고른 논문의 목적, 방법, 결과를 AI가 표 한 장에 채워요.")}
        >
          <Button onClick={onCreate}>{t("새 비교표")}</Button>
        </PanelIntro>
      )}
    </div>
  );
}

/** 논문 2~20편을 골라 비교표 만들기 */
export function ComparisonCreate({
  researchId,
  onCreated,
}: {
  researchId: ID;
  onCreated(id: ID): void;
}) {
  const { data, save, user } = useWorkspace();
  const papers = useMemo(() => comparableMaterials(data, researchId), [data, researchId]);
  const [picked, setPicked] = useState<ID[]>([]);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const enough = picked.length >= COMPARE_MIN_PAPERS && picked.length <= COMPARE_MAX_PAPERS;
  const create = async () => {
    if (!enough || busy) return;
    setBusy(true);
    try {
      const value = newComparison({
        id: uid(),
        researchId,
        userId: user.id,
        title: title.trim() || t("선행연구 비교 · {count}편", { count: picked.length }),
        materials: papers.filter((item) => picked.includes(item.id)),
        data,
      });
      const saved = await save("comparisons", value);
      onCreated(saved.id);
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : t("비교표를 만들지 못했어요. 다시 시도해 주세요."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="reference-stack compare-stack">
      <p className="compare-note">
        {t("비교할 논문을 {min}~{max}편 골라 주세요. 직접 올린 PDF가 있는 논문만 AI가 칸을 채워요.", {
          min: COMPARE_MIN_PAPERS,
          max: COMPARE_MAX_PAPERS,
        })}
      </p>
      <FormField label={t("비교표 이름")}>
        <Input
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t("선행연구 비교 · {count}편", { count: picked.length || COMPARE_MIN_PAPERS })}
        />
      </FormField>
      {papers.length ? (
        <fieldset className="compare-pick">
          <legend>{t("논문 {count}편 고름", { count: picked.length })}</legend>
          {papers.map((paper) => {
            const pdf = uploadedPdf(data, paper);
            const checked = picked.includes(paper.id);
            return (
              <label key={paper.id} className="compare-pick-row">
                <Checkbox
                  checked={checked}
                  disabled={!checked && picked.length >= COMPARE_MAX_PAPERS}
                  onCheckedChange={(value: boolean) =>
                    setPicked((current) =>
                      value ? [...current, paper.id] : current.filter((id) => id !== paper.id),
                    )
                  }
                />
                <span>
                  <strong>{paperTitle(paper)}</strong>
                  <small>{pdf ? t("PDF 있음") : t("원문 미확보 · 칸은 비워 둬요")}</small>
                </span>
              </label>
            );
          })}
        </fieldset>
      ) : (
        <div className="panel-empty">
          <Icon name="file" size={20} variant="fill" />
          <p>{t("비교할 논문이 아직 없어요. 논문을 찾거나 PDF를 올려 주세요.")}</p>
        </div>
      )}
      <p className="compare-note">
        {t("연구 목적, 질문, 방법, 대상, 표본 규모, 주요 결과, 한계, 내 연구와의 관계를 비교해요. 비교할 항목은 표에서 바꿀 수 있어요.")}
      </p>
      <Button disabled={!enough || busy} onClick={create}>
        {busy ? t("만드는 중") : t("비교표 만들기")}
      </Button>
    </div>
  );
}

type Selected = { row: number; column: string } | null;

/** 비교표: 옆 창에서 열 설정·실행·셀 상세, '크게 보기'로 넓혀 봐요. */
export function ComparisonView({ comparisonId }: { comparisonId: ID }) {
  const { data, mode, save, openFile, refresh } = useWorkspace();
  const stored = data.comparisons.find((item) => item.id === comparisonId);
  const [draft, setDraft] = useState<Comparison | null>(null);
  const comparison = draft?.id === comparisonId ? draft : stored;
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [selected, setSelected] = useState<Selected>(null);
  const [columnEdit, setColumnEdit] = useState<ComparisonColumn | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const latest = useRef<Comparison | undefined>(comparison);
  const queue = useRef(Promise.resolve());
  if (latest.current?.id !== comparisonId) {
    latest.current = comparison;
  } else if (draft?.id !== comparisonId && stored) {
    latest.current = stored;
  }
  // 표는 집중 보기로 엽니다(기획서 6.4). 이 화면이 바꾼 경우에만 나갈 때 되돌립니다.
  const panelMode = useContext(PanelModeContext);
  const modeRef = useRef(panelMode);
  modeRef.current = panelMode;
  useEffect(() => {
    const controls = modeRef.current;
    if (!controls || controls.mode === "focus") return;
    controls.toggleFocus();
    return () => {
      if (modeRef.current?.mode === "focus") modeRef.current.toggleFocus();
    };
  }, []);
  // 진행 중인 채우기는 화면을 떠나면 멈춥니다(창을 다시 열면 남은 논문부터 이어서).
  useEffect(() => () => controller.current?.abort(), [comparisonId]);
  if (!comparison)
    return (
      <div className="panel-empty">
        <Icon name="table" size={20} variant="fill" />
        <p>{t("비교표를 찾을 수 없어요.")}</p>
      </div>
    );

  const commit = (
    build: (current: Comparison) => Comparison,
    options?: { skipRefresh?: boolean },
  ) => {
    const task = queue.current.then(async () => {
      const base = latest.current;
      if (!base || base.id !== comparisonId) return undefined;
      const next = build(base);
      if (next === base) return base;
      setDraft(next);
      latest.current = next;
      try {
        // 예전 persist처럼 저장마다 작업 공간 전체를 다시 불러오지 않아요(채우기는 끝에서 한 번만).
        const saved = await save("comparisons", next, { skipRefresh: true, ...options });
        setDraft(saved);
        latest.current = saved;
        return saved;
      } catch (failure) {
        toast.error(failure instanceof Error ? failure.message : t("비교표를 저장하지 못했어요. 다시 시도해 주세요."));
        return next;
      }
    });
    queue.current = task.then(() => undefined, () => undefined);
    return task;
  };

  const run = async (onlyFailed = false) => {
    const start = latest.current;
    if (!start || progress) return;
    const rows = pendingRows(start, onlyFailed);
    if (!rows.length) return;
    const abort = new AbortController();
    controller.current = abort;
    setProgress({ done: 0, total: rows.length });
    let failed = 0;
    let persisted = false;
    for (const [index, row] of rows.entries()) {
      if (abort.signal.aborted) break;
      const current = latest.current!;
      const requestedColumns = current.columns;
      const material = data.materials.find((item) => item.id === row.materialId);
      const version = data.versions.find((item) => item.id === row.versionId);
      let extracted: ComparisonRowExtract | null = null;
      try {
        if (!material || !version) throw new Error("missing");
        extracted = await extractRow({
          researchId: current.researchId,
          columns: requestedColumns,
          material,
          version,
          openFile,
          signal: abort.signal,
        });
      } catch {
        if (abort.signal.aborted) break;
        failed++;
      }
      if (abort.signal.aborted) break;
      await commit(
        (after) => ({
          ...after,
          rows: after.rows.map((item) =>
            item.materialId === row.materialId
              ? extracted
                ? mergeRow(item, after.columns, extracted, requestedColumns)
                : failRow(item, after.columns, requestedColumns)
              : item,
          ),
        }),
        { skipRefresh: true },
      );
      persisted = true;
      setProgress({ done: index + 1, total: rows.length });
    }
    if (mode === "connected" && persisted) {
      // 다시 불러오기가 실패해도 진행 표시는 풀어야 다음 채우기를 할 수 있어요.
      try {
        await refresh?.();
      } catch {
        /* 저장은 끝났고, 화면은 다음 불러오기에서 맞춰져요. */
      }
    }
    controller.current = null;
    setProgress(null);
    if (abort.signal.aborted) toast(t("비교표 채우기를 멈췄어요. 채운 칸은 남아 있어요."));
    else if (failed) toast.error(t("{count}편을 채우지 못했어요. '실패만 다시'로 다시 할 수 있어요.", { count: failed }));
  };

  const saveColumn = async (column: ComparisonColumn) => {
    await commit((current) => {
      const exists = current.columns.some(({ id }) => id === column.id);
      return {
        ...current,
        columns: exists
          ? current.columns.map((item) => (item.id === column.id ? column : item))
          : [...current.columns, column],
        // 지시가 바뀐 열은 다시 채워야 하므로 고치지 않은 칸을 비웁니다.
        rows: current.rows.map((row) => ({
          ...row,
          cells: {
            ...row.cells,
            [column.id]:
              row.cells[column.id]?.state === "edited"
                ? row.cells[column.id]
                : { state: row.versionId ? "pending" : "no-source", value: "", evidence: [] },
          },
        })),
      };
    });
    setColumnEdit(null);
  };

  const removeColumn = async (id: string) => {
    await commit((current) => {
      if (current.columns.length <= 1) return current;
      return {
        ...current,
        columns: current.columns.filter((column) => column.id !== id),
        rows: current.rows.map((row) => {
          const { [id]: _removed, ...cells } = row.cells;
          return { ...row, cells };
        }),
      };
    });
    setSelected(null);
    setEdit(null);
  };

  const download = () => {
    const blob = new Blob([comparisonCsv(comparison)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${comparison.title.replace(/[\\/:*?"<>|]+/gu, "_")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const saveAsDocument = async () => {
    const { content, text } = comparisonDocument(comparison);
    const time = new Date().toISOString();
    try {
      await save("documents", {
        id: uid(),
        researchId: comparison.researchId,
        createdAt: time,
        updatedAt: time,
        visibility: "private",
        title: comparison.title,
        type: "note",
        content,
        text,
        revision: 1,
      });
      toast.success(t("비교표를 글로 저장했어요. 원고에서 열 수 있어요."));
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : t("글로 저장하지 못했어요. 다시 시도해 주세요."));
    }
  };

  const pending = pendingRows(comparison).length;
  const failedRows = pendingRows(comparison, true).length;
  const cell = selected
    ? comparison.rows[selected.row]?.cells[selected.column]
    : undefined;
  const cellRow = selected ? comparison.rows[selected.row] : undefined;
  const cellColumn = selected
    ? comparison.columns.find(({ id }) => id === selected.column)
    : undefined;

  return (
    <div className="reference-stack compare-stack">
      <div className="compare-head">
        <h3>{comparison.title}</h3>
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button variant="ghost" size="icon-sm" aria-label={t("비교표 메뉴")} aria-haspopup="menu">
              <Icon name="more" size={18} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onSelect={() =>
                comparison.columns.length < COMPARE_MAX_COLUMNS &&
                setColumnEdit({ id: nextColumnId(comparison.columns), name: "", instruction: "" })
              }
            >
              <Icon name="plus" size={16} />
              {t("열 추가")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={download}>
              <Icon name="download" size={16} />
              {t("CSV 내려받기")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={saveAsDocument}>
              <Icon name="edit" size={16} />
              {t("글로 저장")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <p className="compare-note">
        {t("논문 {papers}편 · 열 {columns}개 · 논문 한 편마다 AI를 한 번 써요. 직접 올린 PDF만 읽어요.", {
          papers: comparison.rows.length,
          columns: comparison.columns.length,
        })}
      </p>
      <div className="compare-actions">
        {progress ? (
          <>
            <p role="status">{t("채우는 중 {done}/{total}편", progress)}</p>
            <Button size="sm" variant="outline" onClick={() => controller.current?.abort()}>
              {t("중단")}
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" disabled={!pending} onClick={() => void run()}>
              <Icon name="sparkles" size={16} />
              {pending ? t("칸 채우기 · {count}편", { count: pending }) : t("모두 채웠어요")}
            </Button>
            {failedRows > 0 && (
              <Button size="sm" variant="outline" onClick={() => void run(true)}>
                {t("실패만 다시")}
              </Button>
            )}
          </>
        )}
      </div>
      <div className="compare-scroll" role="region" aria-label={t("비교표")} tabIndex={0}>
        <table className="compare-table">
          <thead>
            <tr>
              <th scope="col">{t("논문")}</th>
              {comparison.columns.map((column) => (
                <th scope="col" key={column.id}>
                  <button
                    type="button"
                    className="compare-column"
                    onClick={() => setColumnEdit(column)}
                    aria-label={t("{name} 열 편집", { name: column.name })}
                  >
                    {column.name}
                    {column.research && <span className="compare-research">{t("연구 배경")}</span>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {comparison.rows.map((row, rowIndex) => (
              <tr key={row.materialId}>
                <th scope="row">
                  {row.title}
                  {row.scope === "partial" && (
                    <>
                      {" "}
                      <span className="compare-research">{t("일부")}</span>
                    </>
                  )}
                </th>
                {comparison.columns.map((column) => {
                  const value = row.cells[column.id];
                  const active = selected?.row === rowIndex && selected.column === column.id;
                  return (
                    <td key={column.id} data-state={value?.state} aria-selected={active || undefined}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(active ? null : { row: rowIndex, column: column.id });
                          setEdit(null);
                        }}
                      >
                        {cellText(value)}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {cell && cellRow && cellColumn && selected && (
        <section className="compare-detail" aria-label={t("칸 상세")}>
          <div className="compare-head">
            <h4>{`${cellColumn.name} · ${cellRow.title}`}</h4>
            <span className="compare-state" data-state={cell.state}>{cellLabel(cell.state)}</span>
          </div>
          {edit !== null ? (
            <>
              <Textarea
                aria-label={t("칸 내용")}
                value={edit}
                maxLength={5000}
                onChange={(event) => setEdit(event.target.value)}
                rows={4}
              />
              <div className="compare-actions">
                <Button size="sm" variant="outline" onClick={() => setEdit(null)}>
                  {t("취소")}
                </Button>
                <Button
                  size="sm"
                  onClick={async () => {
                    const nextValue = edit.trim();
                    const targetRow = cellRow.materialId;
                    const targetColumn = selected.column;
                    setEdit(null);
                    await commit((current) => {
                      if (!current.columns.some(({ id }) => id === targetColumn)) return current;
                      return {
                        ...current,
                        rows: current.rows.map((row) =>
                          row.materialId === targetRow
                            ? {
                                ...row,
                                cells: {
                                  ...row.cells,
                                  [targetColumn]: {
                                    ...(row.cells[targetColumn] ?? cell),
                                    state: "edited",
                                    value: nextValue,
                                  },
                                },
                              }
                            : row,
                        ),
                      };
                    });
                  }}
                >
                  {t("저장")}
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="compare-value">{cell.value || cellLabel(cell.state)}</p>
              {cellRow.unreadablePages?.length ? (
                <p className="compare-ai">
                  {t("{pages}쪽은 글을 읽을 수 없어 그림과 내용을 확인하지 못했어요.", {
                    pages: cellRow.unreadablePages.join(", "),
                  })}
                </p>
              ) : cellRow.scope === "partial" ? (
                <p className="compare-ai">
                  {t("원문 일부만 읽어 채웠어요. 본문이 길면 앞부분만 읽어요.")}
                </p>
              ) : null}
              {cell.state === "extracted" && <p className="compare-ai">{t("AI 판단")}</p>}
              {cell.evidence.length > 0 && (
                <ol className="compare-evidence">
                  {cell.evidence.map((evidence) => (
                    <li key={evidence.index}>
                      <p>{evidence.text}</p>
                      {cellRow.versionId && (
                        <Link
                          to={`/r/${comparison.researchId}/docs/m/${cellRow.materialId}?ver=${cellRow.versionId}${evidence.page ? `&page=${evidence.page}` : ""}`}
                        >
                          {evidence.page
                            ? t("원문 {page}쪽에서 보기", { page: evidence.page })
                            : t("원문에서 보기")}
                        </Link>
                      )}
                    </li>
                  ))}
                </ol>
              )}
              <Button size="sm" variant="outline" onClick={() => setEdit(cell.value)}>
                <Icon name="edit" size={16} />
                {t("직접 고치기")}
              </Button>
            </>
          )}
        </section>
      )}
      <ColumnDialog
        column={columnEdit}
        canRemove={comparison.columns.length > 1 && comparison.columns.some(({ id }) => id === columnEdit?.id)}
        onClose={() => setColumnEdit(null)}
        onSave={saveColumn}
        onRemove={async (id) => {
          await removeColumn(id);
          setColumnEdit(null);
        }}
      />
    </div>
  );
}

function ColumnDialog({
  column,
  canRemove,
  onClose,
  onSave,
  onRemove,
}: {
  column: ComparisonColumn | null;
  canRemove: boolean;
  onClose(): void;
  onSave(column: ComparisonColumn): void;
  onRemove(id: string): void;
}) {
  const [name, setName] = useState("");
  const [instruction, setInstruction] = useState("");
  const [shown, setShown] = useState<string | null>(null);
  if (column && shown !== column.id) {
    setShown(column.id);
    setName(column.name);
    setInstruction(column.instruction);
  }
  if (!column && shown !== null) setShown(null);
  return (
    <Dialog open={!!column} onOpenChange={(open: boolean) => !open && onClose()}>
      <DialogContent className="student-dialog">
        <DialogHeader>
          <DialogTitle>{column?.name ? t("열 편집") : t("열 추가")}</DialogTitle>
          <DialogDescription>
            {t("이름이나 지시를 바꾸면 이 열의 칸은 다시 채워야 해요. 직접 고친 칸은 그대로 둬요.")}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <FormField label={t("열 이름")} required>
            <Input value={name} maxLength={40} onChange={(event) => setName(event.target.value)} />
          </FormField>
          <FormField label={t("무엇을 적을지")} hint={t("예: 설계와 자료 수집 방법")}>
            <Input value={instruction} maxLength={300} onChange={(event) => setInstruction(event.target.value)} />
          </FormField>
        </DialogBody>
        <DialogFooter>
          {canRemove && column && (
            <Button variant="outline" onClick={() => onRemove(column.id)}>
              {t("열 삭제")}
            </Button>
          )}
          <Button
            disabled={!name.trim()}
            onClick={() =>
              column &&
              onSave({ ...column, name: name.trim(), instruction: instruction.trim() })
            }
          >
            {t("저장")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** 표를 줄여 놓은 그림. 칸을 채운 논문만큼 줄이 진해집니다(다 채우기 전에는 끝까지 진해지지 않음). */
function CompareTile({ item }: { item: Comparison }) {
  const columns = Math.max(1, Math.min(item.columns.length, 4));
  const rows = Math.max(1, Math.min(item.rows.length, 4));
  const left = pendingRows(item).length;
  const filled = left
    ? Math.min(rows - 1, Math.floor(((item.rows.length - left) / item.rows.length) * rows))
    : rows;
  return (
    <span
      className="compare-tile"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      aria-hidden="true"
    >
      {Array.from({ length: columns * rows }, (_, cell) => (
        <i key={cell} data-filled={Math.floor(cell / columns) < filled || undefined} />
      ))}
    </span>
  );
}
