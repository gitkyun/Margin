import { t } from "@/lib/i18n";
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import { createPortal } from "react-dom";
import { HeaderSlot, TitleSlot, ToolbarSlot, usePaper } from "@/components/margin/Paper";
import "@/components/margin/manuscript.css";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
  Link,
} from "react-router-dom";
import { toast } from "sonner";
import { loadConnected, rpc, updatePreview, UploadConnectionError } from "@/lib/repository";
import type { Material, MaterialVersion } from "@/lib/domain";
import { docsListHref } from "@/lib/open-tabs";
import { CitationEditorContext } from "@/lib/citation-editor";
import { friendlyError } from "@/lib/supabase";
import { undoToast } from "@/lib/undo-toast";
import { useWorkspace } from "@/lib/workspace";
import { useNavigationGuard } from "@/lib/navigation-guard";
import {
  hasDocumentSnapshotDiff,
  readWritingRestoreRequest,
  restoreWritingDraft,
  restorePreviewVersion,
  versionScope,
  type WritingRestoreRequest,
  type DocumentVisibility,
} from "@/lib/writing-draft";
import { useTaskCompletion } from "@/lib/use-task-completion";
import {
  recordBase,
  type DocumentRecord,
  type DocumentVersion,
} from "@/lib/domain";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common";
import { PdfViewer } from "@/components/PdfViewer";
import { SectionBoundary } from "@/components/SectionBoundary";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from "@/components/ui/dialog";
import { EditorToolbar } from "./writing/EditorToolbar";
import { WordDiff } from "./writing/WordDiff";
import { AIReviewHighlight } from "./writing/ai-review";
import { useWritingReview } from "./writing/WritingReview";
import { useAIUnavailable } from "@/lib/ai-unavailable";
import {
  AIAutocompleteGhost,
  WritingAutocomplete,
} from "./writing/WritingAutocomplete";
import { BackLink } from "./student/shared";
import { canEditResearch } from "@/lib/review-permissions";
import { taskSource } from "@/lib/task-groups";
import { manuscriptReviewParams } from "@/lib/manuscript-route";
import { DOCUMENT_TEXT_MAX, RECORD_BYTES_MAX } from "@/lib/written-limits";
import { EditorHeader, Outline, type SaveState } from "./docs/EditorHeader";
import { DocInfoDialog } from "./docs/DocInfoDialog";
import { FOCUS_BODY } from "./docs/NewDocDialog";
import { editorOutline, savedTime } from "@/lib/editor-head";
import {
  blockPlace,
  docBlocks,
  documentFeedback,
  documentTasks,
} from "@/lib/doc-margin";
import { useMediaQuery } from "@/lib/use-media-query";
import { queryDown } from "@/design/responsive";
import { MemoDialog } from "./docs/MemoDialog";
import { useOpenDetail } from "@/lib/item-detail";
import {
  registerFlush,
  registerInsert,
  registerSuggest,
} from "@/lib/editor-flush";
import { answerBlocks } from "@/lib/answer-doc";
import { EditorGutter, FeedbackHandled } from "./docs/EditorGutter";
import { EditorInfo } from "./docs/EditorInfo";
import {
  EditSuggestionMarks,
  SuggestionBar,
  SuggestionCard,
  announceSuggestions,
  useEditSuggestions,
} from "./docs/EditSuggestions";
import {
  SuggestRequestDialog,
  type SuggestRequest,
} from "./docs/SuggestRequestDialog";
import { textMap, toTextOffset } from "@/lib/edit-suggestions";
import { getTextSerializersFromSchema } from "@tiptap/core";
import type { Task } from "@/lib/domain";
import { CompareView, type CompareMode } from "./docs/CompareView";
/** 예전 이름. 낱말 비교는 writing/WordDiff에 있어요. */
export const TextComparison = WordDiff;
/**
 * 글 한 편(W2, `/docs/w/:id`). 글 목록과 새 글 만들기는 글·자료 화면(`/docs`)에 있습니다(05 §2).
 * 보관했거나 이 연구의 글이 아니면 열 수 없다고 알립니다.
 */
