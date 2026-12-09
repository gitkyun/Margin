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
  IconTriangleExclamationFill,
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
import { useTheme } from "@/lib/theme";
import {
  CopyToken,
  DocPage,
  DocSection,
  DoDont,
  Preview,
  RelatedDocs,
  SpecTable,
  SubHead,
} from "../doc";
import {
  ATOMIC_COLORS,
  OPACITY_TOKENS,
  SEMANTIC_COLORS,
  SPACING_TOKENS,
  useComputedTokens,
} from "../tokens-data";
import "./dsf-b.css";

function semanticLightDark(cssVar: string): string {
  const found = SEMANTIC_COLORS.find((item) => item.cssVar === cssVar);
  if (!found) return "—";
  return found.light === found.dark ? found.light : `라이트 ${found.light} · 다크 ${found.dark}`;
}

function atomicLightDark(cssVar: string): string {
  const found = ATOMIC_COLORS.find((item) => item.cssVar === cssVar);
  if (!found) return "—";
  return found.light === found.dark ? found.light : `라이트 ${found.light} · 다크 ${found.dark}`;
}

function opacityValue(cssVar: string): string {
  return OPACITY_TOKENS.find((item) => item.cssVar === cssVar)?.value ?? "—";
}

function spacingValue(cssVar: string): string {
  return SPACING_TOKENS.find((item) => item.cssVar === cssVar)?.value ?? "—";
}

/* ───────────────────────── 1. 보이스와 톤 (1절) ───────────────────────── */
type VoiceSceneKey = "work" | "done" | "error" | "professor";

const VOICE_SCENES: Record<
  VoiceSceneKey,
  {
    scene: string;
    tone: string;
    badgeTone: "neutral" | "active" | "positive" | "negative";
    message: string;
    detail: string;
    action: string;
  }
> = {
  work: {
    scene: "작업 화면 · 연구 홈",
    tone: "정보가 먼저",
    badgeTone: "active",
    message: "지난 피드백과 남은 할 일을 확인하세요.",
    detail: "제7차 논문 지도에서 넘어온 할 일 2건이 남아 있어요.",
    action: "미팅 준비하기",
  },
  done: {
    scene: "완료 · 원고 저장",
    tone: "끝난 일만, 과거형",
    badgeTone: "positive",
    message: "수정 결과를 저장했어요.",
    detail: "축하나 느낌표 없이 실제로 끝난 일만 짧게 알려요.",
    action: "검토 요청 만들기",
  },
  error: {
    scene: "오류 · 파일 올리기",
    tone: "무엇이 · 왜 · 어떻게",
    badgeTone: "negative",
    message: "파일을 올리지 못했어요. 파일 형식과 크기를 확인해 주세요.",
    detail: "개발 코드 대신 원인과 바로 할 수 있는 해결 방법을 적어요.",
    action: "다시 올리기",
  },
  professor: {
    scene: "교수 화면 · 링크 검토",
    tone: "정중하고 검토 정보 중심",
    badgeTone: "neutral",
    message: "학생이 고친 내용과 당시 파일을 확인해 주세요.",
    detail: "학생 내부 용어 없이 수정 내용 확인·추가 수정 필요 판단만 도와요.",
    action: "수정 내용 확인",
  },
};

