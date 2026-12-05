import { useState } from "react";
import { toast } from "sonner";
import AIPrompt from "@/components/kokonut/ai-prompt";
import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";
import { MaterialUploadField } from "@/pages/student/MaterialUploadField";
import { WordDiff } from "@/pages/writing/WordDiff";
import {
  DocPage,
  DocSection,
  NarrowState,
  RelatedDocs,
  SpecTable,
  UsedIn,
} from "../doc";

export function MeetingRecordPage() {
  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("미팅 기록")}
      description={t(
        "준비부터 기록 정리까지 같은 미팅에서 이어가요. 녹음 파형과 경과 시간을 함께 표시해요.",
      )}
    >
      <DocSection title={t("쓰는 화면")}>
        <UsedIn
          items={[
            {
              where: t("미팅 상세 · 녹음 패널의 실시간 파형"),
              file: "components/RecordingPanel.tsx",
            },
            {
              where: t("작업 공간 · 미팅 화면을 벗어났을 때의 하단 녹음 막대"),
              file: "components/recording/MiniRecorder.tsx",
            },
          ]}
        />
      </DocSection>
      <RelatedDocs
        items={[
          {
            route: "patterns/stepper",
            title: "Stepper",
            description: t("미팅 진행 단계 표시"),
          },
          {
            route: "screens/meeting",
            title: t("미팅 화면 시안"),
            description: t("미팅 중 메모와 녹음 막대 배치"),
          },
        ]}
      />
    </DocPage>
  );
}

export function ReviewRequestPatternPage() {
  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("검토 요청")}
      description={t(
        "교수님에게 보여 줄 설명과 파일을 확인한 뒤 검토를 요청해요. 교수님은 항목별로 결과를 남겨요.",
      )}
    >
      <DocSection title={t("쓰는 화면")}>
        <UsedIn
          items={[
            {
              where: t("검토 요청 작성 · 설명과 첨부 파일 확인"),
              file: "components/reviews/ReviewComposeDialog.tsx",
            },
            {
              where: t("검토 요청 상세 · 항목별 교수 결과와 의견"),
              file: "pages/reviews/ReviewDetailPage.tsx",
            },
          ]}
        />
      </DocSection>
      <RelatedDocs
        items={[
          {
            route: "patterns/review-comments",
            title: t("검토 의견"),
            description: t("원문에 연결하는 댓글"),
          },
          {
            route: "patterns/professor-suggestion",
            title: t("교수 수정 제안 카드"),
            description: t("문장 단위 수정 제안의 설계 예시"),
          },
        ]}
      />
    </DocPage>
  );
}

export function FileUploadPatternPage() {
  const [file, setFile] = useState<File | null>(
    () =>
      new File(
        [],
        `${t("선행연구 비교 기준과 인터뷰 자료 분석 방법을 정리한 최종 원고")}.pdf`,
        { type: "application/pdf" },
      ),
  );

  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("파일 올리기 흐름")}
      description={t(
        "파일을 고르는 자리, 이름을 확인하는 파일 행, 올리기 진행 상태를 순서대로 보여 줘요.",
      )}
    >
      <NarrowState
        label={t("검토 요청에 첨부할 최신 원고 파일 선택")}
        description={t(
          "예시 파일을 바꾸거나 선택을 해제해 보세요. 파일은 이 미리보기에서만 선택돼요.",
        )}
      >
        <MaterialUploadField
          file={file}
          busy={false}
          progress={null}
          pending={false}
          onSelect={(next) => setFile(next ?? null)}
          onClear={() => setFile(null)}
          onAbort={() => {}}
        />
      </NarrowState>
      <DocSection
        title={t("쓰는 화면")}
        description={t(
          "업로드 대기열은 여러 PDF를 올릴 때 파일별 진행 상태와 재시도 버튼을 보여 줘요.",
        )}
      >
        <UsedIn
          items={[
            {
              where: t("글·자료 · PDF 선택과 끌어 놓기"),
              file: "pages/docs/DocsPage.tsx",
            },
            {
              where: t("작업 공간 하단 · 업로드 대기열"),
              file: "components/materials/UploadQueueTray.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function PdfViewPage() {
  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("PDF 보기")}
      description={t(
        "PDF 도구에서 쪽을 이동하고 보기 방식과 확대 배율을 바꿔요.",
      )}
    >
      <NarrowState
        label={t("첨부한 연구 보고서에서 검토 의견이 달린 쪽으로 이동")}
        description={t(
          "좁은 폭에서도 쪽 번호와 쪽 이동 버튼을 함께 읽을 수 있는지 확인해요.",
        )}
      />
      <DocSection title={t("쓰는 화면")}>
        <UsedIn
          items={[
            {
              where: t("글·자료 · 등록한 PDF 열기"),
              file: "pages/student/MaterialsPage.tsx",
            },
            {
              where: t("검토 요청 · 작성 중 미리보기와 보낸 파일 보기"),
              file: "components/PdfViewer.tsx",
            },
          ]}
        />
      </DocSection>
      <RelatedDocs
        items={[
          {
            route: "components/button-group",
            title: "Button Group",
            description: t("PDF 확대 버튼 묶음 예시"),
          },
        ]}
      />
    </DocPage>
  );
}

