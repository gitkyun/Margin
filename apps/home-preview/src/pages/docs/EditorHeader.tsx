import { t } from "@/lib/i18n";
import { useRef, useState, type ReactNode } from "react";
import { Popover } from "radix-ui";
import { useMenuPopoverFocus } from "./menu-popover";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/hint";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { VisibilityField } from "@/components/experience";
import {
  formatDateTime,
  type DocumentRecord,
  type DocumentVersion,
} from "@/lib/domain";
import type { OutlineEntry } from "@/lib/editor-head";
import "./editor.css";

export const DOC_TYPE_LABEL: Record<DocumentRecord["type"], string> = {
  plan: t("계획서"),
  manuscript: t("원고"),
  note: t("메모"),
};

export type SaveState = "saving" | "dirty" | "failed" | "saved";

/** 목차 목록. 넓은 판에서는 왼쪽 열, 좁은 판에서는 머리의 [목차] 팝오버 안에 놓입니다. */
export function Outline({
  entries,
  onPick,
}: {
  entries: OutlineEntry[];
  onPick: (index: number) => void;
}) {
  if (!entries.length)
    return (
      <p className="editor-outline-empty">
        {t("소제목을 넣으면 목차가 생겨요.")}
      </p>
    );
  return (
    <ul className="editor-outline-list">
      {entries.map((entry) => (
        <li key={entry.index} data-level={entry.level}>
          <button
            type="button"
            title={entry.text}
            onClick={() => onPick(entry.index)}
          >
            {entry.text || t("제목 없음")}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** 저장·공개 범위는 제목 아래, 버전과 PDF는 편집 동작 옆에 둡니다. */
export function EditorHeader({
  readOnly = false,
  titleField,
  type,
  save,
  savedAt,
  onRetry,
  visibility,
  onVisibility,
  visibilityStatus,
  outline,
  onOutline,
  outlineOpen,
  onOutlineOpenChange,
  versions,
  versionAuthors,
  onKeepVersion,
  onOpenVersion,
  review,
  onEditInfo,
  onShowInfo,
  onPdf,
  onArchive,
  busy,
}: {
  readOnly?: boolean;
  titleField: ReactNode;
  type: DocumentRecord["type"];
  save: SaveState;
  savedAt: string;
  onRetry: () => void;
  visibility: "private" | "shared";
  onVisibility: (value: "private" | "shared") => void;
  visibilityStatus?: {
    state: "idle" | "saving" | "failed";
    saved: "private" | "shared";
    onRetry: () => void;
  };
  outline: OutlineEntry[];
  onOutline: (index: number) => void;
  outlineOpen?: boolean;
  onOutlineOpenChange?: (open: boolean) => void;
  versions: DocumentVersion[];
  versionAuthors?: Record<string, string>;
  onKeepVersion: () => void;
  onOpenVersion: (id: string) => void;
  review: {
    disabled: boolean;
    hint: string;
    selection: boolean;
    onStart: () => void;
  };
  onEditInfo: () => void;
  onShowInfo: () => void;
  onPdf: () => void;
  onArchive: () => void;
  busy: boolean;
}) {
  const outlineProbe = useRef<HTMLSpanElement>(null);
  const [outlineInMenu, setOutlineInMenu] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const popoverFocus = useMenuPopoverFocus(!!outlineOpen);
  const savedVisibilityLabel =
    visibilityStatus?.saved === "shared" ? t("함께 보기") : t("나만 보기");
  return (
    <header className="editor-head">
      <div className="editor-head-main">
        {titleField}
        <div className="editor-head-meta">
          <span className="editor-type-badge">{DOC_TYPE_LABEL[type]}</span>
          <span className="editor-save" role="status">
            {/* 상태가 바뀔 때마다 key가 바뀌어 흐림→선명 전환이 한 번 재생돼요 */}
            <span key={save} className="text-swap">
              {save === "saving" ? (
                t("저장 중")
              ) : save === "failed" ? (
                <>
                  <Icon name="warning" size={14} />
                  {t("저장 실패")}
                </>
              ) : save === "dirty" ? (
                t("저장하지 않은 내용")
              ) : (
                t("저장됨 · {time}", { time: savedAt })
              )}
            </span>
          </span>
          {save === "failed" && (
            <Button size="sm" variant="ghost" onClick={onRetry}>
              {t("다시 시도")}
            </Button>
          )}
          <VisibilityField compact value={visibility} onChange={onVisibility} />
          {visibilityStatus?.state === "saving" && (
            <span className="editor-vis-status" role="status">
              {t("공개 범위 저장 중")}
            </span>
          )}
          {visibilityStatus?.state === "failed" && (
            <span className="editor-vis-status is-failed" role="alert">
              <Icon name="warning" size={14} />
              {t("공개 범위 저장 실패 · 현재 {saved}", {
                saved: savedVisibilityLabel,
              })}
              <Button
                size="sm"
                variant="ghost"
                onClick={visibilityStatus.onRetry}
              >
                {t("다시 시도")}
              </Button>
            </span>
          )}
        </div>
      </div>
      <div className="editor-head-actions">
        {(!readOnly || versions.length > 0) && (
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Button variant="ghost" size="sm" disabled={busy}>
                <Icon name="history" size={16} />
                {t("버전")}
                <Icon name="chevron-down" size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" label={t("버전")}>
              {!readOnly && !busy && (
                <DropdownMenuItem onSelect={onKeepVersion}>
                  <Icon name="history" size={16} />
                  {t("지금 버전 남기기")}
                </DropdownMenuItem>
              )}
              {!busy && versions.length > 0 && (
                <>
                  {!readOnly && <DropdownMenuSeparator />}
                  <DropdownMenuLabel>{t("비교할 버전")}</DropdownMenuLabel>
                  {[...versions]
                    .reverse()
                    .slice(0, 12)
                    .map((v) => {
                      const author = v.createdBy
                        ? versionAuthors?.[v.createdBy]
                        : undefined;
                      return (
                        <DropdownMenuItem
                          key={v.id}
                          onSelect={() => onOpenVersion(v.id)}
                        >
                          {author
                            ? t("v{number} · {date} · {author}", {
                                number: v.number,
                                date: formatDateTime(v.createdAt),
                                author,
                              })
                            : t("v{number} · {date}", {
                                number: v.number,
                                date: formatDateTime(v.createdAt),
                              })}
                        </DropdownMenuItem>
                      );
                    })}
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {!readOnly && (
          <Hint label={review.hint} position="bottom-center">
            <span>
              <Button
                variant="ghost" size="sm"
                disabled={review.disabled}
                // 누를 때 본문의 선택 영역이 풀리지 않게 합니다(고른 부분만 점검).
                onMouseDown={(e) => e.preventDefault()}
                onClick={review.onStart}
              >
                {review.selection ? t("선택 문장 점검") : t("문장 점검")}
              </Button>
            </span>
          </Hint>
        )}
        {!readOnly && (
          <Button variant="outline" size="sm" disabled={busy} onClick={onPdf}
            aria-label={t("검토용 PDF 만들기")}>
            <Icon name="file" size={16} />
            {t("검토용 PDF")}
          </Button>
        )}
        <Popover.Root open={outlineOpen} onOpenChange={onOutlineOpenChange}>
          <Popover.Anchor asChild>
            <span ref={popoverFocus.anchorRef} className="editor-more">
              {/* 넓은 판에서는 목차가 왼쪽 열에 있어 숨는 표시예요(05 §3.1). */}
              <span
                ref={outlineProbe}
                className="editor-outline-trigger"
                aria-hidden="true"
              />
              <DropdownMenu
                open={menuOpen}
                onOpenChange={(open) => {
                  if (open)
                    setOutlineInMenu(
                      !!outlineProbe.current?.getClientRects().length,
                    );
                  setMenuOpen(open);
                }}
              >
                <DropdownMenuTrigger>
                  {/* 미팅 기록 머리의 ⋯와 같은 글자 버튼형이에요. 테두리 40px 칸이 32px 버튼 줄보다 높았어요. */}
                  <Button variant="ghost" size="icon-sm" aria-label={t("글 메뉴")}>
                    <Icon name="more" size={18} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" label={t("글 메뉴")}>
                  {/* 항목은 글자만 둬요. 보기 다음에 편집, 목록 줄 메뉴·자료 메뉴와 같은 이름이에요. */}
                  {outlineInMenu && (
                    <DropdownMenuItem onSelect={() => onOutlineOpenChange?.(true)}>
                      {t("목차")}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onSelect={onShowInfo}>
                    {t("정보 보기")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={onEditInfo}>
                    {t("정보 편집")}
                  </DropdownMenuItem>
                  {!busy && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={onArchive}>
                        {t("보관")}
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </span>
          </Popover.Anchor>
          <Popover.Portal>
            <Popover.Content
              className="editor-outline-popover"
              align="end"
              sideOffset={6}
              collisionPadding={16}
              // ⋯ 메뉴에서 열면 포커스를 팝오버 안으로, 닫으면 ⋯로 돌려줘요. Esc·바깥 누르기로 닫혀요.
              {...popoverFocus.contentProps}
            >
              <Outline
                entries={outline}
                onPick={(index) => {
                  onOutline(index);
                  onOutlineOpenChange?.(false);
                }}
              />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </header>
  );
}
