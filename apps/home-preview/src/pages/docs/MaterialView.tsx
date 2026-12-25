import { MaterialBibliography } from "@/components/materials/WorkCard";
import { PdfBibliography } from "@/components/materials/ReferenceLookup";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/datetime";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Popover } from "radix-ui";
import { useMenuPopoverFocus } from "./menu-popover";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Choice } from "@/components/experience";
import { Input } from "@/components/ui/input";
import { InlineEmpty } from "@/components/common";
import {
  safeUrl,
  type Material,
  type MaterialFolder,
  type MaterialVersion,
} from "@/lib/domain";
import { useWorkspace } from "@/lib/workspace";
import { folderPath } from "@/lib/docs-list";
import { SegmentedControl } from "@/components/ui/segmented";
import { part } from "@/parts/store";
import "./material-view.css";

function byteSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

/**
 * 자료 보기(W3) 머리(IA v2 05 §4): 제목 · 종류 배지 · 버전 고르기 |
 * [새 버전 올리기] [⋯]. 머리 행동은 보조 하나 + 더보기(DR-DENS-02, QA-14)라
 * [정보](정보 열이 접혔을 때), [내려받기], [이 PDF로 검토 요청]은 ⋯ 안에 있어요.
 * 정보는 ⋯ 자리에서 같은 팝오버로 열려요. 휴대폰은 검토 요청을 PDF 아래 줄에 둡니다(D22 시안 B-3).
 */
