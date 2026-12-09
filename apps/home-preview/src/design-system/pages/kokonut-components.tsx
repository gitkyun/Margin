import { useState } from "react";
import { Search } from "lucide-react";
import { AutocompleteGhost } from "@/components/kokonut/ai-autocomplete";
import AICitations from "@/components/kokonut/ai-citations";
import AIContextMeter from "@/components/kokonut/ai-context-meter";
import { InlineDiffPreview } from "@/components/kokonut/ai-inline-edit";
import AIInputSearch from "@/components/kokonut/ai-input-search";
import AILoadingState from "@/components/kokonut/ai-loading";
import {
  QueueList,
  type QueuedMessage,
} from "@/components/kokonut/ai-message-queue";
import AIModelSelector, {
  type ModelOption,
} from "@/components/kokonut/ai-model-selector";
import AIPrompt from "@/components/kokonut/ai-prompt";
import AISchedule from "@/components/kokonut/ai-schedule";
import AISend from "@/components/kokonut/ai-send";
import AIToolCalls from "@/components/kokonut/ai-tool-calls";
import AIVoice from "@/components/kokonut/ai-voice";
import ClipTrimmer from "@/components/kokonut/clip-trimmer";
import ProfileDropdown from "@/components/kokonut/profile-dropdown";
import { MessageFileChips } from "@/pages/assistant/MessageFileChips";
import { t } from "@/lib/i18n";
import { CatalogExamplePage, type CatalogExample } from "./catalog-entry";
import { kokonutDocsA } from "./kokonut-docs-a";
import { kokonutDocsB } from "./kokonut-docs-b";

const sources = "https://github.com/gitkyun/Margin/blob/f201c4e/docs/design";
const sampleModel = "Gemini 4 Neon";
const sampleQuestion = t("다음 미팅 전에 끝낼 일이 뭐가 있지?");
const sampleFile = "research-sample.pdf";
const noop = () => {};
const modelOptions: ModelOption[] = [
  {
    id: "neon",
    name: sampleModel,
    efforts: [
      { id: "low", label: t("낮음") },
      { id: "medium", label: t("보통") },
    ],
  },
];

function QueueExample() {
  const [queue, setQueue] = useState<QueuedMessage[]>([
    { id: "next", text: sampleQuestion },
    { id: "feedback", text: t("이 피드백은 어떻게 고치면 좋을까?") },
  ]);
  const remove = (id: string) =>
    setQueue((items) => items.filter((item) => item.id !== id));
  return (
    <QueueList
      queue={queue}
      paused={false}
      progress={0.5}
      onMoved={noop}
      onReorder={setQueue}
      onEdit={(id, text) =>
        setQueue((items) =>
          items.map((item) => (item.id === id ? { ...item, text } : item)),
        )
      }
      onRemove={remove}
      onSendNow={(item) => remove(item.id)}
      onClear={() => setQueue([])}
      onResume={noop}
    />
  );
}

function VoiceExample() {
  const [listening, setListening] = useState(true);
  return (
    <AIVoice
      demo={false}
      listening={listening}
      level={0.28}
      playback={false}
      onListeningChange={setListening}
    />
  );
}

function ScheduleExample() {
  const [ids, setIds] = useState<string[]>([]);
  return (
    <AISchedule
      title={t("미팅 일정")}
      message={t("참여할 수 있는 시간을 골라 주세요.")}
      slots={[
        {
          id: "first",
          weekday: t("목요일"),
          month: "12",
          day: 3,
          time: "14:00–14:30",
          at: [14, 14.5],
          you: [],
          them: [],
        },
        {
          id: "second",
          weekday: t("금요일"),
          month: "12",
          day: 4,
          time: "15:00–15:30",
          at: [15, 15.5],
          you: [],
          them: [],
        },
      ]}
      availability={{
        ids,
        disabled: false,
        onToggle: (id, next) =>
          setIds((values) =>
            next ? [...values, id] : values.filter((value) => value !== id),
          ),
      }}
    />
  );
}

