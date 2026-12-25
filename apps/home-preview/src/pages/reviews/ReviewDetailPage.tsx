import { BrandMark, BrandWordmark } from "@/components/brand/Brand";
import { useConfirm } from "@/components/ConfirmDialog";
import { Choice } from "@/components/experience";
import { useNavigationGuard } from "@/lib/navigation-guard";
import {
  createContext,
  Fragment,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { BackLink, useBackState } from "@/pages/student/shared";
import { useBusyKey } from "@/lib/use-busy-key";
import { numberPins, parsePin } from "./pdf-pin";
import {
  countOccurrences,
  currentStatus,
  isStatusReply,
  parseSuggestion,
  serializeStatus,
  serializeSuggestion,
} from "./suggestion";
import { SuggestionCard, SuggestionComposer } from "./SuggestionCard";
import { Checkbox, RadioGroup, RadioGroupItem } from "@montage-ui/core";
import { Input } from "@/components/ui/input";
import { Press } from "@/components/ui/press";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  EmptyState,
  Field,
  LoadingState,
  PageHeader,
  StatusBadge,
  TextLink,
  useDisabledReason,
} from "@/components/common";
import { SectionBoundary } from "@/components/SectionBoundary";
import { SettingsDialog } from "@/components/settings/SettingsDialog";
import { useOpenSettings } from "@/components/settings/use-settings-nav";
import { Icon } from "@/components/icons";
import { FileGlyph } from "@/components/FileGlyph";
import { OverflowActions } from "@/components/OverflowActions";
import {
  PdfViewer,
  type PdfPin,
  type PdfViewerHandle,
} from "@/components/PdfViewer";
import { useMediaQuery } from "@/lib/use-media-query";
import { playCue } from "@/lib/ui-sound";
import { useWorkspace } from "@/lib/workspace";
import { useLogout } from "@/components/LogoutDraftsDialog";
import {
  responseLabelsFor,
  uid,
  type ReviewComment,
  type ReviewItem,
  type ReviewResponse,
} from "@/lib/domain";
import { reviewPermissions } from "@/lib/review-permissions";
import {
  ResponseStatus,
  commentAnchor,
  commentLink,
  splitResolvedThreads,
  evidenceIssue,
  errorText,
  isLatestRound,
  latestResponse,
  latestRound,
  sharingLabels,
  sharingTone,
  timeText,
  versionForRound,
  incomingSummary,
} from "./helpers";
import { Tabs } from "@/components/ui/tabs";
import { ReviewDirectionButton } from "./RequestDirection";
import { ColumnResizer } from "./ColumnResizer";
import {
  defaultResponseWidth,
  fitResponseWidth,
  maxResponseWidth,
  useResponseWidth,
  useStackedReading,
} from "./column-width";
import { MOD_KEY, modShortcut } from "@/lib/mod-key";
import { currentUiScale } from "@/lib/ui-scale";
import { firstLine, splitPageReferences } from "./review-text";
import { reviewDecision } from "@/lib/home-inbox";
import { reviewFeedbackIds } from "@/lib/review-task";
import { ResponseTasks } from "./ResponseTasks";
import { unchangedSinceRound } from "@/lib/recheck-change";
import { ManuscriptRecheckDialog } from "@/components/reviews/ManuscriptRecheckDialog";

/** 댓글 id → PDF 핀 번호. 댓글 속 위치 표시를 PDF의 같은 번호 배지로 보여 줘요. */
const PinNumberContext = createContext<Map<string, number>>(new Map());

const pinBadgeStyle: CSSProperties = {
  display: "inline-grid",
  placeItems: "center",
  minWidth: 20,
  height: 20,
  marginRight: 6,
  padding: "0 6px",
  borderRadius: 10,
  background: "var(--brand)",
  color: "var(--semantic-static-white)",
  fontSize: "var(--typography-caption2-fontSize)",
  fontWeight: 700,
  verticalAlign: "1px",
};

/**
 * 글 속 페이지 표기(p.4, 4쪽, 4페이지)를 누르면 가운데 PDF가 그 페이지로 가요.
 * 첨부 파일이 없으면 onPage가 없어 그냥 글자로 둡니다.
 */
function WithPageLinks({
  text,
  onPage,
}: {
  text: string;
  onPage?: (page: number) => void;
}): ReactNode {
  if (!onPage) return text;
  return splitPageReferences(text).map((segment, index) =>
    segment.kind === "page" ? (
      <button
        key={index}
        type="button"
        className="review-page-link"
        aria-label={t("{text}, PDF {page}쪽으로 이동", {
          text: segment.text,
          page: segment.page,
        })}
        onClick={() => onPage(segment.page)}
      >
        {segment.text}
      </button>
    ) : (
      <Fragment key={index}>{segment.text}</Fragment>
    ),
  );
}

/** 편집 칸·댓글 칸: ⌘Enter(Ctrl+Enter)로 보내기. 한글 조합 중 Enter는 무시해요. */
function submitOnModEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (
    event.key !== "Enter" ||
    !(event.metaKey || event.ctrlKey) ||
    event.nativeEvent.isComposing
  )
    return;
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
}

/**
 * 댓글 하나의 ⋯ 메뉴(감사 F6). 링크 복사는 누구나, 편집·삭제는 쓴 사람만 할 수 있어요.
 * 삭제한 댓글에는 링크 복사만 남깁니다.
 */