export function VoiceTonePage({ go }: { go?: (route: string) => void }) {
  const [scene, setScene] = useState<VoiceSceneKey>("work");
  const current = VOICE_SCENES[scene];

  return (
    <DocPage
      eyebrow="파운데이션 · 보이스와 톤"
      title="보이스와 톤"
      description="마진이 연구자와 대화하는 기준이에요. 보이스는 ‘차분한 조교’로 늘 같고, 톤만 미팅·원고·오류·교수 검토 상황에 따라 달라져요."
    >
      <Preview
        minHeight={280}
        caption="보이스(차분한 조교)는 고정하고, 상황 탭을 눌러 작업·완료·오류·교수 화면의 톤 차이를 확인해 보세요."
      >
        <div className="dsf-b-stage">
          <div className="dsf-b-bar">
            <div className="dsf-b-voice-pills">
              <Badge tone="active">고정 보이스 · 차분한 조교</Badge>
              <Badge tone={current.badgeTone}>톤 · {current.tone}</Badge>
            </div>
            <SegmentedControl
              size="small"
              label="보이스와 톤 상황 예시"
              value={scene}
              onValueChange={(v) => setScene(v as VoiceSceneKey)}
              options={[
                { value: "work", label: "작업 화면" },
                { value: "done", label: "완료" },
                { value: "error", label: "오류" },
                { value: "professor", label: "교수 화면" },
              ]}
            />
          </div>

          <div className="dsf-b-card">
            <span className="dsf-b-meta">{current.scene}</span>
            <p className="dsf-b-voice-quote">{current.message}</p>
            <p className="dsf-b-copy">{current.detail}</p>
            <div className="dsf-b-voice-foot">
              <span className="dsf-b-meta">정확하게 · 짧고 쉽게 · 차분하게</span>
              <Button size="sm" variant={scene === "error" ? "outline" : "default"}>
                {current.action}
              </Button>
            </div>
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="세 가지 원칙"
        description="마진의 모든 화면 문구는 아래 세 원칙을 따르고, 글쓰기 페이지의 세부 규칙으로 이어져요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>정확하게</strong>
              <span>
                실제로 일어난 일만 말해요. 검토 링크를 만든 것과 교수님께 보낸 것처럼 서로 다른 상태를
                섞지 않아요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>짧고 쉽게</strong>
              <span>
                미팅 기록과 원고를 정리할 때 꼭 필요한 정보만 익숙한 말로 써서 다음 행동을 바로 알게
                해요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>차분하게</strong>
              <span>
                재촉·과장·축하를 하지 않아요. 연구자의 시간을 아끼고 믿고 기록을 맡길 수 있는 공간을
                만들어요.
              </span>
            </div>
          </li>
        </ol>

        <SubHead>보이스와 역할</SubHead>
        <div className="dsx-voice-card">
          <Badge tone="active">마진 보이스</Badge>
          <strong>연구를 함께 정리해 주는 차분한 조교</strong>
          <p>
            보이스는 화면이 바뀌어도 늘 같아요. 연구자가 다음에 할 일을 바로 알게 돕고, 학생과 교수가
            같은 기록을 같은 뜻으로 읽으며, 믿고 기록을 맡길 수 있게 해요.
          </p>
        </div>

        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["원칙", "뜻", "대응하는 글쓰기 규칙"]}
            rows={[
              ["정확하게", "실제로 일어난 일만 말하고, 서로 다른 상태를 섞지 않아요.", "2.4 상태를 섞지 않기"],
              ["짧고 쉽게", "꼭 필요한 정보만 익숙한 말로 써요.", "2.1 단어 · 2.2 문장"],
              ["차분하게", "재촉·과장·축하를 하지 않아요. 연구자의 시간을 아껴요.", "2.3 말투"],
            ]}
          />
        </div>
      </DocSection>

      <DocSection
        id="sec-compare"
        title="마진 문장 전후 비교"
        description="실제 마진 화면에서 추상어·재촉·감탄을 걷어내고 차분한 조교 보이스로 고친 사례예요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["화면 · 상황", "고치기 전", "고친 뒤", "바꾼 이유"]}
            rows={[
              [
                "연구 홈 · 빈 화면",
                "다음 미팅을 준비해 볼까요?",
                "다음 미팅이 아직 없어요.",
                "질문형 권유 대신 상태 한 문장 먼저",
              ],
              [
                "원고 · 완료 알림",
                "멋져요! 수정 결과를 완벽하게 저장했어요!",
                "수정 결과를 저장했어요.",
                "축하·느낌표 제거, 끝난 일만 과거형",
              ],
              [
                "자료 · 올리기 오류",
                "업로드 실패 (409)",
                "파일을 올리지 못했어요. 파일 형식과 크기를 확인해 주세요.",
                "개발 코드 제거, 원인과 해결 방법 제시",
              ],
              [
                "연구 흐름 · 안내",
                "연구의 큰 흐름과 다음 약속을 함께 살펴보세요.",
                "연구 단계와 중요한 일정을 확인하세요.",
                "추상어 제거, 정보가 먼저 보이게",
              ],
              [
                "검토 요청 · 링크",
                "교수님께 검토 의뢰를 전송 완료했습니다!",
                "링크를 만들었어요. 복사해서 교수님께 직접 전달해 주세요.",
                "해요체 통일, 링크 생성과 전달 구분",
              ],
              [
                "연구 설정 · 삭제",
                "정말 삭제하시겠어요? 소중한 기록이 사라져요!",
                "삭제하면 되돌릴 수 없어요.",
                "공포·꾸밈말 제거, 결과만 분명하게",
              ],
            ]}
          />
        </div>

        <SubHead>상황별 톤 (7가지)</SubHead>
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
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
        </div>
      </DocSection>

      <DocSection
        id="sec-rules"
        title="사용 가이드"
        description="완료·빈 화면·위험 동작과 교수 검토 화면에서 마진 보이스를 지키는 기준이에요."
      >
        <DoDont
          doContent={
            <div className="dsf-b-writing-card">
              <strong>수정 결과를 저장했어요.</strong>
              <p className="dsf-b-writing-line">아직 미팅이 없어요.</p>
              <p className="dsf-b-writing-line">삭제하면 되돌릴 수 없어요.</p>
            </div>
          }
          doText="끝난 일은 과거형으로 짧게 알리고, 빈 화면과 위험한 동작도 꾸밈말 없이 사실만 전해요."
          dontContent={
            <div className="dsf-b-writing-card">
              <strong>멋져요! 저장을 완벽하게 마쳤어요!</strong>
              <p className="dsf-b-writing-line">놓치지 마세요! 지금 바로 미팅을 함께해 볼까요?</p>
              <p className="dsf-b-writing-line">정말 삭제하시겠어요? 소중한 기록이 사라져요!</p>
            </div>
          }
          dontText="축하·재촉·과한 친근함이나 느낌표를 반복해 연구 흐름을 방해하지 않아요."
        />

        <DoDont
          doContent={
            <div className="dsf-b-writing-card">
              <strong>학생이 고친 내용과 당시 파일을 확인해 주세요.</strong>
              <div className="dsx-inline-row">
                <Button size="sm">수정 내용 확인</Button>
                <Button size="sm" variant="outline">
                  추가 수정 필요
                </Button>
              </div>
            </div>
          }
          doText="교수 화면은 정중하고 검토 판단에 필요한 정보 중심으로 쓰고, 결과는 ‘수정 내용 확인’·‘추가 수정 필요’로 나눠요."
          dontContent={
            <div className="dsf-b-writing-card">
              <strong>학생이 채택한 수정 방안을 빨리 최종 승인해 주세요!</strong>
              <div className="dsx-inline-row">
                <Button size="sm">최종 승인</Button>
                <Button size="sm" variant="outline">
                  반려하기
                </Button>
              </div>
            </div>
          }
          dontText="교수 화면에 학생 내부 용어나 ‘승인·반려’처럼 의미를 왜곡하는 표현, 재촉 문구를 섞지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["스크린리더 낭독", "감탄사·느낌표·반복 기호를 줄여 음성 낭독이 차분하고 분명하게 읽히게 해요."],
            ["접근성 이름 일치", "아이콘 버튼과 링크의 aria-label도 화면과 같은 보이스·동작 이름으로 적어요(예: 교수님께 보내기)."],
            ["오류 즉시 이해", "오류 문장은 aria-live로 읽힐 때 무엇이 안 됐는지와 해결 방법이 첫 두 문장 안에 들리게 써요."],
          ]}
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
      description="문구는 장식이 아니라 기능이에요. 마진의 확정 용어, 문장, 해요체, 상태 구분, 문장부호와 요소별 기준을 하나로 맞춰요."
    >
      <Preview
        minHeight={280}
        caption="미팅 기록·원고 버전·교수님께 보내기 화면에서 피하는 표현을 마진 확정 용어와 상태 구분으로 바꾼 견본이에요."
      >
        <div className="dsf-b-diff-list">
          <div className="dsf-b-diff-row">
            <div className="dsf-b-diff-col">
              <Badge tone="neutral">미팅 기록 · 이전</Badge>
              <span className="dsf-b-diff-old">음성 파일 업로드 · 전사문 AI 보정 (3~5분)</span>
            </div>
            <div className="dsf-b-diff-col">
              <Badge tone="positive">확정 표현</Badge>
              <span className="dsf-b-diff-new">음성 파일 올리기 · 받아쓴 글 AI 다듬기 (3-5분)</span>
            </div>
          </div>

          <div className="dsf-b-diff-row">
            <div className="dsf-b-diff-col">
              <Badge tone="neutral">원고 · 이전</Badge>
              <span className="dsf-b-diff-old">현재 스냅샷 보존 중... 내보내기 실행</span>
            </div>
            <div className="dsf-b-diff-col">
              <Badge tone="positive">확정 표현</Badge>
              <span className="dsf-b-diff-new">지금 버전 남기는 중 · PDF로 내려받기</span>
            </div>
          </div>

          <div className="dsf-b-diff-row">
            <div className="dsf-b-diff-col">
              <Badge tone="neutral">교수님께 보내기 · 이전</Badge>
              <span className="dsf-b-diff-old">검토 의뢰 링크 전송 완료 · 논문 승인 대기</span>
            </div>
            <div className="dsf-b-diff-col">
              <Badge tone="positive">확정 표현</Badge>
              <span className="dsf-b-diff-new">링크를 만들었어요 · 수정 내용 확인 대기</span>
            </div>
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="세 가지 원칙"
        description="화면을 새로 만들거나 문구를 다듬을 때 먼저 확인하는 세 기준이에요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>확정 용어 하나만 쓰기</strong>
              <span>
                미팅 녹음은 받아쓰기·받아쓴 글·올리기로, 원고는 버전으로 고정해 화면마다 이름이
                달라지지 않게 해요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>서로 다른 상태를 섞지 않기</strong>
              <span>
                AI 제안 선택과 할 일 완료, 링크 만들기와 교수님께 보내기, 자동 저장과 버전 남기기를
                분명히 나눠 적어요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>잡초를 뽑고 행동만 남기기</strong>
              <span>
                ‘앞으로·손쉽게·다양한’처럼 빼도 뜻이 같은 말과 이중 피동을 지우고, 사용자가 누르면
                일어나는 일을 짧게 써요.
              </span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-before-after"
        title="마진 문장 전후 비교"
        description="실제 마진 화면에서 용어·긍정문·행동 중심·문장부호 규칙을 적용한 전후 비교예요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["장면", "고치기 전", "고친 뒤", "적용 규칙"]}
            rows={[
              [
                "미팅 기록",
                "전사문 업로드 뒤 AI 보정 실행",
                "받아쓴 글 올리기 뒤 AI 다듬기",
                "확정 용어(받아쓴 글·올리기·AI 다듬기)",
              ],
              [
                "원고 버전",
                "현재 버전 보존 · 내보내기 실행",
                "지금 버전 남기기 · PDF로 내려받기",
                "저장과 버전 구분, 목적 중심 버튼",
              ],
              [
                "연구 홈 · 할 일",
                "이어갈 작업 · 한 달에 한 번 이상 바꿀 수 없어요",
                "남은 할 일 · 한 달에 한 번만 바꿀 수 있어요",
                "용어 통일(할 일), 긍정문",
              ],
              [
                "연구 도우미",
                "방안 채택 · 채택을 기다리는 결과",
                "이 방법 선택 · 확인할 AI 제안",
                "쉬운 말, 선택 ≠ 완료 구분",
              ],
              [
                "교수님께 보내기",
                "검토 요청 생성을 완료했어요",
                "검토 요청을 보냈어요.",
                "데이터 변화보다 사용자 행동",
              ],
              [
                "존칭 · 부호",
                "지금 바로 등록하실 수 있어요 (3~5건, 저장 중...)",
                "등록할 수 있어요. (3-5건, 저장 중)",
                "존칭 줄임, 붙임표(-), 로딩 말줄임표 금지",
              ],
            ]}
          />
        </div>
      </DocSection>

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

        <div className="dsf-b-reflow">
          <SpecTable
            reflow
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
        </div>
      </DocSection>

      <DocSection
        id="sec-sentences"
        title="문장과 말투 (2.2 · 2.3)"
        description="짧고 분명한 긍정·능동 문장으로 사용자의 행동을 말하고, 해요체로 통일해요."
      >
        <SubHead>문장 (2.2)</SubHead>
        <ol className="dsx-rule-list">
          <li>문장 하나에 내용 하나만 담아요. 길어지면 나눠요.</li>
          <li>같은 뜻이면 긍정문으로 써요. (✗ 한 달에 한 번 이상 바꿀 수 없어요 → ✓ 한 달에 한 번만 바꿀 수 있어요)</li>
          <li>능동문으로 써요. 이중 피동(보여지다, 되어지다)을 쓰지 않아요. 피동이 더 자연스러울 때만 피동을 써요.</li>
          <li>데이터 변화보다 사용자의 행동을 말해요. (✗ 검토 요청 생성을 완료했어요 → ✓ 검토 요청을 보냈어요)</li>
          <li>한 화면에 핵심 메시지 하나만 둬요. 제목·설명·버튼이 같은 말을 하면 설명을 지워요.</li>
          <li>빼도 뜻이 같은 말을 지워요: 앞으로, 이제, 한번, 손쉽게, 다양한, 효과적으로.</li>
        </ol>

        <SubHead>말투 (2.3)</SubHead>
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
        title="상태 구분과 문장부호 (2.4 · 2.5)"
        description="쉬운 말로 바꿔도 서로 다른 상태를 같은 말로 부르지 않고, 마침표와 띄어쓰기를 하나로 맞춰요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["이것은", "이것이 아님", "쓰는 말"]}
            rows={[
              ["AI 제안을 선택함", "할 일을 끝냄", "이 방법 선택 → 할 일로 만들기"],
              ["검토 링크를 만듦", "교수님께 보냄", "링크를 만들었어요. 복사해서 교수님께 직접 전달해 주세요."],
              ["교수가 ‘수정 내용 확인’을 남김", "논문 최종 승인", "수정 내용 확인 (승인·통과·합격 금지)"],
              ["문서가 자동 저장됨", "비교용 버전이 생김", "저장됨 / 버전 남기기"],
              ["녹음·받아쓴 글 저장", "공유", "음성을 공유해도 비공개 받아쓴 글은 공개되지 않아요."],
            ]}
          />
        </div>

        <SubHead>문장부호와 띄어쓰기 (2.5)</SubHead>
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
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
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
        </div>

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

      <DocSection
        id="sec-rules"
        title="사용 가이드"
        description="원고, 미팅 기록, 교수님께 보내기 화면에서 자주 헷갈리는 문구 기준이에요."
      >
        <DoDont
          doContent={
            <div className="dsf-b-writing-card">
              <strong>버전 · PDF로 내려받기 · 3-5개</strong>
              <p className="dsf-b-writing-line">한 달에 한 번만 바꿀 수 있어요.</p>
              <p className="dsf-b-writing-line">검토 요청을 보냈어요.</p>
            </div>
          }
          doText="익숙한 말, 목적 중심 버튼, 붙임표(-) 범위, 긍정·능동·행동 중심 문장을 써요."
          dontContent={
            <div className="dsf-b-writing-card">
              <strong>스냅샷 · 보존본 · 내보내기 실행 · 3~5개</strong>
              <p className="dsf-b-writing-line">한 달에 한 번 이상 바꿀 수 없어요.</p>
              <p className="dsf-b-writing-line">검토 요청 생성을 완료했어요.</p>
            </div>
          }
          dontText="내부 기획 용어, 물결표(~) 범위, 이중 부정, 데이터 중심 문장을 쓰지 않아요."
        />

        <DoDont
          doContent={
            <div className="dsf-b-writing-card">
              <strong>다음 미팅이 아직 없어요.</strong>
              <p className="dsf-b-writing-line">등록할 수 있어요.</p>
              <div className="dsx-inline-row">
                <Button size="sm">미팅 만들기</Button>
              </div>
            </div>
          }
          doText="해요체로 차분하게 상태를 알리고, 존칭과 과한 권유를 덜어내요."
          dontContent={
            <div className="dsf-b-writing-card">
              <strong>함께해 볼까요? 놓치지 마세요!</strong>
              <p className="dsf-b-writing-line">지금 바로 등록하실 수 있어요. 멋져요!</p>
              <div className="dsx-inline-row">
                <Button size="sm">미팅 만들어요</Button>
              </div>
            </div>
          }
          dontText="재촉·감탄·불필요한 존칭이나 버튼의 ‘~해요’ 말투를 쓰지 않아요."
        />

        <DoDont
          doContent={
            <div className="dsf-b-writing-card">
              <strong>받아쓴 글 올리기</strong>
              <p className="dsf-b-writing-line">
                링크를 만들었어요. 복사해서 교수님께 직접 전달해 주세요.
              </p>
            </div>
          }
          doText="녹음 확정 용어(받아쓴 글·올리기)를 지키고, 링크 생성과 실제 전달을 분명히 나눠 알려 줘요."
          dontContent={
            <div className="dsf-b-writing-card">
              <strong>전사문 업로드</strong>
              <p className="dsf-b-writing-line">
                교수님께 검토 링크를 보냈어요. 승인되면 알려 드려요.
              </p>
            </div>
          }
          dontText="전사문·업로드 같은 이전 말을 쓰거나, 링크만 만든 상태에서 전송·승인으로 섞어 말하지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["보이는 글자와 이름 일치", "보이는 글자가 있으면 aria-label을 따로 두지 않거나 보이는 글자로 시작하게 써요(WCAG 2.5.3)."],
            ["라벨과 플레이스홀더 분리", "플레이스홀더는 예시(예: 선행연구 비교표 보완)만 적고, 스크린리더용 라벨을 항상 따로 둬요."],
            ["오류·비활성 안내", "입력 오류에는 입력 유지 여부와 해결 방법을, 비활성 버튼에는 이유 한 줄을 함께 연결해요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/voice-tone", title: "보이스와 톤", description: "차분한 조교 보이스와 상황별 톤 7가지" },
            { route: "foundations/i18n", title: "국제화", description: "한국어 원문과 일본어 번역·글자 늘어남 대응" },
            { route: "foundations/inclusive-design", title: "포용적 디자인", description: "접근성 이름과 오류 안내 기준" },
            { route: "components/feedback", title: "Empty & Toast", description: "빈 화면과 완료 토스트 문구·부품 적용 예" },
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