const examples: CatalogExample[] = [
  {
    id: "ai-prompt",
    title: "AI Prompt",
    keywords: ["연구 도우미", "질문", "입력창", "첨부", "composer"],
    description:
      "연구 도우미에 질문을 쓰고 모델과 답변 깊이를 고르는 입력창이에요.",
    rule: "기본 질문을 쓸 때 사용해요. 마진은 모델·깊이 칩을 유지하고 첨부와 음성 동작을 연결해요.",
    usedIn: [
      { where: "연구 도우미 입력창", file: "src/pages/ResearchAssistant.tsx" },
    ],
    specimen: (
      <AIPrompt
        models={[{ name: sampleModel, efforts: [t("낮음"), t("보통")] }]}
        headerText=""
        commands={[]}
        placeholder={sampleQuestion}
        onSubmit={noop}
      />
    ),
  },
  {
    id: "ai-input-search",
    title: "AI Input Search",
    keywords: ["웹 검색", "검색 입력창", "요청 종류", "grounding"],
    description: "요청 종류와 검색에 쓰이는 자료를 다루는 입력창이에요.",
    rule: "요청 종류를 고르거나 근거를 읽을 때 사용해요. 웹 검색에는 질문만 보내요.",
    usedIn: [
      { where: "연구 도우미 입력창", file: "src/pages/ResearchAssistant.tsx" },
    ],
    specimen: (
      <AIInputSearch
        placeholder={sampleQuestion}
        tools={[
          {
            id: "web",
            label: t("웹 검색"),
            activity: t("검색 중"),
            icon: Search,
          },
        ]}
        defaultTool="web"
        models={[sampleModel]}
        onSearch={noop}
      />
    ),
  },
  {
    id: "ai-message-queue",
    title: "AI Message Queue",
    keywords: ["대기 줄", "대기열", "QueueList"],
    description: "답변이 진행되는 동안 다음 질문을 대기 줄에 넣어요.",
    rule: "대기 질문은 보내기 전에 순서를 바꾸거나 고치거나 지울 수 있어요.",
    usedIn: [
      {
        where: "연구 도우미 입력창",
        file: "src/components/ai/ComposerCommands.tsx",
      },
    ],
    specimen: <QueueExample />,
  },
  {
    id: "ai-attachment",
    title: "AI Attachment",
    keywords: ["첨부 파일", "FileChip", "MessageFileChips"],
    description: "보낸 질문 위에 첨부 파일 이름과 확인된 정보를 표시해요.",
    rule: "마진은 원본 FileChip의 모양을 사용해요. 실제로 확인한 쪽 수와 크기만 표시해요.",
    usedIn: [
      {
        where: "연구 도우미 대화",
        file: "src/pages/assistant/MessageFileChips.tsx",
      },
    ],
    specimen: (
      <MessageFileChips
        files={[
          { kind: "attachments", id: "sample", title: sampleFile, page: 2 },
        ]}
        attachments={[{ id: "sample", size: 1_200_000 }]}
      />
    ),
  },
  {
    id: "ai-voice",
    title: "AI Voice",
    keywords: ["음성", "파형", "받아쓰기", "voice"],
    description: "음성 질문의 입력 파형과 중지·버리기 동작을 보여 줘요.",
    rule: "실제 파형은 사용자가 음성 입력을 시작한 뒤에 표시해요. 미리보기는 마이크에 연결하지 않아요.",
    usedIn: [
      { where: "연구 도우미 입력창", file: "src/pages/ResearchAssistant.tsx" },
    ],
    specimen: <VoiceExample />,
  },
  {
    id: "ai-model-selector",
    title: "AI Model Selector",
    keywords: ["모델 선택", "답변 깊이", "Gemini"],
    description: "모델과 해당 모델에서 쓸 수 있는 답변 깊이를 골라요.",
    rule: "모델이 지원하는 깊이만 보여 줘요. 설정 창 위쪽에서는 목록을 아래로 열고 Esc로 목록부터 닫아요.",
    usedIn: [
      { where: "모델 설정", file: "src/components/ai/AIModelSelector.tsx" },
    ],
    specimen: <AIModelSelector models={modelOptions} placement="bottom" />,
  },
  {
    id: "ai-tool-calls",
    title: "AI Tool Calls",
    keywords: ["도구 호출", "작업 내역", "검색 진행"],
    description: "답변에 사용한 작업을 펼쳐서 확인할 수 있어요.",
    rule: "마진은 서버에서 확인한 작업만 한 행으로 표시해요. 세부 단계나 진행률을 추정해서 채우지 않아요.",
    usedIn: [
      {
        where: "연구 도우미 대화",
        file: "src/pages/assistant/AssistantThinking.tsx",
      },
    ],
    specimen: (
      <AIToolCalls
        calls={[
          {
            id: "search",
            tool: "web_search",
            done: t("웹 검색"),
            state: "output-available",
            detail: sampleQuestion,
          },
        ]}
      />
    ),
  },
  {
    id: "ai-loading",
    title: "AI Loading",
    keywords: ["답변 대기", "로딩", "AIWaitStatus"],
    description: "응답을 기다리는 동안 현재 대기 상태를 보여 줘요.",
    rule: "마진은 응답 대기 상태 한 줄에 이 부품을 써요. 문서 견본의 단계는 가상 데이터예요.",
    usedIn: [
      {
        where: "연구 도우미 대화",
        file: "src/components/assistant-wait/AIWaitStatus.tsx",
      },
    ],
    specimen: (
      <AILoadingState
        steps={[
          { id: "wait", label: t("답변을 기다리는 중"), status: "running" },
        ]}
      />
    ),
  },
  {
    id: "ai-citations",
    title: "AI Citations",
    keywords: ["인용", "출처", "근거", "citation"],
    description: "답변의 문장 옆에 연결된 근거를 보여 줘요.",
    rule: "해당 문장에 연결된 근거만 번호로 표시해요. 번호를 열면 출처와 인용 내용을 볼 수 있어요.",
    usedIn: [
      {
        where: "연구 도우미 대화",
        file: "src/pages/assistant/AssistantMessageText.tsx",
      },
    ],
    specimen: (
      <AICitations
        parts={[
          { text: t("미팅 전에 비교 기준을 정리해요."), cite: ["sample"] },
        ]}
        sources={[
          {
            id: "sample",
            title: sampleFile,
            url: "https://example.com",
            snippet: t("문서용 예시예요."),
          },
        ]}
      />
    ),
  },
  {
    id: "ai-autocomplete",
    title: "AI Autocomplete",
    keywords: ["자동완성", "이어쓰기", "AutocompleteGhost", "Tab"],
    description: "원고의 커서 뒤에 이어쓰기 제안을 보여 줘요.",
    rule: "제안은 흐린 글자로 표시해요. Tab으로 전체, 오른쪽 화살표로 한 단어를 넣고 Esc로 닫아요.",
    usedIn: [
      {
        where: "원고 편집기",
        file: "src/pages/writing/WritingAutocomplete.tsx",
      },
    ],
    specimen: (
      <p>
        {t("미팅 전에")}{" "}
        <AutocompleteGhost ghost={t("비교 기준을 정리해요.")} />
      </p>
    ),
  },
  {
    id: "ai-inline-edit",
    title: "AI Inline Edit",
    keywords: ["고쳐 쓰기", "수정 제안", "단어 비교", "InlineDiffPreview"],
    description: "선택한 글의 수정 제안을 원문과 비교해요.",
    rule: "제안을 적용하기 전에 선택한 원문이 그대로인지 확인해요. 쓰는 사람이 언제든 제안을 버릴 수 있어요.",
    usedIn: [
      { where: "원고 편집기", file: "src/pages/writing/WritingReview.tsx" },
    ],
    specimen: (
      <InlineDiffPreview
        before={t("미팅 전에 할 일을 확인해요.")}
        after={t("미팅 전에 비교 기준을 정리해요.")}
      />
    ),
  },
  {
    id: "ai-send",
    title: "AI Send",
    keywords: ["메일", "알림 보내기", "초대", "되돌리기"],
    description: "보낼 메일의 대상과 본문을 확인해요.",
    rule: "마진에서 본문은 읽기 전용이에요. 보내기를 누른 다음 5초 안에 취소할 수 있어요.",
    usedIn: [
      { where: "검토 알림", file: "src/pages/reviews/ReviewNotifyBar.tsx" },
      { where: "연구 초대", file: "src/pages/settings/ProjectInvites.tsx" },
    ],
    specimen: (
      <AISend
        draft={{
          from: "student@example.com",
          toName: t("교수님"),
          toEmail: "reviewer@example.com",
          subject: t("검토 요청"),
          body: t("문서용 예시예요."),
        }}
        readOnly
        onSend={noop}
      />
    ),
  },
  {
    id: "ai-schedule",
    title: "AI Schedule",
    keywords: ["미팅 일정", "가능한 시간", "투표", "AvailabilityGrid"],
    description: "미팅에 참여할 수 있는 시간대를 골라요.",
    rule: "마진에서는 한 사람이 여러 시간대를 고를 수 있어요. 선택한 시간대를 외부 달력에 보내지 않아요.",
    usedIn: [
      {
        where: "미팅 일정 투표",
        file: "src/components/meeting/AvailabilityGrid.tsx",
      },
    ],
    specimen: <ScheduleExample />,
  },
  {
    id: "clip-trimmer",
    title: "Clip Trimmer",
    keywords: ["녹음", "오디오", "구간", "트리머"],
    description: "녹음을 들을 시작점과 끝점을 조절해요.",
    rule: "마진은 이 부품을 녹음 재생과 반복에 연결해요. 미리보기에서는 실제 음성 없이 구간만 조절해요.",
    usedIn: [
      {
        where: "출처 녹음 구간",
        file: "src/components/recording/SourceAudioClip.tsx",
      },
    ],
    specimen: (
      <div className="dsx-catalog-trimmer">
        <ClipTrimmer src="/brand/symbol-blue.svg" alt={t("녹음 구간 견본")} />
      </div>
    ),
  },
  {
    id: "ai-context-meter",
    title: "AI Context Meter",
    keywords: ["맥락 사용량", "토큰", "context window"],
    description:
      "응답에 담기는 문맥의 사용량을 고리로 보여 주는 원본 견본이에요.",
    rule: "현재 마진은 입력창 아래 실제 사용량을 표시해요. 고리 형태는 원본 참고용이에요.",
    specimen: (
      <AIContextMeter
        model={sampleModel}
        limit={20000}
        segments={[{ id: "sample", label: t("연구 기록"), tokens: 4000 }]}
      />
    ),
  },
  {
    id: "profile-dropdown",
    title: "Profile Dropdown",
    keywords: ["계정", "프로필", "계정 메뉴", "avatar"],
    description: "계정에서 설정과 로그아웃을 여는 원본 견본이에요.",
    rule: "현재 마진은 패딩 계정 메뉴를 사용해요. 이 부품은 이전 적용 형태를 확인할 때 참고해요.",
    specimen: (
      <ProfileDropdown
        accounts={[
          { id: "sample", name: t("연구자"), email: "student@example.com" },
        ]}
        placement="bottom"
      />
    ),
  },
];

export const kokonutComponentEntries = examples
  .map((base) => ({ ...base, doc: kokonutDocsA[base.id] ?? kokonutDocsB[base.id] }))
  .map((example) => ({
  route: `components/${example.id}`,
  title: example.title,
  description: t(example.description),
  keywords: ["Kokonut UI", ...example.keywords],
  render: () => (
    <CatalogExamplePage
      eyebrow="Kokonut UI · AI"
      example={example}
      source={
        <div className="dsx-catalog-source">
          <a href={`https://kokonutui.com/r/${example.id}.json`}>
            Kokonut UI {example.title} · MIT
          </a>
          <a href={`${sources}/kokonut-map.md`}>kokonut-map.md</a>
          <a href={`${sources}/kokonut-source-manifest-20261116.json`}>
            kokonut-source-manifest-20261116.json
          </a>
        </div>
      }
    />
  ),
}));