export function MaterialHeader({
  material,
  typeLabel,
  versions,
  selected,
  onVersion,
  onUpload,
  onDownload,
  onEdit,
  onMove,
  archived,
  onArchive,
  onReview,
  info,
}: {
  material: Material;
  typeLabel: string;
  versions: MaterialVersion[];
  selected?: MaterialVersion;
  onVersion: (id: string) => void;
  onUpload: () => void;
  onDownload: () => void;
  onEdit: () => void;
  onMove: () => void;
  /** 보관한 자료를 주소로 열었을 때는 ⋯에 '복원'을 둡니다. */
  archived: boolean;
  onArchive: () => void;
  /** 고른 버전이 PDF이고 검토 요청을 만들 수 있을 때: 그 파일을 골라 둔 검토 요청 창을 엽니다(D18 ②). */
  onReview?: () => void;
  info: ReactNode;
}) {
  const [infoOpen, setInfoOpen] = useState(false);
  // 정보 열이 보이는 넓은 판에서는 CSS가 이 표시를 숨겨요. 숨겨지면 ⋯에서 '정보'를 빼요.
  const infoProbe = useRef<HTMLSpanElement>(null);
  const [infoInMenu, setInfoInMenu] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const popoverFocus = useMenuPopoverFocus(infoOpen);
  const titleLook = part("doc-title");
  return (
    <header className="material-head">
      <div className="material-head-main">
        <h1 className="material-head-title">{material.title}</h1>
        <span className="material-badge">{material.type === "reference" ? t("참고문헌") : typeLabel}</span>
        {material.externalUrl && (
          <span className="material-badge">{t("링크")}</span>
        )}
        {/* 부분 시안 doc-title 2: 버전이 네 개까지면 한 번에 바꾸는 칸으로, 더 많으면 지금처럼 고르기 칸으로 둡니다. */}
        {selected && titleLook === 2 && versions.length > 1 && versions.length <= 4 ? (
          <SegmentedControl
            size="small"
            label={t("파일 버전")}
            value={selected.id}
            onValueChange={onVersion}
            options={[...versions].reverse().map((v) => ({
              value: v.id,
              label: t("버전 {number}", { number: v.number }),
            }))}
          />
        ) : selected && versions.length > 1 && (
          <Choice
            compact
            label={t("파일 버전")}
            value={selected.id}
            onChange={onVersion}
            options={versions.map((v) => ({
              value: v.id,
              label: t("버전 {number}", { number: v.number }),
            }))}
          />
        )}
        {selected && versions.length === 1 && (
          <span className="material-head-version">{t("버전 {number}", { number: selected.number })}</span>
        )}
        <MaterialBibliography material={material} />
        {versions[0] && <PdfBibliography material={material} version={versions[0]} />}
      </div>
      <div className="material-head-actions">
        {/* 올린 파일이 아직 없으면 본문의 [PDF 추가] 하나로 충분해요. */}
        {versions.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="material-head-upload"
            onClick={onUpload}
          >
            <Icon name="upload" size={16} />
            {t("새 버전 올리기")}
          </Button>
        )}
        <Popover.Root open={infoOpen} onOpenChange={setInfoOpen}>
          <Popover.Anchor asChild>
            <span ref={popoverFocus.anchorRef} className="material-more">
              {/* 넓은 판에서는 정보가 오른쪽 열에 있어 숨는 표시예요(05 §4). */}
              <span ref={infoProbe} className="material-info-trigger" aria-hidden="true" />
              <DropdownMenu
                open={menuOpen}
                onOpenChange={(open) => {
                  if (open)
                    setInfoInMenu(
                      !!infoProbe.current?.getClientRects().length,
                    );
                  setMenuOpen(open);
                }}
              >
                <DropdownMenuTrigger>
                  <Button variant="ghost" size="icon-sm" aria-label={t("자료 메뉴")}>
                    <Icon name="more" size={18} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {infoInMenu && (
                    <DropdownMenuItem onSelect={() => setInfoOpen(true)}>
                      <Icon name="info" size={16} />
                      {t("정보")}
                    </DropdownMenuItem>
                  )}
                  {selected && (
                    <DropdownMenuItem onSelect={onDownload}>
                      <Icon name="download" size={16} />
                      {t("내려받기")}
                    </DropdownMenuItem>
                  )}
                  {onReview && (
                    <DropdownMenuItem onSelect={onReview}>
                      <Icon name="send" size={16} />
                      {t("이 PDF로 검토 요청")}
                    </DropdownMenuItem>
                  )}
                  {(infoInMenu || selected || onReview) && <DropdownMenuSeparator />}
                  <DropdownMenuItem onSelect={onEdit}>
                    {t("정보 편집")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={onMove}>
                    {t("폴더로 옮기기")}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={onArchive}>
                    {archived ? t("복원") : t("보관")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </span>
          </Popover.Anchor>
          <Popover.Portal>
            <Popover.Content
              className="material-info-popover"
              align="end"
              sideOffset={6}
              collisionPadding={16}
              // ⋯ 메뉴에서 열면 포커스를 팝오버 안으로, 닫으면 ⋯로 돌려줘요. Esc·바깥 누르기로 닫혀요.
              {...popoverFocus.contentProps}
            >
              {info}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </header>
  );
}

/** 자료 보기 정보 열(05 §4): 버전 목록과 이 버전을 쓴 기록. */
export function MaterialInfo({
  researchId,
  versions,
  selected,
  onVersion,
}: {
  researchId: string;
  versions: MaterialVersion[];
  selected?: MaterialVersion;
  onVersion: (id: string) => void;
}) {
  const { data } = useWorkspace();
  const results = selected
    ? data.results.filter(
        (result) => result.versionId === selected.id && !result.archivedAt,
      )
    : [];
  const meetings = selected
    ? data.meetings.filter(
        (meeting) =>
          meeting.versionIds.includes(selected.id) && !meeting.archivedAt,
      )
    : [];
  const latestVersion = versions[0];
  const viewingOlder =
    !!latestVersion && !!selected && selected.id !== latestVersion.id;
  return (
    <div className="material-info">
      <section>
        <h2>{t("버전")}</h2>
        {viewingOlder && latestVersion && (
          <div className="material-info-older" role="note">
            <p>
              {t("이전 파일을 보고 있어요 · 버전 {number}", {
                number: selected.number,
              })}
            </p>
            <Button
              size="xs"
              variant="outline"
              onClick={() => onVersion(latestVersion.id)}
            >
              {t("최신 버전 보기")}
            </Button>
          </div>
        )}
        {versions.length ? (
          <ul className="material-info-versions">
            {versions.map((version) => (
              <li key={version.id}>
                <button
                  type="button"
                  aria-current={selected?.id === version.id || undefined}
                  onClick={() => onVersion(version.id)}
                >
                  <strong>{t("버전 {number}", { number: version.number })}</strong>
                  <span>
                    {formatDate(version.createdAt, { month: "long", day: "numeric" })} ·{" "}
                    {byteSize(version.size)}
                  </span>
                  {selected?.id === version.id && (
                    <Icon name="check" size={14} />
                  )}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <InlineEmpty>
            {t("PDF를 올리면 여기에서 버전별로 다시 열 수 있어요.")}
          </InlineEmpty>
        )}
        <p className="material-info-note">
          {t("새 파일을 올려도 이전 버전과 검토에 쓴 파일은 그대로 남아요.")}
        </p>
      </section>
      {selected && (
        <section>
          <h2>{t("이 버전을 쓴 기록")}</h2>
          {meetings.map((meeting) => (
            <Link
              key={meeting.id}
              className="material-info-row"
              to={`/r/${researchId}/meetings/${meeting.id}`}
            >
              <span>{meeting.title}</span>
              <small>{t("미팅 준비")}</small>
            </Link>
          ))}
          {results.map((result) => (
            <Link
              key={result.id}
              className="material-info-row"
              to={`/r/${researchId}/results/${result.id}`}
            >
              <span>{t("수정 결과 ‘{title}’", { title: result.title })}</span>
              <small>{result.location || t("볼 위치 없음")}</small>
            </Link>
          ))}
          {!meetings.length && !results.length && (
            <InlineEmpty>
              {t("아직 이 버전을 사용한 기록이 없어요.")}
            </InlineEmpty>
          )}
        </section>
      )}
    </div>
  );
}

/** 링크 자료: PDF 자리의 주소 카드(05 §4). http·https만 엽니다. */
export function LinkCard({ url, onCopy }: { url: string; onCopy: () => void }) {
  return (
    <section className="material-link-card">
      <Icon name="link" size={20} />
      <div>
        <strong>{t("원본 문서")}</strong>
        <p>
          {t(
            "링크한 문서는 원래 서비스에서 내용이 바뀔 수 있어요. 링크만으로는 지금 내용이 남지 않아요.",
          )}
        </p>
        <span className="material-link-url">{url}</span>
      </div>
      <div className="material-link-actions">
        <Button asChild variant="outline">
          <a href={url} target="_blank" rel="noopener noreferrer">
            {t("링크 열기")}
            <Icon name="arrow-up-right" size={16} />
          </a>
        </Button>
        <Button variant="outline" onClick={onCopy}>
          {t("복사")}
        </Button>
      </div>
    </section>
  );
}

/** ⋯ › 폴더로 옮기기(05 §4) */
export function MoveFolderDialog({
  open,
  onOpenChange,
  folders,
  value,
  onMove,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folders: readonly MaterialFolder[];
  value?: string;
  onMove: (folderId: string | undefined) => Promise<void>;
}) {
  const NONE = "none";
  const [choice, setChoice] = useState(value ?? NONE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (open) {
      setChoice(value ?? NONE);
      setError("");
    }
  }, [open, value]);
  const options = folders
    .map((f) => ({ value: f.id, label: folderPath(folders, f.id) }))
    .sort((a, b) => a.label.localeCompare(b.label, "ko"));
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <DialogContent showCloseButton={false} className="rms-dialog">
        <DialogHeader>
          <DialogTitle>{t("폴더로 옮기기")}</DialogTitle>
          <DialogDescription>
            {t("옮길 폴더를 골라 주세요.")}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            setError("");
            onMove(choice === NONE ? undefined : choice)
              .then(() => onOpenChange(false))
              .catch((err: unknown) =>
                setError(
                  err instanceof Error
                    ? err.message
                    : t("폴더를 옮기지 못했어요. 다시 시도해 주세요."),
                ),
              )
              .finally(() => setBusy(false));
          }}
        >
          <DialogBody>
            <label className="field">
              <span>{t("폴더")}</span>
              <Choice
                label={t("폴더")}
                value={choice}
                onChange={setChoice}
                options={[{ value: NONE, label: t("폴더 없음") }, ...options]}
              />
            </label>
            {error && (
              <p className="rms-error" role="alert">
                {error}
              </p>
            )}
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              {t("취소")}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? t("옮기는 중") : t("옮기기")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** 줄 메뉴 › 정보 편집(05 §2.3, §4 ⋯): 이름·종류·공개 범위·링크. 폴더는 '폴더로 옮기기'에서 바꿉니다. */
export function MaterialInfoDialog({
  open,
  onOpenChange,
  material,
  typeOptions,
  canEditVisibility = true,
  hasCollaborators = false,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  material: Material;
  typeOptions: { value: Material["type"]; label: string }[];
  canEditVisibility?: boolean;
  hasCollaborators?: boolean;
  onSave: (next: Material) => Promise<void>;
}) {
  const [draft, setDraft] = useState(material);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!open) return;
    setDraft(material);
    setError("");
  }, [open]);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <DialogContent showCloseButton={false} className="rms-dialog">
        <DialogHeader>
          <DialogTitle>{t("자료 정보 편집")}</DialogTitle>
          <DialogDescription>
            {t("자료 이름과 종류를 고칠 수 있어요.")}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (busy) return;
            const title = draft.title.trim();
            if (!title) return setError(t("자료 이름을 적어 주세요."));
            let externalUrl = draft.externalUrl;
            if (material.externalUrl !== undefined) {
              externalUrl = safeUrl(draft.externalUrl ?? "") ?? undefined;
              if (!externalUrl)
                return setError(
                  t("http 또는 https로 시작하는 링크를 적어 주세요."),
                );
            }
            setBusy(true);
            setError("");
            onSave({ ...draft, title, externalUrl })
              .then(() => onOpenChange(false))
              .catch((err: Error) => setError(err.message))
              .finally(() => setBusy(false));
          }}
        >
          <DialogBody>
            <label className="field">
              <span>{t("자료 이름")}</span>
              <Input
                value={draft.title}
                maxLength={200}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            <label className="field">
              <span>{t("자료 종류")}</span>
              <Choice
                label={t("자료 종류")}
                value={draft.typeExplicit ? draft.type : "__unset__"}
                onChange={(v) =>
                  v === "__unset__"
                    ? setDraft({ ...draft, type: "other", typeExplicit: false })
                    : setDraft({
                        ...draft,
                        type: v as Material["type"],
                        typeExplicit: true,
                      })
                }
                options={[{ value: "__unset__", label: t("미분류") }, ...typeOptions]}
              />
            </label>
            <div className="field">
              <span>{t("공개 범위")}</span>
              <Choice
                label={t("공개 범위")}
                disabled={!canEditVisibility}
                value={draft.visibility ?? "shared"}
                onChange={(v) =>
                  setDraft({ ...draft, visibility: v as "private" | "shared" })
                }
                options={[
                  { value: "private", label: t("나만 보기") },
                  { value: "shared", label: t("함께 보기") },
                ]}
              />
              {!canEditVisibility && (
                <small className="material-info-note">
                  {t("작성자만 공개 범위를 바꿀 수 있어요.")}
                </small>
              )}
              {canEditVisibility &&
                hasCollaborators &&
                draft.visibility === "private" && (
                  <small className="material-info-note">
                    {t(
                      "나만 볼 수 있어요. 공동연구자와 함께 보려면 ‘함께 보기’로 바꿔 주세요.",
                    )}
                  </small>
                )}
            </div>
            {material.externalUrl !== undefined && (
              <label className="field">
                <span>{t("링크")}</span>
                <Input
                  type="url"
                  maxLength={3000}
                  value={draft.externalUrl ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, externalUrl: e.target.value })
                  }
                />
              </label>
            )}
            {error && (
              <p className="rms-error" role="alert">
                {error}
              </p>
            )}
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              {t("취소")}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? t("저장 중") : t("저장")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
