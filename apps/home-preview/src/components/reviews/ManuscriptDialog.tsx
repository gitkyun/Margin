import { useEffect, useId, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import { uid, type ReviewRequest } from "@/lib/domain";
import { useWorkspace } from "@/lib/workspace";
import { useNavigationGuard } from "@/lib/navigation-guard";
import { advisorChoices } from "@/lib/advisors";
import { copyText } from "@/lib/clipboard";
import { playCue } from "@/lib/ui-sound";
import {
  errorText,
  knownProfessorEmails,
  reviewLink,
} from "@/pages/reviews/helpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ListRow } from "@/components/ui/patterns";
import { CopyAddress } from "@/components/ui/copy-address";
import { FileGlyph } from "@/components/FileGlyph";
import { Icon } from "@/components/icons";
import { useConfirm } from "@/components/ConfirmDialog";
import { PdfViewer } from "@/components/PdfViewer";
import { SectionBoundary } from "@/components/SectionBoundary";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ReviewComposeProps } from "./ReviewComposeDialog";
import { PdfPicker, pdfChoices } from "./PdfPicker";
import "./manuscript.css";

/**
 * 첫 원고 검토 요청 창(07 기획안 3-1의 3~5, 시연 ① D18 시안 A).
 * 수정 결과가 있을 때만 무엇을 보낼지 먼저 묻고, 첫 원고는 PDF 고르기 → 확인 한 화면 → 링크 만들고 복사로 끝냅니다.
 * 앱은 메일을 보내지 않습니다. 만든 링크는 학생이 교수님께 직접 전합니다.
 */