const FEEDBACK_TOKEN_NAMES = [
  "--press-scale",
  "--glass-hover-scale",
  "--glass-switch-stretch",
  "--glass-cap-scale",
  "--glass-lens-magnify",
  "--opacity-5",
  "--opacity-12",
  "--motion-duration-micro",
] as const;

export function FeedbackFoundationPage({ go }: { go?: (route: string) => void }) {
  const [heroTab, setHeroTab] = useState("meeting");
  const fbTokens = useComputedTokens(FEEDBACK_TOKEN_NAMES);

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
      description="누를 수 있는 것은 누르는 동안 반응해요. 색(겹침 층), 크기(2px 축소), 유리(1.2배 이하) 세 가지 반응과 상황별 알림 부품 기준이에요."
    >
      <Preview
        minHeight={280}
        caption="패딩 피드백의 세 축이에요. 버튼을 눌러 보거나 세그먼트를 옮겨 유리 렌즈 반응을 확인해 보세요."
      >
        <div className="dsf-b-grid-3">
          <div className="dsf-b-fb-pillar">
            <div className="dsf-b-card-head">
              <strong className="dsf-b-card-title">1. 색 · 겹침 층</strong>
              <Badge tone="neutral">150ms</Badge>
            </div>
            <div className="dsf-b-fb-demo-box">
              <span className="dsf-b-fb-layer-chip">올림 5%</span>
              <span className="dsf-b-fb-layer-chip is-press">누름 12%</span>
            </div>
            <span className="dsf-b-meta">Montage WithInteraction · 면에만 적용</span>
          </div>

          <div className="dsf-b-fb-pillar">
            <div className="dsf-b-card-head">
              <strong className="dsf-b-card-title">2. 크기 · 2px 축소</strong>
              <Badge tone="active">--press-scale</Badge>
            </div>
            <div className="dsf-b-fb-demo-box">
              <Button size="sm">교수님께 보내기</Button>
            </div>
            <span className="dsf-b-meta">basis = max(h, w÷4, 24) · 같은 눌림 깊이</span>
          </div>

          <div className="dsf-b-fb-pillar">
            <div className="dsf-b-card-head">
              <strong className="dsf-b-card-title">3. 유리 · 렌즈 부풂</strong>
              <Badge tone="positive">1.2배 이하</Badge>
            </div>
            <div className="dsf-b-fb-demo-box">
              <SegmentedControl
                size="small"
                label="피드백 유리 렌즈 예시"
                value={heroTab}
                onValueChange={setHeroTab}
                options={[
                  { value: "meeting", label: "미팅" },
                  { value: "draft", label: "원고" },
                  { value: "files", label: "자료" },
                ]}
              />
            </div>
            <span className="dsf-b-meta">렌즈 글자 확대 1.03배 · 스위치 1.18배 이하</span>
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="세 가지 원칙"
        description="누름 반응과 작업 결과 알림이 서로 충돌하지 않게 아래 기준을 지켜요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>시작 시점과 속도를 하나로 맞추기</strong>
              <span>
                겹침 층(색)과 2px 축소(크기)는 같은 시점에 150ms로 움직여 하나의 반응으로 느껴지게
                해요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>크기가 달라도 같은 거리만큼 눌리게</strong>
              <span>
                32px 아이콘 버튼과 320px 넓은 카드가 똑같이 2px만 줄도록 고정 배율 대신 거리 공식을
                써요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>상황의 무게에 맞는 알림 부품 고르기</strong>
              <span>
                원고 저장처럼 끝난 일은 3-5초 토스트로 알리고, 연구 삭제처럼 되돌리기 어려운 동작만
                확인창이나 밀어서 확인을 써요.
              </span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-overview"
        title="세 가지 누름 반응과 토큰"
        description="요소의 성격에 따라 겹침 층, 2px 축소, 유리 부풂을 조합해 써요. 토큰은 src/design/glass.css와 Montage 테마에서 읽은 실시간 값이에요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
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
        </div>

        <SubHead>피드백 토큰</SubHead>
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["토큰 (클릭 복사)", "실시간 값", "쓰임"]}
            rows={[
              [
                <CopyToken key="t-press" token="--press-scale" />,
                <code key="v-press">{fbTokens["--press-scale"] || "—"}</code>,
                "버튼 누름 기본 축소 배율 (src/design/glass.css)",
              ],
              [
                <CopyToken key="t-hover" token="--glass-hover-scale" />,
                <code key="v-hover">{fbTokens["--glass-hover-scale"] || "—"}</code>,
                "유리 버튼 호버 부풂 상한 (1.02 이하)",
              ],
              [
                <CopyToken key="t-sw" token="--glass-switch-stretch" />,
                <code key="v-sw">{fbTokens["--glass-switch-stretch"] || "—"}</code>,
                "스위치 손잡이 누름 가로 부풂 (1.2배 이하)",
              ],
              [
                <CopyToken key="t-cap" token="--glass-cap-scale" />,
                <code key="v-cap">{fbTokens["--glass-cap-scale"] || "—"}</code>,
                "체크박스 누름 덮개 유리 확대 (1.08배 이하)",
              ],
              [
                <CopyToken key="t-lens" token="--glass-lens-magnify" />,
                <code key="v-lens">{fbTokens["--glass-lens-magnify"] || "—"}</code>,
                "세그먼트·탭 렌즈 아래 글자 확대 (1.04배 이하)",
              ],
              [
                <CopyToken key="t-op5" token="--opacity-5" />,
                <code key="v-op5">{opacityValue("--opacity-5")}</code>,
                "기본(normal) 마우스 올림 겹침 층 5%",
              ],
              [
                <CopyToken key="t-op12" token="--opacity-12" />,
                <code key="v-op12">{opacityValue("--opacity-12")}</code>,
                "기본(normal) 누름 겹침 층 12%",
              ],
              [
                <CopyToken key="t-dur" token="--motion-duration-micro" />,
                <code key="v-dur">{fbTokens["--motion-duration-micro"] || "—"}</code>,
                "배경·색·상태 미세 전환 시간",
              ],
            ]}
          />
        </div>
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

      <DocSection
        id="sec-rules"
        title="사용 가이드"
        description="원고 저장, 파일 올리기, 삭제 확인에서 피드백 강도를 맞추는 기준이에요."
      >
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

        <DoDont
          doContent={
            <div className="dsf-b-writing-card">
              <div className="dsx-inline-row">
                <span className="dsx-st-btn" data-state="loading" aria-hidden="true">
                  <span className="dsx-st-spinner" />
                  <span>올리는 중</span>
                </span>
                <span className="dsf-b-meta">같은 자리에서 폭 유지</span>
              </div>
              <p className="dsx-st-err">파일을 올리지 못했어요. 파일 형식과 크기를 확인해 주세요.</p>
            </div>
          }
          doText="기다림은 같은 자리 스피너·‘올리는 중’으로 보여 주고, 실패하면 사라지지 않는 오류 문장과 해결 방법을 남겨요."
          dontContent={
            <div className="dsf-b-fb-fake-bar">
              <span className="dsf-b-meta">AI 정리 중... 87% 완료 · 약 3초 남음</span>
              <div className="dsf-b-fb-fake-track" aria-hidden="true">
                <span className="dsf-b-fb-fake-fill" />
              </div>
            </div>
          }
          dontText="실제 진행률이 없는데 임의 퍼센트나 남은 시간을 지어내지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["동작 줄이기", "prefers-reduced-motion에서는 2px 축소와 유리 부풂·스프링을 끄고 색·상태만 즉시 전환해요."],
            ["라이브 리전 낭독", "토스트·입력 오류·저장 상태는 role='status' 또는 aria-live='polite'로 초점을 뺏지 않고 알려요."],
            ["초점 복귀와 키보드", "확인창을 닫으면 연 버튼으로 초점이 돌아가고, 밀어서 확인도 키보드 조작을 함께 지원해요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/state", title: "상태", description: "상호작용 상태와 옵션 상태 8가지 비교" },
            { route: "foundations/motion", title: "움직임", description: "전환 시간과 스프링 곡선 토큰" },
            { route: "components/feedback", title: "Empty & Toast", description: "빈 화면과 완료 토스트 컴포넌트" },
            { route: "components/slide", title: "Slide to Confirm", description: "되돌릴 수 없는 완전 삭제용 밀어서 확인" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 4. 포용적 디자인 (5절) ───────────────────────── */
export function InclusiveDesignPage({ go }: { go?: (route: string) => void }) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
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
      <Preview
        minHeight={280}
        caption="명도 대비(4.5:1 이상), 누름 영역(32·40px), 색 외 신호(아이콘+글자), 2px 키보드 초점 테두리를 실제 토큰으로 그린 견본이에요."
      >
        <div className="dsf-b-grid-2">
          <div className="dsf-b-a11y-tile">
            <Badge tone="positive">명도 대비 AA · {isDark ? "다크" : "라이트"}</Badge>
            <div className="dsf-b-contrast-pair">
              <span className="dsf-b-contrast-primary">본문 글자</span>
              <span className="dsf-b-mono">{isDark ? "15.93:1" : "17.90:1"}</span>
            </div>
            <div className="dsf-b-contrast-pair">
              <span className="dsf-b-contrast-brand">브랜드 강조</span>
              <span className="dsf-b-mono">{isDark ? "4.82:1" : "4.83:1"}</span>
            </div>
            <span className="dsf-b-meta">
              {isDark ? "라이트 기준 17.90:1 / 4.83:1" : "다크 기준 15.93:1 / 4.82:1"}
            </span>
          </div>

          <div className="dsf-b-a11y-tile">
            <Badge tone="active">누름 영역</Badge>
            <div className="dsf-b-hit-row">
              <div className="dsf-b-hit-item">
                <span className="dsf-b-hit-box" aria-hidden="true">
                  <IconCheck width={16} height={16} />
                </span>
                <span className="dsf-b-meta">32px</span>
              </div>
              <div className="dsf-b-hit-item">
                <span className="dsf-b-hit-box is-touch" aria-hidden="true">
                  <IconSendFill width={20} height={20} />
                </span>
                <span className="dsf-b-meta">40px</span>
              </div>
            </div>
            <span className="dsf-b-meta">데스크톱 32 · 터치 40px 이상</span>
          </div>

          <div className="dsf-b-a11y-tile">
            <Badge tone="neutral">색 외 신호</Badge>
            <div className="dsx-inline-row">
              <Badge
                tone="positive"
                icon={<IconCircleCheckFill width={14} height={14} aria-hidden="true" />}
              >
                반영 완료
              </Badge>
              <Badge
                tone="negative"
                icon={<IconTriangleExclamationFill width={14} height={14} aria-hidden="true" />}
              >
                2일 지남
              </Badge>
            </div>
            <span className="dsf-b-meta">색·아이콘 모양·글자 함께 표시</span>
          </div>

          <div className="dsf-b-a11y-tile">
            <Badge tone="active">키보드 초점</Badge>
            <div>
              <span className="dsf-b-focus-sample">교수님께 보내기</span>
            </div>
            <span className="dsf-b-meta">2px --semantic-line-brand-focus</span>
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="세 가지 원칙"
        description="특정 기능에 따로 덧붙이지 않고 파운데이션 단계에서부터 지키는 포용 기준이에요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>색과 포인터 하나에 기대지 않기</strong>
              <span>
                미팅 기한과 원고 상태는 색·아이콘·글자를 함께 보여 주고, 끌기 정렬에는 위·아래 버튼과
                키보드 조작을 같이 둬요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>읽히고 눌리는 최소 수치를 지키기</strong>
              <span>
                본문 4.5:1 대비, 32·40px 누름 영역, rem 글자 확대와 줄바꿈을 지켜 저시력·모바일
                환경에서도 깨지지 않게 해요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>기기 환경 설정을 그대로 따르기</strong>
              <span>
                prefers-reduced-motion이면 부풂·축소를 끄고, prefers-reduced-transparency이면 유리를
                불투명 면으로 바꿔요.
              </span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-tokens"
        title="핵심 수치와 토큰"
        description="Montage 원본 테마 색 값으로 직접 계산한 명도 대비와 패딩 접근성 토큰이에요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["항목 · 토큰 (클릭 복사)", "실제 값 · 계산된 대비", "기준과 쓰임"]}
            rows={[
              [
                <CopyToken key="a-fg1" token="--semantic-foreground-neutral-primary" />,
                <span key="a-fg1-v">
                  <code>{semanticLightDark("--semantic-foreground-neutral-primary")}</code> · 라이트{" "}
                  <strong>17.90:1</strong> · 다크 <strong>15.93:1</strong>
                </span>,
                "기본 배경 위 본문·제목 글자 (WCAG 2.2 AA 4.5:1 이상)",
              ],
              [
                <CopyToken key="a-fg2" token="--semantic-foreground-neutral-secondary" />,
                <span key="a-fg2-v">
                  <code>{semanticLightDark("--semantic-foreground-neutral-secondary")}</code> · 라이트{" "}
                  <strong>9.09:1</strong> · 다크 <strong>7.81:1</strong>
                </span>,
                "보조 설명 글자 (알파 합성 기준 4.5:1 이상)",
              ],
              [
                <CopyToken key="a-brand" token="--semantic-foreground-brand-primary" />,
                <span key="a-brand-v">
                  <code>{semanticLightDark("--semantic-foreground-brand-primary")}</code> · 라이트{" "}
                  <strong>4.83:1</strong> · 다크 <strong>4.82:1</strong>
                </span>,
                "링크·선택 글자, 주 버튼(--glass-brand-solid 위 흰 글자 4.83:1)",
              ],
              [
                <CopyToken key="a-dim32" token="--dimension-32" />,
                <code key="a-dim32-v">32px</code>,
                "데스크톱 아이콘 버튼 최소 누름 영역 (24px 아래 금지)",
              ],
              [
                <CopyToken key="a-dim40" token="--dimension-40" />,
                <code key="a-dim40-v">40px</code>,
                "터치·모바일 화면 최소 누름 영역",
              ],
              [
                <CopyToken key="a-focus" token="--semantic-line-brand-focus" />,
                <code key="a-focus-v">2px solid</code>,
                "키보드 초점(focus-visible) 테두리, 겹침 층 없이 모든 상태와 결합",
              ],
              [
                <CopyToken key="a-raised" token="--surface-raised" />,
                <code key="a-raised-v">blur: 0px · saturate: 100%</code>,
                "prefers-reduced-transparency: reduce 시 모든 유리 채움 대체 면",
              ],
            ]}
          />
        </div>
      </DocSection>

      <DocSection
        id="sec-standards"
        title="11가지 핵심 기준"
        description="마진의 모든 화면과 패딩 부품이 지켜야 하는 기준이에요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["번호", "영역", "기준"]}
            rows={[
              ["01", "색 외 신호", "색만으로 정보를 전하지 않아요."],
              [
                "02",
                "명도 대비",
                "본문·제목·입력 글자 4.5:1 이상(WCAG 2.2 AA), 큰 글자·아이콘·테두리 3:1 이상이에요. 글자 색은 토큰 값만 쓰고, 플레이스홀더·비활성 글자도 읽을 수 있게 해요.",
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
        </div>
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
            <Badge
              tone="positive"
              icon={<IconCircleCheckFill width={14} height={14} aria-hidden="true" />}
            >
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

      <DocSection
        id="sec-rules"
        title="사용 가이드"
        description="미팅·원고 작업 화면에서 자주 놓치는 누름 영역, 색 신호, 입력 라벨 기준이에요."
      >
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

        <DoDont
          doContent={
            <div className="dsx-box-280">
              <Field
                label="미팅 제목"
                error="미팅 제목을 입력해 주세요. 입력한 내용은 그대로 있어요."
              >
                <Input fieldSize="medium" placeholder="예: 제8차 논문 지도" />
              </Field>
            </div>
          }
          doText="입력칸마다 보이는 라벨을 연결하고, 오류는 칸 바로 아래 해결 방법과 함께 표시해요."
          dontContent={
            <div className="dsx-box-280">
              <Input fieldSize="medium" placeholder="미팅 제목 입력 *" aria-label="미팅 제목" />
            </div>
          }
          dontText="라벨을 없애고 플레이스홀더로 대신하거나 빨간 테두리만으로 오류를 알리지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성 검수 요점">
        <SpecTable reflow
          head={["항목", "확인 기준"]}
          rows={[
            ["키보드 탐색", "Tab·Shift+Tab으로 모든 버튼·입력에 닿고, 대화상자를 Esc로 닫으면 열었던 자리로 초점이 돌아가요."],
            ["글자 확대", "브라우저 글자 크기를 키워도 rem 단위와 줄바꿈 허용으로 글자가 잘리거나 겹치지 않아요."],
            ["동작·투명도 줄이기", "기기 설정이 켜지면 스프링·축소를 끄고, 모든 유리 층을 불투명 --surface-raised로 바꿔요."],
            ["스크린리더 낭독", "장식 아이콘은 aria-hidden='true'로 숨기고, 상태 변화와 오류는 aria-live로 알려요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/state", title: "상태", description: "2px 키보드 초점 테두리와 비활성 안내 규칙" },
            { route: "foundations/color", title: "색", description: "시맨틱 전경·배경 토큰과 라이트·다크 값" },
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
  const [viewMode, setViewMode] = useState<"both" | "ko" | "ja">("both");

  return (
    <DocPage
      eyebrow="파운데이션 · 국제화"
      title="국제화"
      description="마진은 한국어를 원문으로, 일본어를 함께 지원해요. 단순 번역이 아니라 같은 톤과 용어, 24시간제 시각 표기, 1.5-2.5배 글자 늘어남까지 고려해 화면을 설계해요."
    >
      <Preview
        minHeight={280}
        caption="같은 검토 요청 카드의 한국어 원문과 일본어 번역이에요. ‘취소 → キャンセル(2.5배)’처럼 버튼이 늘어나도 줄이 깨지지 않게 설계해요."
      >
        <div className="dsf-b-stage">
          <div className="dsf-b-bar">
            <Badge tone="active">원문 ko · 사전 src/i18n/ja</Badge>
            <SegmentedControl
              size="small"
              label="국제화 미리보기 언어"
              value={viewMode}
              onValueChange={(v) => setViewMode(v as "both" | "ko" | "ja")}
              options={[
                { value: "both", label: "나란히 비교" },
                { value: "ko", label: "한국어 (ko)" },
                { value: "ja", label: "일본어 (ja)" },
              ]}
            />
          </div>

          <div className={viewMode === "both" ? "dsf-b-grid-2" : "dsf-b-stage"}>
            {viewMode !== "ja" ? (
              <div className="dsf-b-i18n-card" lang="ko">
                <div className="dsf-b-card-head">
                  <Badge tone="neutral">한국어 (ko)</Badge>
                  <span className="dsf-b-meta">12월 5일 (토) 14:00 · 3-5개</span>
                </div>
                <strong className="dsf-b-card-title">교수님께 검토 요청</strong>
                <p className="dsf-b-copy">
                  링크를 만들었어요. 복사해서 교수님께 직접 전달해 주세요.
                </p>
                <div className="dsf-b-i18n-actions">
                  <Button size="sm" variant="outline">
                    취소
                  </Button>
                  <Button size="sm">검토 요청</Button>
                </div>
              </div>
            ) : null}

            {viewMode !== "ko" ? (
              <div className="dsf-b-i18n-card is-ja" lang="ja">
                <div className="dsf-b-card-head">
                  <Badge tone="active">일본어 (ja · 1.5-2.5배)</Badge>
                  <span className="dsf-b-meta">12月5日 (土) 14:00 · 3-5件</span>
                </div>
                <strong className="dsf-b-card-title">先生へレビュー依頼</strong>
                <p className="dsf-b-copy">
                  リンクを作成しました。コピーして先生へ直接お伝えください。
                </p>
                <div className="dsf-b-i18n-actions">
                  <Button size="sm" variant="outline">
                    キャンセル
                  </Button>
                  <Button size="sm">レビュー依頼</Button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="세 가지 원칙"
        description="한국어 원문과 일본어 화면이 같은 품질과 밀도를 유지하는 기준이에요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>같은 톤과 상태 구분을 번역에도 지키기</strong>
              <span>
                한국어 해요체는 일본어 です・ます体로 맞추고, ‘수정 내용 확인 ≠ 승인(承認)’처럼
                고유 상태 구분을 섞지 않아요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>1.5-2.5배 글자 늘어남을 먼저 비워 두기</strong>
              <span>
                한국어 10자 이하 짧은 버튼·배지는 가타카나에서 최대 2.5배 길어지므로 고정 폭을 피하고
                유연하게 늘어나게 해요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>날짜·시각·줄바꿈은 공통 규칙으로 처리하기</strong>
              <span>
                시각은 lib/time-format.ts(기본 24시간제)로 통일하고, 일본어 화면은 토큰으로 줄바꿈과
                글꼴 순서를 전환해요.
              </span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-tokens"
        title="국제화 토큰과 코드 기준"
        description="src/design/tokens.css와 src/lib/time-format.ts에 정의된 실제 로케일 규칙이에요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["토큰 · 모듈", "실제 값", "쓰임"]}
            rows={[
              [
                <CopyToken key="i-wb" token="--text-word-break" />,
                <code key="i-wb-v">ko: keep-all · ja: normal</code>,
                "한국어는 어절 줄바꿈, 일본어(:root[lang='ja'])는 띄어쓰기 없는 문장 넘침 방지 + line-break: strict",
              ],
              [
                <CopyToken key="i-font" token="--font-sans" />,
                <code key="i-font-v">Pretendard JP → Hiragino Sans → Noto Sans JP</code>,
                ":root[lang='ja']에서 전환하는 일본어 글꼴 우선순위 (src/design/tokens.css)",
              ],
              [
                <code key="i-tf">lib/time-format.ts</code>,
                <code key="i-tf-v">기본 24h (HH:mm) · 12h 선택</code>,
                "formatClock · timeParts · timeFieldFormat으로 화면 표기와 입력 칸 통일",
              ],
              [
                <code key="i-ja">src/i18n/ja/*.ts</code>,
                <code key="i-ja-v">t("한국어 원문")</code>,
                "한국어 원문을 열쇠로 사용. scripts/i18n-scan.mjs와 tests/i18n.test.ts로 누락·자리 표시({count}) 검증",
              ],
              [
                <span key="i-punc">범위 · 구두점</span>,
                <code key="i-punc-v">범위 - · 숫자 반각 · ja 구두점 전각(、。)</code>,
                "3-5개 / 3-5件처럼 붙임표(-) 통일, 사용자 원고·기록은 번역하지 않음",
              ],
            ]}
          />
        </div>

        <SubHead>한국어·일본어 6가지 기준</SubHead>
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
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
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
        </div>
      </DocSection>

      <DocSection
        id="sec-dodont"
        title="사용 가이드"
        description="고정 폭 잘림과 시각·번역 경계에서 지켜야 하는 기준이에요."
      >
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

        <DoDont
          doContent={
            <div className="dsf-b-writing-card">
              <strong>12월 5일 (토) 14:00 · 3-5개</strong>
              <p lang="ja" className="dsf-b-writing-line dsx-i18n-ja-inline">
                12月5日 (土) 14:00 · 修正内容を確認
              </p>
            </div>
          }
          doText="시각은 lib/time-format.ts의 24시간제를 기본으로 쓰고, 교수 응답은 두 언어 모두 ‘승인’과 섞지 않아요."
          dontContent={
            <div className="dsf-b-writing-card">
              <strong>12/5 오후 2시 · 3~5개</strong>
              <p lang="ja" className="dsf-b-writing-line dsx-i18n-ja-inline">
                12/5 2:00 PM · 論文を承認しました
              </p>
            </div>
          }
          dontText="화면마다 임의 시각 형식과 물결표(~)를 섞거나, ‘수정 내용 확인’을 ‘승인(承認)’으로 오역하지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["lang 속성 지정", "문서 루트와 다른 언어 인용 구간에 lang='ko' / lang='ja'를 달아 스크린리더가 맞는 음성으로 읽게 해요."],
            ["줄바꿈과 확대", ":root[lang='ja']에서 --text-word-break: normal과 line-break: strict로 전환해 글자 확대 시 가로 넘침을 막아요."],
            ["접근성 이름 번역", "아이콘 버튼의 aria-label과 툴팁도 t() 사전을 거쳐 두 언어 모두 동작 이름이 읽히게 해요."],
          ]}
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
      <Preview
        minHeight={280}
        caption="패딩에서 그라디언트를 허용하는 두 자리예요. 왼쪽은 연구 도우미(AI) 아이콘·생성 중 반짝임, 오른쪽은 24px 끝 흐림 마스크예요."
      >
        <div className="dsf-b-grid-2">
          <div className="dsf-b-card">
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
            <span className="dsf-b-meta">
              --semantic-surface-brand-primary → --atomic-violet-50
            </span>
          </div>

          <div className="dsf-b-card">
            <div className="dsf-b-card-head">
              <strong>끝 흐림 마스크 (fade)</strong>
              <Badge tone="neutral">16-32px</Badge>
            </div>
            <div className="dsf-b-grad-fade-box">
              <div className="dsx-grad-fade-strip">
                <Badge tone="neutral">제7차 논문 지도</Badge>
                <Badge tone="neutral">2장 선행연구</Badge>
                <Badge tone="neutral">표 2-1 출처</Badge>
                <Badge tone="neutral">교수 검토 요청</Badge>
              </div>
              <span className="dsf-b-grad-fade-overlay" aria-hidden="true" />
            </div>
            <span className="dsf-b-meta">
              --spacing-24 ({spacingValue("--spacing-24")}) 안에서 가로 넘침만 알려 줘요
            </span>
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="세 가지 원칙"
        description="그라디언트를 아껴 써야 연구 도우미 신호와 본문 가독성이 함께 살아나요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>연구 도우미(AI) 신호로만 쓰기</strong>
              <span>
                도우미 아이콘과 AI가 답을 만드는 중인 반짝임(shimmer)에만 써서 일반 기능과 바로
                구분되게 해요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>본문·버튼·일반 로딩은 단색 유지하기</strong>
              <span>
                미팅 기록과 원고 불러오기는 회색 뼈대를 쓰고, 카드나 버튼 바탕에 장식 그라디언트를
                깔지 않아요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>끝 흐림 마스크는 16-32px 안에서</strong>
              <span>
                가로 탭이나 칩 띠 끝에 더 이어진다는 신호를 줄 때만 16-32px 폭으로 흐려 글자를
                가리지 않게 해요.
              </span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-tokens"
        title="그라디언트 토큰과 허용 범위"
        description="Montage 색·투명도·간격 토큰과 src/design/glass.css · montage.css의 실제 값이에요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["용도 · 토큰 (클릭 복사)", "미리보기", "실제 값", "쓰임"]}
            rows={[
              [
                <CopyToken key="g-brand" token="--semantic-surface-brand-primary" />,
                <span key="g-brand-s" className="dsf-b-grad-swatch is-ai" aria-hidden="true" />,
                <code key="g-brand-v">{semanticLightDark("--semantic-surface-brand-primary")}</code>,
                "연구 도우미(AI) 아이콘·반짝임 시작 색",
              ],
              [
                <CopyToken key="g-violet" token="--atomic-violet-50" />,
                <span key="g-violet-s" className="dsf-b-grad-swatch is-shimmer" aria-hidden="true" />,
                <code key="g-violet-v">{atomicLightDark("--atomic-violet-50")}</code>,
                "연구 도우미(AI) 보조 색 · 반짝임 투명도 --opacity-12 / --opacity-28",
              ],
              [
                <CopyToken key="g-fade" token="--spacing-24" />,
                <span key="g-fade-s" className="dsf-b-grad-swatch is-fade" aria-hidden="true" />,
                <code key="g-fade-v">
                  {spacingValue("--spacing-16")} · {spacingValue("--spacing-24")} ·{" "}
                  {spacingValue("--spacing-32")}
                </code>,
                "긴 목록·가로 탭 끝 흐림 마스크 허용 폭(SegmentedControl·Tabs 24px, 스크롤 끝 28px)",
              ],
              [
                <CopyToken key="g-sheen" token="--glass-sheen" />,
                <Badge key="g-sheen-s" tone="neutral">
                  유리 전용
                </Badge>,
                <code key="g-sheen-v">165deg · white 52→12→0% (다크 16→5→0%)</code>,
                "떠 있는 유리 층 위쪽 반사광 (src/design/glass.css, 본문 장식 금지)",
              ],
            ]}
          />
        </div>

        <SubHead>허용되는 자리 4가지 규칙</SubHead>
        <ol className="dsx-rule-list">
          <li>그라디언트는 연구 도우미(AI)를 나타낼 때만 써요: 도우미 아이콘, AI가 만드는 중인 자리의 반짝임(뼈대 shimmer).</li>
          <li>일반 뼈대는 회색 shimmer를 써요.</li>
          <li>본문 면·버튼 바탕에 장식으로 쓰지 않아요.</li>
          <li>긴 목록·가로 띠의 끝을 흐리게 가리는 마스크(fade)는 써도 돼요. 내용을 가리지 않게 16-32px 안에서 써요.</li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-ai-shimmer"
        title="연구 도우미(AI)와 일반 뼈대 · 끝 흐림 비교"
        description="AI가 답을 만드는 중인 자리만 브랜드·바이올렛 반짝임을 쓰고, 일반 목록 불러오기는 회색 뼈대를 써요."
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

      <DocSection
        id="sec-dodont"
        title="사용 가이드"
        description="연구 도우미 표시와 일반 버튼·로딩·끝 흐림 마스크의 경계예요."
      >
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

        <DoDont
          doContent={
            <div className="dsf-b-grad-fade-box">
              <div className="dsx-grad-fade-strip">
                <Badge tone="neutral">1장 서론</Badge>
                <Badge tone="neutral">2장 선행연구</Badge>
                <Badge tone="neutral">3장 연구 방법</Badge>
                <Badge tone="neutral">4장 결과 분석</Badge>
                <Badge tone="neutral">5장 논의</Badge>
                <Badge tone="neutral">참고문헌</Badge>
              </div>
              <span className="dsf-b-grad-fade-overlay" aria-hidden="true" />
            </div>
          }
          doText="끝 흐림 마스크는 16-32px(--spacing-24) 안에서만 써서 보이는 글자를 가리지 않아요."
          dontContent={
            <div className="dsf-b-grad-fade-box">
              <div className="dsx-grad-fade-strip">
                <Badge tone="neutral">1장 서론</Badge>
                <Badge tone="neutral">2장 선행연구</Badge>
                <Badge tone="neutral">3장 연구 방법</Badge>
                <Badge tone="neutral">4장 결과 분석</Badge>
                <Badge tone="neutral">5장 논의</Badge>
                <Badge tone="neutral">참고문헌</Badge>
              </div>
              <span className="dsf-b-grad-fade-overlay is-wide" aria-hidden="true" />
            </div>
          }
          dontText="80px처럼 넓은 흐림 마스크를 깔아 화면 안 항목의 글자까지 지우지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["동작 줄이기", "prefers-reduced-motion에서는 AI shimmer 애니메이션을 멈추고 정적 뼈대 면만 보여 줘요."],
            ["상태 문장 병행", "반짝임 뼈대 줄에는 aria-hidden='true'를 두고, ‘연구 도우미가 정리하는 중’ 같은 상태 문장을 함께 제공해요."],
            ["가독성 보존", "끝 흐림 마스크는 16-32px로 제한해 보이는 마지막 항목의 대비와 판독성을 해치지 않아요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/color", title: "색", description: "시맨틱 색 역할과 형광펜 3종" },
            { route: "foundations/material", title: "유리 재질", description: "떠 있는 층의 반사광(sheen)과 흐림 토큰" },
            { route: "foundations/motion", title: "움직임", description: "동작 줄이기 설정에서의 shimmer 정지 기준" },
            { route: "components/skeleton", title: "Skeleton", description: "일반 로딩용 회색 뼈대 컴포넌트" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