function CommentMenu({
  comment,
  authorLabel,
  canManage,
  onCopyLink,
  onEdit,
  onDelete,
}: {
  comment: ReviewComment;
  authorLabel: string;
  canManage: boolean;
  onCopyLink: (id: string) => void;
  onEdit: (comment: ReviewComment) => void;
  onDelete: (comment: ReviewComment) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="review-comment-menu"
          aria-label={t("{name}님 댓글 메뉴", { name: authorLabel })}
        >
          <Icon name="more" size={15} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onCopyLink(comment.id)}>
          <Icon name="link" size={16} />
          {t("링크 복사")}
        </DropdownMenuItem>
        {canManage && (
          <DropdownMenuItem onSelect={() => onEdit(comment)}>
            <Icon name="edit" size={16} />
            {t("편집")}
          </DropdownMenuItem>
        )}
        {canManage && (
          <DropdownMenuItem onSelect={() => onDelete(comment)}>
            <Icon name="trash" size={16} />
            {t("삭제")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** 댓글 본문. 삭제한 댓글은 자리만 남기고, 편집 중에는 그 자리에서 고칩니다. */
function CommentBody({
  comment,
  editing,
  busy,
  onSave,
  onCancel,
  onPage,
}: {
  comment: ReviewComment;
  editing: boolean;
  busy: boolean;
  onSave: (body: string) => void;
  onCancel: () => void;
  onPage?: (page: number) => void;
}) {
  const hintId = useId();
  const pinNumber = useContext(PinNumberContext).get(comment.id);
  const pin = pinNumber ? parsePin(comment.body) : null;
  const [draft, setDraft] = useState(comment.body);
  useEffect(() => {
    if (editing) setDraft(comment.body);
  }, [editing, comment.body]);
  if (comment.deletedAt)
    return (
      <p className="review-comment-body is-deleted">
        {t("삭제한 댓글이에요.")}
      </p>
    );
  // ‘(수정됨)’은 작성자 줄의 시간 옆에 둬요(CommentThread).
  if (!editing)
    return (
      <p className="review-comment-body">
        {pinNumber && pin ? (
          <>
            <span
              style={pinBadgeStyle}
              aria-label={t("PDF 위치 핀 {number}", { number: pinNumber })}
            >
              {pinNumber}
            </span>
            <WithPageLinks text={`p.${pin.page} ${pin.text}`} onPage={onPage} />
          </>
        ) : (
          <WithPageLinks text={comment.body} onPage={onPage} />
        )}
      </p>
    );
  const body = draft.trim();
  return (
    <form
      className="review-comment-edit"
      onSubmit={(event) => {
        event.preventDefault();
        if (body && body !== comment.body) onSave(body);
        else onCancel();
      }}
    >
      <textarea
        aria-label={t("댓글 편집")}
        value={draft}
        maxLength={10000}
        rows={3}
        autoFocus
        aria-describedby={hintId}
        aria-keyshortcuts={
          MOD_KEY === "⌘" ? "Meta+Enter Escape" : "Control+Enter Escape"
        }
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            onCancel();
            return;
          }
          submitOnModEnter(event);
        }}
      />
      <div className="review-comment-edit-actions">
        <small id={hintId} className="review-comment-edit-hint">
          {t("{keys}로 저장 · Esc로 취소", { keys: modShortcut("Enter") })}
        </small>
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          {t("취소")}
        </Button>
        <Button type="submit" size="sm" disabled={busy || !body}>
          {t("저장")}
        </Button>
      </div>
    </form>
  );
}

function CommentThread({
  comment,
  replies,
  canWrite,
  canReply,
  busy,
  onReply,
  onResolve,
  onCopyLink,
  onUpdate,
  onDelete,
  onPage,
  userId,
  renderSuggestion,
  renderSuggestionEditor,
  canSetStatus,
}: {
  comment: ReviewComment;
  replies: ReviewComment[];
  /** 처리 답글을 남길 수 있는 사람(보낸 쪽)인지. 그 사람의 처리 답글만 카드 상태로 바뀌어요. */
  canSetStatus: (userId: string | undefined) => boolean;
  /** 수정 제안 댓글이면 카드를 돌려줘요. 아니면 null. */
  renderSuggestion?: (
    comment: ReviewComment,
    replies: ReviewComment[],
  ) => ReactNode;
  /** 수정 제안을 고칠 때 여는 카드. 제안이 아니면 null이고, 보통 댓글처럼 그 자리에서 고쳐요. */
  renderSuggestionEditor?: (
    comment: ReviewComment,
    close: () => void,
  ) => ReactNode;
  canWrite: boolean;
  /** 답글 칸이 열려 있는 최신 검토에서만 [답글]을 보여 줘요. */
  canReply: boolean;
  busy: boolean;
  onReply: (comment: ReviewComment) => void;
  onResolve: (id: string, value: boolean) => void;
  onCopyLink: (id: string) => void;
  onUpdate: (id: string, body: string) => Promise<boolean>;
  onDelete: (comment: ReviewComment) => void;
  onPage?: (page: number) => void;
  userId: string;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  // 수정 제안이면 카드로 보이고, 학생의 처리 답글([suggest-status:…])은 카드 안 상태 문장으로 바뀌어요.
  const suggestionCard =
    !comment.deletedAt && editingId !== comment.id
      ? (renderSuggestion?.(comment, replies) ?? null)
      : null;
  const suggestionEditor =
    editingId === comment.id
      ? (renderSuggestionEditor?.(comment, () => setEditingId(null)) ?? null)
      : null;
  const visibleReplies = suggestionCard || suggestionEditor
    ? replies.filter((reply) => !isStatusReply(reply, canSetStatus))
    : replies;
  // 작성자 · 시간 · (수정됨)을 한 줄에 맞춰요. 답글도 같은 줄 구조를 써요.
  const authorLine = (value: ReviewComment, reply = false) => (
    <div className="review-comment-author">
      <Avatar
        me={value.userId === userId}
        name={value.authorName || t("검")}
        size={reply ? 20 : 24}
      />
      <strong>{authorOf(value)}</strong>
      <span className="review-comment-meta">
        <time dateTime={value.createdAt} title={value.createdAt}>
          {timeText(value.createdAt)}
        </time>
        {value.editedAt && !value.deletedAt && (
          <small className="review-comment-edited">{t("(수정됨)")}</small>
        )}
      </span>
      {menuOf(value)}
    </div>
  );
  const authorOf = (value: ReviewComment) =>
    value.authorName || (value.userId === userId ? t("나") : t("검토 참여자"));
  const canManage = (value: ReviewComment) =>
    canWrite && value.userId === userId && !value.deletedAt;
  const menuOf = (value: ReviewComment) => (
    <CommentMenu
      comment={value}
      authorLabel={authorOf(value)}
      canManage={canManage(value)}
      onCopyLink={onCopyLink}
      onEdit={(target) => setEditingId(target.id)}
      onDelete={onDelete}
    />
  );
  const bodyOf = (value: ReviewComment) => (
    <CommentBody
      comment={value}
      editing={editingId === value.id}
      busy={busy}
      onPage={onPage}
      onCancel={() => setEditingId(null)}
      onSave={(body) =>
        void onUpdate(value.id, body).then((saved) => {
          if (saved) setEditingId(null);
        })
      }
    />
  );
  return (
    <article
      id={commentAnchor(comment.id)}
      className={`review-comment-thread ${comment.resolved ? "is-resolved" : ""}`}
    >
      {authorLine(comment)}
      {suggestionCard ?? suggestionEditor ?? bodyOf(comment)}
      <div className="review-comment-actions">
        {comment.resolved && !comment.deletedAt && (
          <StatusBadge tone="neutral">{t("해결됨")}</StatusBadge>
        )}
        {canWrite && !comment.deletedAt && editingId !== comment.id && (
          <>
            {canReply && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onReply(comment)}
              >
                {t("답글")}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => onResolve(comment.id, !comment.resolved)}
            >
              {comment.resolved ? t("다시 열기") : t("해결로 표시")}
            </button>
          </>
        )}
      </div>
      {visibleReplies.map((reply) => (
        <div
          className="review-comment-reply"
          key={reply.id}
          id={commentAnchor(reply.id)}
        >
          {authorLine(reply, true)}
          {bodyOf(reply)}
        </div>
      ))}
    </article>
  );
}

/**
 * 교수가 이 항목에 의견을 남긴 뒤 다음에 할 일을 알려 줍니다(검수 H-3).
 * 이 검토 요청 안의 항목만 셉니다. 여러 학생을 모아 보는 화면이 아닙니다.
 * ‘승인’·‘완료’라는 말은 쓰지 않습니다(docs/design/ux-writing.md).
 */
function ProfessorProgress({
  pending,
  onNext,
}: {
  pending: ReviewItem[];
  onNext: (item: ReviewItem) => void;
}) {
  if (!pending.length)
    return (
      <div className="review-progress is-done" role="status">
        <Icon name="check-circle" variant="fill" size={16} />
        <p>
          {t(
            "이 요청의 모든 항목에 의견을 남겼어요. 학생에게 알림으로 보여요.",
          )}
        </p>
      </div>
    );
  return (
    <div className="review-progress" role="status">
      <p>{t("의견을 남기지 않은 항목 {count}개", { count: pending.length })}</p>
      <Button size="sm" onClick={() => onNext(pending[0])}>
        {t("다음 항목")}
        <Icon name="arrow-right" size={14} />
      </Button>
    </div>
  );
}
/**
 * `embedded`: 학생이 앱 셸 안에서 열 때. 셸이 로고·계정 메뉴·<main>을 이미 그리므로
 * 이 화면은 그것들을 다시 그리지 않습니다(2026-11-09 검수 E-7).
 */
/** 오류 줄은 댓글 아래에 있어요. 응답을 저장하다 실패하면 화면 밖에 있을 수 있어 보이는 곳까지 옮깁니다. */
function revealError(element: HTMLElement | null) {
  element?.scrollIntoView?.({ block: "nearest" });
}

export function ReviewDetailPage({ embedded = false }: { embedded?: boolean }) {
  const { requestId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  // 틀 밖 화면이라 설정 창을 이 화면이 직접 그립니다(IA v2 07 §5 X2).
  const openSettings = useOpenSettings();
  const [confirmDialog, askConfirm] = useConfirm();
  const context = useWorkspace();
  const [logoutDialog, logout] = useLogout();
  const {
    data,
    user,
    mode,
    loading,
    error: workspaceError,
    refresh,
    respond,
    comment: sendComment,
    resolveComment,
    updateComment,
    deleteComment,
    recheck,
    setSharing,
    markRead,
    save,
    remove,
  } = context;
  const request = data.reviews.find((r) => r.id === requestId);
  // 첫 원고 링크를 앱 안 이동으로 열면(이미 로그인한 채 /login?next=에서 '계속하기') 기록을 다른 주소에서
  // 불러온 뒤라, 교수님 계정에 요청을 잇는 단계(rms_claim_manuscript)를 건너뛰어요. 이 주소로 아직
  // 확인하지 않은 요청이면 한 번만 다시 불러와 잇습니다.
  const claimChecked = useRef<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  useEffect(() => {
    if (mode !== "connected" || loading || request || !requestId) return;
    if (
      data.reviewAccess?.requestId === requestId ||
      claimChecked.current === requestId
    )
      return;
    claimChecked.current = requestId;
    setClaiming(true);
    void refresh().finally(() => setClaiming(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, loading, !!request, requestId, data.reviewAccess?.requestId]);
  const back = useBackState();
  const items = data.reviewItems.filter((r) => r.requestId === requestId);
  const queryRound = data.rounds.find(
    (r) => r.id === params.get("round") && r.requestId === requestId,
  );
  const item =
    items.find((r) => r.id === params.get("item")) ??
    items.find((r) => r.id === queryRound?.itemId) ??
    items[0];
  const rounds = data.rounds
    .filter((r) => r.itemId === item?.id && r.requestId === requestId)
    .sort((a, b) => b.number - a.number);
  const nextRoundNumber = (rounds[0]?.number ?? 0) + 1;
  const round = rounds.find((r) => r.id === params.get("round")) ?? rounds[0];
  // 첫 원고의 1차만 '원고 확인 / 수정 의견 있음'으로 묻고, 2차부터는 수정본 말을 써요(07 2절).
  const manuscriptRound = !!request?.firstManuscript && round?.number === 1;
  const labels = responseLabelsFor(request, round?.number ?? 1);
  // Pin the opened round so background refresh never replaces an in-progress response.
  useEffect(() => {
    if (round && !params.get("round")) {
      const next = new URLSearchParams(params);
      next.set("item", round.itemId);
      next.set("round", round.id);
      setParams(next, { replace: true });
    }
  }, [round?.id, params, setParams]);
  const response = latestResponse(data, round?.id);
  const permissions = reviewPermissions(request, user.id, data);
  const isOwner = permissions.canManageResearch;
  const isProfessor = permissions.isAssignedProfessor;
  const canManageSending = permissions.canManageSending;
  const canRead = permissions.canRead;
  const canWrite = permissions.canWrite;
  const canComment = permissions.canComment;
  const canRespond =
    permissions.canRespondLatest && !!round && isLatestRound(data, round);
  // 지난 검토는 당시 그대로 읽기만 해요. 새 댓글과 핀은 상대가 보고 있는 최신 검토에만 남겨요.
  const canAddComment =
    canComment && !!round && isLatestRound(data, round);
  const version =
    request && round ? versionForRound(round, request, data) : undefined;
  const [mobilePanel, setMobilePanel] = useState<"document" | "response">(
    "document",
  );
  const pdfViewer = useRef<PdfViewerHandle>(null);
  const responseColumn = useRef<HTMLElement>(null);
  const itemStrip = useRef<HTMLElement>(null);
  // 알림으로 뒤쪽 항목을 열 때 가로 목록만 옮기고 원고의 세로 읽기 위치는 지킵니다.
  useEffect(() => {
    const strip = itemStrip.current;
    if (!strip) return;
    const reveal = () => {
      const current = strip.querySelector<HTMLElement>('[aria-current="true"]');
      if (!current || strip.scrollWidth <= strip.clientWidth) return;
      const bounds = strip.getBoundingClientRect();
      const row = current.getBoundingClientRect();
      if (row.left < bounds.left || row.right > bounds.right) {
        strip.scrollLeft +=
          row.left - bounds.left - (bounds.width - row.width) / 2;
      }
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [item?.id, items.length]);
  const [pinMode, setPinMode] = useState(false);
  // 1200px 이상에서만 문서 열과 응답 열 사이 경계를 끌어 너비를 바꿔요.
  const resizable = useMediaQuery("(min-width: 1200px)");
  const [responseWidth, setResponseWidth] = useResponseWidth();
  // 읽기 열이 560px보다 좁아지면 응답 열을 아래로 내려요(QA-15). 그때는 경계선도 두지 않아요.
  // 쌓을지는 응답 열의 가장 좁은 폭으로 정하고, 저장한 폭은 칸에 맞게 줄여서만 씁니다.
  const [readingGridRef, stackedReading, readingGridWidth] =
    useStackedReading(resizable);
  const columnsResizable = resizable && !stackedReading;
  const responseMax =
    columnsResizable && readingGridWidth > 0
      ? maxResponseWidth(readingGridWidth, currentUiScale())
      : undefined;
  const shownResponseWidth =
    responseMax === undefined
      ? responseWidth
      : fitResponseWidth(
          responseWidth ??
            defaultResponseWidth(window.innerWidth / currentUiScale()),
          readingGridWidth,
          currentUiScale(),
        );
  const reduceMotion = useReducedMotion();
  // 댓글·볼 위치의 ‘p.4’를 누르면 가운데 PDF를 그 페이지로 옮겨요. 좁은 화면은 문서 칸으로 바꿔요.
  const jumpToPage = (page: number) => {
    setMobilePanel("document");
    pdfViewer.current?.goToPage(page);
  };
  // 교수님이 지금 보는 쪽. 의견을 고르면 함께 보여 주고 저장해요(07 3-1의 9). '빼기'를 누르면 쪽 없이 저장해요.
  const [readingPage, setReadingPage] = useState<number | null>(null);
  const [pageOmitted, setPageOmitted] = useState(false);
  const [responseDrafts, setResponseDrafts] = useState<
    Record<
      string,
      { result: "" | "confirmed" | "changes_requested"; comment: string }
    >
  >({});
  const [editingRound, setEditingRound] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>(
    {},
  );
  const [replyTo, setReplyTo] = useState<
    Record<string, ReviewComment | undefined>
  >({});
  // 교수 수정 제안(S2): PDF에서 고른 문장. 있으면 의견 칸 위에 작성 카드가 열려요.
  // PDF를 열지 못하면 위치를 찍을 곳이 없으니 핀 단추를 숨겨요.
  const [pdfFailed, setPdfFailed] = useState(false);
  const [suggestDraft, setSuggestDraft] = useState<{
    roundId: string;
    page: number;
    x: number;
    y: number;
    quote: string;
  } | null>(null);
  const navigate = useNavigate();
  const { busy, run: runBusy } = useBusyKey();
  const [error, setError] = useState("");
  // 칸 하나에 대한 오류는 그 칸 바로 아래에 보여 줍니다(QA D-016).
  const [reasonError, setReasonError] = useState("");
  const [emailError, setEmailError] = useState("");
  const reasonInput = useRef<HTMLTextAreaElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const [sharingOpen, setSharingOpen] = useState(false);
  const [sharingEmail, setSharingEmail] = useState("");
  const [recheckOpen, setRecheckOpen] = useState(false);
  const [manuscriptRecheckOpen, setManuscriptRecheckOpen] = useState(false);
  const [recheckConfirmed, setRecheckConfirmed] = useState(false);
  const [history, setHistory] = useState<Record<string, ReviewResponse[]>>({});
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyError, setHistoryError] = useState("");
  // 해결한 댓글은 접어 두고, 펼친 상태는 차수를 바꾸면 처음으로 돌아가요(감사 F6).
  const [resolvedOpen, setResolvedOpen] = useState(false);
  const scrolledAnchor = useRef("");
  const seen = useRef(new Set<string>());
  const recheckKey = useRef(uid());
  const comments = data.comments
    .filter((r) => r.roundId === round?.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const pinNumbers = numberPins(comments);
  const suggestionCount = comments.filter(
    (c) => !c.deletedAt && !c.parentId && !!parseSuggestion(c.body),
  ).length;
  // 수정 제안의 처리 상태는 보낸 쪽만 남겨요(QA-66). 지정 교수와 이 요청에 응답한 적 있는 교수의
  // 답글은 꼬리표가 있어도 상태로 세지 않아요. 서버 트리거도 같은 규칙으로 막아요.
  const reviewerIds = new Set(
    [
      request?.professorId,
      ...data.responses
        .filter((r) =>
          data.rounds.some(
            (x) => x.id === r.roundId && x.requestId === requestId,
          ),
        )
        .map((r) => r.userId),
    ].filter((id): id is string => !!id),
  );
  const canSetSuggestionStatus = (id: string | undefined) =>
    !!id && !reviewerIds.has(id);
  // 최신 차수의 제안을 모두 처리했으면 [다시 확인 요청]을 앞에 둬요(교수 제안 기획 4절 학생 5).
  const latestSuggestions = data.comments.filter(
    (c) =>
      c.roundId === rounds[0]?.id &&
      !c.deletedAt &&
      !c.parentId &&
      !!parseSuggestion(c.body),
  );
  const allSuggestionsHandled =
    latestSuggestions.length > 0 &&
    latestSuggestions.every(
      (c) =>
        currentStatus(
          c,
          data.comments.filter((r) => r.parentId === c.id),
          canSetSuggestionStatus,
        ).status !== "open",
    );
  const ownResponse = response?.userId === user.id ? response : undefined;
  const draft = round
    ? (responseDrafts[round.id] ?? {
        result: ownResponse?.result ?? "",
        comment: ownResponse?.comment ?? "",
      })
    : { result: "" as const, comment: "" };
  // 남긴 의견은 접어 보여 주고, [의견 바꾸기]를 누르거나 쓰던 내용이 있으면 칸을 열어요.
  const editingResponse =
    !!ownResponse &&
    !!round &&
    canRespond &&
    (editingRound === round.id || !!responseDrafts[round.id]);
  // 이미 남긴 응답은 바꾼 것이 있을 때만 저장할 수 있어요(감사 B2·B4). 함께 남길 쪽 번호만 바꾸거나
  // '빼기'로 지운 것도 바뀐 것이에요. PDF가 아직 읽는 쪽을 알려 주지 않았으면 남겨 둔 쪽을 그대로 써요.
  const nextPage =
    draft.result !== "changes_requested" || pageOmitted
      ? null
      : (readingPage ?? ownResponse?.page ?? null);
  const unchanged =
    !!ownResponse &&
    draft.result === ownResponse.result &&
    draft.comment.trim() === (ownResponse.comment ?? "").trim() &&
    nextPage === (ownResponse.page ?? null);
  const responseReason = useDisabledReason(
    !busy &&
      (!draft.result
        ? t("하나를 고르면 저장할 수 있어요.")
        : unchanged && t("바뀐 내용이 없어요.")),
  );
  const responseIsDirty = Object.entries(responseDrafts).some(([id, value]) => {
    const saved = data.responses.find(
      (r) => r.roundId === id && r.userId === user.id,
    );
    return (
      value.result !== (saved?.result ?? "") ||
      value.comment.trim() !== (saved?.comment ?? "").trim()
    );
  });
  useNavigationGuard({
    dirty:
      responseIsDirty ||
      Object.values(commentDrafts).some((text) => !!text.trim()) ||
      (sharingOpen &&
        sharingEmail.trim().toLowerCase() !== request?.professorEmail),
    busy: !!busy && busy !== "history",
    label: t("의견과 댓글"),
    exportDraft: () => ({
      title: t("검토 · {title}", { title: request?.title ?? "" }),
      text: [
        ...Object.values(responseDrafts)
          .filter((draft) => draft.comment.trim())
          .map((draft) =>
            t("검토 의견: {text}", { text: draft.comment.trim() }),
          ),
        ...Object.values(commentDrafts)
          .filter((text) => text.trim())
          .map((text) => t("댓글: {text}", { text: text.trim() })),
      ].join("\n\n"),
    }),
    onDiscard: () => {
      setResponseDrafts({});
      setCommentDrafts({});
      setSharingOpen(false);
    },
  });
  const privateResult = data.results.find(
    (r) => r.id === item?.resultId && r.researchId === request?.researchId,
  );
  const privateVersion = data.versions.find(
    (r) => r.id === privateResult?.versionId,
  );
  // 근거 문제는 창 안의 경고 문장이 알려 주므로 그 문장과 버튼을 잇습니다.
  const recheckIssue = privateResult ? evidenceIssue(privateResult, data) : "";
  const recheckUnchanged = unchangedSinceRound(rounds[0], privateResult);
  const evidenceWarningId = useId();
  const recheckReason = useDisabledReason(
    !busy &&
      !recheckIssue &&
      !recheckConfirmed &&
      t("공개 확인에 체크하면 요청할 수 있어요."),
  );
  const doAction = async (
    key: string,
    operation: () => Promise<unknown>,
    success?: string,
  ) =>
    (await runBusy(key, async () => {
      setError("");
      try {
        await operation();
        if (success) toast.success(success);
        return true;
      } catch (failure) {
        setError(errorText(failure));
        return false;
      }
    })) ?? false;
  useEffect(() => {
    if (!round || !canRead) return;
    const key = `${round.id}:${response?.updatedAt ?? ""}:${comments.at(-1)?.createdAt ?? ""}`;
    if (seen.current.has(key)) return;
    seen.current.add(key);
    void markRead(round.id).catch(() => {
      seen.current.delete(key);
    });
  }, [
    round?.id,
    response?.updatedAt,
    comments.at(-1)?.createdAt,
    canRead,
    markRead,
  ]);
  useEffect(() => {
    setError("");
    setReasonError("");
    setHistoryOpen(false);
    setHistoryError("");
    setPinMode(false);
    setResolvedOpen(false);
    setReadingPage(null);
    setPageOmitted(false);
  }, [round?.id]);
  // 알림의 '의견 보기'는 ?page=로 교수님이 의견을 남긴 쪽을 열어요(07 3-1의 10). 같은 주소에서는 한 번만 옮겨요.
  const pageParam = Number(params.get("page"));
  const openedPage = useRef("");
  useEffect(() => {
    if (!round || !version || !Number.isInteger(pageParam) || pageParam < 1)
      return;
    const key = `${round.id}:${pageParam}`;
    if (openedPage.current === key) return;
    openedPage.current = key;
    jumpToPage(pageParam);
  }, [round?.id, version?.id, pageParam]);
  const activeCommentCount = comments.filter((c) => !c.deletedAt).length;
  const commentThreads = comments.filter(
    (r) =>
      (!r.parentId || !comments.some((parent) => parent.id === r.parentId)) &&
      (!r.deletedAt ||
        comments.some((reply) => reply.parentId === r.id && !reply.deletedAt)),
  );
  const { open: openThreads, resolved: resolvedThreads } =
    splitResolvedThreads(commentThreads);
  const resolvedRegionId = useId();
  const firstResolved = resolvedThreads.find((thread) => !thread.deletedAt);
  const resolvedSummary = firstResolved ? firstLine(firstResolved.body) : "";
  // #comment-<id> 링크로 열면 그 댓글로 내려가요. 해결해서 접힌 댓글이면 먼저 펼쳐요.
  useEffect(() => {
    const anchor = window.location.hash.slice(1);
    if (!anchor || scrolledAnchor.current === anchor) return;
    const target = comments.find((c) => commentAnchor(c.id) === anchor);
    if (!target) return;
    const thread =
      commentThreads.find((c) => c.id === (target.parentId ?? target.id)) ??
      target;
    if (thread.resolved && !resolvedOpen) {
      setResolvedOpen(true);
      return;
    }
    const element = document.getElementById(anchor);
    if (!element) return;
    scrolledAnchor.current = anchor;
    element.scrollIntoView({ block: "center" });
  }, [round?.id, comments.length, resolvedOpen]);
  const copyCommentLink = async (id: string) => {
    try {
      await navigator.clipboard.writeText(
        commentLink(window.location.href, id),
      );
      playCue("copy");
      toast.success(t("댓글 링크를 복사했어요."));
    } catch {
      toast.error(
        t("링크를 복사하지 못했어요. 브라우저 주소창의 링크를 복사해 주세요."),
      );
    }
  };
  const renderThread = (record: ReviewComment) => (
    <CommentThread
      key={record.id}
      comment={record}
      renderSuggestion={renderSuggestion}
      renderSuggestionEditor={renderSuggestionEditor}
      replies={comments.filter(
        (reply) => reply.parentId === record.id && !reply.deletedAt,
      )}
      canWrite={canComment}
      canReply={canAddComment}
      canSetStatus={canSetSuggestionStatus}
      busy={!!busy}
      userId={user.id}
      onReply={(parent) => {
        if (!round) return;
        setReplyTo((current) => ({ ...current, [round.id]: parent }));
        setMobilePanel("response");
      }}
      onResolve={(id, value) =>
        void doAction(
          `resolve-${id}`,
          () => resolveComment(id, value),
          value ? t("대화를 해결로 표시했어요.") : t("대화를 다시 열었어요."),
        )
      }
      onCopyLink={(id) => void copyCommentLink(id)}
      onUpdate={(id, body) =>
        doAction(
          `edit-${id}`,
          () => updateComment(id, body),
          t("댓글을 고쳤어요."),
        )
      }
      onPage={version ? jumpToPage : undefined}
      onDelete={(target) =>
        void askConfirm({
          title: t("이 댓글을 삭제할까요?"),
          description: t(
            "삭제하면 되돌릴 수 없어요. 답글이 있으면 자리는 남고 내용만 가려져요.",
          ),
          confirmLabel: t("삭제"),
          destructive: true,
        }).then((ok) => {
          if (ok)
            void doAction(
              `delete-${target.id}`,
              () => deleteComment(target.id),
              t("댓글을 삭제했어요."),
            ).then((deleted) => {
              if (deleted && round && replyTo[round.id]?.id === target.id) {
                setReplyTo((current) => ({
                  ...current,
                  [round.id]: undefined,
                }));
              }
            });
        })
      }
    />
  );
  const selectItem = (value: ReviewItem) => {
    const next = new URLSearchParams(params);
    next.set("item", value.id);
    next.delete("round");
    next.delete("comment");
    next.delete("page");
    setParams(next);
    setMobilePanel("document");
  };
  const selectRound = (id: string) => {
    const next = new URLSearchParams(params);
    if (item) next.set("item", item.id);
    next.set("round", id);
    next.delete("comment");
    next.delete("page");
    setParams(next);
  };
  const submitResponse = async (event: FormEvent) => {
    event.preventDefault();
    if (!round || !canRespond) return;
    if (!draft.result) {
      setError(t("이 항목이 어떤지 골라 주세요."));
      return;
    }
    const chosenResult = draft.result;
    if (draft.result === "changes_requested" && !draft.comment.trim()) {
      setReasonError(
        manuscriptRound
          ? t("어떤 부분을 어떻게 고치면 좋을지 적어 주세요.")
          : t("추가로 수정할 내용을 적어 주세요."),
      );
      reasonInput.current?.focus();
      return;
    }
    setReasonError("");
    const page = nextPage;
    const saved = await doAction(
      "response",
      () =>
        respond({
          roundId: round.id,
          result: chosenResult,
          comment: draft.comment.trim(),
          page,
        }),
      chosenResult === "changes_requested"
        ? t("{number}차 검토에 의견을 남겼어요.", { number: round.number })
        : t("검토 의견을 저장했어요."),
    );
    if (saved) {
      setEditingRound(null);
      setResponseDrafts((current) => {
        const next = { ...current };
        delete next[round.id];
        return next;
      });
    }
  };
  const submitComment = async (event: FormEvent) => {
    event.preventDefault();
    if (!round || !canAddComment || !commentDrafts[round.id]?.trim()) return;
    const saved = await doAction(
      "comment",
      () =>
        sendComment({
          roundId: round.id,
          body: commentDrafts[round.id].trim(),
          parentId: replyTo[round.id]?.id,
        }),
      t("댓글을 남겼어요."),
    );
    if (saved) {
      setCommentDrafts((current) => ({ ...current, [round.id]: "" }));
      setReplyTo((current) => ({ ...current, [round.id]: undefined }));
    }
  };
  const submitSuggestion = async (value: {
    replacement: string;
    reason: string;
  }) => {
    if (!round || !suggestDraft || !canWrite) return;
    const body = serializeSuggestion(
      {
        quote: suggestDraft.quote,
        replacement: value.replacement,
        reason: value.reason,
      },
      `[p.${suggestDraft.page} @ ${suggestDraft.x}%,${suggestDraft.y}%]`,
    );
    const saved = await doAction(
      "suggest",
      () => sendComment({ roundId: round.id, body }),
      t("수정 제안을 남겼어요."),
    );
    if (saved) setSuggestDraft(null);
  };
  const markSuggestion = (
    target: ReviewComment,
    status: "applied" | "declined",
    reason = "",
  ) => {
    if (!round || !canComment || !canSetSuggestionStatus(user.id)) return;
    void doAction(
      `suggest-${target.id}`,
      () =>
        sendComment({
          roundId: round.id,
          body: serializeStatus(status, reason),
          parentId: target.id,
        }),
      status === "applied"
        ? t("반영함으로 표시했어요.")
        : t("반영 안 함으로 표시했어요."),
    );
  };
  // 이 연구의 마진 원고에서 원문이 정확히 한 번 나오는 글(규칙 4). 0개·2개 이상이면 없음.
  const manuscriptMatch = (quote: string) => {
    const researchId = request?.researchId;
    if (!researchId) return null;
    let hit: string | null = null;
    let total = 0;
    for (const doc of data.documents) {
      if (doc.researchId !== researchId) continue;
      const count = countOccurrences(doc.text ?? "", quote);
      if (count) hit = doc.id;
      total += count;
      if (total > 1) return null;
    }
    return total === 1 ? hit : null;
  };
  const suggestionViewer: "student" | "professor" | "reader" = isProfessor
    ? "professor"
    : canComment && canSetSuggestionStatus(user.id)
      ? "student"
      : "reader";
  const renderSuggestion = (
    record: ReviewComment,
    replies: ReviewComment[],
  ) => {
    const suggestion = parseSuggestion(record.body);
    if (!suggestion) return null;
    const state = currentStatus(record, replies, canSetSuggestionStatus);
    const statusReply = [...replies]
      .reverse()
      .find((reply) => isStatusReply(reply, canSetSuggestionStatus));
    const docId =
      suggestionViewer === "student" ? manuscriptMatch(suggestion.quote) : null;
    return (
      <SuggestionCard
        suggestion={suggestion}
        page={parsePin(record.body)?.page}
        pinNumber={pinNumbers.get(record.id)}
        status={state.status}
        statusReason={state.reason}
        studentName={statusReply?.authorName || t("학생")}
        viewer={suggestionViewer}
        busy={!!busy}
        canReplace={!!docId}
        onCopy={() => {
          void navigator.clipboard
            .writeText(suggestion.replacement)
            .then(() => toast.success(t("제안 문장을 복사했어요.")))
            .catch(() =>
              toast.error(t("복사하지 못했어요. 직접 선택해 복사해 주세요.")),
            );
        }}
        onApply={() => markSuggestion(record, "applied")}
        onDecline={(reason) => markSuggestion(record, "declined", reason)}
        onReplace={() => {
          if (!docId || !request?.researchId) return;
          navigate(`/r/${request.researchId}/docs/w/${docId}`, {
            state: {
              professorSuggestion: {
                quote: suggestion.quote,
                replacement: suggestion.replacement,
              },
            },
          });
        }}
      />
    );
  };
  // 남긴 제안을 고칠 때도 처음 쓸 때와 같은 카드를 열어요. 위치 표시는 그대로 이어 써요.
  const renderSuggestionEditor = (record: ReviewComment, close: () => void) => {
    const suggestion = parseSuggestion(record.body);
    if (!suggestion) return null;
    const pin = parsePin(record.body);
    return (
      <SuggestionComposer
        quote={suggestion.quote}
        page={pin?.page}
        initial={suggestion}
        busy={busy === `edit-${record.id}`}
        onCancel={close}
        onSubmit={(value) =>
          void doAction(
            `edit-${record.id}`,
            () =>
              updateComment(
                record.id,
                serializeSuggestion(
                  { quote: suggestion.quote, ...value },
                  pin ? `[p.${pin.page} @ ${pin.x}%,${pin.y}%]` : "",
                ),
              ),
            t("수정 제안을 고쳤어요."),
          ).then((saved) => {
            if (saved) close();
          })
        }
      />
    );
  };
  // 제안을 모두 처리했으면 이 버튼을 차수 선택보다 앞에 둬요(allSuggestionsHandled).
  // 첫 원고는 고친 PDF와 바뀐 곳으로 다음 차수를 만들고(07 3-2), 수정 결과 요청은 수정 결과로 다시 물어요.
  const recheckButton =
    canManageSending &&
    request?.status === "shared" &&
    (request.firstManuscript ? (
      <Button
        size="sm"
        variant={allSuggestionsHandled ? "default" : "outline"}
        disabled={!!busy || !item || !rounds[0]}
        onClick={() => {
          setError("");
          setManuscriptRecheckOpen(true);
        }}
      >
        <Icon name="refresh" size={15} />
        {t("{number}차 검토 요청", { number: nextRoundNumber })}
      </Button>
    ) : (
      <Button
        size="sm"
        variant={allSuggestionsHandled ? "default" : "outline"}
        disabled={!!busy || !privateResult}
        onClick={() => {
          recheckKey.current = uid();
          setRecheckConfirmed(false);
          setError("");
          setRecheckOpen(true);
        }}
      >
        <Icon name="refresh" size={15} />
        {t("다시 확인 요청")}
      </Button>
    ));
  const manuscriptRechecked = ({
    number,
    copied,
  }: {
    number: number;
    copied: boolean;
  }) => {
    setManuscriptRecheckOpen(false);
    toast.success(
      mode !== "connected"
        ? t(
            "{number}차 검토를 만들었어요. 미리보기에서는 이 브라우저에서만 열 수 있어요.",
            { number },
          )
        : copied
          ? t(
              "{number}차 검토를 요청했어요. 링크를 복사했어요. 교수님께 다시 전달해 주세요.",
              { number },
            )
          : t(
              "{number}차 검토를 요청했어요. 위의 '링크 복사'로 교수님께 다시 전달해 주세요.",
              { number },
            ),
    );
    if (!item) return;
    const next = new URLSearchParams(params);
    next.set("item", item.id);
    next.delete("round");
    setParams(next);
  };
  const copyLink = async () => {
    if (!canManageSending) return;
    try {
      const url = new URL(`/reviews/${requestId}`, window.location.origin);
      if (item) url.searchParams.set("item", item.id);
      if (round) url.searchParams.set("round", round.id);
      await navigator.clipboard.writeText(url.href);
      playCue("copy");
      toast.success(
        request?.status === "stopped"
          ? t(
              "링크를 복사했어요. 공유를 중지한 상태라 다시 공유해야 교수님이 열 수 있어요.",
            )
          : t("링크를 복사했어요. 교수님께 직접 전달해 주세요."),
      );
    } catch {
      toast.error(
        t("링크를 복사하지 못했어요. 브라우저 주소창의 링크를 복사해 주세요."),
      );
    }
  };
  const saveSharing = async (
    status: "shared" | "stopped",
    changeEmail: boolean,
  ) => {
    if (!request || !canManageSending) return;
    if (
      changeEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sharingEmail.trim())
    ) {
      setEmailError(t("교수님 계정의 이메일 주소를 확인해 주세요."));
      emailInput.current?.focus();
      return;
    }
    setEmailError("");
    const saved = await doAction(
      "sharing",
      () =>
        setSharing(
          request.id,
          status,
          changeEmail ? sharingEmail.trim().toLowerCase() : undefined,
        ),
      request.status === status
        ? t("공유 설정을 저장했어요.")
        : status === "stopped"
          ? t("공유를 중지했어요. 지금까지의 검토 기록은 그대로 남아요.")
          : t("다시 공유했어요. 교수님이 같은 링크로 열 수 있어요."),
    );
    if (saved) setSharingOpen(false);
  };
  const submitRecheck = async () => {
    if (
      !canManageSending ||
      request?.status !== "shared" ||
      !item ||
      !privateResult ||
      !recheckConfirmed
    )
      return;
    const issue = evidenceIssue(privateResult, data);
    if (issue) {
      setError(issue);
      return;
    }
    const saved = await doAction(
      "recheck",
      () =>
        recheck({
          requestId: request.id,
          itemId: item.id,
          resultId: privateResult.id,
          requestKey: recheckKey.current,
        }),
      t(
        "{number}차 검토를 만들었어요. 교수님은 같은 검토 링크에서 볼 수 있어요.",
        { number: nextRoundNumber },
      ),
    );
    if (saved) {
      recheckKey.current = uid();
      setRecheckOpen(false);
      const next = new URLSearchParams(params);
      next.set("item", item.id);
      next.delete("round");
      setParams(next);
    }
  };
  const loadHistory = async () => {
    if (!round) return;
    if (historyOpen) {
      setHistoryOpen(false);
      return;
    }
    const historyContext = context as typeof context & {
      responseHistory?: (roundId: string) => Promise<ReviewResponse[]>;
    };
    if (!historyContext.responseHistory) return;
    setHistoryError("");
    const saved = await runBusy("history", async () => {
      try {
        const values = await historyContext.responseHistory!(round.id);
        setHistory((current) => ({ ...current, [round.id]: values }));
        return true;
      } catch (failure) {
        setHistoryError(errorText(failure));
        return false;
      }
    });
    if (saved) setHistoryOpen(true);
  };
  if (loading || claiming)
    return (
      <div className="review-loading">
        <LoadingState />
      </div>
    );
  // 첫 원고 링크인데 로그인한 계정의 이메일이 받는 주소와 다를 때(07 3-1의 8). 원고와 첨부는 열지 않아요.
  const mismatch =
    data.reviewAccess?.requestId === requestId &&
    data.reviewAccess.reason === "mismatch";
  if (!request || !canRead)
    return (
      <main className="review-access-page">
        <span className="review-brand">
          <BrandMark />
          <BrandWordmark />
        </span>
        <EmptyState
          title={
            mismatch
              ? t("이 검토는 다른 이메일로 요청됐어요")
              : t("이 검토를 열 수 없어요")
          }
          description={
            mismatch
              ? t("학생에게 받는 주소를 확인해 달라고 해 주세요.")
              : t(
                  "학생이 적은 이메일로 로그인했는지 확인해 주세요. 공유가 중지된 링크는 열 수 없어요.",
                )
          }
          action={
            <div className="button-row">
              <Button variant="outline" onClick={() => void refresh()}>
                {t("다시 불러오기")}
              </Button>
              <Button
                onClick={() =>
                  void context
                    .signOut()
                    .catch((failure) => toast.error(errorText(failure)))
                }
              >
                {t("다른 계정으로 로그인")}
              </Button>
            </div>
          }
        />
        {workspaceError && (
          <p className="review-form-error" role="alert">
            {workspaceError}
          </p>
        )}
        <p className="meta">
          {t("로그인한 계정 · {email}", { email: user.email })}
        </p>
        <Link className="review-return" to="/r">
          {t("마진 홈으로")}
        </Link>
      </main>
    );
  const hasAnyResponse = items.some(
    (record) => !!latestResponse(data, latestRound(data, record.id)?.id),
  );
  const openSharing = () => {
    if (!canManageSending) return;
    setSharingEmail(request.professorEmail);
    setError("");
    setEmailError("");
    setSharingOpen(true);
  };
  const sharedLine = (
    <>
      {canManageSending
        ? request.status === "stopped"
          ? request.professorEmail
          : t("{email}에게 공유", { email: request.professorEmail })
        : incomingSummary(data, request.id).studentName ||
          t("학생이 보낸 수정 내용")}{" "}
      · {timeText(request.createdAt)}
    </>
  );
  const sharingBadge = request.status !== "shared" && (
    <StatusBadge tone={sharingTone[request.status]}>
      {sharingLabels[request.status]}
    </StatusBadge>
  );
  // 항목이 둘 이상일 때만 위에 한 줄로. 옆에 두면 PDF와 의견이 나란히 설 자리가 없어져요.
  const itemStripNode = items.length > 1 && (
    <nav
      ref={itemStrip}
      className="review-item-strip"
      aria-label={t("검토 항목")}
    >
      {items.map((record) => {
        const latest = latestRound(data, record.id),
          result = latestResponse(data, latest?.id);
        return (
          <button
            type="button"
            className={`review-item-nav ${record.id === item?.id ? "selected" : ""}`}
            key={record.id}
            aria-current={record.id === item?.id ? "true" : undefined}
            onClick={() => selectItem(record)}
          >
            <span
              className="review-item-state"
              data-state={result?.result ?? "waiting"}
              aria-hidden="true"
            >
              <Icon
                name={
                  result?.result === "changes_requested"
                    ? "edit"
                    : result?.result === "confirmed"
                      ? "check"
                      : "clock"
                }
                size={14}
              />
            </span>
            <span className="review-item-text">
              <strong>{latest?.title ?? record.title}</strong>
              <span className="review-item-version">
                <ResponseStatus
                  labels={responseLabelsFor(request, latest?.number ?? 1)}
                  response={result}
                />
                {(latest?.number ?? 1) > 1 &&
                  ` · ${t("{number}차 검토", { number: latest!.number })}`}
              </span>
            </span>
          </button>
        );
      })}
    </nav>
  );
  const Root = embedded ? "div" : "main";
  const workspace = (
    <Root className={`review-workspace${embedded ? " is-embedded" : ""}`}>
      {!embedded && (
        <header className="review-workspace-header">
          <div className="review-header-left">
            <Link
              className="review-brand"
              to={
                isOwner ? `/r/${request.researchId}/meetings?type=review` : "/r"
              }
              aria-label={
                isOwner
                  ? t("마진(Margin) 검토 요청 목록으로 돌아가기")
                  : t("마진(Margin) 홈")
              }
            >
              {isOwner && <Icon name="arrow-left" size={21} />}
              <BrandMark />
              <BrandWordmark />
            </Link>
            <span className="review-header-divider" />
            <div>
              {/* 교수는 받은 검토 요청 목록(/r)으로 바로 돌아가요(감사 F5·F6). */}
              {isProfessor && (
                <TextLink className="review-back-link" to="/r">
                  <Icon name="arrow-left" size={14} />
                  {t("받은 검토 요청")}
                </TextLink>
              )}
              <h1>{request.title}</h1>
              <p>{sharedLine}</p>
            </div>
            {sharingBadge}
          </div>
          <div className="review-header-actions">
            {!canManageSending && (
              <ReviewDirectionButton
                name={request.researchName}
                purpose={request.researchPurpose}
                questions={request.researchQuestions}
                citationSummary={request.citationSummary}
              />
            )}
            <OverflowActions
              moreLabel={t("더보기")}
              menu={[
                {
                  id: "refresh",
                  label: t("새로고침"),
                  icon: "refresh",
                  disabled: !!busy,
                  onSelect: () => void refresh(),
                },
              ]}
              secondary={[
                ...(canManageSending && request.status !== "stopped"
                  ? [
                      {
                        id: "sharing",
                        label: t("공유 설정"),
                        icon: "settings",
                        onSelect: openSharing,
                      },
                    ]
                  : []),
              ]}
              primary={
                canManageSending
                  ? [
                      request.status === "stopped"
                        ? {
                            id: "share-again",
                            label: t("다시 공유"),
                            icon: "refresh",
                            onSelect: openSharing,
                          }
                        : {
                            id: "copy-link",
                            label: t("링크 복사"),
                            icon: "link",
                            onSelect: copyLink,
                          },
                    ]
                  : []
              }
            />
            <DropdownMenu>
              <DropdownMenuTrigger>
                <button
                  className="review-account-button"
                  aria-label={t("{name} 계정 메뉴", { name: user.name })}
                >
                  {user.name.slice(0, 1) || t("나")}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="review-account-menu">
                <DropdownMenuLabel>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => openSettings("display")}>
                  <Icon name="monitor" size={16} />
                  {t("화면 설정")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void logout()}>
                  <Icon name="logout" size={16} />
                  {t("로그아웃")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
      )}
      {/* 셸 안에서는 셸의 미리보기 띠가 이미 있어 두 겹이 되지 않게 합니다. */}
      {mode === "preview" && !embedded && (
        <div className="review-preview-banner">
          <Icon name="info" size={15} />
          {t(
            "로컬 미리보기예요. 서버 연결 전이라 교수 계정으로 열거나 의견을 남길 수 없어요.",
          )}
        </div>
      )}
      {request.status === "stopped" && (
        <div className="review-stopped-banner">
          <Icon name="lock" size={16} />
          {t(
            "공유를 중지했어요. 검토 링크로는 열 수 없고, 지금까지의 기록은 남아요.",
          )}
        </div>
      )}
      <div className="review-workspace-body">
        {!item || !round ? (
          <div className="review-no-item">
            <EmptyState
              title={t("표시할 검토 항목이 없어요")}
              description={t("새로고침한 뒤 다시 확인해 주세요.")}
              action={
                <Button
                  variant="outline"
                  disabled={!!busy}
                  onClick={() => void refresh()}
                >
                  {t("새로고침")}
                </Button>
              }
            />
          </div>
        ) : (
          <div className="review-selected-workspace">
            <div className="review-item-heading">
              <div className="review-item-lead">
                {/* 위 줄이나 화면 제목이 이미 같은 이름을 보여 주면 읽어 주기만 해요. */}
                <h2
                  className={
                    items.length > 1 || round.title === request.title
                      ? "sr-only"
                      : undefined
                  }
                >
                  {round.title}
                </h2>
                {itemStripNode}
                <div className="review-round-actions">
                  {allSuggestionsHandled && recheckButton}
                  <div className="review-round-picker">
                    {rounds.length > 1 ? (
                      <Choice
                        compact
                        label={t("검토")}
                        value={round.id}
                        onChange={selectRound}
                        options={rounds.map((r, index) => ({
                          value: r.id,
                          label:
                            index === 0
                              ? t("{number}차 검토 · 최신", {
                                  number: r.number,
                                })
                              : t("{number}차 검토 · 이전", {
                                  number: r.number,
                                }),
                        }))}
                      />
                    ) : (
                      <span>
                        {t("{number}차 검토", { number: round.number })}
                      </span>
                    )}
                    {/* 차수가 하나면 보낸 때가 화면 제목 아래와 같아 다시 적지 않아요. */}
                    {rounds.length > 1 && (
                      <time className="review-round-sent">
                        {timeText(round.createdAt)}
                      </time>
                    )}
                  </div>
                  {!allSuggestionsHandled && recheckButton}
                </div>
              </div>
              {/* 다음 차수부터는 지금 보는 차수와 바뀐 곳을 양쪽 화면에서 같은 말로 먼저 보여 줘요(07 3-2). */}
              {round.number > 1 && (
                <p className="review-round-line">
                  {t("{number}차 검토", { number: round.number })}
                  {round.location && (
                    <>
                      {" · "}
                      <WithPageLinks
                        text={round.location}
                        onPage={version ? jumpToPage : undefined}
                      />
                    </>
                  )}
                </p>
              )}
            </div>
            {round.id !== rounds[0]?.id && (
              <div className="review-earlier-note">
                <Icon name="clock" size={16} />
                {t(
                  "{number}차 검토예요. 당시의 설명, 파일, 의견을 그대로 보여 줘요.",
                  { number: round.number },
                )}
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => selectRound(rounds[0].id)}
                >
                  {t("최신 {number}차 검토 열기", {
                    number: rounds[0].number,
                  })}
                </Button>
              </div>
            )}
            <Tabs
              className="review-mobile-tabs"
              label={t("검토 영역")}
              value={mobilePanel}
              onChange={(value) => setMobilePanel(value as typeof mobilePanel)}
              options={[
                {
                  value: "document",
                  label: manuscriptRound ? t("원고") : t("수정 내용과 파일"),
                },
                { value: "response", label: t("의견과 댓글") },
              ]}
            />
            <div
              ref={readingGridRef}
              className={`review-reading-grid show-${mobilePanel}${columnsResizable ? " is-resizable" : ""}${stackedReading ? " is-stacked" : ""}`}
              style={
                columnsResizable && shownResponseWidth
                  ? ({
                      "--review-response-width": `calc(${shownResponseWidth}px * var(--ui-scale))`,
                    } as CSSProperties)
                  : undefined
              }
            >
              <section
                className="review-document-column"
                aria-label={
                  manuscriptRound ? t("첫 원고") : t("수정 내용과 파일")
                }
              >
                <article className="review-brief">
                  {round.feedbackExcerpt && (
                    <div className="review-brief-row">
                      <span>{t("연결된 피드백")}</span>
                      <p className="is-quote">{round.feedbackExcerpt}</p>
                    </div>
                  )}
                  {!manuscriptRound && (
                    <div className="review-brief-row">
                      {/* 첫 원고의 다음 차수는 학생이 적은 칸 이름(바뀐 곳)을 그대로 써요. */}
                      <h3>
                        {request.firstManuscript
                          ? t("바뀐 곳")
                          : t("수정한 내용")}
                      </h3>
                      <p>{round.description}</p>
                    </div>
                  )}
                  {/* 다음 차수의 볼 위치는 위 줄이 이미 보여 줘요. */}
                  {round.location && round.number === 1 && (
                    <div className="review-brief-row">
                      <span>{t("먼저 볼 위치")}</span>
                      <p>
                        <WithPageLinks
                          text={round.location}
                          onPage={version ? jumpToPage : undefined}
                        />
                      </p>
                    </div>
                  )}
                </article>
                {version ? (
                  <section
                    className="review-pdf-section"
                    aria-label={t("보낸 당시 파일")}
                  >
                    <div className="review-file-heading">
                      <FileGlyph fileName={version.fileName} size="sm" />
                      <strong>{version.fileName}</strong>
                    </div>
                    {pinMode && canAddComment && (
                      <div className="review-pin-bar" role="status">
                        <span>{t("PDF에서 위치를 누르세요")}</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setPinMode(false)}
                        >
                          {t("취소")}
                        </Button>
                      </div>
                    )}
                    <SectionBoundary resetKeys={[round.id]}>
                      <PdfViewer
                        key={round.id}
                        ref={pdfViewer}
                        version={version}
                        pins={comments.flatMap((c): PdfPin[] => {
                          const number = pinNumbers.get(c.id),
                            pin = parsePin(c.body);
                          if (!number || !pin) return [];
                          return [
                            {
                              id: c.id,
                              number,
                              page: pin.page,
                              x: pin.x,
                              y: pin.y,
                              label: pin.text || c.body,
                            },
                          ];
                        })}
                        pinMode={pinMode && canAddComment}
                        onPageChange={setReadingPage}
                        onLoadState={(ok) => setPdfFailed(!ok)}
                        onSuggestSelection={
                          isProfessor && canWrite && canAddComment
                            ? (pick) => {
                                setSuggestDraft({
                                  roundId: round.id,
                                  page: pick.page,
                                  x: pick.x,
                                  y: pick.y,
                                  quote: pick.text,
                                });
                                setMobilePanel("response");
                              }
                            : undefined
                        }
                        onDropPin={(pin) => {
                          const marker = `[p.${pin.page} @ ${pin.x}%,${pin.y}%] `;
                          setCommentDrafts((current) => ({
                            ...current,
                            [round.id]: `${marker}${current[round.id] ?? ""}`,
                          }));
                          setPinMode(false);
                          setMobilePanel("response");
                        }}
                        onSelectPin={(id) => {
                          setMobilePanel("response");
                          document
                            .getElementById(commentAnchor(id))
                            ?.scrollIntoView({
                              block: "center",
                              behavior: "smooth",
                            });
                        }}
                      />
                    </SectionBoundary>
                  </section>
                ) : round.versionId ? (
                  <div className="review-missing-file" role="status">
                    <Icon name="file" size={23} />
                    <p>{t("파일 정보를 불러오지 못했어요.")}</p>
                    <Button variant="outline" onClick={() => void refresh()}>
                      {t("다시 불러오기")}
                    </Button>
                  </div>
                ) : (
                  <div className="review-nondocument">
                    <Icon name="file" size={19} />
                    <p>
                      {t("첨부 파일 없이 위의 설명으로 검토하는 항목이에요.")}
                    </p>
                  </div>
                )}
              </section>
              {columnsResizable && (
                <ColumnResizer
                  width={responseWidth === null ? null : shownResponseWidth}
                  max={responseMax}
                  onChange={setResponseWidth}
                  currentWidth={() =>
                    (responseColumn.current?.getBoundingClientRect().width ??
                      340) / currentUiScale()
                  }
                />
              )}
              <aside
                ref={responseColumn}
                className="review-response-column"
                aria-label={t("검토 의견과 댓글")}
              >
                <section className="review-response-card">
                  <div className="section-heading">
                    <h3>{t("검토 의견")}</h3>
                    {!editingResponse && (response || !canRespond) && (
                      <span className="review-badge-fit">
                        <ResponseStatus labels={labels} response={response} />
                      </span>
                    )}
                  </div>
                  {suggestionCount > 0 && (
                    <p className="review-suggestion-count">
                      {t("수정 제안 {count}개", { count: suggestionCount })}
                    </p>
                  )}
                  {/* 남긴 의견은 한 번만 보여요. 바꾸는 동안에는 아래 칸이 그 자리를 대신해요. */}
                  {response && !editingResponse && (
                    <div className="review-saved-response">
                      {response.comment && <p>{response.comment}</p>}
                      <div className="review-saved-meta">
                        <span>
                          {isProfessor && response.userId !== user.id
                            ? `${t("교수님이 남긴 의견")} · `
                            : ""}
                          {timeText(response.updatedAt)}
                        </span>
                        {/* 학생은 교수님이 의견을 남긴 쪽을 바로 열어요(07 3-1의 10). */}
                        {response.page && version && (
                          <Press
                            className="review-page-link"
                            onClick={() => jumpToPage(response.page!)}
                          >
                            {t("{page}쪽 보기", { page: response.page })}
                          </Press>
                        )}
                      </div>
                    </div>
                  )}
                  {ownResponse && canRespond && !editingResponse && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingRound(round.id)}
                    >
                      {t("의견 바꾸기")}
                    </Button>
                  )}
                  {/* ‘추가 수정 필요’를 받은 학생이 고칠 곳으로 바로 갑니다(검수 H-1).
                      교수 결과와 학생의 수정 결과 상태는 합치지 않고 길만 이어 줍니다. */}
                  {canManageSending &&
                    response?.result === "changes_requested" &&
                    (privateResult || item) && (
                      <span className="review-fit-button review-response-actions">
                        {privateResult && (
                          <Button
                            asChild
                            variant={
                              allSuggestionsHandled ? "outline" : "default"
                            }
                            size="sm"
                          >
                            <Link
                              to={`/r/${request.researchId}/results/${privateResult.id}`}
                              state={back(request.title)}
                            >
                              {t("수정 결과 편집")}
                            </Link>
                          </Button>
                        )}
                        {/* 의견 하나는 할 일 하나로 이어요. 새로 만들거나 열린 할 일에 잇습니다(07 3-1의 10). */}
                        {item && round && response && (
                          <ResponseTasks
                            researchId={request.researchId}
                            reference={{
                              requestId: request.id,
                              roundId: round.id,
                              responseId: response.id,
                              ...(response.page ? { page: response.page } : {}),
                            }}
                            title={
                              manuscriptRound
                                ? t("‘{title}’ 의견 반영", {
                                    title: item.title,
                                  })
                                : reviewDecision({
                                    kind: "response",
                                    tone: "amber",
                                    title: item.title,
                                  }).taskTitle
                            }
                            description={response.comment}
                            feedbackIds={reviewFeedbackIds(data, item.id)}
                          />
                        )}
                      </span>
                    )}
                  {canRespond &&
                  ownResponse &&
                  !editingResponse ? null : canRespond ? (
                    <form
                      noValidate
                      className="review-response-form"
                      onSubmit={submitResponse}
                    >
                      <fieldset>
                        <legend>
                          {ownResponse
                            ? t("의견 바꾸기")
                            : t("이 항목은 어떤가요?")}
                        </legend>
                        <RadioGroup
                          name={`response-${round.id}`}
                          value={draft.result}
                          onValueChange={(value) =>
                            setResponseDrafts((current) => ({
                              ...current,
                              [round.id]: {
                                ...draft,
                                result: value as
                                  "confirmed" | "changes_requested",
                              },
                            }))
                          }
                        >
                          <label
                            htmlFor={`response-${round.id}-confirmed`}
                            className={`review-response-option ${draft.result === "confirmed" ? "selected" : ""}`}
                          >
                            <RadioGroupItem
                              id={`response-${round.id}-confirmed`}
                              size="small"
                              value="confirmed"
                            />
                            {labels.confirmed}
                          </label>
                          <label
                            htmlFor={`response-${round.id}-changes`}
                            className={`review-response-option ${draft.result === "changes_requested" ? "selected" : ""}`}
                          >
                            <RadioGroupItem
                              id={`response-${round.id}-changes`}
                              size="small"
                              value="changes_requested"
                            />
                            {labels.changes_requested}
                          </label>
                        </RadioGroup>
                      </fieldset>
                      <Field
                        label={
                          draft.result !== "changes_requested"
                            ? t("남길 말")
                            : manuscriptRound
                              ? t("수정 의견")
                              : t("추가로 수정할 내용")
                        }
                        required={draft.result === "changes_requested"}
                        error={
                          draft.result === "changes_requested"
                            ? reasonError || undefined
                            : undefined
                        }
                      >
                        <Textarea
                          ref={reasonInput}
                          aria-label={
                            draft.result !== "changes_requested"
                              ? t("남길 말")
                              : manuscriptRound
                                ? t("수정 의견")
                                : t("추가로 수정할 내용")
                          }
                          value={draft.comment}
                          maxLength={10000}
                          onChange={(
                            e: ChangeEvent<
                              | HTMLInputElement
                              | HTMLTextAreaElement
                              | HTMLSelectElement
                            >,
                          ) => {
                            setReasonError("");
                            setResponseDrafts((current) => ({
                              ...current,
                              [round.id]: {
                                ...draft,
                                comment: e.target.value,
                              },
                            }));
                          }}
                          placeholder={
                            draft.result === "changes_requested"
                              ? t(
                                  "예: 연구 목적에 맞는 비교 기준을 하나 더 보완해 주세요.",
                                )
                              : t("예: 표 2의 출처 표기를 확인했어요.")
                          }
                        />
                      </Field>
                      {/* 의견과 함께 지금 보는 쪽을 남겨요. 학생 알림이 "교수님이 4쪽에 의견을 남겼어요"로 이 값을 씁니다. */}
                      {draft.result === "changes_requested" && readingPage && (
                        <div className="review-reading-page">
                          <Icon name="file" size={15} />
                          <span>
                            {pageOmitted
                              ? t("쪽 번호 없이 남겨요")
                              : t("읽던 쪽 {page}쪽을 함께 남겨요", {
                                  page: readingPage,
                                })}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => setPageOmitted((value) => !value)}
                          >
                            {pageOmitted ? t("쪽 넣기") : t("빼기")}
                          </Button>
                        </div>
                      )}
                      {/* 이미 남긴 응답은 바꾼 것이 있을 때만 저장할 수 있어요. */}
                      <div className="review-form-actions">
                        {responseReason.node}
                        {ownResponse && (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={!!busy}
                            onClick={() => {
                              setEditingRound(null);
                              setReasonError("");
                              setResponseDrafts(
                                ({ [round.id]: _, ...rest }) => rest,
                              );
                            }}
                          >
                            {t("취소")}
                          </Button>
                        )}
                        <Button
                          type="submit"
                          disabled={!!busy || !draft.result || unchanged}
                          aria-describedby={responseReason.describedBy}
                        >
                          {busy === "response"
                            ? t("저장 중")
                            : ownResponse
                              ? t("변경 내용 저장")
                              : t("검토 의견 저장")}
                        </Button>
                      </div>
                    </form>
                  ) : response && canManageSending ? null : (
                    <p className="review-response-help">
                      {isProfessor && canWrite
                        ? t(
                            "이 항목은 {latest}차 검토가 있어 {current}차에는 의견을 남길 수 없어요. 최신 검토에서 남겨 주세요.",
                            {
                              latest: rounds[0]?.number ?? round.number,
                              current: round.number,
                            },
                          )
                        : canManageSending
                          ? t("교수님 의견은 여기에 보여요.")
                          : t("공유 중일 때 의견을 남길 수 있어요.")}
                    </p>
                  )}
                  {isProfessor && canWrite && response && !editingResponse && (
                    <ProfessorProgress
                      pending={items.filter(
                        (record) =>
                          !latestResponse(
                            data,
                            latestRound(data, record.id)?.id,
                          ),
                      )}
                      onNext={selectItem}
                    />
                  )}
                  {/* 이력은 의견을 바꾼 적이 있을 때만 있어요. */}
                  {response && response.createdAt !== response.updatedAt && (
                    <button
                      type="button"
                      className="review-history-button"
                      disabled={!!busy}
                      onClick={loadHistory}
                    >
                      <Icon name="clock" variant="fill" size={14} />
                      {busy === "history"
                        ? t("이력 불러오는 중")
                        : historyOpen
                          ? t("의견 변경 이력 닫기")
                          : historyError
                            ? t("이력 다시 불러오기")
                            : t("의견 변경 이력 보기")}
                    </button>
                  )}
                  {historyError && (
                    <p className="review-form-error" role="alert">
                      {historyError}
                    </p>
                  )}
                  {historyOpen && response && (
                    <div className="review-response-history">
                      {!history[round.id]?.length ? (
                        <p className="meta">
                          {t("이 검토에서 의견을 바꾼 기록이 없어요.")}
                        </p>
                      ) : (
                        // 서버 이력에는 바꾸기 전 값만 있어요. 오래된 순으로 늘어놓고 끝에 지금 응답을 붙여
                        // 마지막 줄이 위의 현재 결과와 같게 합니다(PF-02).
                        <ol aria-label={t("의견 변경 이력")}>
                          {[...history[round.id]]
                            .sort((a, b) =>
                              a.updatedAt.localeCompare(b.updatedAt),
                            )
                            .map((r, index) => (
                              <li key={`${r.id}-${r.updatedAt}-${index}`}>
                                <ResponseStatus labels={labels} response={r} />
                                <time>{timeText(r.updatedAt)}</time>
                                {r.comment && <p>{r.comment}</p>}
                              </li>
                            ))}
                          <li className="is-current" aria-current="true">
                            <ResponseStatus
                              labels={labels}
                              response={response}
                            />
                            <span className="review-history-now">
                              {t("현재")}
                            </span>
                            <time>{timeText(response.updatedAt)}</time>
                            {response.comment && <p>{response.comment}</p>}
                          </li>
                        </ol>
                      )}
                    </div>
                  )}
                </section>
                <section className="review-comments-card">
                  <div className="section-heading">
                    <h3>{t("댓글")}</h3>
                    {activeCommentCount > 0 && (
                      <span className="meta">{activeCommentCount}</span>
                    )}
                  </div>
                  {openThreads.map((record) => renderThread(record))}
                  {!!resolvedThreads.length && (
                    <button
                      type="button"
                      className="review-resolved-toggle"
                      aria-expanded={resolvedOpen}
                      aria-controls={resolvedRegionId}
                      onClick={() => setResolvedOpen((value) => !value)}
                    >
                      <Icon
                        name="chevron-right"
                        size={14}
                        className="review-resolved-chevron"
                      />
                      <span className="review-resolved-title">
                        {t("해결한 댓글 {count}개", {
                          count: resolvedThreads.length,
                        })}
                      </span>
                      {/* 접혀 있어도 몇 차 검토의 어떤 대화인지 알 수 있게 첫 줄을 남겨요. */}
                      <span className="review-resolved-summary">
                        {resolvedSummary
                          ? t("{number}차 검토 · {line}", {
                              number: round.number,
                              line: resolvedSummary,
                            })
                          : t("{number}차 검토", { number: round.number })}
                      </span>
                    </button>
                  )}
                  <AnimatePresence initial={false}>
                    {resolvedOpen && (
                      <motion.div
                        key="resolved"
                        id={resolvedRegionId}
                        className="review-resolved-region"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.2,
                          ease: [0.2, 0, 0, 1],
                        }}
                      >
                        {resolvedThreads.map((record) => renderThread(record))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {canWrite && suggestDraft?.roundId === round.id && (
                    <SuggestionComposer
                      key={`${suggestDraft.page}-${suggestDraft.quote}`}
                      quote={suggestDraft.quote}
                      page={suggestDraft.page}
                      busy={busy === "suggest"}
                      onCancel={() => setSuggestDraft(null)}
                      onSubmit={(value) => void submitSuggestion(value)}
                    />
                  )}
                  {canComment && !canAddComment && (
                    <p className="review-comments-help">
                      {t("새 댓글은 최신 검토에서 남겨요.")}
                    </p>
                  )}
                  {/* 고쳐 쓰는 동안에는 댓글 칸을 접어, 한 번에 한 가지만 적게 해요. */}
                  {canAddComment && suggestDraft?.roundId !== round.id && (
                    <form
                      className="review-comment-form"
                      onSubmit={submitComment}
                    >
                      {request.status === "stopped" && (
                        <p className="review-comments-help">
                          {t(
                            "공유를 중지한 동안 남긴 댓글은 다시 공유하면 교수님도 볼 수 있어요.",
                          )}
                        </p>
                      )}
                      {replyTo[round.id] && (
                        <div className="review-reply-target">
                          <span>
                            {t("{name}에게 답글", {
                              name:
                                replyTo[round.id]?.authorName ||
                                t("검토 참여자"),
                            })}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label={t("답글 대상 취소")}
                            onClick={() =>
                              setReplyTo((current) => ({
                                ...current,
                                [round.id]: undefined,
                              }))
                            }
                          >
                            <Icon name="close" size={14} />
                          </Button>
                        </div>
                      )}
                      <label
                        className="sr-only"
                        htmlFor={`comment-${round.id}`}
                      >
                        {t("검토 댓글")}
                      </label>
                      <Textarea
                        id={`comment-${round.id}`}
                        value={commentDrafts[round.id] ?? ""}
                        maxLength={10000}
                        onKeyDown={submitOnModEnter}
                        onChange={(
                          e: ChangeEvent<
                            | HTMLInputElement
                            | HTMLTextAreaElement
                            | HTMLSelectElement
                          >,
                        ) =>
                          setCommentDrafts((current) => ({
                            ...current,
                            [round.id]: e.target.value,
                          }))
                        }
                        placeholder={
                          isProfessor
                            ? t("예: 그림 2의 범례도 함께 확인해 주세요.")
                            : t("예: 표 제목은 다음 검토 때 함께 고칠게요.")
                        }
                      />
                      <div className="review-form-actions">
                        {version && !pdfFailed && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            aria-pressed={pinMode}
                            onClick={() => {
                              setPinMode((v) => !v);
                              if (!pinMode) setMobilePanel("document");
                            }}
                          >
                            <Icon name="pin" variant="fill" size={14} />
                            {pinMode
                              ? t("PDF에서 위치를 누르세요")
                              : t("PDF 위치 핀 찍기")}
                          </Button>
                        )}
                        <Button
                          type="submit"
                          size="sm"
                          variant="outline"
                          disabled={!!busy || !commentDrafts[round.id]?.trim()}
                        >
                          {busy === "comment"
                            ? t("저장 중")
                            : replyTo[round.id]
                              ? t("답글 남기기")
                              : t("댓글 남기기")}
                        </Button>
                      </div>
                    </form>
                  )}
                  {openThreads.length > 0 && (
                    <p className="review-comments-help">
                      {t("해결로 표시해도 검토 의견은 바뀌지 않아요.")}
                    </p>
                  )}
                </section>
                {error && !sharingOpen && !recheckOpen && (
                  <p
                    key={error}
                    ref={revealError}
                    className="review-form-error"
                    role="alert"
                  >
                    {error}
                  </p>
                )}
                <p className="review-scope-note">
                  <Icon name="lock" size={14} />
                  {t(
                    "이 요청에 담긴 내용만 공개돼요. 학생의 개인 기록은 공유되지 않아요.",
                  )}
                </p>
              </aside>
            </div>
          </div>
        )}
      </div>
      <Dialog
        open={canManageSending && sharingOpen}
        onOpenChange={(value: boolean) => {
          if (!busy) {
            setSharingOpen(value);
            setError("");
          }
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="review-settings-dialog"
          disableOutsideClickClose
        >
          <DialogHeader>
            <DialogTitle>{t("공유 설정")}</DialogTitle>
            <DialogDescription>
              {t("지정한 교수 계정만 이 검토를 열 수 있어요.")}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="review-sharing-current">
              <span>{t("현재 공유 상태")}</span>
              <StatusBadge tone={sharingTone[request.status]}>
                {sharingLabels[request.status]}
              </StatusBadge>
            </div>
            <div className="review-sharing-current">
              <span>{t("공유 범위")}</span>
              <span>
                {t("검토 항목 {count}개", { count: items.length })} ·{" "}
                {t(
                  "이 요청에 담긴 내용만 공개돼요. 학생의 개인 기록은 공유되지 않아요.",
                )}
              </span>
            </div>
            <Field
              label={t("교수 계정 이메일")}
              required
              error={emailError || undefined}
            >
              <Input
                ref={emailInput}
                aria-label={t("교수 계정 이메일")}
                type="email"
                value={sharingEmail}
                maxLength={254}
                onChange={(
                  e: ChangeEvent<
                    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
                  >,
                ) => {
                  setEmailError("");
                  setSharingEmail(e.target.value);
                }}
              />
            </Field>
            <p className="review-settings-note">
              {t(
                "이메일을 바꾸면 이전 교수님 계정으로는 더 이상 열 수 없어요. 이미 남긴 의견과 댓글은 그대로 남고, 새로 지정한 교수님도 볼 수 있어요.",
              )}
            </p>
            {error && (
              <p className="review-form-error" role="alert">
                {error}
              </p>
            )}
            <div className="review-sharing-stop">
              <p>
                {request.status === "stopped"
                  ? t(
                      "다시 공유하면 위 이메일의 교수 계정이 이 검토를 열 수 있어요.",
                    )
                  : t(
                      "공유를 중지하면 교수님은 이 검토를 열 수 없어요. 지금까지의 검토 기록은 그대로 남지만, 이미 내려받은 파일은 회수할 수 없어요.",
                    )}
              </p>
              {request.status !== "stopped" && (
                <Button
                  variant="outline"
                  disabled={!!busy}
                  onClick={async () => {
                    const confirmed = await askConfirm({
                      title: t("검토 공유를 중지할까요?"),
                      description: t(
                        "{email} 계정에서는 더 이상 검토를 열 수 없어요. 보낸 내용과 검토 의견은 남아요.",
                        { email: request.professorEmail },
                      ),
                      confirmLabel: t("공유 중지"),
                    });
                    if (confirmed) await saveSharing("stopped", false);
                  }}
                >
                  {t("공유 중지")}
                </Button>
              )}
            </div>
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={!!busy}
              onClick={() => setSharingOpen(false)}
            >
              {t("취소")}
            </Button>
            <Button
              disabled={!!busy}
              onClick={() => void saveSharing("shared", true)}
            >
              {busy === "sharing"
                ? t("저장 중")
                : request.status === "stopped"
                  ? t("다시 공유")
                  : t("설정 저장")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* 공유 중일 때만 여는 창이에요(recheckButton). 연 뒤에 다른 탭에서 공유를 멈추거나 새로고침으로
          권한·차수가 바뀌어도 창을 닫지 않아 적던 내용을 지키고, 보내면 서버가 이유를 알려 줘요. */}
      {manuscriptRecheckOpen && item && rounds[0] && (
        <ManuscriptRecheckDialog
          request={request}
          item={item}
          latest={rounds[0]}
          onClose={() => setManuscriptRecheckOpen(false)}
          onDone={manuscriptRechecked}
        />
      )}
      <Dialog
        open={canManageSending && request.status === "shared" && recheckOpen}
        onOpenChange={(value: boolean) => {
          if (!busy) {
            setRecheckOpen(value);
            if (!value) recheckKey.current = uid();
            setError("");
          }
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="review-recheck-dialog"
          disableOutsideClickClose
        >
          <DialogHeader>
            <DialogTitle>{t("이 항목을 다시 요청할까요?")}</DialogTitle>
            <DialogDescription>
              {t(
                "이 항목의 {number}차 검토를 만들고 이전 검토 기록은 남겨요.",
                { number: nextRoundNumber },
              )}
            </DialogDescription>
          </DialogHeader>
          {privateResult ? (
            <>
              <DialogBody>
                {/* 지난 차수와 같은 버전·설명이면 고칠 곳을 먼저 권해요. 보내기는 막지 않아요(QA-41). */}
                {recheckUnchanged && (
                  <>
                    <p className="review-evidence-warning" role="status">
                      {t(
                        "{number}차 검토와 같은 버전과 설명이에요. 변경 사항을 적거나 그대로 보내세요.",
                        { number: rounds[0]?.number ?? 1 },
                      )}
                    </p>
                    <span className="review-fit-button">
                      <Button asChild variant="outline" size="sm">
                        <Link
                          to={`/r/${request.researchId}/results/${privateResult.id}`}
                          state={back(request.title)}
                        >
                          {t("수정 결과 편집")}
                        </Link>
                      </Button>
                    </span>
                  </>
                )}
                <div className="review-preview-item">
                  <span className="meta">
                    {t("{number}차 검토에 담길 수정 결과", {
                      number: nextRoundNumber,
                    })}
                  </span>
                  <h3>{privateResult.title}</h3>
                  <p className="review-preserved-description">
                    {privateResult.description ||
                      t("수정한 내용이 비어 있어요.")}
                  </p>
                  {privateVersion && (
                    <div className="review-file-chip">
                      <FileGlyph fileName={privateVersion.fileName} size="sm" />
                      <span>
                        <strong>{privateVersion.fileName}</strong>
                        <small>
                          {t("버전 {number}", { number: privateVersion.number })} ·{" "}
                          {privateResult.location || t("볼 위치 없음")}
                        </small>
                      </span>
                    </div>
                  )}
                  {recheckIssue && (
                    <p
                      id={evidenceWarningId}
                      className="review-evidence-warning"
                    >
                      {recheckIssue}
                    </p>
                  )}
                  {!recheckUnchanged && (
                    <TextLink
                      to={`/r/${request.researchId}/results/${privateResult.id}`}
                      state={back(request.title)}
                    >
                      {t("수정 결과 편집")}
                    </TextLink>
                  )}
                </div>
                <label className="review-recheck-confirmation">
                  <Checkbox
                    checked={recheckConfirmed}
                    onCheckedChange={(value: boolean) =>
                      setRecheckConfirmed(!!value)
                    }
                  />
                  <span>
                    {privateVersion
                      ? t("설명과 파일 전체를 교수님께 공유해요.")
                      : t("첨부 파일 없이 위 내용을 공유해요.")}
                  </span>
                </label>
                {error && (
                  <p className="review-form-error" role="alert">
                    {error}
                  </p>
                )}
                {recheckReason.node}
              </DialogBody>
              <DialogFooter>
                <Button
                  variant="outline"
                  disabled={!!busy}
                  onClick={() => setRecheckOpen(false)}
                >
                  {t("취소")}
                </Button>
                <Button
                  disabled={!!busy || !recheckConfirmed || !!recheckIssue}
                  aria-describedby={
                    recheckIssue ? evidenceWarningId : recheckReason.describedBy
                  }
                  onClick={submitRecheck}
                >
                  {busy === "recheck"
                    ? t("요청하는 중")
                    : t("{number}차 검토 요청", { number: nextRoundNumber })}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <p className="muted">
              {t("이 항목과 연결된 수정 결과를 찾을 수 없어요.")}
            </p>
          )}
        </DialogContent>
      </Dialog>
      {confirmDialog}
      {logoutDialog}
      {!embedded && <SettingsDialog />}
    </Root>
  );
  return (
    <PinNumberContext value={pinNumbers}>
      {embedded ? (
        // 셸 안에서는 다른 상세 화면과 같은 머리(PageHeader)를 쓰고, 그 아래에 검토 작업 영역을 둡니다.
        <div className="review-embedded">
          <PageHeader
            variant="detail"
            back={
              <BackLink to={`/r/${request.researchId}/meetings?type=review`}>
                {t("검토 요청 목록")}
              </BackLink>
            }
            title={request.title}
            status={sharingBadge || undefined}
            description={sharedLine}
            actions={
              // 아직 아무 의견도 없으면 링크를 전하는 것이 다음 할 일이라 파란 단추예요. 의견이 오면 고치기가 그 자리를 이어받아요.
              <>
                {canManageSending ? (
                  <>
                    {/* 멈춘 링크는 복사해도 열리지 않으니, 그 자리에 다시 여는 길을 둬요. */}
                    <Button
                      variant={
                        request.status === "stopped" ? "default" : "outline"
                      }
                      onClick={openSharing}
                    >
                      {request.status === "stopped"
                        ? t("다시 공유")
                        : t("공유 설정")}
                    </Button>
                    {request.status !== "stopped" && (
                      <Button
                        variant={hasAnyResponse ? "outline" : "default"}
                        onClick={copyLink}
                      >
                        <Icon name="link" size={16} />
                        {t("링크 복사")}
                      </Button>
                    )}
                  </>
                ) : (
                  <ReviewDirectionButton
                    name={request.researchName}
                    purpose={request.researchPurpose}
                    questions={request.researchQuestions}
                    citationSummary={request.citationSummary}
                  />
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("더보기")}
                    >
                      <Icon name="more" size={16} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onSelect={() => {
                        if (!busy) void refresh();
                      }}
                    >
                      <Icon name="refresh" size={16} />
                      {t("새로고침")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            }
          />
          {workspace}
        </div>
      ) : (
        workspace
      )}
    </PinNumberContext>
  );
}