export function ReviewCommentsPage() {
  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("검토 의견")}
      description={t(
        "검토 요청에서 PDF 원문에 위치 핀으로 의견을 연결해요. 의견의 쪽 번호를 누르면 해당 쪽으로 이동해요.",
      )}
    >
      <NarrowState
        label={t("이 문단에서 비교 기준을 정한 이유를 한 문장 더 적어 주세요.")}
        description={t(
          "긴 의견은 여러 줄로 읽을 수 있게 하고, 위치 핀과 쪽 번호는 의견 본문과 구분해요.",
        )}
      />
      <DocSection title={t("쓰는 화면")}>
        <UsedIn
          items={[
            {
              where: t("검토 요청 상세 · 원문 댓글, 답글, 해결 표시"),
              file: "pages/reviews/ReviewDetailPage.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function AssistantInputPage() {
  const hint = t(
    "여기서는 질문을 입력해 볼 수 있어요. 연구 도우미에게 전송되지는 않아요.",
  );
  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("연구 도우미 입력창")}
      description={t("연구 기록을 바탕으로 질문할 때 쓰는 입력창이에요.")}
    >
      <NarrowState
        label={t(
          "지난 미팅과 교수님 의견에서 원고의 비교 기준을 고칠 부분을 찾아 주세요.",
        )}
        description={hint}
      >
        <AIPrompt
          className="max-w-none py-0"
          headerText=""
          models={[]}
          modelControls={<></>}
          attachControl={<></>}
          commands={[]}
          placeholder={t(
            "지난 미팅과 교수님 의견에서 원고의 비교 기준을 고칠 부분을 찾아 주세요.",
          )}
          onAttach={() => {}}
          onSubmit={() => toast.info(hint)}
        />
      </NarrowState>
      <DocSection title={t("쓰는 화면")}>
        <UsedIn
          items={[
            {
              where: t("작업 공간 · 연구 도우미 사이드 창의 질문 입력"),
              file: "pages/ResearchAssistant.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function VersionPatternPage() {
  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("원고 버전")}
      description={t(
        "지금 원고를 버전으로 남기고 이전 버전과 비교해요. 이전 내용을 복원하면 새 버전으로 남아요.",
      )}
    >
      <DocSection title={t("쓰는 화면")}>
        <UsedIn
          items={[
            {
              where: t("글·자료 → 원고 편집 · 버전 남기기와 버전 목록"),
              file: "pages/WritingPage.tsx",
            },
            {
              where: t("원고 편집 · 저장한 버전과 현재 원고 비교"),
              file: "pages/docs/CompareView.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function ProfessorSuggestionPage() {
  const original = t("연구마다 참여자의 경험을 기록한 방식을 비교했다.");
  const suggestion = t(
    "연구마다 참여자의 경험을 기록한 방법과 맥락을 비교했다.",
  );
  return (
    <DocPage
      eyebrow={t("마진 업무 패턴")}
      title={t("교수 수정 제안 카드")}
      description={t(
        "검토 의견에 원고 문장과 수정 제안을 함께 보여 주는 설계 예시예요.",
      )}
    >
      <DocSection title={t("카드 구성")}>
        <SpecTable
          head={[t("칸"), t("예시")]}
          rows={[
            [t("원문"), original],
            [
              t("제안 · 단어 비교"),
              <div className="dsx-word-diff">
                <WordDiff before={original} after={suggestion} />
              </div>,
            ],
            [
              t("이유"),
              t("무엇을 기준으로 비교했는지 독자가 바로 알 수 있어요."),
            ],
            [t("쪽 번호"), t("12쪽")],
          ]}
        />
      </DocSection>
      <DocSection title={t("학생 버튼")}>
        <SpecTable
          head={[t("버튼"), t("동작")]}
          rows={[
            [t("제안 복사"), t("제안 문장을 클립보드에 복사해요.")],
            [t("반영했어요"), t("학생이 반영했다고 표시해요.")],
            [t("반영하지 않기"), t("학생이 반영하지 않기로 했다고 표시해요.")],
            [
              t("원고에서 바꾸기"),
              t(
                "원고에 원문과 정확히 일치하는 문장이 하나일 때만 버튼을 제공해요. 누르면 그 문장을 제안 문장으로 바꿔요.",
              ),
            ],
          ]}
        />
      </DocSection>
      <DocSection title={t("처리 상태")}>
        <SpecTable
          head={[t("화면"), t("표시")]}
          rows={[
            [
              t("학생"),
              <div className="dsx-inline-row">
                <Badge tone="positive">{t("반영함")}</Badge>
                <Badge tone="neutral">{t("반영 안 함")}</Badge>
              </div>,
            ],
            [t("교수"), <Badge tone="positive">{t("반영함(학생 표시)")}</Badge>],
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
