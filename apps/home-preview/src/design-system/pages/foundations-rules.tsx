import { useState, type CSSProperties } from "react";
import { PushBadge, SectionMessage, WithInteraction } from "@montage-ui/core";
import {
  IconBell,
  IconCheck,
  IconChevronDown,
  IconChevronUp,
  IconCircleCheckFill,
  IconSendFill,
  IconSparkleFill,
} from "@montage-ui/icon";
import { toast } from "sonner";
import { EmptyState, Field } from "@/components/common";
import { SlideToConfirm } from "@/components/SlideToConfirm";
import { Badge } from "@/components/ui/badge";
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
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented";
import { SkeletonText } from "@/components/ui/skeleton";
import {
  DocPage,
  DocSection,
  DoDont,
  Preview,
  RelatedDocs,
  SpecTable,
} from "../doc";

/* ───────────────────────── 1. 보이스와 톤 (1절) ───────────────────────── */
export function VoiceTonePage({ go }: { go?: (route: string) => void }) {
  return (
    <DocPage
      eyebrow="파운데이션 · 보이스와 톤"
      title="보이스와 톤"
      description="마진이 연구자와 대화하는 기준이에요. 보이스는 늘 같고, 톤은 상황에 따라 달라져요."
    >
      <DocSection
        id="sec-role"
        title="역할"
        description="마진의 모든 화면 문구는 아래 세 가지 역할을 맡아요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>다음 행동을 바로 알게 돕기</strong>
              <span>연구자가 지금 화면에서 다음에 할 일을 망설이지 않고 알 수 있게 도와요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>학생과 교수가 같은 뜻으로 읽기</strong>
              <span>학생과 교수가 같은 기록을 서로 다른 뜻으로 오해하지 않고 같은 뜻으로 읽게 해요.</span>
            </div>
          </li>
          <li>
            <div>
              <strong>믿고 기록을 맡기는 공간 만들기</strong>
              <span>과장이나 불분명한 표현 없이, 마진을 믿고 기록을 맡길 수 있는 곳으로 만들어요.</span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-principles"
        title="세 가지 원칙"
        description="각 원칙은 글쓰기 페이지의 세부 규칙과 바로 이어져요."
      >
        <SpecTable
          head={["원칙", "뜻", "대응하는 글쓰기 규칙"]}
          rows={[
            ["정확하게", "실제로 일어난 일만 말하고, 서로 다른 상태를 섞지 않아요.", "2.4 상태를 섞지 않기"],
            ["짧고 쉽게", "꼭 필요한 정보만 익숙한 말로 써요.", "2.1 단어 · 2.2 문장"],
            ["차분하게", "재촉·과장·축하를 하지 않아요. 연구자의 시간을 아껴요.", "2.3 말투"],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-voice"
        title="보이스"
        description="보이스는 화면이 바뀌어도 늘 같아요."
      >
        <div className="dsx-voice-card">
          <Badge tone="active">마진 보이스</Badge>
          <strong>연구를 함께 정리해 주는 차분한 조교</strong>
          <p>
            정확하고 짧으며 사용자를 재촉하지 않아요. 과한 응원이나 감탄을 붙이지 않고, 지금
            필요한 정보와 다음 행동을 차분하게 전해요.
          </p>
        </div>
      </DocSection>

      <DocSection
        id="sec-tone"
        title="상황별 톤"
        description="같은 보이스를 유지하면서 상황에 따라 톤을 조절해요."
      >
        <SpecTable
          head={["상황", "톤", "예"]}
          rows={[
            ["소개 화면", "인상은 남기되 과장하지 않음", "흩어진 기록을 모아, 다음 연구가 되도록"],
            ["작업 화면", "정보가 먼저", "지난 피드백과 남은 할 일을 확인하세요."],
            ["빈 화면", "상태 한 문장 + 다음 행동 하나", "아직 미팅이 없어요."],
            ["오류", "무엇이, 왜, 어떻게", "파일을 올리지 못했어요. 파일 형식과 크기를 확인해 주세요."],
            ["완료", "끝난 일만, 과거형", "수정 결과를 저장했어요."],
            ["위험한 동작", "결과를 분명하게. 해요체를 유지하되 꾸밈말 없이 짧게", "삭제하면 되돌릴 수 없어요."],
            ["교수 화면", "정중하고 검토에 필요한 정보 중심", "학생이 고친 내용과 당시 파일을 확인해 주세요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-writing-card">
              <strong>수정 결과를 저장했어요.</strong>
              <span>아직 미팅이 없어요.</span>
              <span>삭제하면 되돌릴 수 없어요.</span>
            </div>
          }
          doText="끝난 일은 과거형으로 짧게 알리고, 빈 화면과 위험한 동작도 꾸밈말 없이 사실만 전해요."
          dontContent={
            <div className="dsx-writing-card">
              <strong>멋져요! 저장을 완벽하게 마쳤어요!</strong>
              <span>놓치지 마세요! 지금 바로 미팅을 함께해 볼까요?</span>
              <span>정말 삭제하시겠어요? 소중한 기록이 사라져요!</span>
            </div>
          }
          dontText="축하·재촉·과한 친근함이나 느낌표를 반복해 연구 흐름을 방해하지 않아요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/writing", title: "글쓰기", description: "단어·문장·말투·상태 구분·요소별 세부 규칙" },
            { route: "foundations/i18n", title: "국제화", description: "일본어에서도 같은 톤과 용어를 지키는 기준" },
            { route: "foundations/feedback", title: "피드백", description: "완료·오류·확인창 부품 선택 기준" },
            { route: "foundations/inclusive-design", title: "포용적 디자인", description: "보이는 글자와 일치하는 접근성 이름" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 2. 글쓰기 (2절) ───────────────────────── */
export function WritingPage({ go }: { go?: (route: string) => void }) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <DocPage
      eyebrow="파운데이션 · 글쓰기"
      title="글쓰기"
      description="문구는 장식이 아니라 기능이에요. 단어, 문장, 말투, 상태 구분, 문장부호와 요소별 기준을 하나로 맞춰요."
    >
      <DocSection
        id="sec-words"
        title="단어 (2.1)"
        description="익숙한 말과 확정 용어만 쓰고, 숫자와 범위 표기를 통일해요."
      >
        <ol className="dsx-rule-list">
          <li>익숙한 말을 써요. 기술 용어·한자어·내부 기획 용어를 쓰지 않아요. (✗ 스냅샷, 보존본 → ✓ 버전)</li>
          <li>기능 이름보다 목적을 써요. (✗ 내보내기 실행 → ✓ PDF로 내려받기)</li>
          <li>줄임말·은어·유행어를 쓰지 않아요. 사용자가 줄여 불러도 화면은 공식 용어로 써요.</li>
          <li>
            정해진 용어만 써요. 녹음 용어는{" "}
            <strong>받아쓰기 · 받아쓴 글 · 원문 · AI 받아쓰기 · AI 다듬기 · 다시 받아쓰기 · 올리기</strong>
            로 고정해요(전사·전사문·보정·업로드를 쓰지 않음).
          </li>
          <li>숫자는 아라비아 숫자로 쓰고 단위를 붙여요. (✓ 1개, 3건, 20MB)</li>
          <li>범위는 붙임표(-)로 써요. (✓ 3-5개, 12월 4-6일) 물결표(~)를 쓰지 않아요.</li>
        </ol>

        <SpecTable
          head={["개념", "쓰는 말", "피하는 말"]}
          rows={[
            ["음성을 글로 옮기는 일", <strong key="w1">받아쓰기</strong>, "전사, 트랜스크립션, STT"],
            ["실시간·AI로 옮겨 적은 텍스트", <strong key="w2">받아쓴 글</strong>, "전사문, 전사본, 녹취록"],
            ["AI 다듬기 전의 원본 기록", <strong key="w3">원문</strong>, "원본 전사, 로우 텍스트"],
            ["AI 정밀 음성 인식 실행", <strong key="w4">AI 받아쓰기</strong>, "AI 정밀 전사, 재전사"],
            ["문장부호·용어·화자 정리", <strong key="w5">AI 다듬기</strong>, "AI 보정, 문장부호 정리"],
            ["저장된 음성으로 다시 인식", <strong key="w6">다시 받아쓰기</strong>, "재전사 실행"],
            ["음성·PDF 파일 추가", <strong key="w7">올리기</strong>, "업로드, 파일 첨부하기"],
            ["해야 할 일 (task)", <strong key="w8">할 일</strong>, "작업, 이어갈 작업"],
            ["AI가 제안한 고칠 방법", <strong key="w9">수정 방법</strong>, "수정 방안, 방안"],
            ["아직 고르지 않은 AI 결과", <strong key="w10">AI 제안</strong>, "후보, 채택 대기 결과"],
            ["AI 제안을 고름", <strong key="w11">선택</strong>, "채택, 채택함"],
            ["비교용으로 남긴 문서 상태", <strong key="w12">버전</strong>, "스냅샷, 보존본"],
            ["학생이 교수에게 확인 부탁", <strong key="w13">검토 요청</strong>, "검토 의뢰, 공유 요청"],
            ["교수 검토 결과", <strong key="w14">수정 내용 확인 · 추가 수정 필요</strong>, "승인, 통과, 반려"],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-sentences"
        title="문장 (2.2)"
        description="짧고 분명한 긍정·능동 문장으로 사용자의 행동을 말해요."
      >
        <ol className="dsx-rule-list">
          <li>문장 하나에 내용 하나만 담아요. 길어지면 나눠요.</li>
          <li>같은 뜻이면 긍정문으로 써요. (✗ 한 달에 한 번 이상 바꿀 수 없어요 → ✓ 한 달에 한 번만 바꿀 수 있어요)</li>
          <li>능동문으로 써요. 이중 피동(보여지다, 되어지다)을 쓰지 않아요. 피동이 더 자연스러울 때만 피동을 써요.</li>
          <li>데이터 변화보다 사용자의 행동을 말해요. (✗ 검토 요청 생성을 완료했어요 → ✓ 검토 요청을 보냈어요)</li>
          <li>한 화면에 핵심 메시지 하나만 둬요. 제목·설명·버튼이 같은 말을 하면 설명을 지워요.</li>
          <li>빼도 뜻이 같은 말을 지워요: 앞으로, 이제, 한번, 손쉽게, 다양한, 효과적으로.</li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-style"
        title="말투 (2.3)"
        description="문장은 해요체로 통일하고, 존칭과 과한 감정 표현을 덜어내요."
      >
        <ol className="dsx-rule-list">
          <li>문장은 해요체로 써요. 존칭은 줄여요. (✗ 등록하실 수 있어요 → ✓ 등록할 수 있어요)</li>
          <li>교수를 가리킬 때 문장은 ‘교수님’, 라벨·상태는 ‘교수’로 써요.</li>
          <li>시키기보다 할 수 있는 일을 알려 줘요. (✓ ~할 수 있어요, ~해 주세요)</li>
          <li>재촉·공포·과한 친근함을 쓰지 않아요. (✗ 놓치지 마세요, 함께해 볼까요?, 멋져요!)</li>
          <li>느낌표는 작업 화면에서 쓰지 않아요. 소개 화면에서도 꼭 필요한 한 곳만 써요.</li>
          <li>법적 고지 원문과 사용자가 쓴 글은 말투 규칙의 예외예요.</li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-states"
        title="상태를 섞지 않기 (2.4)"
        description="쉬운 말로 바꿔도 서로 다른 상태를 같은 말로 부르지 않아요."
      >
        <SpecTable
          head={["이것은", "이것이 아님", "쓰는 말"]}
          rows={[
            ["AI 제안을 선택함", "할 일을 끝냄", "이 방법 선택 → 할 일로 만들기"],
            ["검토 링크를 만듦", "교수님께 보냄", "링크를 만들었어요. 복사해서 교수님께 직접 전달해 주세요."],
            ["교수가 ‘수정 내용 확인’을 남김", "논문 최종 승인", "수정 내용 확인 (승인·통과·합격 금지)"],
            ["문서가 자동 저장됨", "비교용 버전이 생김", "저장됨 / 버전 남기기"],
            ["녹음·받아쓴 글 저장", "공유", "음성을 공유해도 비공개 받아쓴 글은 공개되지 않아요."],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-punctuation"
        title="문장부호와 띄어쓰기 (2.5)"
        description="마침표 위치, 상태 라벨 띄어쓰기, 가운뎃점, 로딩 표기를 하나로 맞춰요."
      >
        <ol className="dsx-rule-list">
          <li>마침표는 설명·오류·안내 문장 끝에 써요.</li>
          <li>마침표를 쓰지 않는 곳: 화면 제목, 20px 이상 큰 글자, 버튼, 메뉴, 탭, 라벨, 배지.</li>
          <li>상태 라벨은 띄어 써요(진행 중, 기록 완료).</li>
          <li>가운뎃점(·)은 짧은 라벨 묶음에만 써요. 문장 안 나열이 셋 이상이면 쉼표를 써요.</li>
          <li>로딩에 말줄임표를 쓰지 않아요. (✓ 저장 중, 불러오는 중)</li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-elements"
        title="요소별 작성 규칙과 부품 미리보기 (2.6)"
        description="화면을 이루는 요소마다 정해진 틀을 지켜요. 아래 표와 실제 부품 미리보기를 함께 확인하세요."
      >
        <SpecTable
          head={["요소", "규칙", "예"]}
          rows={[
            ["화면 제목", "무엇을 하는 곳인지 명사구", "할 일, 검토 요청"],
            ["설명", "한두 문장, 없어도 되면 지움", "—"],
            ["버튼", "누르면 일어나는 일. 확인창 주 버튼은 제목의 동사와 맞춤", "연구를 삭제할까요? → [삭제]"],
            ["탭·메뉴·필터", "2-6자 명사, 서로 겹치지 않게", "—"],
            ["빈 화면", "‘~이 없어요.’ + 행동 버튼 하나", "다음 미팅이 아직 없어요. [미팅 만들기]"],
            ["성공", "과거형, 다음 할 일이 있으면 이어서", "링크를 복사했어요. 교수님께 직접 전달해 주세요."],
            ["오류", "무엇이 + 왜 + 어떻게, 입력이 남아 있는지", "저장하지 못했어요. 입력한 내용은 그대로 있어요. 다시 시도해 주세요."],
            ["확인창", "제목은 질문, 설명은 결과와 되돌릴 수 있는지, 버튼은 [취소] [동사]", "휴지통으로 옮길까요?"],
            ["플레이스홀더", "예시나 형식만, 라벨을 대신하지 않음", "예: 선행연구 비교표 보완"],
            ["접근성 이름", "보이는 글자로 시작, 아이콘 버튼은 동작", "알림 3개 보기"],
          ]}
        />

        <div className="dsx-writing-examples">
          <div className="dsx-writing-example-card">
            <span className="dsx-state-label">빈 화면</span>
            <EmptyState
              icon="calendar"
              title="다음 미팅이 아직 없어요."
              action={<Button size="sm">미팅 만들기</Button>}
            />
          </div>

          <div className="dsx-writing-example-card">
            <span className="dsx-state-label">성공 토스트</span>
            <div className="dsx-toast-sample" role="status">
              <IconCircleCheckFill width={18} height={18} className="dsx-toast-icon" aria-hidden="true" />
              <span>링크를 복사했어요. 교수님께 직접 전달해 주세요.</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => toast.success("링크를 복사했어요. 교수님께 직접 전달해 주세요.")}
            >
              토스트 직접 띄우기
            </Button>
          </div>

          <div className="dsx-writing-example-card">
            <span className="dsx-state-label">입력 오류</span>
            <Field
              label="할 일 이름"
              error="저장하지 못했어요. 입력한 내용은 그대로 있어요. 다시 시도해 주세요."
            >
              <Input
                fieldSize="medium"
                defaultValue="선행연구 비교표 보완"
                placeholder="예: 선행연구 비교표 보완"
              />
            </Field>
          </div>

          <div className="dsx-writing-example-card">
            <span className="dsx-state-label">확인창</span>
            <div className="dsx-dialog-sample">
              <strong>휴지통으로 옮길까요?</strong>
              <p>휴지통으로 옮겨요. 휴지통에서 되돌릴 수 있어요.</p>
              <div className="dsx-dialog-sample-actions">
                <Button size="sm" variant="outline" onClick={() => setConfirmOpen(true)}>
                  취소
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setConfirmOpen(true)}>
                  옮기기
                </Button>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => setConfirmOpen(true)}>
              실제 확인창 열기
            </Button>
          </div>
        </div>

        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>휴지통으로 옮길까요?</DialogTitle>
              <DialogDescription>휴지통으로 옮겨요. 휴지통에서 되돌릴 수 있어요.</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <p className="dsx-section-desc">
                확인창 제목은 질문형으로 쓰고, 주 버튼은 제목의 동사와 맞춰요.
              </p>
            </DialogBody>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>
                취소
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  setConfirmOpen(false);
                  toast.success("휴지통으로 옮겼어요.");
                }}
              >
                옮기기
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-writing-card">
              <strong>버전 · PDF로 내려받기 · 3-5개</strong>
              <span>한 달에 한 번만 바꿀 수 있어요.</span>
              <span>검토 요청을 보냈어요.</span>
            </div>
          }
          doText="익숙한 말, 목적 중심 버튼, 붙임표(-) 범위, 긍정·능동·행동 중심 문장을 써요."
          dontContent={
            <div className="dsx-writing-card">
              <strong>스냅샷 · 보존본 · 내보내기 실행 · 3~5개</strong>
              <span>한 달에 한 번 이상 바꿀 수 없어요.</span>
              <span>검토 요청 생성을 완료했어요.</span>
            </div>
          }
          dontText="내부 기획 용어, 물결표(~) 범위, 이중 부정, 데이터 중심 문장을 쓰지 않아요."
        />

        <DoDont
          doContent={
            <div className="dsx-writing-card">
              <strong>다음 미팅이 아직 없어요.</strong>
              <span>등록할 수 있어요.</span>
              <div className="dsx-inline-row">
                <Button size="sm">미팅 만들기</Button>
              </div>
            </div>
          }
          doText="해요체로 차분하게 상태를 알리고, 존칭과 과한 권유를 덜어내요."
          dontContent={
            <div className="dsx-writing-card">
              <strong>함께해 볼까요? 놓치지 마세요!</strong>
              <span>지금 바로 등록하실 수 있어요. 멋져요!</span>
              <div className="dsx-inline-row">
                <Button size="sm">미팅 만들어요</Button>
              </div>
            </div>
          }
          dontText="재촉·감탄·불필요한 존칭이나 버튼의 ‘~해요’ 말투를 쓰지 않아요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/voice-tone", title: "보이스와 톤", description: "차분한 조교 보이스와 상황별 톤 7가지" },
            { route: "foundations/i18n", title: "국제화", description: "한국어 원문과 일본어 번역·글자 늘어남 대응" },
            { route: "foundations/inclusive-design", title: "포용적 디자인", description: "접근성 이름과 오류 안내 기준" },
            { route: "foundations/typography", title: "타이포그래피", description: "제목·본문·보조 글자 19단계" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 3. 피드백 (4절) ───────────────────────── */
type FeedbackRowKey =
  | "toast"
  | "confirm"
  | "slide"
  | "section"
  | "error"
  | "empty"
  | "loading"
  | "badge";

const FEEDBACK_PICKER_ROWS: {
  key: FeedbackRowKey;
  purpose: string;
  component: string;
  rule: string;
}[] = [
  {
    key: "toast",
    purpose: "끝난 일, 되돌리기",
    component: "토스트 (sonner)",
    rule: "3-5초 뒤 사라짐. 되돌리기 버튼 하나까지. 중요한 오류에는 쓰지 않음",
  },
  {
    key: "confirm",
    purpose: "사용자가 답해야 하는 질문",
    component: "확인창 (ConfirmDialog)",
    rule: "되돌릴 수 없거나 범위가 큰 동작에만. ‘저장했어요’ 같은 알림에 쓰지 않음",
  },
  {
    key: "slide",
    purpose: "되돌릴 수 없는 큰 동작",
    component: "밀어서 확인",
    rule: "연구 완전 삭제처럼 아주 드문 동작에만",
  },
  {
    key: "section",
    purpose: "화면 전체에 걸린 안내",
    component: "안내문 (Montage SectionMessage)",
    rule: "화면 위쪽에 하나. 닫을 수 있으면 닫기 버튼",
  },
  {
    key: "error",
    purpose: "입력 오류",
    component: "칸 아래 오류 문장 + 테두리",
    rule: "바로 보이게, 스크린리더에 aria-live로 알림. 해결 방법 포함",
  },
  {
    key: "empty",
    purpose: "빈 상태",
    component: "빈 화면 (상태 문장 + 버튼 하나)",
    rule: "글쓰기 2.6 표 기준(‘~이 없어요.’ + 행동 버튼 하나)",
  },
  {
    key: "loading",
    purpose: "기다림",
    component: "같은 자리 스피너·‘저장 중’, 1초 넘으면 뼈대(Skeleton)",
    rule: "진행률·남은 시간을 지어내지 않음",
  },
  {
    key: "badge",
    purpose: "새 소식 개수",
    component: "알림 배지 (Montage PushBadge)",
    rule: "숫자는 99+ 까지",
  },
];

const OVERLAY_TIERS = [
  {
    variant: "light" as const,
    name: "light (약하게)",
    hoverPct: "3.75%",
    pressPct: "7.5%",
    usage: "연한 보조 면, 밀도가 높은 목록",
  },
  {
    variant: "normal" as const,
    name: "normal (기본)",
    hoverPct: "5%",
    pressPct: "12%",
    usage: "누를 수 있는 대부분의 버튼·행·카드",
  },
  {
    variant: "strong" as const,
    name: "strong (강하게)",
    hoverPct: "9%",
    pressPct: "18%",
    usage: "진한 브랜드 면이나 대비가 강한 요소",
  },
] as const;

const SHRINK_PRESETS = [
  { label: "아이콘 버튼 (32×32)", w: 32, h: 32 },
  { label: "기본 버튼 (120×40)", w: 120, h: 40 },
  { label: "넓은 카드 (320×80)", w: 320, h: 80 },
] as const;

export function FeedbackFoundationPage({ go }: { go?: (route: string) => void }) {
  // (a) 겹침 층 강도 비교
  const [overlayMode, setOverlayMode] = useState<"live" | "hover" | "pressed">("live");
  const [activePointer, setActivePointer] = useState<string>("없음");

  // (b) 2px 축소 공식 계산기
  const [calcWidth, setCalcWidth] = useState(120);
  const [calcHeight, setCalcHeight] = useState(40);
  const [pressLocked, setPressLocked] = useState(false);

  const basis = Math.max(calcHeight, calcWidth / 4, 24);
  const scale = (basis - 2) / basis;

  // (c) 피드백 부품 고르기
  const [picked, setPicked] = useState<FeedbackRowKey>("toast");
  const [dialogPreviewOpen, setDialogPreviewOpen] = useState(false);
  const [savingDemo, setSavingDemo] = useState(false);

  return (
    <DocPage
      eyebrow="파운데이션 · 피드백"
      title="피드백"
      description="누를 수 있는 것은 누르는 동안 반응해요. 색, 크기, 유리 세 가지 반응의 시작 시점과 속도를 맞춰 하나의 반응으로 보이게 해요."
    >
      <DocSection
        id="sec-overview"
        title="세 가지 누름 반응"
        description="요소의 성격에 따라 겹침 층, 2px 축소, 유리 부풂을 조합해 써요."
      >
        <SpecTable
          head={["요소", "방법", "언제", "값"]}
          rows={[
            [
              "색",
              "겹침 층 (Montage WithInteraction)",
              "기본. 누를 수 있는 모든 것",
              "마우스 올림 5%, 누름 12%, 150ms. 약하게 light(3.75/7.5%), 강하게 strong(9/18%)",
            ],
            [
              "크기",
              "정해진 거리만큼 축소",
              "면이 하나로 잡히는 요소에 색과 함께",
              "세로 2px, 150ms. 동작 줄이기 설정에서 끔",
            ],
            [
              "유리",
              "조작 부품의 움직이는 부분이 유리로 부풂",
              "스위치 손잡이, 세그먼트·탭 렌즈, 슬라이더 손잡이, 체크박스 누름",
              "유리 재질 기준(glass.md), 부풂 1.2배 이하",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-color-interaction"
        title="색 규칙과 겹침 층 비교 (4.1)"
        description="마우스를 올리거나 눌러 light · normal · strong 세 강도의 겹침 층 차이를 직접 비교해 보세요."
      >
        <ol className="dsx-rule-list">
          <li>겹침 층은 면에만 써요. 글자·아이콘 색은 누름에 반응하지 않아요.</li>
          <li>평소 배경이 없는 요소(텍스트 버튼, 아이콘 버튼)는 누르는 동안에만 겹침 층이 면을 만들어요.</li>
          <li>색이 이미 상태를 나타내는 요소(스위치, 선택한 탭)는 누를 때 색을 바꾸지 않고 축소나 유리 부풂만 써요.</li>
        </ol>

        <Preview
          backdrop="canvas"
          caption="직접 마우스를 올리거나 누르거나, 위 보기 전환으로 마우스 올림·누름 상태를 고정해 비교할 수 있어요."
        >
          <div className="dsx-fb-overlay-wrap">
            <div className="dsx-fb-overlay-bar">
              <SegmentedControl
                size="small"
                label="겹침 층 비교 상태"
                value={overlayMode}
                onValueChange={(v) => setOverlayMode(v as "live" | "hover" | "pressed")}
                options={[
                  { value: "live", label: "직접 조작" },
                  { value: "hover", label: "마우스 올림 비교" },
                  { value: "pressed", label: "누름 비교" },
                ]}
              />
              <span className="dsx-fb-live-status" role="status" aria-live="polite">
                최근 조작: <strong>{activePointer}</strong>
              </span>
            </div>

            <div className="dsx-fb-overlay-grid">
              {OVERLAY_TIERS.map((tier) => (
                <WithInteraction key={tier.variant} variant={tier.variant}>
                  <button
                    type="button"
                    className="dsx-fb-overlay-card"
                    data-tier={tier.variant}
                    data-sim={overlayMode === "live" ? undefined : overlayMode}
                    onMouseEnter={() => setActivePointer(`${tier.name} 마우스 올림`)}
                    onMouseLeave={() => setActivePointer("없음")}
                    onPointerDown={() => setActivePointer(`${tier.name} 누르는 중`)}
                    onPointerUp={() => setActivePointer(`${tier.name} 눌림 완료`)}
                  >
                    <strong>{tier.name}</strong>
                    <span className="dsx-fb-overlay-nums">
                      올림 {tier.hoverPct} · 누름 {tier.pressPct}
                    </span>
                    <span className="dsx-fb-overlay-usage">{tier.usage}</span>
                  </button>
                </WithInteraction>
              ))}
            </div>
          </div>
        </Preview>
      </DocSection>

      <DocSection
        id="sec-size-calc"
        title="크기 규칙과 2px 축소 계산기 (4.2)"
        description="축소는 고정 배율이 아니라 거리(2px)로 정해요. 요소의 폭과 높이를 바꿔 basis와 배율이 어떻게 변하는지 확인하고 실제 버튼을 눌러 보세요."
      >
        <ol className="dsx-rule-list">
          <li>
            축소는 배율이 아니라 거리로 정해요. 기준 <code>basis = max(높이, 폭 ÷ 4, 24)</code>,
            배율 <code>= (basis − 2) ÷ basis</code>. 큰 버튼과 작은 버튼이 같은 만큼 눌려 보여요.
          </li>
          <li>가운데를 기준으로 줄고, 주변 요소의 자리를 바꾸지 않아요.</li>
          <li>적용하지 않는 곳: 문장 안 링크, 대등한 동작이 나란히 있는 카드(실제로 누른 버튼만 반응), 불러오는 중, 비활성.</li>
          <li>이미 축소하는 요소 안의 요소는 자기 축소를 꺼요(목록 행 안의 체크박스).</li>
          <li>전체가 함께 줄어도 정렬이 맞으면 요소 전체를, 어긋나면 안쪽 내용만 줄여요.</li>
        </ol>

        <Preview
          backdrop="canvas"
          caption="요소 크기를 바꾼 뒤 오른쪽 버튼을 누르거나 ‘누름 상태 고정’을 켜면 계산된 배율로 줄어드는 모습을 바로 볼 수 있어요."
        >
          <div className="dsx-fb-calc">
            <div className="dsx-fb-calc-controls">
              <div className="dsx-inline-row is-tight">
                {SHRINK_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="dsx-fb-preset-btn"
                    aria-pressed={calcWidth === preset.w && calcHeight === preset.h}
                    onClick={() => {
                      setCalcWidth(preset.w);
                      setCalcHeight(preset.h);
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <label className="dsx-fb-slider-field">
                <span>
                  요소 폭 <strong>{calcWidth}px</strong>
                </span>
                <input
                  type="range"
                  min={32}
                  max={360}
                  step={4}
                  value={calcWidth}
                  onChange={(e) => setCalcWidth(Number(e.target.value))}
                />
              </label>

              <label className="dsx-fb-slider-field">
                <span>
                  요소 높이 <strong>{calcHeight}px</strong>
                </span>
                <input
                  type="range"
                  min={24}
                  max={120}
                  step={4}
                  value={calcHeight}
                  onChange={(e) => setCalcHeight(Number(e.target.value))}
                />
              </label>

              <div className="dsx-fb-formula-readout" aria-live="polite">
                <div>
                  <span>basis = max({calcHeight}, {calcWidth} ÷ 4, 24)</span>
                  <strong data-testid="calc-basis">{basis.toFixed(1).replace(/\.0$/, "")}px</strong>
                </div>
                <div>
                  <span>배율 = ({basis.toFixed(1).replace(/\.0$/, "")} − 2) ÷ {basis.toFixed(1).replace(/\.0$/, "")}</span>
                  <strong data-testid="calc-scale">{scale.toFixed(4)}</strong>
                </div>
              </div>
            </div>

            <div className="dsx-fb-calc-stage">
              <div className="dsx-fb-calc-ghost">
                <button
                  type="button"
                  className="dsx-fb-calc-target"
                  data-locked={pressLocked || undefined}
                  style={
                    {
                      "--dsx-calc-w": `${calcWidth}px`,
                      "--dsx-calc-h": `${calcHeight}px`,
                      "--dsx-calc-scale": scale.toFixed(4),
                    } as CSSProperties
                  }
                >
                  {calcWidth <= 48 ? (
                    <IconSendFill width={16} height={16} aria-hidden="true" />
                  ) : (
                    <span>눌러 보기</span>
                  )}
                </button>
              </div>
              <Button
                size="sm"
                variant="outline"
                aria-pressed={pressLocked}
                onClick={() => setPressLocked((v) => !v)}
              >
                {pressLocked ? "누름 고정 해제" : "누름 상태 고정"}
              </Button>
            </div>
          </div>
        </Preview>
      </DocSection>

      <DocSection
        id="sec-picker"
        title="피드백 부품 고르기 (4.3)"
        description="아래 표에서 행을 누르면 해당 부품의 실제 미리보기가 바로 열려요."
      >
        <div className="dsx-table-wrap">
          <table className="dsx-table dsx-fb-picker-table">
            <thead>
              <tr>
                <th scope="col">알릴 것</th>
                <th scope="col">부품</th>
                <th scope="col">규칙</th>
              </tr>
            </thead>
            <tbody>
              {FEEDBACK_PICKER_ROWS.map((row) => {
                const selected = picked === row.key;
                return (
                  <tr
                    key={row.key}
                    data-selected={selected || undefined}
                    onClick={() => setPicked(row.key)}
                  >
                    <td>
                      <button
                        type="button"
                        className="dsx-fb-row-trigger"
                        aria-pressed={selected}
                        onClick={() => setPicked(row.key)}
                      >
                        {row.purpose}
                      </button>
                    </td>
                    <td>{row.component}</td>
                    <td>{row.rule}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="dsx-fb-preview-panel" role="region" aria-label="선택한 피드백 부품 미리보기">
          <div className="dsx-fb-preview-head">
            <Badge tone="active">
              {FEEDBACK_PICKER_ROWS.find((r) => r.key === picked)?.component}
            </Badge>
            <span>{FEEDBACK_PICKER_ROWS.find((r) => r.key === picked)?.rule}</span>
          </div>

          <div className="dsx-fb-preview-body">
            {picked === "toast" ? (
              <div className="dsx-stack-md">
                <div className="dsx-toast-sample" role="status">
                  <IconCircleCheckFill width={18} height={18} className="dsx-toast-icon" aria-hidden="true" />
                  <span>수정 결과를 저장했어요.</span>
                  <Button size="xs" variant="outline" onClick={() => toast("저장을 되돌렸어요.")}>
                    되돌리기
                  </Button>
                </div>
                <div>
                  <Button
                    size="sm"
                    onClick={() =>
                      toast.success("수정 결과를 저장했어요.", {
                        action: { label: "되돌리기", onClick: () => toast("저장을 되돌렸어요.") },
                      })
                    }
                  >
                    토스트 직접 띄우기
                  </Button>
                </div>
              </div>
            ) : null}

            {picked === "confirm" ? (
              <div className="dsx-stack-md">
                <div className="dsx-dialog-sample">
                  <strong>연구를 삭제할까요?</strong>
                  <p>휴지통으로 옮겨요. 휴지통에서 되돌릴 수 있어요.</p>
                  <div className="dsx-dialog-sample-actions">
                    <Button size="sm" variant="outline" onClick={() => setDialogPreviewOpen(true)}>
                      취소
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => setDialogPreviewOpen(true)}>
                      삭제
                    </Button>
                  </div>
                </div>
                <div>
                  <Button size="sm" variant="outline" onClick={() => setDialogPreviewOpen(true)}>
                    확인창 열기
                  </Button>
                </div>
              </div>
            ) : null}

            {picked === "slide" ? (
              <div className="dsx-box-360">
                <SlideToConfirm
                  tone="danger"
                  label="밀어서 연구 완전 삭제"
                  confirmLabel="삭제하는 중"
                  onConfirm={() => {
                    toast.success("완전 삭제 동작을 확인했어요.");
                  }}
                />
              </div>
            ) : null}

            {picked === "section" ? (
              <div className="dsx-full-w">
                <SectionMessage
                  variant="info"
                  description="검토 링크를 만들면 교수님께 직접 전달해 주세요."
                  closeButton
                >
                  링크가 생성됐어요
                </SectionMessage>
              </div>
            ) : null}

            {picked === "error" ? (
              <div className="dsx-box-360" aria-live="polite">
                <Field
                  label="미팅 제목"
                  error="저장하지 못했어요. 입력한 내용은 그대로 있어요. 다시 시도해 주세요."
                >
                  <Input fieldSize="medium" defaultValue="제7차 논문 지도" />
                </Field>
              </div>
            ) : null}

            {picked === "empty" ? (
              <EmptyState
                icon="calendar"
                title="다음 미팅이 아직 없어요."
                action={<Button size="sm">미팅 만들기</Button>}
              />
            ) : null}

            {picked === "loading" ? (
              <div className="dsx-stack-md dsx-full-w">
                <div className="dsx-inline-row">
                  <Button
                    size="sm"
                    disabled={savingDemo}
                    className="dsx-fb-fixed-btn"
                    onClick={() => {
                      setSavingDemo(true);
                      window.setTimeout(() => setSavingDemo(false), 1200);
                    }}
                  >
                    {savingDemo ? "저장 중" : "저장"}
                  </Button>
                  <span className="dsx-type-usage">같은 자리에서 폭이 바뀌지 않게 글자만 바꿔요.</span>
                </div>
                <SkeletonText lines={2} />
              </div>
            ) : null}

            {picked === "badge" ? (
              <div className="dsx-inline-row is-xl">
                <PushBadge variant="max-count" text={3} maxCount={99}>
                  <button type="button" className="dsx-icon-btn" aria-label="알림 3개 보기">
                    <IconBell width={20} height={20} aria-hidden="true" />
                  </button>
                </PushBadge>
                <PushBadge variant="max-count" text={124} maxCount={99}>
                  <button type="button" className="dsx-icon-btn" aria-label="알림 99개 이상 보기">
                    <IconBell width={20} height={20} aria-hidden="true" />
                  </button>
                </PushBadge>
              </div>
            ) : null}
          </div>
        </div>

        <Dialog open={dialogPreviewOpen} onOpenChange={setDialogPreviewOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>연구를 삭제할까요?</DialogTitle>
              <DialogDescription>휴지통으로 옮겨요. 휴지통에서 되돌릴 수 있어요.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogPreviewOpen(false)}>
                취소
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  setDialogPreviewOpen(false);
                  toast.success("휴지통으로 옮겼어요.");
                }}
              >
                삭제
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-toast-sample">
              <IconCircleCheckFill width={18} height={18} className="dsx-toast-icon" aria-hidden="true" />
              <span>수정 결과를 저장했어요.</span>
            </div>
          }
          doText="끝난 일은 3-5초 뒤 사라지는 토스트로 알리고, 되돌릴 수 없는 삭제만 확인창으로 물어요."
          dontContent={
            <div className="dsx-dialog-sample">
              <strong>저장했어요</strong>
              <p>수정한 내용이 정상적으로 저장됐어요.</p>
              <div className="dsx-dialog-sample-actions">
                <Button size="sm">확인</Button>
              </div>
            </div>
          }
          dontText="‘저장했어요’ 같은 단순 완료 알림에 확인창을 띄우거나, 중요한 오류를 토스트로만 흘려보내지 않아요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/state", title: "상태", description: "상호작용 상태와 옵션 상태 8가지 비교" },
            { route: "foundations/motion", title: "움직임", description: "전환 시간과 스프링 곡선 토큰" },
            { route: "foundations/material", title: "유리 재질", description: "조작 부품의 유리 부풂(1.2배 이하) 기준" },
            { route: "foundations/writing", title: "글쓰기", description: "토스트·오류·확인창 문구 규칙" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 4. 포용적 디자인 (5절) ───────────────────────── */
export function InclusiveDesignPage({ go }: { go?: (route: string) => void }) {
  const [items, setItems] = useState([
    "선행연구 비교 기준 확정",
    "표 2-1 출처 확인",
    "인터뷰 모집 문구 초안",
  ]);

  function moveItem(index: number, delta: -1 | 1) {
    const next = index + delta;
    if (next < 0 || next >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(next, 0, item);
      return copy;
    });
  }

  return (
    <DocPage
      eyebrow="파운데이션 · 포용적 디자인"
      title="포용적 디자인"
      description="키보드, 스크린리더, 저시력, 동작·투명도 민감도, 글자 확대 환경까지 모든 연구자가 막힘없이 쓸 수 있게 지키는 기준이에요."
    >
      <DocSection
        id="sec-standards"
        title="11가지 핵심 기준"
        description="마진의 모든 화면과 패딩 부품이 지켜야 하는 기준이에요."
      >
        <SpecTable
          head={["번호", "영역", "기준"]}
          rows={[
            ["01", "색 외 신호", "색만으로 정보를 전하지 않아요."],
            [
              "02",
              "명도 대비",
              "본문·제목·입력 글자 4.5:1 이상(WCAG 2.2 AA), 큰 글자·아이콘·테두리 3:1 이상이에요. 플레이스홀더와 비활성 글자는 예외지만 읽을 수는 있게 해요.",
            ],
            [
              "03",
              "누름 영역",
              "아이콘 버튼 32×32px 이상, 터치 화면 40×40px 이상을 지켜요. 어떤 경우에도 24×24px 아래로 두지 않아요.",
            ],
            [
              "04",
              "대체 조작",
              "끌기·핀치 같은 동작에는 누르기만으로 하는 방법을 함께 줘요(정렬 화살표, 키보드).",
            ],
            [
              "05",
              "키보드·초점",
              "모든 동작은 키보드와 스크린리더로 할 수 있어요. 초점은 눈에 보이고, 대화상자를 닫으면 연 자리로 돌아가요.",
            ],
            [
              "06",
              "대체 텍스트",
              "아이콘·그림에는 대체 텍스트를 넣고, 장식은 스크린리더에서 숨겨요(aria-hidden).",
            ],
            ["07", "오류 안내", "오류는 바로, 칸 가까이, 해결 방법과 함께 보여 줘요."],
            ["08", "글자 확대", "사용자가 글자 크기를 키워도 깨지지 않게 해요(rem, 줄바꿈 허용)."],
            [
              "09",
              "움직임 줄이기",
              "prefers-reduced-motion이면 부풂·튐·축소를 끄고 바로 바뀌어요. 2초 넘는 움직임은 쓰지 않고, 1초에 3번 넘게 깜빡이지 않아요.",
            ],
            [
              "10",
              "투명도 줄이기",
              "prefers-reduced-transparency이면 유리를 불투명 면으로 바꿔요.",
            ],
            [
              "11",
              "자동 재생 영상",
              "자동 재생 영상은 소리 없이 시작하고 일시정지 버튼을 둬요(패딩 소개 영상).",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-examples"
        title="실제 적용 예시"
        description="키보드 Tab으로 이동하며 포커스 테두리, 40px 누름 영역, 색+아이콘 상태 표시, 끌기 대신 누르기로 순서를 바꾸는 방법을 확인해 보세요."
      >
        <Preview
          backdrop="canvas"
          code={`{/* 아이콘 버튼: 40×40px 누름 영역 + 동작 이름 */}
<button type="button" className="dsx-a11y-hit" aria-label="교수님께 보내기">
  <IconSendFill width={20} height={20} aria-hidden="true" />
</button>

{/* 라벨과 연결된 입력칸 */}
<label htmlFor="meeting-title">미팅 이름</label>
<Input id="meeting-title" placeholder="예: 제8차 논문 지도" />`}
        >
          <div className="dsx-a11y-demo">
            <button type="button" className="dsx-a11y-hit" aria-label="교수님께 보내기">
              <IconSendFill width={20} height={20} aria-hidden="true" />
            </button>
            <div className="dsx-a11y-field">
              <label htmlFor="dsx-a11y-sample">미팅 이름</label>
              <Input id="dsx-a11y-sample" fieldSize="medium" placeholder="예: 제8차 논문 지도" />
            </div>
            <Badge tone="positive">
              <IconCircleCheckFill width={14} height={14} aria-hidden="true" />
              완료됨
            </Badge>
          </div>
        </Preview>

        <Preview
          backdrop="canvas"
          caption="끌기(드래그)가 있는 목록에도 위·아래 화살표 버튼을 함께 둬서 누르기나 키보드만으로 순서를 바꿀 수 있게 해요."
        >
          <ul className="dsx-reorder-list">
            {items.map((label, idx) => (
              <li key={label} className="dsx-reorder-item">
                <span>
                  {idx + 1}. {label}
                </span>
                <span className="dsx-inline-row is-tight">
                  <button
                    type="button"
                    className="dsx-icon-btn"
                    aria-label={`${label} 위로 옮기기`}
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                  >
                    <IconChevronUp width={16} height={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="dsx-icon-btn"
                    aria-label={`${label} 아래로 옮기기`}
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                  >
                    <IconChevronDown width={16} height={16} aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </Preview>
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-inline-row">
              <button type="button" className="dsx-a11y-hit" aria-label="항목 완료 표시">
                <IconCheck width={20} height={20} aria-hidden="true" />
              </button>
              <Badge tone="negative">2일 지남</Badge>
            </div>
          }
          doText="40×40px 누름 영역과 동작을 설명하는 접근성 이름을 두고, 상태는 색과 글자를 함께 보여 줘요."
          dontContent={
            <div className="dsx-inline-row">
              <span className="dsx-a11y-tiny-dont" aria-hidden="true">
                <IconCheck width={12} height={12} />
              </span>
              <span className="dsx-a11y-dot-dont" aria-hidden="true" />
            </div>
          }
          dontText="24px 아래의 작은 누름 영역이나 글자 없는 빨간 점만으로 중요한 상태를 알리지 않아요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/state", title: "상태", description: "2px 키보드 초점 테두리와 비활성 안내 규칙" },
            { route: "foundations/feedback", title: "피드백", description: "동작 줄이기 설정과 오류 aria-live 알림" },
            { route: "foundations/material", title: "유리 재질", description: "prefers-reduced-transparency 불투명 전환" },
            { route: "foundations/writing", title: "글쓰기", description: "보이는 글자로 시작하는 접근성 이름" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 5. 국제화 (6절) ───────────────────────── */
const I18N_PAIRS: { category: string; ko: string; ja: string; note: string }[] = [
  {
    category: "슬로건",
    ko: "흩어진 기록을 모아, 다음 연구가 되도록",
    ja: "散らばった記録を集めて、次の研究へ",
    note: "브랜드는 영문 워드마크 Margin 유지",
  },
  {
    category: "완료 문장",
    ko: "수정 결과를 저장했어요.",
    ja: "修正結果を保存しました。",
    note: "해요체 ↔ です・ます体, 과거형 유지",
  },
  {
    category: "오류 문장",
    ko: "저장하지 못했어요. 다시 시도해 주세요.",
    ja: "保存できませんでした。もう一度お試しください。",
    note: "무엇이 안 됐는지 + 다음 행동",
  },
  {
    category: "교수 결과",
    ko: "수정 내용 확인 · 추가 수정 필요",
    ja: "修正内容を確認 · 追加修正が必要",
    note: "‘승인(承認)’으로 섞지 않음",
  },
  {
    category: "날짜·시각",
    ko: "12월 5일 (토) 14:00",
    ja: "12月5日 (土) 14:00",
    note: "lib/time-format.ts · 기본 24시간제",
  },
  {
    category: "상대 시각 · 범위",
    ko: "2분 전 · 3-5개",
    ja: "2分前 · 3-5件",
    note: "로케일 상대 시각 · 범위는 붙임표(-)",
  },
];

const EXPANSION_ROWS: { ko: string; koLen: number; ja: string; jaLen: number; ratio: string }[] = [
  { ko: "할 일", koLen: 2, ja: "タスク", jaLen: 3, ratio: "1.5배" },
  { ko: "검토 요청", koLen: 4, ja: "レビュー依頼", jaLen: 6, ratio: "1.5배" },
  { ko: "연구 도우미", koLen: 5, ja: "研究アシスタント", jaLen: 8, ratio: "1.6배" },
  { ko: "주요 목표", koLen: 4, ja: "マイルストーン", jaLen: 7, ratio: "1.8배" },
  { ko: "피드백", koLen: 3, ja: "フィードバック", jaLen: 7, ratio: "2.3배" },
  { ko: "취소", koLen: 2, ja: "キャンセル", jaLen: 5, ratio: "2.5배" },
  { ko: "보관", koLen: 2, ja: "アーカイブ", jaLen: 5, ratio: "2.5배" },
];

export function I18nPage({ go }: { go?: (route: string) => void }) {
  return (
    <DocPage
      eyebrow="파운데이션 · 국제화"
      title="국제화"
      description="마진은 한국어를 원문으로, 일본어를 함께 지원해요. 단순 번역이 아니라 같은 톤과 용어, 시각 표기, 글자 늘어남까지 고려해 화면을 설계해요."
    >
      <DocSection
        id="sec-rules-list"
        title="한국어·일본어 기준"
        description="두 언어에서 뜻과 화면 밀도가 무너지지 않도록 여섯 가지 규칙을 지켜요."
      >
        <ol className="dsx-rule-list">
          <li>번역은 단어 바꾸기가 아니에요. 일본어도 같은 톤(です・ます体)과 용어를 써요.</li>
          <li>날짜·시각은 <code>lib/time-format.ts</code>로 만들어요. 한국어 ‘12월 5일 (토) 14:00’, 기본 24시간제예요.</li>
          <li>상대 시각은 로케일 표기를 써요(한국어 ‘2분 전’, 일본어 ‘2分前’).</li>
          <li>범위는 붙임표(-)로 통일해요.</li>
          <li>글자가 늘어날 자리를 미리 둬요. 한국어 10자 이하 라벨은 번역하면 1.5-2.5배까지 늘 수 있어요. 버튼·탭·배지는 고정 폭을 쓰지 않고, 넘치면 말줄임 처리해요.</li>
          <li>일본어 글꼴은 Montage 순서(Pretendard JP → Hiragino Sans → Noto Sans JP)를 써요.</li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-bilingual"
        title="한국어·일본어 나란히 보기"
        description="사이트 언어 설정과 무관하게 같은 마진 문구가 한국어와 일본어에서 어떻게 대응하는지 정적 예시로 비교해요."
      >
        <div className="dsx-i18n-grid">
          {I18N_PAIRS.map((item) => (
            <div key={item.category} className="dsx-i18n-card">
              <div className="dsx-i18n-card-head">
                <Badge tone="neutral">{item.category}</Badge>
                <span>{item.note}</span>
              </div>
              <div className="dsx-i18n-pair">
                <div className="dsx-i18n-lang" lang="ko">
                  <small>한국어 (ko)</small>
                  <strong>{item.ko}</strong>
                </div>
                <div className="dsx-i18n-lang is-ja" lang="ja">
                  <small>일본어 (ja)</small>
                  <strong>{item.ja}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        id="sec-expansion"
        title="글자 늘어남 표"
        description="한국어 10자 이하 라벨은 일본어(특히 가타카나)로 옮기면 1.5-2.5배까지 길어져요. 공백을 뺀 글자 수 기준 비교예요."
      >
        <SpecTable
          head={["한국어 원문", "한국어", "일본어 번역", "일본어", "늘어난 비율"]}
          rows={EXPANSION_ROWS.map((row) => [
            row.ko,
            `${row.koLen}자`,
            <span key={row.ko} lang="ja" className="dsx-i18n-ja-inline">
              {row.ja}
            </span>,
            `${row.jaLen}자`,
            <Badge key={`${row.ko}-r`} tone={row.jaLen / row.koLen >= 2 ? "cautionary" : "active"}>
              {row.ratio}
            </Badge>,
          ])}
        />
      </DocSection>

      <DocSection id="sec-dodont" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-inline-row" lang="ja">
              <Button size="sm" variant="outline">
                キャンセル
              </Button>
              <Button size="sm">レビュー依頼</Button>
            </div>
          }
          doText="버튼·탭·배지는 내용 길이에 따라 늘어나게 두고, 좁은 칸에서는 말줄임으로 정리해요."
          dontContent={
            <div className="dsx-inline-row" lang="ja">
              <span className="dsx-i18n-cramped">キャンセル</span>
              <span className="dsx-i18n-cramped">フィードバック</span>
            </div>
          }
          dontText="한국어 길이에 맞춰 버튼 폭을 고정하면 일본어 번역에서 글자가 깨지거나 잘려요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/writing", title: "글쓰기", description: "한국어 원문 용어·숫자·범위 표기 기준" },
            { route: "foundations/voice-tone", title: "보이스와 톤", description: "두 언어에서 공유하는 차분한 조교 톤" },
            { route: "foundations/typography", title: "타이포그래피", description: "Pretendard와 일본어 줄바꿈 기준" },
            { route: "foundations/layout", title: "레이아웃·그리드", description: "고정 폭을 피하는 반응형 배치 규칙" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 6. 그라디언트 (9절) ───────────────────────── */
export function GradientPage({ go }: { go?: (route: string) => void }) {
  return (
    <DocPage
      eyebrow="파운데이션 · 그라디언트"
      title="그라디언트"
      description="패딩에서 그라디언트는 장식이 아니에요. 연구 도우미(AI) 표시와 긴 영역의 끝 흐림 마스크(fade) 두 자리에서만 써요."
    >
      <DocSection
        id="sec-rules-list"
        title="허용되는 자리와 규칙"
        description="그라디언트는 아래 네 가지 규칙 안에서만 제한해 써요."
      >
        <ol className="dsx-rule-list">
          <li>그라디언트는 연구 도우미(AI)를 나타낼 때만 써요: 도우미 아이콘, AI가 만드는 중인 자리의 반짝임(뼈대 shimmer).</li>
          <li>일반 뼈대는 회색 shimmer를 써요.</li>
          <li>본문 면·버튼 바탕에 장식으로 쓰지 않아요.</li>
          <li>긴 목록·가로 띠의 끝을 흐리게 가리는 마스크(fade)는 써도 돼요. 내용을 가리지 않게 16-32px 안에서 써요.</li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-ai-shimmer"
        title="연구 도우미(AI)와 일반 뼈대 구분"
        description="AI가 답을 만드는 중인 자리만 은은한 브랜드·바이올렛 반짝임을 쓰고, 일반 목록·문서 불러오기는 회색 뼈대를 써요."
      >
        <Preview
          backdrop="canvas"
          caption="왼쪽은 연구 도우미 아이콘과 AI 생성 중 뼈대, 오른쪽은 일반 데이터 불러오기용 회색 뼈대예요."
        >
          <div className="dsx-grad-compare">
            <div className="dsx-grad-card">
              <div className="dsx-grad-card-head">
                <span className="dsx-grad-ai-badge" aria-hidden="true">
                  <IconSparkleFill width={16} height={16} />
                </span>
                <strong>연구 도우미가 정리하는 중</strong>
              </div>
              <div className="dsx-grad-ai-lines" aria-hidden="true">
                <span className="dsx-grad-ai-bar" />
                <span className="dsx-grad-ai-bar is-mid" />
                <span className="dsx-grad-ai-bar is-short" />
              </div>
            </div>

            <div className="dsx-grad-card">
              <div className="dsx-grad-card-head">
                <Badge tone="neutral">일반 불러오기</Badge>
                <strong>미팅 기록 불러오는 중</strong>
              </div>
              <SkeletonText lines={3} />
            </div>
          </div>
        </Preview>
      </DocSection>

      <DocSection
        id="sec-fade-mask"
        title="끝 흐림 마스크 (fade)"
        description="가로로 이어지는 칩 띠나 긴 목록 끝에서 다음 내용이 있음을 알릴 때 16-32px 안에서 흐림 마스크를 써요."
      >
        <Preview
          backdrop="plain"
          caption="오른쪽 끝 24px(--spacing-24)만 부드럽게 흐려 글자를 가리지 않으면서 가로 넘침을 알려 줘요."
        >
          <div className="dsx-grad-fade-wrap">
            <div className="dsx-grad-fade-strip">
              <Badge tone="neutral">제7차 논문 지도</Badge>
              <Badge tone="neutral">2장 선행연구</Badge>
              <Badge tone="neutral">비교 기준</Badge>
              <Badge tone="neutral">인터뷰 질문지</Badge>
              <Badge tone="neutral">표 2-1 출처</Badge>
              <Badge tone="neutral">교수 검토 요청</Badge>
            </div>
            <span className="dsx-grad-fade-edge" aria-hidden="true" />
          </div>
        </Preview>
      </DocSection>

      <DocSection id="sec-dodont" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-grad-dodont-do">
              <span className="dsx-grad-ai-badge" aria-hidden="true">
                <IconSparkleFill width={16} height={16} />
              </span>
              <span>연구 도우미 · AI 요약 만들기</span>
            </div>
          }
          doText="그라디언트는 연구 도우미 표시와 16-32px 끝 흐림 마스크에만 한정해 써요."
          dontContent={
            <div className="dsx-grad-dodont-dont">
              <strong>미팅 준비하기</strong>
              <span>장식 그라디언트 버튼·본문 면</span>
            </div>
          }
          dontText="일반 버튼 바탕이나 본문 카드에 장식용 그라디언트를 깔지 않아요."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/color", title: "색", description: "시맨틱 색 역할과 형광펜 3종" },
            { route: "foundations/material", title: "유리 재질", description: "떠 있는 층의 반사광(sheen)과 흐림 토큰" },
            { route: "foundations/motion", title: "움직임", description: "동작 줄이기 설정에서의 shimmer 정지 기준" },
            { route: "foundations/feedback", title: "피드백", description: "기다림 상태의 스피너·뼈대 선택 기준" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