type Step = "choose" | "file" | "confirm" | "done";
type Props = ReviewComposeProps & {
  /** 이 연구의 수정 결과 수. 0이면 종류를 묻지 않고 PDF 고르기부터 엽니다. */
  resultCount: number;
  /** 그중 아직 어느 검토 요청에도 담기지 않은 결과 수. */
  newResultCount: number;
  onRevision(): void;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ManuscriptDialog({
  researchId,
  resultCount,
  newResultCount,
  initialVersionId,
  onRevision,
  onClose,
}: Props) {
  const workspace = useWorkspace();
  const { data, user, mode, createReview, setSharing } = workspace;
  const connected = mode === "connected";
  const [confirmDialog, ask] = useConfirm();
  const [requestedStep, setStep] = useState<Step>(
    initialVersionId ? "confirm" : resultCount ? "choose" : "file",
  );
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const busy = submitting || uploading;
  const [problem, setProblem] = useState("");
  const [fileId, setFileId] = useState(initialVersionId ?? "");
  /** 파일은 올렸지만 연구에 등록하지 못했으면 참. PdfPicker가 같은 파일로 다시 등록합니다. */
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState(false);
  const [request, setRequest] = useState<ReviewRequest>();
  const [copied, setCopied] = useState(false);
  const [initialEmail] = useState(
    () =>
      advisorChoices(
        data.researches.find((r) => r.id === researchId)?.advisorEmails,
        knownProfessorEmails(data.reviews, researchId),
      )[0] ?? "",
  );
  const [email, setEmail] = useState(initialEmail);
  const [editingEmail, setEditingEmail] = useState(!initialEmail);
  const [emailError, setEmailError] = useState("");
  const recipient = email.trim().toLowerCase();
  /** 같은 파일·주소로 다시 누르면 서버가 같은 요청을 돌려줍니다. 고른 값이 바뀌면 새 키를 씁니다. */
  const requestKey = useRef(uid());
  // 화면이 다시 그려지기 전에 두 번 눌러도 한 번만 보내요(빠른 두 번 누름·이메일 칸 Enter 연타).
  const sending = useRef(false);
  const header = useRef<HTMLDivElement>(null);
  const opened = useRef(false);
  const emailErrorId = useId();
  const file = pdfChoices(data, researchId, initialVersionId).find(
    (f) => f.id === fileId,
  );
  // 다른 연구·보관한 버전·불러오지 못한 파일은 확인 단계에서 사용할 수 없습니다.
  const step = requestedStep === "confirm" && !file ? "file" : requestedStep;
  useEffect(() => {
    if (requestedStep === "confirm" && !file) setStep("file");
  }, [requestedStep, file]);
  const dirty = !request && (email !== initialEmail || pending);
  const guard = useNavigationGuard({
    dirty,
    busy,
    label: t("검토 요청"),
    exportDraft: () => ({
      title: t("검토 요청 · {title}", {
        title: file?.fileName ?? t("제목 없음"),
      }),
      text: t("받는 교수님: {email}", { email: recipient || t("없음") }),
    }),
    onDiscard: onClose,
  });
  const sharing = request?.status === "shared";

  useEffect(() => {
    // 단계가 바뀌면 화면 읽기 프로그램이 새 제목을 읽도록 머리로 초점을 옮깁니다(처음 열 때는 창이 맡음).
    if (opened.current) header.current?.focus({ preventScroll: true });
    opened.current = true;
  }, [step]);

  function go(next: Step) {
    setProblem("");
    setPreview(false);
    setStep(next);
  }

  async function close() {
    if (busy) return;
    if (
      dirty &&
      !(await ask({
        title: t("검토 요청을 닫을까요?"),
        description: pending
          ? t("아직 연구에 등록하지 못한 파일이 있어요.")
          : t("입력한 이메일은 저장되지 않아요."),
        confirmLabel: t("닫기"),
      }))
    )
      return;
    guard.clear();
    onClose();
  }

  function choose(id: string) {
    requestKey.current = uid();
    setFileId(id);
    setProblem("");
  }

  function emailIssue() {
    if (!EMAIL.test(recipient)) return t("이메일 주소를 확인해 주세요.");
    if (recipient === user.email.toLowerCase())
      return t(
        "내 계정 이메일은 지정할 수 없어요. 교수님 계정 이메일을 적어 주세요.",
      );
    return "";
  }

  async function submit() {
    if (!file || busy || request || sending.current) return;
    const issue = emailIssue();
    setEmailError(issue);
    if (issue) {
      setEditingEmail(true);
      return;
    }
    sending.current = true;
    setSubmitting(true);
    setProblem("");
    const creating = createReview({
      researchId,
      title: file.fileName,
      professorEmail: recipient,
      resultIds: [],
      manuscriptVersionId: file.id,
      requestKey: requestKey.current,
    });
    // 누른 순간에 복사를 시작해야 사파리도 서버 응답 뒤의 주소를 받아 줍니다.
    const copying = connected
      ? copyText(creating.then((created) => reviewLink(created.id))).then(
          () => true,
          () => false,
        )
      : Promise.resolve(false);
    try {
      const created = await creating;
      setRequest(created);
      guard.clear();
      const ok = await copying;
      setCopied(ok);
      if (ok) playCue("copy");
      go("done");
    } catch (error) {
      setProblem(errorText(error));
    } finally {
      sending.current = false;
      setSubmitting(false);
    }
  }

  async function copyAgain() {
    if (!request) return;
    try {
      await copyText(reviewLink(request.id));
      setCopied(true);
      playCue("copy");
    } catch {
      setCopied(false);
    }
  }

  async function stopSharing() {
    if (
      !request ||
      busy ||
      !(await ask({
        title: t("검토 공유를 중지할까요?"),
        description: t(
          "{email} 계정에서는 더 이상 검토를 열 수 없어요. 보낸 내용과 검토 의견은 남아요.",
          { email: request.professorEmail },
        ),
        confirmLabel: t("공유 중지"),
      }))
    )
      return;
    setSubmitting(true);
    setProblem("");
    try {
      await setSharing(request.id, "stopped");
      setRequest({ ...request, status: "stopped" });
    } catch (error) {
      setProblem(errorText(error));
    } finally {
      setSubmitting(false);
    }
  }

  const back: Step | null =
    step === "confirm"
      ? "file"
      : step === "file" && resultCount
        ? "choose"
        : null;

  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) void close();
        }}
      >
        <DialogContent
          className="manuscript-dialog"
          disableOutsideClickClose
          showCloseButton={!busy}
          disableEscapeKeyDownClose={busy}
        >
          <DialogHeader
            ref={header}
            tabIndex={-1}
            className={
              step === "confirm" || step === "done"
                ? "manuscript-header is-centered"
                : "manuscript-header"
            }
          >
            {back && (
              <span className="manuscript-back">
                {/* 올렸지만 연구에 등록하지 못한 파일이 있으면 그 화면의 '다시 등록'을 지키려고 뒤로 가지 않아요. */}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={busy || pending}
                  aria-label={t("뒤로")}
                  onClick={() => go(back)}
                >
                  <Icon name="chevron-left" size={20} />
                </Button>
              </span>
            )}
            {step === "choose" && (
              <DialogTitle>{t("무엇을 검토받을까요?")}</DialogTitle>
            )}
            {step === "file" && (
              <>
                <DialogTitle>{t("처음 검토받을 원고")}</DialogTitle>
                <DialogDescription>
                  {t("PDF를 선택해 주세요.")}
                </DialogDescription>
              </>
            )}
            {step === "confirm" && file && (
              <>
                <FileGlyph fileName={file.fileName} size="lg" />
                <DialogTitle>{file.fileName}</DialogTitle>
                <DialogDescription>
                  {t("교수님께 처음 검토를 요청해요")}
                </DialogDescription>
              </>
            )}
            {step === "done" && request && (
              <DoneHeading
                connected={connected}
                sharing={sharing}
                copied={copied}
              />
            )}
          </DialogHeader>

          <DialogBody key={step} className="manuscript-body">
            {step === "choose" && (
              <ul className="ds-list manuscript-rows">
                <li>
                  <ListRow
                    lead={
                      <span className="manuscript-tile is-brand">
                        <Icon name="file" size={20} />
                      </span>
                    }
                    title={t("처음 보내는 원고")}
                    meta={t("PDF 한 개를 골라 보내요")}
                    trail={<Icon name="chevron-right" size={18} />}
                    onClick={() => go("file")}
                  />
                </li>
                <li>
                  <ListRow
                    lead={
                      <span className="manuscript-tile">
                        <Icon name="check-circle" size={20} />
                      </span>
                    }
                    title={t("수정 결과")}
                    meta={
                      newResultCount > 0
                        ? t("지난 의견을 반영한 결과 {count}개가 있어요", {
                            count: newResultCount,
                          })
                        : t("모두 요청에 담겼어요. 다시 보낼 수도 있어요")
                    }
                    trail={<Icon name="chevron-right" size={18} />}
                    onClick={onRevision}
                  />
                </li>
              </ul>
            )}

            {step === "file" && (
              <PdfPicker
                name="manuscript"
                label={t("검토받을 PDF")}
                researchId={researchId}
                value={fileId}
                onChange={choose}
                keepId={initialVersionId}
                onBusyChange={setUploading}
                onPendingChange={setPending}
                onError={setProblem}
              />
            )}

            {step === "confirm" && file && (
              <>
                <p className="manuscript-note">
                  {t("이 이메일로 로그인한 교수님만 PDF 전체를 볼 수 있어요.")}
                </p>
                <dl className="manuscript-summary">
                  <div>
                    <dt>{t("받는 교수님")}</dt>
                    <dd>
                      {editingEmail ? (
                        <Input
                          type="email"
                          fieldSize="medium"
                          autoComplete="off"
                          inputMode="email"
                          maxLength={254}
                          value={email}
                          placeholder={t("교수님 이메일")}
                          aria-label={t("받는 교수님 이메일")}
                          aria-invalid={emailError ? true : undefined}
                          aria-describedby={
                            emailError ? emailErrorId : undefined
                          }
                          disabled={busy}
                          autoFocus={!!initialEmail}
                          onChange={(event) => {
                            setEmail(event.target.value);
                            setEmailError("");
                            requestKey.current = uid();
                          }}
                          onKeyDown={(event) => {
                            if (
                              event.key === "Enter" &&
                              !event.nativeEvent.isComposing
                            )
                              void submit();
                          }}
                        />
                      ) : (
                        <span className="manuscript-value">{recipient}</span>
                      )}
                      {emailError && (
                        <span
                          id={emailErrorId}
                          className="manuscript-error"
                          role="alert"
                        >
                          {emailError}
                        </span>
                      )}
                    </dd>
                    {!editingEmail && (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busy}
                        onClick={() => setEditingEmail(true)}
                      >
                        {t("바꾸기")}
                      </Button>
                    )}
                  </div>
                  <div>
                    <dt>{t("파일")}</dt>
                    <dd>
                      <span className="manuscript-value">{file.fileName}</span>
                      {file.textExtraction?.pageCount ? (
                        <small>
                          {t("{count}쪽", {
                            count: file.textExtraction.pageCount,
                          })}
                        </small>
                      ) : null}
                    </dd>
                    <Button
                      variant="link"
                      size="sm"
                      aria-expanded={preview}
                      onClick={() => setPreview(!preview)}
                    >
                      {preview ? t("미리보기 닫기") : t("열어 보기")}
                    </Button>
                  </div>
                  <div>
                    <dt>{t("보이는 것")}</dt>
                    <dd>
                      <span className="manuscript-value">
                        {t("제목과 이 PDF")}
                      </span>
                      <small>
                        {t("개인 메모, 할 일, AI 대화는 보이지 않아요.")}
                      </small>
                    </dd>
                  </div>
                </dl>
                {preview && (
                  <section
                    className="review-file-preview"
                    aria-label={t("PDF 미리보기")}
                  >
                    <SectionBoundary resetKeys={[file.id]}>
                      <PdfViewer version={file} />
                    </SectionBoundary>
                  </section>
                )}
              </>
            )}

            {step === "done" && request && (
              <>
                {sharing && connected && !copied && (
                  <CopyAddress
                    label={t("검토 링크")}
                    url={reviewLink(request.id)}
                  />
                )}
                <dl className="manuscript-summary">
                  <div>
                    <dt>{t("검토")}</dt>
                    <dd>
                      <span className="manuscript-value">{request.title}</span>
                      <small>{request.professorEmail}</small>
                    </dd>
                    {connected && (
                      <span
                        className="manuscript-state"
                        data-state={sharing ? "shared" : "stopped"}
                      >
                        {sharing ? t("공유 중") : t("공유 중지")}
                      </span>
                    )}
                  </div>
                </dl>
                {sharing && connected && (
                  <div className="manuscript-tools">
                    <Button
                      variant="soft"
                      size="sm"
                      disabled={busy}
                      onClick={() => void copyAgain()}
                    >
                      <Icon name="link" size={16} />
                      {t("링크 다시 복사")}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void stopSharing()}
                    >
                      {t("공유 중지")}
                    </Button>
                  </div>
                )}
              </>
            )}

            {problem && (
              <p className="review-form-error" role="alert">
                {problem}
              </p>
            )}
          </DialogBody>

          {step !== "choose" && (
            <DialogFooter>
              <Button
                disabled={
                  busy ||
                  (step === "file" && (!file || pending)) ||
                  (step === "confirm" && !recipient)
                }
                loading={submitting && step === "confirm"}
                onClick={() => {
                  if (step === "file") go("confirm");
                  else if (step === "confirm") void submit();
                  else onClose();
                }}
              >
                {step === "file"
                  ? t("다음")
                  : step === "done"
                    ? t("확인")
                    : connected
                      ? t("링크 만들고 복사")
                      : t("검토 요청 만들기")}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
      {confirmDialog}
    </>
  );
}

/** 링크를 만든 뒤의 머리: 복사 성공·실패·공유 중지·미리보기(서버 없음)를 나눠 말합니다. */
function DoneHeading({
  connected,
  sharing,
  copied,
}: {
  connected: boolean;
  sharing: boolean;
  copied: boolean;
}) {
  const [icon, title, description] = !connected
    ? [
        "file",
        t("검토 요청을 만들었어요"),
        t("미리보기에서는 이 브라우저에서만 열 수 있어요."),
      ]
    : !sharing
      ? [
          "file",
          t("공유를 중지했어요"),
          t("교수님은 이제 이 검토를 열 수 없어요."),
        ]
      : copied
        ? ["check", t("링크를 복사했어요"), t("교수님께 직접 전달해 주세요.")]
        : ["link", t("링크는 만들었어요"), t("아래 주소를 복사해 주세요.")];
  return (
    <>
      <span
        className={
          copied && sharing
            ? "manuscript-tile is-large is-brand"
            : "manuscript-tile is-large"
        }
      >
        <Icon name={icon} size={28} />
      </span>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{description}</DialogDescription>
    </>
  );
}