export function WritingPage() {
  const { researchId = "", documentId } = useParams(),
    { data, save } = useWorkspace(),
    [restoring, setRestoring] = useState(false);
  const current = data.documents.find(
    (d) => d.id === documentId && d.researchId === researchId && !d.archivedAt,
  );
  if (current) return <DocumentEditor key={current.id} initial={current} />;
  const archived = data.documents.find(
    (d) => d.id === documentId && d.researchId === researchId && !!d.archivedAt,
  );
  if (archived) {
    return (
      <div className="experience-page">
        <EmptyState
          icon="archive"
          title={t("보관한 글이에요")}
          description={t("복원하면 이어서 고칠 수 있어요.")}
          action={
            <Button
              variant="outline"
              disabled={restoring}
              onClick={async () => {
                setRestoring(true);
                try {
                  await save("documents", { ...archived, archivedAt: undefined });
                  toast.success(t("복원했어요."));
                } catch (e) {
                  toast.error(friendlyError(e));
                } finally {
                  setRestoring(false);
                }
              }}
            >
              {restoring ? t("복원 중") : t("복원")}
            </Button>
          }
        />
      </div>
    );
  }
  return (
    <div className="experience-page">
      <EmptyState
        icon="file"
        title={t("글을 열 수 없어요")}
        description={t("지웠거나 볼 수 없는 글이에요.")}
        action={
          <Button asChild variant="outline">
            <Link to={`/r/${researchId}/docs`}>{t("원고 목록 보기")}</Link>
          </Button>
        }
      />
    </div>
  );
}
/** 서버가 받지 않을 크기면 보내기 전에 이유를 알려요. 글은 자르지 않습니다. */
function assertDocumentSize(input: DocumentRecord) {
  if (input.text.length > DOCUMENT_TEXT_MAX)
    throw new Error(
      t(
        "글 하나에는 {max}자까지 저장할 수 있어요. 지금 {count}자예요. 뒷부분을 새 글로 옮겨 주세요. 쓴 내용은 이 브라우저에 남아 있어요.",
        {
          max: DOCUMENT_TEXT_MAX.toLocaleString(),
          count: input.text.length.toLocaleString(),
        },
      ),
    );
  if (new Blob([JSON.stringify(input)]).size > RECORD_BYTES_MAX)
    throw new Error(
      t(
        "글과 서식이 많아 글 하나에 저장할 수 있는 크기를 넘었어요. 뒷부분을 새 글로 옮겨 주세요. 쓴 내용은 이 브라우저에 남아 있어요.",
      ),
    );
}
/** 입력을 멈추고 이만큼 지나면 자동 저장합니다. */
const AUTOSAVE_DELAY_MS = 1500;
/** D22: 휴대폰은 읽기·짧은 메모만 하고, 고쳐 쓰기·인용 편집은 PC에서 이어 해요. */
const PHONE_QUERY = queryDown("sm");
function DocumentEditor({ initial }: { initial: DocumentRecord }) {
  const navigate = useNavigate();
  const { data, save, remove, user, upload, runAI, mode, refresh } = useWorkspace(),
    // 편집기를 만들기 전에 이 브라우저의 작성본을 읽어 초기 내용으로 쓴다.
    [restored] = useState(() => {
      try {
        return restoreWritingDraft(
          localStorage.getItem(`rms-writing-draft:${user.id}:${initial.id}`),
          initial.content,
          initial.title,
          initial.visibility ?? "private",
        );
      } catch {
        return null;
      }
    }),
    [base, setBase] = useState({
      ...initial,
      ...(restored?.baseUpdatedAt ? { updatedAt: restored.baseUpdatedAt } : {}),
    }),
    [title, setTitle] = useState(restored?.title ?? initial.title),
    [visibility, setVisibility] = useState<DocumentVisibility>(
      restored?.visibility ?? initial.visibility ?? "private",
    ),
    [visibilityState, setVisibilityState] = useState<
      "idle" | "saving" | "failed"
    >(() =>
      restored?.visibility &&
      restored.visibility !== (initial.visibility ?? "private")
        ? "failed"
        : "idle",
    ),
    [dirty, setDirty] = useState(() =>
      restored
        ? hasDocumentSnapshotDiff(
            { title: initial.title, content: initial.content },
            { title: restored.title ?? initial.title, content: restored.content },
          ).any
        : false,
    ),
    // 고칠 때마다 올라가서 자동 저장 타이머를 다시 잽니다.
    [editTick, setEditTick] = useState(0),
    [busy, setBusy] = useState(""),
    [conflict, setConflict] = useState<DocumentRecord | null>(null),
    // 여백 패널: 버전 목록과 이 문서를 넣은 목표
    [compareMode, setCompareMode] = useState<CompareMode>("words"),
    [error, setError] = useState(""),
    [preview, setPreview] = useState<{
      blob: Blob;
      version: DocumentVersion;
    } | null>(null),
    [infoEdit, setInfoEdit] = useState(false);
  const baseRef = useRef(base);
  baseRef.current = base;
  const titleRef = useRef(title);
  titleRef.current = title;
  const visibilityRef = useRef(visibility);
  visibilityRef.current = visibility;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const privateDraftConflict =
    conflict?.visibility === "shared" && visibility === "private";
  // 본문 저장과 공개 범위 독립 저장이 같은 문서 row에 동시 충돌하지 않도록 직렬화합니다.
  const saveChainRef = useRef<Promise<unknown>>(Promise.resolve());
  function enqueueDocSave<T>(fn: () => Promise<T>): Promise<T> {
    const next = saveChainRef.current.then(fn, fn);
    saveChainRef.current = next.catch(() => undefined);
    return next;
  }
  const restoreKey = `rms-writing-restore:${user.id}:${initial.id}`;
  const restoringRef = useRef(false);
  const [pendingRestore, setPendingRestore] = useState(() => {
    try {
      return readWritingRestoreRequest(sessionStorage.getItem(restoreKey), initial.id);
    } catch {
      return null;
    }
  });
  const [searchParams, setSearchParams] = useSearchParams();
  const compareParam = searchParams.get("compare");
  function rememberRestore(request: WritingRestoreRequest | null) {
    setPendingRestore(request);
    try {
      if (request) sessionStorage.setItem(restoreKey, JSON.stringify(request));
      else sessionStorage.removeItem(restoreKey);
    } catch {}
  }
  const conflictBackupRef = useRef<{
    updatedAt: string;
    side: "mine" | "server";
  } | null>(null);
  // 제목 칸 높이를 글 줄 수에 맞춥니다(폭이 바뀌어도 다시 잽니다).
  const titleField = useRef<HTMLTextAreaElement>(null);
  const titleSlot = useContext(TitleSlot);
  const headerSlot = useContext(HeaderSlot);
  const toolbarSlot = useContext(ToolbarSlot);
  const [metaSlot, setMetaSlot] = useState<HTMLDivElement | null>(null);
  const paperMode = usePaper();
  useLayoutEffect(() => {
    const field = titleField.current;
    if (!field) return;
    const fit = () => {
      field.style.height = "auto";
      field.style.height = `${field.scrollHeight}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(field.parentElement ?? field);
    return () => observer.disconnect();
  }, [title, titleSlot]);
  const registering = useRef(false);
  const canRequestPDF = canEditResearch(
    data.researches.find((r) => r.id === initial.researchId), user.id, data,
  );
  const pendingPDF = useRef<{
    material?: Material;
    version?: MaterialVersion;
    file?: File;
  }>({});
  const key = `rms-writing-draft:${user.id}:${initial.id}`,
    versionList = data.documentVersions
      .filter((v) => v.documentId === initial.id)
      .sort((a, b) => a.number - b.number);
  const compareVersion = compareParam
    ? versionList.find(
        (v) =>
          v.id === compareParam ||
          String(v.number) === compareParam ||
          `v${v.number}` === compareParam,
      )
    : undefined;
  const retryingComparison =
    pendingRestore !== null && pendingRestore.versionId === compareVersion?.id;
  const editor = useEditor({
    extensions: [
      StarterKit,
      TableKit.configure({ table: { resizable: true } }),
      // AI 문장 점검 범위·원문 강조 및 커서 뒤 이어쓰기(꾸밈만, 문서 내용에는 남지 않아요)
      AIReviewHighlight,
      AIAutocompleteGhost,
      // 본문 안 수정 제안 표시(IA v2 05 §3.6). 꾸밈만, 글에는 남지 않아요.
      EditSuggestionMarks,
    ],
    content: restored?.content ?? initial.content,
    // 도구 줄의 눌림 상태·글자 수·표 행 추가 버튼이 커서 이동과 입력을 따라가게 한다.
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        class: "rms-document-editor",
        "aria-label": t("문서 본문"),
      },
    },
    onUpdate: ({ editor }) => {
      if (discarded.current) return;
      setDirty(true);
      setEditTick((value) => value + 1);
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            title: titleRef.current,
            content: editor.getJSON(),
            visibility: visibilityRef.current,
            baseUpdatedAt: baseRef.current.updatedAt,
          }),
        );
      } catch {}
    },
  });
  // D22 휴대폰 읽기 화면: 본문은 고치지 않고, 문단을 눌러 고르거나 길게 눌러 메모를 남겨요.
  const phone = useMediaQuery(PHONE_QUERY);
  const [memo, setMemo] = useState<{ block: number | null } | null>(null);
  const pickedBlock = useRef<number | null>(null);
  useEffect(() => {
    // 두 번째 인자 false: TipTap은 기본으로 update를 내보내서, 글을 열기만 해도 고친 것으로 잡혀 자동 저장이 돌아요.
    if (editor && !editor.isDestroyed) editor.setEditable(!phone, false);
  }, [editor, phone]);
  useEffect(() => {
    const root = paper.current?.querySelector<HTMLElement>(
      ".rms-document-editor",
    );
    if (!phone || !editor || !root) return;
    // 본문 바로 아래 덩어리 하나가 docBlocks의 덩어리 하나와 맞습니다.
    const blockAt = (target: EventTarget | null) => {
      let node = target instanceof Node ? target : null;
      while (node && node.parentNode !== root) node = node.parentNode;
      return node ? Array.prototype.indexOf.call(root.children, node) : null;
    };
    const pick = (event: Event) => {
      pickedBlock.current = blockAt(event.target);
    };
    // 휴대폰에서 길게 누르면 contextmenu가 와요. 고른 문단에 바로 메모 창을 엽니다.
    const press = (event: Event) => {
      const block = blockAt(event.target);
      if (block === null) return;
      event.preventDefault();
      setMemo({ block });
    };
    root.addEventListener("click", pick);
    root.addEventListener("contextmenu", press);
    return () => {
      root.removeEventListener("click", pick);
      root.removeEventListener("contextmenu", press);
    };
  }, [editor, phone]);
  // 편집기는 처음 그려진 뒤 새로 만들어질 수 있어요. 늦게 도는 저장도 지금 편집기를 읽게 합니다.
  const editorRef = useRef(editor);
  editorRef.current = editor;
  const registerCitationEditor = useContext(CitationEditorContext);
  useLayoutEffect(() => {
    if (!editor) return;
    registerCitationEditor({ documentId: initial.id, editor });
    return () => registerCitationEditor(null);
  }, [editor, initial.id, registerCitationEditor]);

  function writeLocalDraft(
    nextVisibility: DocumentVisibility = visibilityRef.current,
  ) {
    if (!editor || discarded.current) return;
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          title: titleRef.current,
          content: editor.getJSON(),
          visibility: nextVisibility,
          baseUpdatedAt: baseRef.current.updatedAt,
        }),
      );
    } catch {}
  }
  useEffect(() => {
    if ((dirty || visibilityState === "failed") && editor && !discarded.current)
      writeLocalDraft();
  }, [title, dirty, visibility, visibilityState, base.updatedAt]);
  const discarded = useRef(false);
  const guard = useNavigationGuard({
    dirty: dirty || visibilityState === "failed",
    busy: !!busy || visibilityState === "saving",
    label: t("문서 초안"),
    saveForLogout: async () =>
      visibilityState !== "failed" &&
      (await flushRef.current()) &&
      !dirtyRef.current,
    exportDraft: () => ({
      key: `document:${initial.id}`,
      title: t("문서 · {title}", {
        title: titleRef.current.trim() || t("제목 없음"),
      }),
      text: editor?.getText({ blockSeparator: "\n\n" }) ?? "",
    }),
    // "버리고 이동" must not leave the draft to come back on the next visit.
    onDiscard: () => {
      discarded.current = true;
      rememberRestore(null);
      try {
        localStorage.removeItem(key);
      } catch {}
    },
  });
  useEffect(() => {
    if (!restored) return;
    // 같은 id로 띄워 개발 모드 이중 실행에서도 안내가 한 번만 보이게 한다.
    toast.info(t("저장하지 않은 내용을 이 브라우저에서 불러왔어요."), {
      id: `writing-draft-${initial.id}`,
    });
  }, [restored, initial.id]);
  // 열어 둔 탭을 닫거나 바꿀 때 먼저 저장합니다(05 §3.2). 실패하면 이동 보호가 확인을 띄웁니다.
  const flushRef = useRef<() => Promise<boolean>>(async () => true);
  flushRef.current = async () => {
    if (restoringRef.current || retryingComparison) return false;
    if (!dirty) return true;
    if (!title.trim()) return false;
    try {
      setBusy("save");
      await persist();
      if (dirtyRef.current) return false;
      guard.clear();
      return true;
    } catch (e) {
      setError(friendlyError(e));
      return false;
    } finally {
      setBusy("");
    }
  };
  useEffect(
    () => registerFlush(initial.id, () => flushRef.current()),
    [initial.id],
  );
  // 연구 도우미 답 아래 [이 글에 넣기](06 §2.4): 커서 자리에 넣고, ⌘Z로 되돌릴 수 있습니다.
  useEffect(() => {
    if (!editor) return;
    return registerInsert(initial.id, (answer) => {
      editor.chain().focus().insertContent(answerBlocks(answer)).run();
    });
  }, [editor, initial.id]);
  function saveNow() {
    if (restoringRef.current || retryingComparison) return;
    void action("save", async () => {
      await persist();
      toast.success(t("문서를 저장했어요."));
    });
  }
  // Cmd/Ctrl+S saves the document instead of opening the browser's
  // "Save page" dialog.
  const saveShortcut = useRef(saveNow);
  saveShortcut.current = () => {
    if (!busy && !retryingComparison && dirty && title.trim()) saveNow();
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        !e.altKey &&
        e.key.toLowerCase() === "s"
      ) {
        e.preventDefault();
        saveShortcut.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // 자동 저장(결정 D3): 입력을 멈추고 잠시 뒤 저장합니다. 버전은 따로 남겨요.
  // 실패하거나 충돌이 나면 다음 입력까지 다시 시도하지 않습니다.
  const failedTick = useRef(-1);
  // 연결이 끊겨 실패했다면, 다시 연결됐을 때 입력을 기다리지 않고 한 번 더 저장합니다.
  const [onlineTick, setOnlineTick] = useState(0);
  useEffect(() => {
    const onOnline = () => {
      failedTick.current = -1;
      setOnlineTick((value) => value + 1);
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);
  useEffect(() => {
    if (!dirty || busy || conflict || !title.trim() || retryingComparison) return;
    if (failedTick.current === editTick) return;
    const tick = editTick;
    const timer = setTimeout(() => {
      void action("save", async () => {
        try {
          await persist();
        } catch (e) {
          failedTick.current = tick;
          throw e;
        }
      });
    }, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [dirty, editTick, busy, conflict, title, retryingComparison, onlineTick]);
  async function persist() {
    const editor = editorRef.current;
    if (!editor || !titleRef.current.trim())
      throw new Error(t("문서 제목을 적어 주세요."));
    return enqueueDocSave(async () => {
      const currentBase = baseRef.current;
      const inputTitle = titleRef.current.trim();
      const inputContent = editor.getJSON();
      const input = {
        ...currentBase,
        title: inputTitle,
        // 공개 범위는 독립 저장이 담당하므로 본문 저장은 서버 확인 값을 보존합니다(WRT-01).
        visibility: currentBase.visibility ?? "private",
        content: inputContent,
        text: editor.getText(),
        // 연구 도우미 초안을 사람이 처음 고쳐 저장하면 그때를 남겨 '초안' 띠를 거둡니다(05 §3.9).
        ...(currentBase.origin === "ai" && !currentBase.humanEditedAt
          ? { humanEditedAt: new Date().toISOString() }
          : {}),
      };
      assertDocumentSize(input);
      let value: DocumentRecord;
      try {
        value = await save("documents", input);
      } catch (e) {
        // 오류 응답이 유실되어도 최신본과 작성본을 대조한다. 작성 중 내용은 유지한다.
        const latest = await loadConnected().catch(() => null);
        const stored = latest?.documents.find((d) => d.id === currentBase.id);
        if (
          stored &&
          stored.title === input.title &&
          stored.visibility === input.visibility &&
          JSON.stringify(stored.content) === JSON.stringify(input.content)
        )
          value = stored;
        else {
          if (stored && stored.updatedAt !== currentBase.updatedAt) {
            conflictBackupRef.current = null;
            setConflict(stored);
          }
          throw e;
        }
      }
      baseRef.current = value;
      setBase(value);
      // 저장하는 동안 제목이나 본문을 더 고쳤으면 '저장하지 않은 내용'으로 남겨 다음 자동 저장이 맡아요.
      const unchangedBody =
        titleRef.current.trim() === inputTitle &&
        JSON.stringify(editor.getJSON()) === JSON.stringify(inputContent);
      if (unchangedBody) {
        dirtyRef.current = false;
        setDirty(false);
        if (visibilityRef.current === (value.visibility ?? "private")) {
          try {
            localStorage.removeItem(key);
          } catch {}
        } else {
          writeLocalDraft(visibilityRef.current);
        }
      }
      return value;
    });
  }
  /** 공개 범위는 본문 자동 저장과 분리해 즉시 독립 저장합니다(WRT-01). */
  async function saveVisibility(next: DocumentVisibility) {
    if (restoringRef.current) return;
    setVisibility(next);
    visibilityRef.current = next;
    setVisibilityState("saving");
    writeLocalDraft(next);
    try {
      await enqueueDocSave(async () => {
        const currentBase = baseRef.current;
        const saved = await save("documents", {
          ...currentBase,
          visibility: next,
        });
        baseRef.current = saved;
        setBase(saved);
      });
      if (visibilityRef.current === next) {
        setVisibilityState("idle");
        if (!dirtyRef.current) {
          try {
            localStorage.removeItem(key);
          } catch {}
        }
      }
    } catch (e) {
      if (visibilityRef.current === next) {
        setVisibilityState("failed");
        writeLocalDraft(next);
        toast.error(
          friendlyError(e),
        );
      }
    }
  }
  async function action(name: string, fn: () => Promise<void>) {
    setBusy(name);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy("");
    }
  }
  // 여백 패널의 AI 문장 점검(교차 #3). 연구 도우미 화면으로 이동하지 않아요.
  const review = useWritingReview({
    editor,
    researchId: initial.researchId,
    documentId: initial.id,
    savedTitle: base.title,
    savedRevision: base.revision,
    dirty,
    busy: !!busy,
    saveFirst: async () => {
      await persist();
    },
  });
  /**
   * 검토용 PDF를 내려받거나 다시 올리지 않고 바로 자료(PDF)로 등록해요(기존 업로드 함수 재사용).
   * stay: 글쓰기에 남고 알림에서 수정 결과로 이어 갈 수 있어요. result: 바로 수정 결과 쓰기로 가요.
   * 실패하면 이미 만든 자료·올린 파일을 기억해 두고 다시 누르면 이어서 등록해요.
   */
  async function registerPDF(next: "stay" | "result" | "review") {
    if (registering.current || busy || !preview || (next === "review" && !canRequestPDF)) return;
    registering.current = true;
    try {
      await registerPreview(next);
    } finally {
      registering.current = false;
    }
  }
  function registerPreview(next: "stay" | "result" | "review") {
    return action(`register-${next}`, async () => {
      if (!preview) return;
      const pending = pendingPDF.current;
      pending.material ??= await save("materials", {
        ...recordBase(initial.researchId),
        title: t("{title} · 문서 v{number}", {
          title: preview.version.title,
          number: preview.version.number,
        }),
        type: "draft",
        visibility:
          visibility === "shared" && baseRef.current.visibility === "shared"
            ? "shared"
            : "private",
      });
      pending.file ??= new File(
        [preview.blob],
        `${preview.version.title.replace(/[\\/]/g, "_")}_v${preview.version.number}.pdf`,
        { type: "application/pdf" },
      );
      try {
        if (pending.version) await save("versions", pending.version);
        else pending.version = await upload(pending.file, pending.material);
      } catch (e) {
        if (e instanceof UploadConnectionError)
          pending.version = e.uploadedVersion;
        throw e;
      }
      const versionId = pending.version?.id;
      const materialId = pending.material.id;
      pendingPDF.current = {};
      setPreview(null);
      // 글 화면을 떠나지 않고 그 자리에서 수정 결과 작성 창을 엽니다(01 §3.3 `new=result`).
      if (next === "review" && versionId) {
        setSearchParams(manuscriptReviewParams(searchParams, versionId), { replace: true });
        return;
      }
      const resultHref = `?new=result&version=${versionId}`;
      if (next === "result" && versionId) {
        toast.success(
          t("PDF를 자료로 등록했어요. 수정 결과에 고친 내용을 적어 주세요."),
        );
        navigate(resultHref);
        return;
      }
      toast.success(t("PDF를 자료로 등록했어요."), {
        action: versionId
          ? {
              label: t("수정 결과 쓰기"),
              onClick: () => navigate(resultHref),
            }
          : {
              label: t("자료 보기"),
              onClick: () =>
                navigate(`/r/${initial.researchId}/materials/${materialId}`),
            },
      });
    });
  }
  async function keepVersion() {
    const d = await persist();
    const v = await save("documentVersions", {
      ...recordBase(d.researchId),
      documentId: d.id,
      title: d.title,
      number: 0,
      content: d.content,
      text: d.text,
      ...versionScope(d),
    });
    return v;
  }
  const editorJson = editor?.getJSON();
  const outline = editorJson ? editorOutline(editorJson) : [];
  // 여백은 문단 높이에 할 일을 붙여요(04 결정안 3절). 본문 맨 위 덩어리와 하나씩 맞습니다.
  const blocks = editorJson ? docBlocks(editorJson) : [];
  const memoText = memo && memo.block !== null ? blocks[memo.block]?.text : "";
  const memoQuote = memoText
    ? memoText.length > 120
      ? `${memoText.slice(0, 120)}…`
      : memoText
    : undefined;
  // 본문 안 수정 제안(05 §3.6): 이 글에 대해 내가 받은 대기 중 제안
  const suggestionRecords = useMemo(
    () =>
      data.aiCandidates.filter(
        (c) =>
          c.mode === "suggest_edits" &&
          c.status === "pending" &&
          !c.archivedAt &&
          c.contexts?.[0]?.id === initial.id,
      ),
    [data.aiCandidates, initial.id],
  );
  const suggestions = useEditSuggestions({
    editor,
    records: suggestionRecords,
    onStatus: async (record, status) => {
      try {
        await save("aiCandidates", { ...record, status });
      } catch (e) {
        toast.error(friendlyError(e));
      }
    },
  });
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  // 'AI 사용 불가' 공용 상태(QA-44): [문장 점검]을 처음부터 끄고 같은 이유를 보여 줍니다.
  const aiUnavailable = useAIUnavailable();
  // 연구 도우미 '이어서'의 [문장 점검](06 §2.4)가 이 창을 엽니다.
  useEffect(
    () => registerSuggest(initial.id, () => setSuggestOpen(true)),
    [initial.id],
  );
  /** 저장한 글을 보내 수정 제안을 받습니다. 저장 안 한 변경은 먼저 저장합니다. */
  async function requestSuggestions(request: SuggestRequest) {
    if (!editor) return;
    setSuggesting(true);
    setError("");
    try {
      const saved = dirty ? await persist() : base;
      const map = textMap(
        editor.state.doc,
        getTextSerializersFromSchema(editor.schema),
      );
      const { from, to, empty } = editor.state.selection;
      const range =
        request.scope === "selection" && !empty
          ? { start: toTextOffset(map, from), end: toTextOffset(map, to) }
          : undefined;
      const result = await runAI({
        mode: "suggest_edits",
        researchId: initial.researchId,
        clientRunId: crypto.randomUUID(),
        documentId: initial.id,
        sourceRevision: saved.revision,
        ...(range && range.end > range.start ? { range } : {}),
        question: request.question,
        contexts: marginFeedback
          .filter(({ feedback }) => request.feedbackIds.includes(feedback.id))
          .map(({ feedback }) => ({
            id: feedback.id,
            kind: "feedback" as const,
            title: feedback.title,
          })),
        sourceText: "",
      });
      setSuggestOpen(false);
      announceSuggestions(result.candidates.length, result.droppedQuotes);
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setSuggesting(false);
    }
  }
  // 여백(05 §3.5, WRT-07): 이 글을 고칠 할 일과 딸린 피드백. 완료/되돌리기는 공통 훅을 씁니다.
  const taskCompletion = useTaskCompletion(save);
  const openDetail = useOpenDetail();
  const paper = useRef<HTMLDivElement>(null);
  const marginTasks = documentTasks(data.tasks, initial.id);
  const marginFeedback = documentFeedback(marginTasks, data.feedback);
  const feedbackNumbers = new Map(
    marginFeedback.map((item) => [item.feedback.id, item.number]),
  );
  function toggleTask(task: Task) {
    void taskCompletion.toggle(task);
  }
  // 할 일 상세의 [글 열기]는 `?at=제목`으로 그 제목 위치를 엽니다(06 항목 상세 '고칠 글').
  const at = searchParams.get("at");
  const [outlineOpen, setOutlineOpen] = useState(
    () => searchParams.get("side") === "outline",
  );
  useEffect(() => {
    setOutlineOpen(searchParams.get("side") === "outline");
  }, [searchParams]);
  useEffect(() => {
    if (searchParams.get("suggest") !== "1") return;
    setSuggestOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete("suggest");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);
  const versionAuthors = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of data.members) {
      if (m.researchId === initial.researchId && m.name) map[m.userId] = m.name;
    }
    if (user.id && user.name && !map[user.id]) map[user.id] = user.name;
    return map;
  }, [data.members, initial.researchId, user.id, user.name]);
  // 새 글 창에서 만들고 오면 본문 첫 줄에 커서를 둡니다(05 §2.4).
  const location = useLocation();
  const focusBody = !!(location.state as Record<string, unknown> | null)?.[
    FOCUS_BODY
  ];
  useEffect(() => {
    if (!editor || !focusBody) return;
    // 새 글 창이 닫히며 포커스를 돌려놓는 일이 끝난 뒤에 옮깁니다.
    const timer = setTimeout(() => editor.commands.focus("start"), 150);
    return () => clearTimeout(timer);
  }, [editor, focusBody]);
  // 검토 화면의 [원고에서 바꾸기](교수 수정 제안 S4): 그 문장을 고르고 수락·거절 막대를 띄워요.
  const professorSuggestion = (
    location.state as Record<string, unknown> | null
  )?.professorSuggestion as { quote: string; replacement: string } | undefined;
  useEffect(() => {
    if (!editor || !professorSuggestion) return;
    const timer = setTimeout(() => {
      if (
        !review.propose(
          professorSuggestion.quote,
          professorSuggestion.replacement,
          t("교수님 수정 제안"),
        )
      )
        toast.error(
          t("원고에서 같은 문장을 찾지 못했어요. 복사해서 직접 고쳐 주세요."),
        );
    }, 200);
    return () => clearTimeout(timer);
  }, [editor, professorSuggestion?.quote, professorSuggestion?.replacement]);
  useEffect(() => {
    if (!editor || !at) return;
    const index = outline.findIndex((entry) => entry.text === at);
    if (index >= 0) requestAnimationFrame(() => scrollToHeading(index));
  }, [editor, at]);
  function scrollToHeading(index: number) {
    const el = document.querySelectorAll(
      ".rms-document-editor h1,.rms-document-editor h2,.rms-document-editor h3",
    )[index];
    el?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "center",
    });
  }
  const saveState: SaveState =
    busy === "save"
      ? "saving"
      : error && dirty
        ? "failed"
        : dirty
          ? "dirty"
          : "saved";
  function makePDF() {
    void action("pdf", async () => {
      const version = await keepVersion(),
        { documentPDF } = await import("@/lib/document-pdf"),
        blob = await documentPDF(version);
      pendingPDF.current = {};
      setPreview({ blob, version });
    });
  }
  /** 보관(05 §3.3 ⋯ › 보관): 쓰던 내용을 먼저 저장하고 목록으로 돌아가 6초 되돌리기를 띄웁니다. */
  function archive() {
    void action("archive", async () => {
      if (dirty) await persist();
      guard.clear();
      const listHref = `/r/${initial.researchId}/docs`;
      navigate(listHref);
      try {
        const undo = await remove("documents", initial.id);
        undoToast(t("보관했어요."), undo, t("복원했어요."));
      } catch (e) {
        // 화면을 떠났으니 오류 줄 대신 알림으로 알려요.
        toast.error(friendlyError(e));
      }
    });
  }
  // 정보 보기(05 §3.8, WRT-02): 여백 자리에 300px 정보 열(`?side=info`), 좁은 화면 목차(`?side=outline`).
  const sideInfo = searchParams.get("side") === "info";
  const showNotes = paperMode === "open" && !sideInfo && !compareVersion &&
    (marginTasks.length > 0 || suggestions.count > 0);
  function setSideInfo(on: boolean) {
    const next = new URLSearchParams(searchParams);
    if (on) next.set("side", "info");
    else next.delete("side");
    setSearchParams(next);
  }
  function handleOutlineOpenChange(open: boolean) {
    setOutlineOpen(open);
    if (!open && searchParams.get("side") === "outline") {
      const next = new URLSearchParams(searchParams);
      next.delete("side");
      setSearchParams(next, { replace: true });
    }
  }
  // 비교 보기(05 §3.7, WRT-03·04): 버전을 고르면 본문 자리가 비교 보기로 바뀝니다(`?compare=`).
  function openCompare(id: string) {
    const next = new URLSearchParams(searchParams);
    next.set("compare", id);
    setSearchParams(next);
  }
  function closeCompare() {
    const next = new URLSearchParams(searchParams);
    next.delete("compare");
    setSearchParams(next);
  }
  function restoreVersion(version: DocumentVersion) {
    if (!editor || restoringRef.current || conflict || visibilityState === "saving") return;
    restoringRef.current = true;
    void action("restore", async () => {
      try {
        const saved = await enqueueDocSave(async () => {
          const current = baseRef.current;
          const savedVisibility = current.visibility ?? "private";
          const draft = dirtyRef.current ? {
            title: titleRef.current.trim(),
            content: editor.getJSON(),
            text: editor.getText(),
            visibility: visibilityRef.current,
          } : undefined;
          const pending = pendingRestore;
          const retry = pending?.versionId === version.id && (
            !draft ||
            (pending.draft && !hasDocumentSnapshotDiff(pending.draft, draft).any)
          );
          if (!retry && draft && draft.visibility !== savedVisibility)
            throw new Error(t("공개 범위를 저장한 뒤 복원해 주세요."));
          if (!retry && draft && !draft.title)
            throw new Error(t("문서 제목을 적어 주세요."));
          const request: WritingRestoreRequest = retry ? pending : {
            requestKey: crypto.randomUUID(),
            documentId: current.id,
            versionId: version.id,
            baseUpdatedAt: current.updatedAt,
            ...(draft ? { draft } : {}),
          };
          rememberRestore(request);
          try {
            if (mode === "connected")
              return await rpc<DocumentRecord>("rms_restore_document_version", { p_input: request });

            let restoredDoc: DocumentRecord | undefined;
            await updatePreview((workspace) => {
              restoredDoc = restorePreviewVersion(workspace, request, user.id);
            });
            if (!restoredDoc) throw new Error(t("복원 결과를 확인하지 못했어요. 다시 시도해 주세요."));
            return restoredDoc;
          } catch (error) {
            const code = (error as { code?: string }).code;
            if (mode === "preview") {
              rememberRestore(null);
              throw error;
            }
            // PT409: 충돌(2026-12-12부터). 40001은 마이그레이션 전 서버를 위해 함께 받아요.
            const conflict = code === "PT409" || code === "40001";
            if (code === "22023" || code === "42501" || conflict) {
              rememberRestore(null);
              if (conflict) {
                const latest = await loadConnected().catch(() => null);
                const stored = latest?.documents.find((doc) => doc.id === current.id);
                if (stored && stored.updatedAt !== current.updatedAt) setConflict(stored);
              }
              throw new Error(t("복원하지 못했어요. 최신 내용을 확인해 주세요."));
            }
            throw new Error(t("복원 결과를 확인하지 못했어요. 다시 시도해 주세요."));
          }
        });
        baseRef.current = saved;
        setBase(saved);
        setTitle(saved.title);
        titleRef.current = saved.title;
        editor.commands.setContent(saved.content, { emitUpdate: false });
        dirtyRef.current = false;
        setDirty(false);
        if (visibilityState === "idle") {
          setVisibility(saved.visibility ?? "private");
          visibilityRef.current = saved.visibility ?? "private";
        }
        if (visibilityRef.current === (saved.visibility ?? "private")) {
          try { localStorage.removeItem(key); } catch {}
          guard.clear();
        } else {
          writeLocalDraft();
        }
        closeCompare();
        rememberRestore(null);
        await refresh();
        toast.success(t("버전 {number}에서 복원해 새 버전으로 남겼어요.", { number: version.number }));
      } finally {
        restoringRef.current = false;
      }
    });
  }
  function downloadPrivateDraft(content: unknown, title: string) {
    const blob = new Blob([JSON.stringify({ title, content }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.replace(/[\\/:*?"<>|]/g, "_")}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  /** 충돌 해결(WRT-05): 공유 문서로 바뀌었으면 비공개 초안은 파일로 보존합니다. */
  function resolveConflictUseServer() {
    if (!conflict || !editor) return;
    void action("conflict-server", async () => {
      const target = conflict;
      const myContent = editor.getJSON();
      const myText = editor.getText();
      const myTitle = titleRef.current.trim() || target.title;
      const alreadyBacked =
        conflictBackupRef.current?.updatedAt === target.updatedAt &&
        conflictBackupRef.current?.side === "server";
      const diff = hasDocumentSnapshotDiff(
        { title: target.title, content: target.content, text: target.text },
        { title: myTitle, content: myContent, text: myText },
      );
      if (diff.any && privateDraftConflict) {
        downloadPrivateDraft(myContent, myTitle);
      } else if (diff.any && !alreadyBacked) {
        await save("documentVersions", {
          ...recordBase(target.researchId),
          documentId: target.id,
          title: myTitle,
          number: 0,
          content: myContent,
          text: myText,
          ...versionScope(target),
        });
        conflictBackupRef.current = {
          updatedAt: target.updatedAt,
          side: "server",
        };
      }
      baseRef.current = target;
      setBase(target);
      setTitle(target.title);
      setVisibility(target.visibility ?? "private");
      setVisibilityState("idle");
      editor.commands.setContent(target.content, { emitUpdate: false });
      dirtyRef.current = false;
      setDirty(false);
      try {
        localStorage.removeItem(key);
      } catch {}
      conflictBackupRef.current = null;
      setConflict(null);
      setError("");
      toast.success(
        privateDraftConflict && diff.any
          ? t("최신 내용을 열고 비공개 초안을 파일로 내보냈어요.")
          : diff.any
            ? t("저장된 최신 내용으로 바꾸고, 내가 쓴 초안은 버전으로 남겼어요.")
            : t("저장된 최신 내용으로 바꿨어요."),
      );
    });
  }
  /** 충돌 해결(WRT-05): 서버 최신 본을 버전으로 보존한 뒤 내 내용을 즉시 저장합니다. 다시 충돌하면 비교 창을 다시 엽니다. */
  function resolveConflictKeepMine() {
    if (!conflict || !editor) return;
    void action("conflict-mine", async () => {
      const target = conflict;
      const myTitle = titleRef.current.trim();
      if (!myTitle) throw new Error(t("문서 제목을 적어 주세요."));
      const myContent = editor.getJSON();
      const myText = editor.getText();
      const savedVisibility =
        privateDraftConflict ? "private" : (target.visibility ?? "private");
      const alreadyBacked =
        conflictBackupRef.current?.updatedAt === target.updatedAt &&
        conflictBackupRef.current?.side === "mine";
      const latestVer = versionList.at(-1);
      const needsServerBackup =
        !alreadyBacked &&
        (!latestVer ||
          hasDocumentSnapshotDiff(
            {
              title: latestVer.title,
              content: latestVer.content,
              text: latestVer.text,
            },
            { title: target.title, content: target.content, text: target.text },
          ).any);
      if (needsServerBackup) {
        await save("documentVersions", {
          ...recordBase(target.researchId),
          documentId: target.id,
          title: target.title,
          number: 0,
          content: target.content,
          text: target.text,
          ...versionScope(target),
        });
        conflictBackupRef.current = {
          updatedAt: target.updatedAt,
          side: "mine",
        };
      }
      let saved: DocumentRecord;
      try {
        saved = await enqueueDocSave(() =>
          save("documents", {
            ...target,
            title: myTitle,
            visibility: savedVisibility,
            content: myContent,
            text: myText,
          }),
        );
      } catch (e) {
        const latest = await loadConnected().catch(() => null);
        const stored = latest?.documents.find((d) => d.id === target.id);
        if (stored && stored.updatedAt !== target.updatedAt) {
          conflictBackupRef.current = null;
          setConflict(stored);
          toast.info(
            t("저장하는 사이 서버 내용이 또 바뀌어 다시 비교해요."),
          );
          return;
        }
        throw e;
      }
      baseRef.current = saved;
      setBase(saved);
      setVisibility(savedVisibility);
      visibilityRef.current = savedVisibility;
      setVisibilityState("idle");
      const unchangedBody =
        titleRef.current.trim() === myTitle &&
        JSON.stringify(editor.getJSON()) === JSON.stringify(myContent);
      if (unchangedBody) {
        dirtyRef.current = false;
        setDirty(false);
        try {
          localStorage.removeItem(key);
        } catch {}
      }
      conflictBackupRef.current = null;
      setConflict(null);
      setError("");
      toast.success(
        t("내가 쓴 내용으로 저장하고, 먼저 저장된 내용은 버전으로 남겼어요."),
      );
    });
  }
  // 이름 칸은 하나입니다. 탭이 있는 큰 종이에서만 활성 탭 안에 놓습니다.
  const nameField = (
    <textarea
      ref={titleField}
      rows={1}
      wrap={titleSlot ? "off" : undefined}
      title={titleSlot ? title : undefined}
      aria-label={t("문서 제목")}
      className="document-title-input"
      value={title}
      maxLength={300}
      readOnly={!!compareVersion || phone}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing)
          e.preventDefault();
      }}
      onChange={(e) => {
        setTitle(e.target.value.replace(/\r\n|\r|\n/g, " "));
        setDirty(true);
        setEditTick((value) => value + 1);
      }}
    />
  );
  const compactTop = !!toolbarSlot && !compareVersion && !phone;
  const feedbackControl = (
    <FeedbackHandled
      items={marginFeedback}
      onOpen={(id) => openDetail({ kind: "feedback", id })}
    />
  );
  const documentHead = (
    <EditorHeader
      readOnly={phone || !!compareVersion}
      titleField={
        <>
          {/* 제목 칸은 고칠 수 있는 textarea라 화면 낭독기의 제목 이동으로 찾을 수 없어요.
              같은 제목을 화면 낭독기에만 읽히는 h1로 하나 더 둡니다(2026-12-05 배포본 확인). */}
          <h1 className="sr-only">{title.trim() || t("제목 없음")}</h1>
          {titleSlot ? createPortal(nameField, titleSlot) : nameField}
        </>
      }
      metaSlot={compactTop ? metaSlot : null}
      type={base.type}
      save={saveState}
      savedAt={savedTime(base.updatedAt)}
      onRetry={saveNow}
      visibility={visibility}
      onVisibility={(v) => {
        void saveVisibility(v);
      }}
      visibilityStatus={{
        state: visibilityState,
        saved: base.visibility ?? "private",
        onRetry: () => void saveVisibility(visibilityRef.current),
      }}
      outline={outline}
      onOutline={scrollToHeading}
      outlineOpen={outlineOpen}
      onOutlineOpenChange={handleOutlineOpenChange}
      versions={versionList}
      versionAuthors={versionAuthors}
      onKeepVersion={() =>
        void action("version", async () => {
          await keepVersion();
          toast.success(t("지금 내용을 저장하고 새 버전으로 남겼어요."));
        })
      }
      onOpenVersion={openCompare}
      count={editor?.getText().length ?? 0}
      onEditInfo={() => setInfoEdit(true)}
      onShowInfo={() => setSideInfo(true)}
      onPdf={makePDF}
      onArchive={archive}
      busy={!!busy}
    />
  );
  return (
    <div
      className="writing-page editor-page"
      data-manuscript={paperMode !== "off" ? paperMode : undefined}
      data-writing-notes={showNotes || undefined}
    >
      {/* 휴대폰 폭에서는 열어 둔 탭 줄이 없어 뒤로 가기로 목록에 갑니다(05 §3.1). */}
      <span className="editor-back">
        <BackLink to={docsListHref(initial.researchId, user.id)}>{t("원고")}</BackLink>
      </span>
      {headerSlot ? createPortal(documentHead, headerSlot) : documentHead}
      {phone && !compareVersion && (
        <div className="editor-phone-bar" role="note">
          <p>
            {t(
              "휴대폰에서는 읽고 메모할 수 있어요. 수정은 PC에서 해 주세요.",
            )}
          </p>
          <Button
            variant="soft"
            size="sm"
            onClick={() => setMemo({ block: pickedBlock.current })}
          >
            {t("메모 남기기")}
          </Button>
        </div>
      )}
      {/* 비교 보기 중에는 서식 도구가 숨은 본문을 고치지 않게 감춥니다. 휴대폰은 읽기 화면이라 두지 않아요(D22). */}
      {!compareVersion && !phone && (
        <>
          {base.origin === "ai" && !base.humanEditedAt && (
            <div className="editor-draft-banner" role="note">
              <Icon name="sparkles" size={16} />
              <span>
                {base.draftedFrom?.length
                  ? t("연구 도우미가 쓴 초안이에요. 근거로 쓴 기록 {count}개", {
                      count: base.draftedFrom.length,
                    })
                  : t("연구 도우미가 쓴 초안이에요.")}
              </span>
              {!!base.draftedFrom?.length && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSideInfo(true)}
                >
                  {t("보기")}
                </Button>
              )}
            </div>
          )}
          {(() => {
            const bar = (
              <EditorToolbar
                editor={editor}
                feedback={compactTop && showNotes ? undefined : feedbackControl}
                review={{
                  disabled:
                    phone ||
                    !!aiUnavailable ||
                    !!busy ||
                    suggesting ||
                    !editor?.getText().trim(),
                  hint:
                    aiUnavailable ??
                    t("고른 부분이나 글 전체에서 고칠 곳을 찾아 본문 안에 제안받아요."),
                  selection: editor?.state.selection.empty === false,
                  // 본문 안 수정 제안(05 §3.6): 보낼 범위와 지시·근거를 확인하는 창을 엽니다.
                  onStart: () => setSuggestOpen(true),
                }}
              />
            );
            return compactTop && toolbarSlot ? createPortal(bar, toolbarSlot) : bar;
          })()}
          {suggestions.count > 0 && (
            <div className="editor-toolbar-2">
              <SuggestionBar
                count={suggestions.count}
                index={suggestions.live.findIndex(
                  (p) => p.id === suggestions.active?.id,
                )}
                onPrev={suggestions.prev}
                onNext={suggestions.next}
                onApplyAll={suggestions.applyAll}
                onDismissAll={suggestions.dismissAll}
              />
            </div>
          )}
        </>
      )}
      {/* 긴 글 아래쪽을 쓰는 동안에도 저장 실패가 보이도록 도구 줄 밑에 붙여 둡니다. */}
      {error && !preview && (
        <div className="rms-error editor-save-error" role="alert">
          <span>{error}</span>
          {saveState === "failed" && (
            <Button size="sm" variant="ghost" onClick={saveNow}>
              {t("다시 시도")}
            </Button>
          )}
        </div>
      )}
      <div className="editor-body">
        <nav className="editor-outline" aria-label={t("목차")}>
          <h2>{t("목차")}</h2>
          <Outline entries={outline} onPick={scrollToHeading} />
        </nav>
        {compareVersion && (
          <CompareView
            version={compareVersion}
            current={editor?.getText() ?? ""}
            currentTitle={title}
            currentContent={editor?.getJSON()}
            currentVisibility={base.visibility ?? "private"}
            mode={compareMode}
            onMode={setCompareMode}
            busy={!!busy || visibilityState === "saving" || !!conflict}
            onRestore={() => restoreVersion(compareVersion)}
            onClose={closeCompare}
          />
        )}
        {/* 비교하는 동안에도 본문 편집기는 그대로 두어 쓰던 내용·되돌리기 기록이 남습니다. */}
        <div className="editor-sheet" hidden={!!compareVersion}>
          <div className="writing-paper" ref={paper}>
            <SuggestionCard
              editor={editor}
              paper={paper}
              target={showNotes ? null : suggestions.active}
              onApply={() => suggestions.apply()}
              onDismiss={() => suggestions.dismiss()}
            />
            {review.selectionBar}
            <SectionBoundary>
              <EditorContent editor={editor} />
            </SectionBoundary>
            <div className="manuscript-foot">
              <div ref={setMetaSlot} className="manuscript-meta" />
              <WritingAutocomplete
                editor={editor}
                researchId={initial.researchId}
                documentId={initial.id}
                title={base.title}
                revision={base.revision}
                dirty={dirty}
                saveFirst={async () => {
                  // 자동 저장과 겹치지 않게 저장하는 동안 busy로 표시해요.
                  setBusy("save");
                  try {
                    return await persist();
                  } catch (e) {
                    setError(friendlyError(e));
                    throw e;
                  } finally {
                    setBusy("");
                  }
                }}
                disabled={
                  phone ||
                  mode === "preview" ||
                  !!busy ||
                  !editor?.getText().trim()
                }
                preview={mode === "preview"}
                runAI={runAI}
              />
            </div>
          </div>
          {sideInfo ? (
            <EditorInfo
              researchId={initial.researchId}
              documentId={initial.id}
              draft={
                base.origin === "ai"
                  ? {
                      from: base.draftedFrom ?? [],
                      edited: !!base.humanEditedAt,
                    }
                  : undefined
              }
              tasks={marginTasks}
              feedback={marginFeedback}
              onToggle={toggleTask}
              onOpenTask={(id) => openDetail({ kind: "task", id })}
              onOpenFeedback={(id) => openDetail({ kind: "feedback", id })}
              onClose={() => setSideInfo(false)}
            />
          ) : (
            <EditorGutter
              paper={paper}
              header={compactTop && showNotes && marginFeedback.length > 0 ? feedbackControl : undefined}
              suggestions={showNotes ? suggestions : undefined}
              notes={showNotes ? marginFeedback.map((entry) => ({
                ...entry,
                meeting: data.meetings.find((m) => m.id === entry.feedback.meetingId && !m.archivedAt),
              })) : undefined}
              tasks={marginTasks}
              blocks={blocks}
              numbers={feedbackNumbers}
              sourceOf={(task) =>
                task.reviewRef
                  ? taskSource(task, data.feedback, data.meetings, data)
                  : data.meetings.find((m) => m.id === task.sourceRecordId)?.title
              }
              onToggle={toggleTask}
              onOpenTask={(id) => openDetail({ kind: "task", id })}
              onOpenFeedback={(id) => openDetail({ kind: "feedback", id })}
            />
          )}
        </div>
      </div>
      {memo && (
        <MemoDialog
          researchId={initial.researchId}
          link={{ documentId: initial.id, ...blockPlace(blocks, memo.block) }}
          quote={memoQuote}
          hint={
            memoQuote
              ? t("선택한 문단 옆에 할 일로 저장돼요.")
              : t("글 맨 위 여백에 할 일로 남아요. 문단을 길게 누르면 그 문단에 남길 수 있어요.")
          }
          doneMessage={t("메모를 글 여백에 남겼어요. PC에서 이어 고칠 수 있어요.")}
          onClose={() => setMemo(null)}
        />
      )}
      <SuggestRequestDialog
        open={suggestOpen}
        onOpenChange={setSuggestOpen}
        hasSelection={editor?.state.selection.empty === false}
        selectedText={
          editor && !editor.state.selection.empty
            ? editor.state.doc
                .textBetween(
                  editor.state.selection.from,
                  editor.state.selection.to,
                  " ",
                )
                .trim()
            : ""
        }
        feedback={marginFeedback}
        busy={suggesting}
        unavailable={aiUnavailable}
        onSubmit={(request) => void requestSuggestions(request)}
      />
      <DocInfoDialog
        open={infoEdit}
        onOpenChange={setInfoEdit}
        document={base}
        folders={data.folders.filter(
          (f) => f.researchId === initial.researchId && !f.archivedAt,
        )}
        onSave={async ({ type, folderId }) => {
          // 제목은 머리에서 고치므로 여기서는 종류와 폴더만 저장합니다.
          const saved = await save("documents", { ...base, type, folderId });
          setBase(saved);
          toast.success(t("글 정보를 저장했어요."));
        }}
      />
      {review.dialog}
      <Dialog
        open={!!conflict}
        onOpenChange={(v) => {
          if (!v && !busy) setConflict(null);
        }}
      >
        <DialogContent className="rms-dialog wide-dialog">
          <DialogHeader>
            <DialogTitle>
              {t("다른 창이나 공동연구자가 먼저 저장했어요")}
            </DialogTitle>
            <DialogDescription>
              {privateDraftConflict
                ? t(
                    "현재 문서는 공유 중이에요. 저장된 내용을 열면 비공개 초안을 파일로 내려받아요. 내 초안으로 저장하면 이 문서의 공개 범위가 나만 보기로 바뀌어요.",
                  )
                : t(
                    "고르지 않은 내용은 버전으로 남겨요. 내 초안을 저장할 때는 서버의 공개 범위를 유지해요.",
                  )}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            {conflict && (() => {
              const diff = hasDocumentSnapshotDiff(
                {
                  title: conflict.title,
                  content: conflict.content,
                  text: conflict.text,
                  visibility: conflict.visibility ?? "private",
                },
                {
                  title,
                  content: editor?.getJSON(),
                  text: editor?.getText() ?? "",
                  visibility,
                },
              );
              return (
                <dl className="compare-view-meta">
                  <div>
                    <dt>{t("제목")}</dt>
                    <dd>
                      {diff.titleChanged
                        ? t("서버: {before} / 내 초안: {after}", {
                            before: conflict.title,
                            after: title,
                          })
                        : t("같음 ({title})", { title: conflict.title })}
                    </dd>
                  </div>
                  <div>
                    <dt>{t("공개 범위")}</dt>
                    <dd>
                      {diff.visibilityChanged
                        ? t("서버: {before} / 내 초안: {after}", {
                            before:
                              conflict.visibility === "shared"
                                ? t("함께 보기")
                                : t("나만 보기"),
                            after:
                              visibility === "shared"
                                ? t("함께 보기")
                                : t("나만 보기"),
                          })
                        : visibility === "shared"
                          ? t("함께 보기")
                          : t("나만 보기")}
                    </dd>
                  </div>
                  {diff.formattingOnly && (
                    <div>
                      <dt>{t("본문과 서식")}</dt>
                      <dd>
                        {t("서식이나 문서 구조가 달라요")}
                      </dd>
                    </div>
                  )}
                </dl>
              );
            })()}
            <TextComparison
              before={conflict?.text ?? ""}
              after={editor?.getText() ?? ""}
            />
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={!!busy}
              onClick={resolveConflictUseServer}
            >
              {busy === "conflict-server"
                ? t("바꾸는 중")
                : privateDraftConflict
                  ? t("초안 내려받고 최신 내용 열기")
                  : t("저장된 내용으로 바꾸기")}
            </Button>
            <Button disabled={!!busy} onClick={resolveConflictKeepMine}>
              {busy === "conflict-mine"
                ? t("저장 중")
                : privateDraftConflict
                  ? t("내 초안을 비공개로 저장")
                  : t("내가 쓴 내용으로 저장")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!preview}
        onOpenChange={(v) => {
          if (!busy && !v) setPreview(null);
        }}
      >
        <DialogContent
          className="rms-dialog wide-dialog pdf-export-dialog"
          style={{ width: "var(--pdf-export-width)" }}
        >
          <DialogHeader>
            <DialogTitle>{t("검토용 PDF")}</DialogTitle>
            <DialogDescription>
              {t("지금 글을 그대로 담았어요. 나중에 글을 고쳐도 이 PDF는 바뀌지 않아요.")}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            {error && <div className="rms-error" role="alert">{error}</div>}
            {preview && (
              <section className="pdf-export-preview" aria-label={t("PDF 미리보기")}>
                <PdfViewer
                  source={preview.blob}
                  version={{
                    ...recordBase(initial.researchId),
                    id: preview.version.id,
                    materialId: "",
                    number: preview.version.number,
                    fileName: `${preview.version.title.replace(/[\\/]/g, "_")}_v${preview.version.number}.pdf`,
                    storagePath: "",
                    size: preview.blob.size,
                    mimeType: "application/pdf",
                  }}
                />
              </section>
            )}
          </DialogBody>
          <DialogFooter>
            {/* 닫기는 오른쪽 위 X 하나입니다. 저장하지 않고 닫아도 남긴 버전은 그대로예요. */}
            <Button
              variant="outline"
              disabled={!!busy}
              onClick={() => void registerPDF("stay")}
            >
              {busy === "register-stay" ? t("저장 중") : t("자료에 저장")}
            </Button>
            <Button
              variant={canRequestPDF ? "outline" : "default"}
              disabled={!!busy}
              onClick={() => void registerPDF("result")}
            >
              {busy === "register-result" ? t("저장 중") : t("수정 결과 작성")}
            </Button>
            {canRequestPDF && (
              <Button disabled={!!busy} onClick={() => void registerPDF("review")}>
                {busy === "register-review" ? t("저장 중") : t("검토 요청")}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
