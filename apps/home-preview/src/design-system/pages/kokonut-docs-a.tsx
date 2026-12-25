import { useEffect, useState, type ReactNode } from "react";
import { FileText, Globe, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileUploadRow } from "@/components/ui/file-upload";
import { SkeletonText } from "@/components/ui/skeleton";
import { Icon } from "@/components/icons";
import AIPrompt, {
  type PromptCommand,
  type PromptModel,
} from "@/components/kokonut/ai-prompt";
import AIInputSearch, {
  type SearchSource,
  type SearchTool,
} from "@/components/kokonut/ai-input-search";
import {
  QueueList,
  type QueuedMessage,
} from "@/components/kokonut/ai-message-queue";
import { MessageFileChips } from "@/pages/assistant/MessageFileChips";
import AIVoice from "@/components/kokonut/ai-voice";
import AIModelSelector, {
  type ModelOption,
  type ModelSelection,
} from "@/components/kokonut/ai-model-selector";
import AIToolCalls, {
  type ToolCallItem,
} from "@/components/kokonut/ai-tool-calls";
import AILoadingState, {
  type AgentStep,
} from "@/components/kokonut/ai-loading";
import {
  Anatomy,
  Code,
  DocSection,
  DoDont,
  HierarchyTable,
  Preview,
  PropertyBlock,
  RelatedDocs,
  SpecTable,
  SubHead,
  UsedIn,
} from "../doc";
import "./dsd-koa.css";

const noop = () => {};

function waitForSignal(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve) => {
    const id = window.setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        window.clearTimeout(id);
        resolve();
      },
      { once: true },
    );
  });
}

function PinRail({
  pins,
  position = "top",
  align = "between",
}: {
  pins: number[];
  position?: "top" | "bottom";
  align?: "between" | "center" | "around";
}) {
  const cls = [
    "dsx-pin-rail",
    position === "bottom" ? "is-bottom" : "",
    align === "center" ? "is-center" : align === "around" ? "is-around" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cls} aria-hidden="true">
      {pins.map((n) => (
        <span key={n} className="dsx-pin-tag">
          <b>{n}</b>
        </span>
      ))}
    </div>
  );
}

function ReflowTable({
  head,
  rows,
}: {
  head: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="dsd-koa-reflow">
      <SpecTable reflow head={head} rows={rows} />
    </div>
  );
}

/* ───────────────────── 공용 가상 데이터 (실제 연구 자료 아님) ───────────────────── */

const PROMPT_MODELS: PromptModel[] = [
  {
    name: "Gemini 4 Neon",
    description: "긴 원고와 근거 비교에 균형 있게 답해요",
    efforts: ["Low", "Medium", "High"],
    defaultEffort: "Medium",
  },
  {
    name: "Gemini 4 Hydrogen",
    description: "짧은 요약과 빠른 확인에 알맞아요",
    efforts: ["Low", "Medium"],
    defaultEffort: "Low",
  },
  {
    name: "Gemini Fast",
    description: "답변 깊이 조절 없이 바로 답해요",
  },
];

const PROMPT_COMMANDS: PromptCommand[] = [
  {
    id: "organize_meeting",
    label: "미팅 정리",
    description: "가장 최근 미팅 메모에서 피드백·결정·질문을 뽑아요",
    icon: <Icon name="calendar" size={16} />,
  },
  {
    id: "review_writing",
    label: "원고 점검",
    description: "최근 원고의 흐름·근거·문장을 살펴봐요",
    icon: <Icon name="edit" size={16} />,
  },
  {
    id: "check_feedback",
    label: "피드백 반영 확인",
    description: "미해결 피드백이 최근 원고에 반영됐는지 확인해요",
    icon: <Icon name="check" size={16} />,
  },
  {
    id: "search_papers",
    label: "논문 찾기",
    description: "AI 호출 없이 자료 창의 논문 검색 화면을 바로 열어요",
    icon: <Icon name="search" size={16} />,
    shortcut: true,
  },
];

const SEARCH_TOOLS: SearchTool[] = [
  {
    id: "web_search",
    label: "웹 검색",
    activity: "웹 출처를 찾고 있어요",
    hint: "질문만 보내고 공개 웹에서 관련 출처를 찾아요",
    placeholder: "웹에서 확인할 기준이나 용어를 적어 주세요",
    icon: Globe,
    readsSources: true,
    color: "var(--brand)",
  },
  {
    id: "read_records",
    label: "기록 찾기",
    activity: "연구 기록을 읽고 있어요",
    hint: "이 연구의 미팅 메모와 원고에서 관련 문단을 찾아요",
    placeholder: "찾을 미팅 내용이나 피드백을 적어 주세요",
    icon: Search,
    readsSources: true,
    limit: 5,
    color: "var(--success-text)",
  },
  {
    id: "draft_check",
    label: "문장 점검",
    activity: "원고 문장을 확인하고 있어요",
    hint: "선택한 절의 비교 기준과 근거 연결을 살펴봐요",
    placeholder: "점검할 문단 기준을 적어 주세요",
    icon: FileText,
    readsSources: false,
    color: "var(--warning)",
  },
];

const MOCK_SEARCH_SOURCES: SearchSource[] = [
  {
    key: "s-1",
    domain: "scholar.example.edu",
    title: "질적 연구 인터뷰 비교 기준 설계 안내",
  },
  {
    key: "s-2",
    domain: "journal.example.org",
    title: "참여자 경험 기록의 세부 수준 분류 사례",
  },
  {
    key: "s-3",
    domain: "docs.margin.example",
    title: "제7차 지도 미팅 받아쓴 글 요약 (문서 예시)",
  },
];

const SELECTOR_MODELS: ModelOption[] = [
  {
    id: "neon",
    name: "Gemini 4 Neon",
    description: "긴 원고와 근거 비교에 균형 있게 답해요",
    efforts: [
      { id: "low", label: "Low", hint: "핵심만 짧고 빠르게 답해요." },
      { id: "medium", label: "Medium", hint: "근거를 정리해 균형 있게 답해요." },
      {
        id: "high",
        label: "High",
        hint: "긴 원고와 비교 기준을 깊게 살펴봐요.",
      },
    ],
    defaultEffort: "medium",
  },
  {
    id: "hydrogen",
    name: "Gemini 4 Hydrogen",
    description: "짧은 요약과 빠른 확인에 알맞아요",
    efforts: [
      { id: "low", label: "Low", hint: "바로 확인하고 짧게 답해요." },
      { id: "medium", label: "Medium", hint: "주요 기록을 짚어 정리해요." },
    ],
    defaultEffort: "low",
  },
  {
    id: "carbon",
    name: "Gemini 4 Carbon",
    description: "현재 계정에서 잠시 사용할 수 없어요",
    efforts: [
      { id: "medium", label: "Medium", hint: "심층 검토에 맞춰 답해요." },
      { id: "high", label: "High", hint: "복잡한 연구 설계를 길게 검토해요." },
    ],
    defaultEffort: "high",
    disabled: true,
  },
];

/* ═════════════════════════ 1. AI Prompt ═════════════════════════ */

function AIPromptDoc() {
  const [heroDraft, setHeroDraft] = useState("");
  const [heroCommand, setHeroCommand] = useState<PromptCommand | null>(null);
  const [lastAction, setLastAction] = useState(
    "입력칸에 ‘/’를 적거나 질문을 보내 중단 버튼 전환을 확인해 보세요.",
  );

  return (
    <>
      <div className="dsd-koa-stage-open dsd-koa-tall-stage">
        <Preview
          stack
          scale={1.15}
          minHeight={300}
          caption={lastAction}
          code={`<AIPrompt
  className="max-w-none py-0"
  headerText=""
  models={[
    { name: "Gemini 4 Neon", efforts: ["Low", "Medium", "High"], defaultEffort: "Medium" },
  ]}
  commands={commands}
  placeholder="다음 미팅 전에 끝낼 일이 뭐가 있지? (/ 로 요청 종류 열기)"
  onSubmit={async (value, model, options) => {
    await sendMockQuestion(value, model, options.signal);
  }}
/>`}
        >
          <div className="dsd-koa-stage-stack">
            <div className="dsd-koa-stage-box">
              <AIPrompt
                className="max-w-none py-0"
                headerText=""
                models={PROMPT_MODELS}
                defaultModel="Gemini 4 Neon"
                commands={PROMPT_COMMANDS}
                value={heroDraft}
                onValueChange={setHeroDraft}
                selectedCommand={heroCommand}
                onCommandChange={(cmd) => {
                  if (cmd?.shortcut) {
                    setLastAction(
                      `‘/${cmd.label}’ 바로가기를 눌렀어요. 입력칸을 비우지 않고 자료 화면을 열어요.`,
                    );
                    toast.info(`‘/${cmd.label}’ 바로가기 화면을 열어요.`);
                    return;
                  }
                  setHeroCommand(cmd);
                }}
                placeholder="다음 미팅 전에 끝낼 일이 뭐가 있지? (/ 로 요청 종류 열기)"
                onSubmit={async (value, model, options) => {
                  setLastAction(
                    `가상 응답을 기다리는 중이에요 (${model} · ${options.effort ?? "깊이 없음"}). Esc나 중단 버튼으로 멈출 수 있어요.`,
                  );
                  await waitForSignal(1600, options.signal);
                  if (!options.signal.aborted) {
                    setLastAction(
                      `“${value}” 가상 전송을 마쳤어요. 실제 AI 호출은 일어나지 않았어요.`,
                    );
                  }
                }}
                onStop={() => {
                  setLastAction("답변을 중단하고 입력칸으로 초점을 돌렸어요.");
                }}
              />
            </div>
            <div className="dsd-koa-controls">
              <Button
                size="xs"
                variant="outline"
                onClick={() => {
                  setHeroCommand(null);
                  setHeroDraft("/");
                }}
              >
                / 명령 열기
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => {
                  setHeroCommand(PROMPT_COMMANDS[0]);
                  setHeroDraft("제7차 미팅 받아쓴 글에서 교수님 피드백만 뽑아 줘");
                }}
              >
                미팅 정리 예시 채우기
              </Button>
            </div>
          </div>
        </Preview>
      </div>

      <DocSection
        title="구성"
        description="상단 트레이와 머리 띠, 자동 높이 입력칸, 하단 도구·모델 줄, 전송·중단 버튼 네 구역으로 이루어져요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram is-full">
              <PinRail pins={[1, 2]} align="around" />
              <div className="dsd-koa-anatomy-wrap">
                <AIPrompt
                  className="max-w-none py-0"
                  headerText="추천 · Gemini 4 Neon · 긴 원고 비교에 알맞아요"
                  headerAction="시도하기"
                  promotedModel="Gemini 4 Neon"
                  models={PROMPT_MODELS}
                  defaultModel="Gemini 4 Hydrogen"
                  selectedCommand={PROMPT_COMMANDS[0]}
                  onCommandChange={noop}
                  commands={[]}
                  value="지난 7차 미팅 받아쓴 글에서 수정 사항을 정리해 줘"
                  onValueChange={noop}
                  onSubmit={noop}
                />
              </div>
              <PinRail pins={[3, 4]} position="bottom" align="between" />
            </div>
          }
          parts={[
            "머리 띠·트레이(header · selectedCommand · tray: 머리 띠가 있을 때만 바깥 회색 판 rounded-24가 감싸고, 명령 알약 높이 32px와 첨부 칩을 입력칸 위에 놓아요)",
            "자동 높이 입력칸(Textarea: 최소 56px에서 최대 280px까지 줄에 맞춰 자라고 최대 2,000자까지 입력받아요)",
            "첨부·모델·깊이 줄(attachControl · modelControls: 32px 첨부 버튼, 모델 메뉴, 3px 신호 막대형 답변 깊이 메뉴가 한 줄에 놓여요)",
            "전송·중단 버튼(SendButton, 32×32px: 글이나 파일이 있으면 켜지고, 응답 중에는 같은 자리에서 중단 버튼으로 바뀌어요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 AIPrompt(src/components/kokonut/ai-prompt.tsx)가 제공하는 머리 띠, 트레이·슬래시 명령, 응답 중·비활성 상태예요."
      >
        <div className="dsd-koa-stage-open">
          <PropertyBlock
            title="머리 띠 (header · headerText)"
            description="header와 headerText가 비어 있으면 바깥 회색 판 없이 입력칸 하나만 그려요. 추천 모델이나 선택한 요청 설명을 띄울 때만 36px 머리 띠가 붙어요."
            stack
            minHeight={220}
            items={[
              {
                label: 'headerText="" (머리 띠 없이 입력칸만 · 원본 기본값은 영어 홍보 문구라 마진은 빈 값을 넘겨요)',
                node: (
                  <AIPrompt
                    className="max-w-none py-0"
                    headerText=""
                    models={PROMPT_MODELS}
                    commands={[]}
                    placeholder="다음 미팅 전에 끝낼 일이 뭐가 있지?"
                    onSubmit={noop}
                  />
                ),
              },
              {
                label: "PromoHeader 표시 (추천 모델 안내 띠)",
                node: (
                  <AIPrompt
                    className="max-w-none py-0"
                    headerText="추천 · Gemini 4 Neon · 긴 원고와 근거 비교에 알맞아요"
                    headerAction="시도하기"
                    promotedModel="Gemini 4 Neon"
                    defaultModel="Gemini 4 Hydrogen"
                    models={PROMPT_MODELS}
                    commands={[]}
                    placeholder="2장 선행연구 비교 기준을 점검해 줘"
                    onSubmit={noop}
                  />
                ),
              },
            ]}
          />
        </div>

        <div className="dsd-koa-stage-open">
          <PropertyBlock
            title="요청 종류 알약 · 트레이 (selectedCommand · tray)"
            description="슬래시 명령을 고르면 파란 CommandPill이 트레이에 붙어요. 마진은 tray 슬롯에 FileUploadRow(첨부 파일)와 연구 기록 칩을 함께 그려요."
            stack
            minHeight={220}
            items={[
              {
                label: "selectedCommand + tray 첨부 파일",
                node: (
                  <AIPrompt
                    className="max-w-none py-0"
                    headerText=""
                    models={PROMPT_MODELS}
                    commands={[]}
                    selectedCommand={PROMPT_COMMANDS[1]}
                    onCommandChange={noop}
                    tray={
                      <FileUploadRow
                        as="li"
                        name="2장_선행연구_비교_v3.pdf"
                        size={1_840_000}
                        state={{ kind: "done", label: "첨부됨" }}
                        onRemove={noop}
                      />
                    }
                    placeholder="점검할 문단이나 교수님 피드백 기준을 적어 주세요"
                    onSubmit={noop}
                  />
                ),
              },
            ]}
          />
        </div>

        <PropertyBlock
          title="응답 중 · 비활성 상태 (busy · disabled)"
          description="busy가 켜지면 전송 버튼이 중단 버튼으로 바뀌고 placeholder가 ‘답변 중 · Esc 중단 또는 다음 질문’으로 전환돼요. disabled는 AI 미연결이나 파일 올리기 중 입력을 잠가요."
          stack
          minHeight={240}
          items={[
            {
              label: "busy={true} (응답 중 · 중단 또는 다음 질문 대기)",
              node: (
                <AIPrompt
                  className="max-w-none py-0"
                  headerText=""
                  models={PROMPT_MODELS}
                  commands={[]}
                  busy
                  onStop={() => toast.info("예시 응답을 중단했어요.")}
                  onSubmit={noop}
                />
              ),
            },
            {
              label: "disabled={true} (AI 미연결 · 올리기 진행 중)",
              node: (
                <AIPrompt
                  className="max-w-none py-0"
                  headerText=""
                  models={PROMPT_MODELS}
                  commands={[]}
                  disabled
                  placeholder="파일을 올리는 동안 잠시 기다려 주세요"
                  onSubmit={noop}
                />
              ),
            },
          ]}
        />

        <SubHead>마진에서 원본과 달라진 점</SubHead>
        <ReflowTable
          head={["항목", "원본 Kokonut UI", "마진 적용 (실제 코드 기준)"]}
          rows={[
            [
              "폭과 배치",
              "max-w-lg(512px) 고정 카드",
              "ResearchAssistant.tsx에서 className='max-w-none py-0'으로 오른쪽 사이드 창 폭에 맞춰요.",
            ],
            [
              "모델 · 깊이 선택",
              "내장 ModelMenu · EffortMenu",
              "modelControls 슬롯에 AIModelSelector를 연결해 모델과 답변 깊이를 단추 하나에서 골라요.",
            ],
            [
              "첨부 · 음성 연결",
              "단일 + 파일 <input>",
              "attachControl 슬롯에 ComposerAttachMenu를 꽂아 파일 첨부·음성 입력·자료 붙이기를 한곳에서 열어요.",
            ],
            [
              "슬래시 검색 · 바로가기",
              "영문 부분 일치만 지원",
              "한글 초성 검색(koreanScore)을 붙였고, shortcut: true 명령(/논문 찾기 등)은 입력칸을 비우지 않고 화면만 열어요.",
            ],
            [
              "머리 띠 배경",
              "항상 바깥 회색 판 표시",
              "header와 headerText가 비어 있으면 바깥 회색 판을 숨기고 불투명 입력칸 하나만 남겨요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="기본 질문을 쓸 때 사용해요. 마진은 모델과 깊이를 단추 하나로 모으고 첨부와 음성 동작을 연결해요."
      >
        <SubHead>입력 모드 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "기본 자유 질문",
              variant: <code>headerText=""</code>,
              count: "사이드 창 1개",
              usage: "이 연구의 기록 전체를 바탕으로 바로 질문할 때",
            },
            {
              level: "요청 종류 선택",
              variant: <code>selectedCommand</code>,
              count: "질문당 1개",
              usage: "/미팅 정리, /원고 점검처럼 정리 목적을 알약으로 고정할 때",
            },
            {
              level: "바로가기 명령",
              variant: <code>shortcut: true</code>,
              count: "목록 안 보조",
              usage: "/논문 찾기처럼 AI 호출 없이 다른 화면을 바로 열 때",
            },
            {
              level: "응답 중 후속 질문",
              variant: (
                <>
                  <code>busy</code> + <code>onQueue</code>
                </>
              ),
              count: "대기 줄 연결",
              usage: "답변을 기다리면서 다음 질문을 미리 적어 대기 줄에 쌓을 때",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsd-koa-dodont-box">
              <AIPrompt
                className="max-w-none py-0"
                headerText=""
                models={[PROMPT_MODELS[0]]}
                commands={[]}
                placeholder="다음 미팅 전에 끝낼 일을 정리해 줘"
                onSubmit={noop}
              />
            </div>
          }
          doText="기본 질문 화면은 입력칸 하나에 집중하고, 이 연구의 기록은 자동으로 전부 읽어요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">읽을 기록 먼저 고르기 (3/18 선택됨)</span>
              <div className="dsd-koa-dodont-chips">
                <Badge>제7차 미팅 ✓</Badge>
                <Badge>2장 원고 ✓</Badge>
                <Badge>피드백 4건 ✓</Badge>
              </div>
              <p className="dsd-koa-dodont-meta">
                질문하기 전에 읽을 기록을 하나씩 골라 주세요.
              </p>
            </div>
          }
          dontText="질문 전에 읽을 기록을 고르는 선택 화면을 입력창 위에 따로 두지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-koa-dodont-box">
              <AIPrompt
                className="max-w-none py-0"
                headerText=""
                models={[PROMPT_MODELS[2]]}
                defaultModel="Gemini Fast"
                commands={[]}
                placeholder="답변 깊이 없는 모델은 깊이 버튼을 숨겨요"
                onSubmit={noop}
              />
            </div>
          }
          doText="모델에 efforts가 없으면 답변 깊이 버튼을 자동으로 숨겨 실제 지원하는 설정만 보여 줘요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">지원하지 않는 깊이 표시</span>
              <div className="dsd-koa-dodont-chips">
                <Badge>Gemini Fast</Badge>
                <Badge tone="negative">High (미지원)</Badge>
              </div>
              <p className="dsd-koa-dodont-meta">
                모델이 지원하지 않는 단계나 미연결 가짜 모델을 선택지에 채우지 않아요.
              </p>
            </div>
          }
          dontText="실제 모델이 지원하지 않는 깊이 단계나 임시 모델 이름을 만들어 넣지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <ReflowTable
          head={["항목", "실제 구현 기준"]}
          rows={[
            [
              "한글 IME 조합",
              "isImeComposing(e)을 확인해 한글 조합 중 Enter를 눌렀을 때 질문이 중간에 전송되지 않아요.",
            ],
            [
              "키보드 단축키",
              "‘/’로 명령 목록을 열고 ↑·↓ 이동, Enter·Tab 선택, Esc 닫기·응답 중단을 지원해요. 빈 칸에서 ↑는 직전 질문 불러오기, Backspace는 명령 알약 해제예요.",
            ],
            [
              "낭독 이름 · 목록 연결",
              "입력칸에 aria-label='연구 도우미에게 질문'과 aria-autocomplete='list'를 두고, 명령 목록 열림 시 aria-controls · aria-activedescendant를 연결해요.",
            ],
            [
              "대체 첨부 · 동작 줄이기",
              "끌어 놓기·붙여넣기 외 키보드용 파일 선택 버튼을 제공해요. useReducedMotion()과 터치 16px(pointer: coarse) 규칙으로 자동 확대를 막아요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "patterns/assistant-input",
              title: "연구 도우미 입력창",
              description: "입력창·슬래시 명령·첨부·모델 선택 전체 업무 흐름",
            },
            {
              route: "components/ai-input-search",
              title: "AI Input Search",
              description: "요청 종류 띠와 검색 근거 목록을 함께 쓰는 입력창",
            },
            {
              route: "components/ai-message-queue",
              title: "AI Message Queue",
              description: "응답 중 다음 질문을 쌓아 순서를 바꾸는 대기 줄",
            },
            {
              route: "components/ai-model-selector",
              title: "AI Model Selector",
              description: "설정과 작업대에서 모델과 답변 깊이를 고르는 선택기",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "연구 도우미 사이드 창 입력창",
              file: "src/pages/ResearchAssistant.tsx",
            },
            {
              where: "입력창 위 추천 띠(PromoHeader)",
              file: "src/components/ai/AIComposerBanner.tsx",
            },
            {
              where: "받침 윗줄의 요청·기록 칩(strip)",
              file: "src/components/ai/ComposerCommands.tsx",
            },
            {
              where: "모델·깊이 단추(modelControls) · 첨부 메뉴(attachControl)",
              file: "src/components/ai/AIModelSelector.tsx · ComposerAttachMenu.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import AIPrompt from "@/components/kokonut/ai-prompt";

<AIPrompt
  className="max-w-none py-0"
  headerText=""
  models={[{ name: "Gemini 4 Neon", efforts: ["Low", "Medium", "High"], defaultEffort: "Medium" }]}
  commands={commands}
  placeholder="질문을 적거나 / 로 요청 고르기"
  onSubmit={async (value, model, { effort, signal }) => {
    await runResearchQuestion({ value, model, effort, signal });
  }}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ═════════════════════════ 2. AI Input Search ═════════════════════════ */

function AIInputSearchDoc() {
  const [heroValue, setHeroValue] = useState("");
  const [heroTool, setHeroTool] = useState<string | null>("web_search");
  const [statusNote, setStatusNote] = useState(
    "질문을 입력해 보내면 가상 출처 3건이 쌓이고, 완료 후 ‘근거 보기’를 눌러 목록을 펼칠 수 있어요.",
  );

  const runMockSearch = async (
    query: string,
    {
      tool,
      signal,
      onSource,
    }: {
      tool: SearchTool | null;
      model: string;
      files: File[];
      signal: AbortSignal;
      onSource: (source: SearchSource) => void;
    },
  ) => {
    setStatusNote(
      `“${query}” 가상 검색을 진행하고 있어요 (${tool?.label ?? "일반 질문"}). 실제 외부 검색은 호출하지 않아요.`,
    );
    if (tool?.readsSources) {
      for (const source of MOCK_SEARCH_SOURCES) {
        await waitForSignal(320, signal);
        if (signal.aborted) return;
        onSource(source);
      }
      await waitForSignal(240, signal);
    } else {
      await waitForSignal(900, signal);
    }
    if (!signal.aborted) {
      setStatusNote(
        tool?.readsSources
          ? "가상 출처 3건 확인이 끝났어요. 하단 ‘근거 보기’를 눌러 출처 목록을 확인해 보세요."
          : "가상 점검이 끝났어요. 실제 AI나 외부 검색은 호출하지 않았어요.",
      );
    }
  };

  return (
    <>
      <div className="dsd-koa-stage-open dsd-koa-tall-stage">
        <Preview
          stack
          scale={1.15}
          minHeight={320}
          caption={statusNote}
          code={`<AIInputSearch
  placeholder="웹에서 확인할 기준이나 용어를 적어 주세요"
  allowAttachments={false}
  tools={[
    {
      id: "web_search",
      label: "웹 검색",
      activity: "웹 출처를 찾고 있어요",
      hint: "질문만 보내고 공개 웹에서 관련 출처를 찾아요",
      icon: Globe,
      readsSources: true,
      color: "var(--brand)",
    },
  ]}
  defaultTool="web_search"
  models={["Gemini 4 Neon", "Gemini 4 Hydrogen"]}
  defaultModel="Gemini 4 Neon"
  onSearch={mockSearch}
/>`}
        >
          <div className="dsd-koa-stage-stack">
            <div className="dsd-koa-stage-box">
              <AIInputSearch
                className="max-w-none py-0"
                placeholder="질문을 입력하거나 / 로 요청 종류를 골라 주세요"
                allowAttachments={heroTool !== "web_search"}
                tools={SEARCH_TOOLS}
                selectedTool={heroTool}
                onToolChange={setHeroTool}
                value={heroValue}
                onValueChange={setHeroValue}
                models={["Gemini 4 Neon", "Gemini 4 Hydrogen"]}
                defaultModel="Gemini 4 Neon"
                onSearch={runMockSearch}
              />
            </div>
            <div className="dsd-koa-controls">
              <Button
                size="xs"
                variant="outline"
                onClick={() => {
                  setHeroTool("web_search");
                  setHeroValue("질적 연구 인터뷰 코딩 신뢰도 보고 기준");
                }}
              >
                웹 검색 예시 채우기
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => {
                  setHeroTool("read_records");
                  setHeroValue("제7차 미팅에서 교수님이 언급한 비교 기준");
                }}
              >
                연구 기록 예시 채우기
              </Button>
            </div>
          </div>
        </Preview>
      </div>

      <DocSection
        title="구성"
        description="상단 요청 종류 띠, 중앙 질문 입력 카드, 하단 도구·모델·전송 줄, 실행 뒤 열리는 근거 추적 줄로 구성돼요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram is-full">
              <PinRail pins={[1, 2]} align="around" />
              <div className="dsd-koa-anatomy-wrap">
                <AIInputSearch
                  className="max-w-none py-0"
                  placeholder="웹에서 확인할 기준이나 용어를 적어 주세요"
                  allowAttachments={false}
                  tools={SEARCH_TOOLS}
                  defaultTool="web_search"
                  models={["Gemini 4 Neon"]}
                  defaultModel="Gemini 4 Neon"
                  onSearch={noop}
                />
              </div>
              <PinRail pins={[3, 4]} position="bottom" align="between" />
            </div>
          }
          parts={[
            "요청 종류 띠(ToolHeader, 높이 36px: 선택한 도구의 한 줄 설명·남은 횟수 점과 ‘바꾸기 /’ 버튼을 바깥 회색 판 위쪽에 둬요)",
            "입력 카드(Textarea, 56~200px: 최대 2,000자까지 자동 확장되고, 첨부 허용 시 위에 32px FileChip 줄이 열려요)",
            "도구 알약·모델·전송 버튼(ToolPill은 선택 여부에 따라 폭이 바뀌고, SendStopButton은 ‘질문 보내기 ↵’와 ‘중단’ 사이를 전환해요)",
            "근거 추적 줄(Trace · SourceList: 실행이 시작되면 카드 아래에 출처 아바타 최대 5개, 경과 초, 완료 후 ‘근거 보기’ 펼침 목록이 열려요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 AIInputSearch(src/components/kokonut/ai-input-search.tsx)의 요청 종류, 첨부 허용 여부, 응답 중 상태 옵션이에요."
      >
        <div className="dsd-koa-stage-open">
          <PropertyBlock
            title="요청 종류 선택 (tools · defaultTool · limit)"
            description="도구를 고르면 상단 띠가 도구 설명과 ‘바꾸기 /’로 바뀌고 알약에 해제 × 버튼이 붙어요. limit을 주면 남은 횟수가 점으로 표시돼요."
            stack
            minHeight={240}
            items={[
              {
                label: 'defaultTool="read_records" (남은 횟수 limit=5 표시)',
                node: (
                  <AIInputSearch
                    className="max-w-none py-0"
                    placeholder="찾을 미팅 기록을 적어 주세요"
                    tools={SEARCH_TOOLS}
                    defaultTool="read_records"
                    models={["Gemini 4 Neon"]}
                    defaultModel="Gemini 4 Neon"
                    onSearch={noop}
                  />
                ),
              },
              {
                label: "defaultTool={null} (요청 종류 미선택)",
                node: (
                  <AIInputSearch
                    className="max-w-none py-0"
                    placeholder="질문을 적거나 / 로 요청 종류를 골라 주세요"
                    tools={SEARCH_TOOLS}
                    defaultTool={null}
                    models={["Gemini 4 Neon"]}
                    defaultModel="Gemini 4 Neon"
                    onSearch={noop}
                  />
                ),
              },
            ]}
          />
        </div>

        <PropertyBlock
          title="첨부 제한 · 실행 중 상태 (allowAttachments · busy)"
          description="웹 검색처럼 질문만 보내야 할 때는 allowAttachments={false}로 + 버튼과 붙여넣기 첨부를 막아요. busy={true}에서는 전송 버튼이 ‘중단’으로 바뀌어요."
          stack
          minHeight={240}
          items={[
            {
              label: "allowAttachments={false} (웹 검색: 질문만 전송)",
              node: (
                <AIInputSearch
                  className="max-w-none py-0"
                  allowAttachments={false}
                  placeholder="웹 검색에는 질문만 보내요"
                  tools={SEARCH_TOOLS}
                  defaultTool="web_search"
                  models={["Gemini 4 Neon"]}
                  defaultModel="Gemini 4 Neon"
                  onSearch={noop}
                />
              ),
            },
            {
              label: "busy={true} (실행 중 · 중단 버튼 전환)",
              node: (
                <AIInputSearch
                  className="max-w-none py-0"
                  allowAttachments={false}
                  busy
                  placeholder="응답을 기다리고 있어요"
                  tools={SEARCH_TOOLS}
                  defaultTool="web_search"
                  models={["Gemini 4 Neon"]}
                  defaultModel="Gemini 4 Neon"
                  onSearch={noop}
                />
              ),
            },
          ]}
        />

        <SubHead>마진에서 원본과 달라진 점</SubHead>
        <ReflowTable
          head={["항목", "원본 Kokonut UI", "마진 적용 (실제 코드 기준)"]}
          rows={[
            [
              "웹 검색 첨부 차단",
              "항상 파일 첨부 허용",
              "allowAttachments prop을 추가해 웹 검색 모드에서 + 버튼과 클립보드 파일 붙여넣기를 막아요.",
            ],
            [
              "웹·기록 추적 문구 분기",
              "단일 영문 Reading sources",
              "tool.id === 'web_search'일 때 ‘웹 출처 N개를 확인했어요’, 일반 기록일 때 ‘기록 N개를 읽었어요’로 나눠 적어요.",
            ],
            [
              "외부 상태 제어",
              "비제어 내부 state 중심",
              "value · selectedTool · selectedModel · busy · onQueue · leadingControl · modelControls 제어 props를 추가했어요.",
            ],
            [
              "현재 화면 배치",
              "단독 검색 입력창",
              "현재 ResearchAssistant.tsx는 일반·웹 질문을 AIPrompt 하나로 통합해 쓰고, 이 부품은 검색 출처 추적 기준 부품으로 유지해요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="요청 종류를 고르거나 근거를 읽을 때 사용해요. 웹 검색에는 질문만 보내요."
      >
        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsd-koa-dodont-box">
              <AIInputSearch
                className="max-w-none py-0"
                allowAttachments={false}
                placeholder="공개 웹에서 확인할 용어나 기준을 적어 주세요"
                tools={[SEARCH_TOOLS[0]]}
                defaultTool="web_search"
                models={["Gemini 4 Neon"]}
                defaultModel="Gemini 4 Neon"
                onSearch={noop}
              />
            </div>
          }
          doText="웹 검색에서는 allowAttachments={false}로 첨부를 끄고 질문 문장만 보내요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">웹 검색에 비공개 자료 포함</span>
              <div className="dsd-koa-dodont-chips">
                <Badge tone="active">웹 검색</Badge>
                <Badge tone="negative">미팅_녹취_원본.pdf</Badge>
                <Badge tone="negative">이전 대화 6건</Badge>
              </div>
              <p className="dsd-koa-dodont-meta">
                비공개 연구 기록·첨부 파일·개인 지침을 외부 웹 검색 요청에 섞어 보내지 않아요.
              </p>
            </div>
          }
          dontText="웹 검색에 연구 기록이나 첨부 파일, 이전 대화를 함께 전송하지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">확인된 출처만 Trace에 표시</span>
              <p className="dsd-koa-dodont-meta">
                웹 출처 3개를 확인했어요 · 1초 · [근거 보기]
              </p>
              <p className="dsd-koa-dodont-meta">
                반환된 출처가 없으면 ‘웹 출처가 반환되지 않았어요’라고 사실대로 알려요.
              </p>
            </div>
          }
          doText="onSearch가 실제로 받은 출처만 onSource로 넘겨 하단 Trace와 목록에 쌓아요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">임의 출처·가상 검색 지연</span>
              <p className="dsd-koa-dodont-meta">
                추천 문서 5건 분석 중… (서버 응답 전 임의 출처 아바타 생성)
              </p>
            </div>
          }
          dontText="서버가 돌려주지 않은 출처나 가짜 검색 지연 애니메이션을 실제 화면에 만들지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <ReflowTable
          head={["항목", "실제 구현 기준"]}
          rows={[
            [
              "키보드 빠른 선택",
              "빈 칸에서 ‘/’로 요청 종류 메뉴를 열고, 메뉴가 열려 있을 때 숫자 키 1~N으로 도구를 바로 골라요. 빈 칸 Backspace는 선택 도구를 해제해요.",
            ],
            [
              "한글 조합 · 초점 복귀",
              "e.nativeEvent.isComposing으로 조합 중 Enter 제출을 막고, 메뉴를 닫거나 파일 칩을 지우면 입력칸으로 초점을 돌려줘요.",
            ],
            [
              "상태 알림 · 펼침 연결",
              "<output aria-live='polite'>가 진행·완료·중단 상태를 읽고, ‘근거 보기’ 버튼에 aria-controls와 aria-expanded를 연결해요.",
            ],
            [
              "동작 줄이기 · 좁은 폭",
              "<MotionConfig reducedMotion='user'>를 적용하고, sm 미만 좁은 폭에서는 모델 계열 이름과 아이콘만 남겨 한 줄이 넘치지 않게 해요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/ai-prompt",
              title: "AI Prompt",
              description: "일반 질문과 슬래시 명령에 쓰는 연구 도우미 기본 입력창",
            },
            {
              route: "components/ai-citations",
              title: "AI Citations",
              description: "답변 문장 옆에 근거 번호와 출처 미리보기를 붙이는 부품",
            },
            {
              route: "components/ai-tool-calls",
              title: "AI Tool Calls",
              description: "답변 위에 실행한 작업 한 줄과 펼침 목록을 보여 주는 부품",
            },
            {
              route: "patterns/assistant-input",
              title: "연구 도우미 입력창",
              description: "연구 도우미 입력과 요청 종류 선택 전체 패턴",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "지금은 그리는 화면이 없어요(ResearchAssistant.tsx에 import만 남아 있고, 웹 검색은 AIPrompt로 처리해요)",
              file: "src/pages/ResearchAssistant.tsx",
            },
            {
              where: "원본 이식 및 패딩 토큰 적용 부품",
              file: "src/components/kokonut/ai-input-search.tsx",
            },
            {
              where: "모델 트리거 유리 렌즈 스타일(.glass-model-trigger)",
              file: "src/design/glass-overlays.css",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import { Globe } from "lucide-react";
import AIInputSearch from "@/components/kokonut/ai-input-search";

<AIInputSearch
  placeholder="웹에서 확인할 기준을 적어 주세요"
  allowAttachments={false}
  tools={[
    {
      id: "web_search",
      label: "웹 검색",
      activity: "웹 출처를 찾고 있어요",
      icon: Globe,
      readsSources: true,
      color: "var(--brand)",
    },
  ]}
  defaultTool="web_search"
  models={["Gemini 4 Neon"]}
  defaultModel="Gemini 4 Neon"
  onSearch={async (query, { onSource, signal }) => {
    await runWebSearch(query, { onSource, signal });
  }}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ═════════════════════════ 3. AI Message Queue ═════════════════════════ */

const INITIAL_QUEUE: QueuedMessage[] = [
  { id: "q-next", text: "다음 미팅 전에 끝낼 일이 뭐가 있지?" },
  { id: "q-feedback", text: "2장 비교 기준 피드백을 어떻게 고치면 좋을까?" },
  { id: "q-decision", text: "지난 6차 미팅 결정 사항만 3줄로 정리해 줘" },
];

function AIMessageQueueDoc() {
  const [queue, setQueue] = useState<QueuedMessage[]>(INITIAL_QUEUE);
  const [paused, setPaused] = useState(false);
  const [note, setNote] = useState(
    "손잡이를 끌어 순서를 바꾸거나 연필·위 화살표·닫기 아이콘으로 편집·즉시 전송·삭제를 시험해 보세요.",
  );
  const [propQueue, setPropQueue] = useState<QueuedMessage[]>([
    { id: "p-1", text: "교수님 검토 요청 첫 장 요약 문구 다듬어 줘" },
    { id: "p-2", text: "표 2-1 출처 누락된 곳만 목록으로 뽑아 줘" },
  ]);

  const removeFromHero = (id: string) =>
    setQueue((items) => items.filter((item) => item.id !== id));

  return (
    <>
      <Preview
        stack
        scale={1.15}
        minHeight={300}
        caption={note}
        code={`<QueueList
  queue={queue}
  paused={false}
  progress={0}
  onMoved={(text, position) => toast.info(\`\${text}을(를) \${position}번째로 옮겼어요.\`)}
  onReorder={setQueue}
  onEdit={(id, text) => editQueued(id, text)}
  onRemove={(id) => removeQueued(id)}
  onSendNow={(item) => sendQueuedNow(item.id)}
  onClear={() => setQueue([])}
  onResume={() => setPaused(false)}
/>`}
      >
        <div className="dsd-koa-stage-stack">
          <div className="dsd-koa-stage-box">
            <div className="dsd-koa-queue-shell">
              <QueueList
                queue={queue}
                paused={paused}
                progress={0}
                onMoved={(text, position) =>
                  setNote(`“${text}” 질문을 ${position}번째로 옮겼어요.`)
                }
                onReorder={setQueue}
                onEdit={(id, text) => {
                  setQueue((items) =>
                    items.map((item) =>
                      item.id === id ? { ...item, text } : item,
                    ),
                  );
                  setNote(`대기 질문을 “${text}”(으)로 고쳤어요.`);
                }}
                onRemove={(id) => {
                  removeFromHero(id);
                  setNote("대기 줄에서 질문을 뺐어요.");
                }}
                onSendNow={(item) => {
                  removeFromHero(item.id);
                  setNote(`“${item.text}” 질문을 지금 바로 보내도록 전환했어요.`);
                }}
                onClear={() => {
                  setQueue([]);
                  setNote("대기 줄을 비웠어요.");
                }}
                onResume={() => {
                  setPaused(false);
                  setNote("일시 중지를 풀고 다음 질문부터 이어서 보내요.");
                }}
              />
              <div className="dsd-koa-queue-foot">
                <span>
                  {queue.length > 0
                    ? "답변 중 · Enter로 다음 질문 추가"
                    : "대기 중인 질문이 없어요"}
                </span>
                <span>{paused ? "일시 중지됨" : "대기 줄 준비"}</span>
              </div>
            </div>
          </div>
          <div className="dsd-koa-controls">
            <Button
              size="xs"
              variant="outline"
              onClick={() => setPaused((v) => !v)}
            >
              {paused ? "계속 보내기 상태로" : "일시 중지 보기"}
            </Button>
            <Button
              size="xs"
              variant="outline"
              onClick={() =>
                setQueue((items) => [
                  ...items,
                  {
                    id: `q-${Date.now()}`,
                    text: "참고문헌 APA 표기 누락을 확인해 줘",
                  },
                ])
              }
            >
              질문 추가
            </Button>
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                setQueue(INITIAL_QUEUE);
                setPaused(false);
              }}
            >
              예시 초기화
            </Button>
          </div>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="대기 줄 머리 줄, 드래그·키보드 순서 손잡이, 질문 본문과 첫 행 진행선, 행별 편집·즉시 전송·삭제 아이콘으로 구성돼요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram is-full">
              <PinRail pins={[1, 2]} align="between" />
              <div className="dsd-koa-queue-shell">
                <QueueList
                  queue={INITIAL_QUEUE.slice(0, 2)}
                  paused={false}
                  progress={0.6}
                  onMoved={noop}
                  onReorder={noop}
                  onEdit={noop}
                  onRemove={noop}
                  onSendNow={noop}
                  onClear={noop}
                  onResume={noop}
                />
              </div>
              <PinRail pins={[3, 4]} position="bottom" align="between" />
            </div>
          }
          parts={[
            "대기 줄 머리 줄(높이 24px: ‘대기 중 N’ 또는 ‘대기 줄 일시 중지 N’, 재개 버튼, 오른쪽 ‘비우기’ 버튼이 놓여요)",
            "순서 손잡이·번호(GripVertical 24×24px + 순번: 포인터 드래그와 키보드 ↑·↓로 순서를 옮겨요)",
            "질문 행·진행선(행 높이 32px: 한 줄 말줄임 본문을 편집 모드로 바꿀 수 있고, 첫 행 바닥 1px 선이 progress 0~1을 표시해요)",
            "행 동작 아이콘(편집 · 지금 보내기 · 삭제, 각 24×24px: 호버·포커스 시 나타나고 터치 기기에서는 항상 보여요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 QueueList(src/components/kokonut/ai-message-queue.tsx)가 제공하는 대기 상태, 일시 중지, 진행선, 인라인 편집·순서 변경 콜백이에요."
      >
        <PropertyBlock
          title="대기 상태 · 일시 중지 · 진행선 (paused · progress)"
          description="paused={true}이면 머리가 ‘대기 줄 일시 중지’와 ‘계속 보내기’ 버튼으로 바뀌고 첫 행 진행선이 꺼져요. 마진 앱에서는 서버 진행률이 없어 progress={0}을 써요."
          stack
          minHeight={260}
          items={[
            {
              label: "paused={false} · progress={0} (마진 기본 대기 줄)",
              node: (
                <div className="dsd-koa-queue-shell">
                  <QueueList
                    queue={INITIAL_QUEUE.slice(0, 2)}
                    paused={false}
                    progress={0}
                    onMoved={noop}
                    onReorder={noop}
                    onEdit={noop}
                    onRemove={noop}
                    onSendNow={noop}
                    onClear={noop}
                    onResume={noop}
                  />
                </div>
              ),
            },
            {
              label: "paused={false} · progress={0.65} (원본 진행선 표시)",
              node: (
                <div className="dsd-koa-queue-shell">
                  <QueueList
                    queue={INITIAL_QUEUE.slice(0, 2)}
                    paused={false}
                    progress={0.65}
                    onMoved={noop}
                    onReorder={noop}
                    onEdit={noop}
                    onRemove={noop}
                    onSendNow={noop}
                    onClear={noop}
                    onResume={noop}
                  />
                </div>
              ),
            },
            {
              label: "paused={true} (일시 중지 · ‘계속 보내기’ 노출)",
              node: (
                <div className="dsd-koa-queue-shell">
                  <QueueList
                    queue={INITIAL_QUEUE.slice(0, 2)}
                    paused
                    progress={0}
                    onMoved={noop}
                    onReorder={noop}
                    onEdit={noop}
                    onRemove={noop}
                    onSendNow={noop}
                    onClear={noop}
                    onResume={() => toast.info("대기 줄을 다시 이어서 보내요.")}
                  />
                </div>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="인라인 편집 · 순서 변경 (onEdit · onReorder)"
          description="행에 마우스를 올리거나 초점을 맞춰 연필 아이콘을 누르면 그 자리에서 바로 고칠 수 있어요. Enter로 저장, Esc로 취소해요."
          stack
          minHeight={180}
          items={[
            {
              label: "실시간 편집·순서 변경 시험",
              node: (
                <div className="dsd-koa-queue-shell">
                  <QueueList
                    queue={propQueue}
                    paused={false}
                    progress={0}
                    onMoved={(text, pos) =>
                      toast.info(`${text}을(를) ${pos}번째로 옮겼어요.`)
                    }
                    onReorder={setPropQueue}
                    onEdit={(id, text) =>
                      setPropQueue((items) =>
                        items.map((item) =>
                          item.id === id ? { ...item, text } : item,
                        ),
                      )
                    }
                    onRemove={(id) =>
                      setPropQueue((items) =>
                        items.filter((item) => item.id !== id),
                      )
                    }
                    onSendNow={(item) =>
                      toast.info(`“${item.text}” 즉시 전송 요청`)
                    }
                    onClear={() => setPropQueue([])}
                    onResume={noop}
                  />
                </div>
              ),
            },
          ]}
        />

        <SubHead>마진에서 원본과 달라진 점</SubHead>
        <ReflowTable
          head={["항목", "원본 Kokonut UI", "마진 적용 (실제 코드 기준)"]}
          rows={[
            [
              "부품 분리 사용",
              "대화창·입력칸이 합쳐진 AIMessageQueue(max-w-md)",
              "QueueList만 export해 ComposerQueue(ComposerCommands.tsx)로 감싸 AIPrompt 위에 붙여요.",
            ],
            [
              "진행선 값",
              "단계 비율 (step + 1) / steps.length 표시",
              "서버가 세부 진행률을 주지 않으므로 ComposerQueue에서 progress={0}을 넘겨 가짜 진행선을 그리지 않아요.",
            ],
            [
              "순서 이동 알림",
              "내부 sr-only 문구만 갱신",
              "onMoved를 toast.info('{name}을(를) {position}번째로 옮겼어요.')에 연결해 시각·청각 피드백을 함께 줘요.",
            ],
            [
              "요청 메타데이터 유지",
              "id · text만 보관",
              "QueuedQuestion의 mode · webSearch · calendar · contexts를 onReorder 시 원래 id와 다시 합쳐 보존해요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="대기 질문은 보내기 전에 순서를 바꾸거나 고치거나 지울 수 있어요."
      >
        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsd-koa-queue-shell">
              <QueueList
                queue={INITIAL_QUEUE.slice(0, 2)}
                paused={false}
                progress={0}
                onMoved={noop}
                onReorder={noop}
                onEdit={noop}
                onRemove={noop}
                onSendNow={noop}
                onClear={noop}
                onResume={noop}
              />
            </div>
          }
          doText="답변 진행 중에도 다음 질문을 대기 줄에 받고, 진행률이 없으면 progress={0}을 유지해요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">가짜 진행 막대 · 입력 잠금</span>
              <div className="dsd-koa-dodont-bar">
                <span className="dsd-koa-dodont-bar-fill" />
              </div>
              <p className="dsd-koa-dodont-meta">
                응답 중에는 다음 질문을 쓸 수 없고 추정 진행률 68%를 띄워 둠
              </p>
            </div>
          }
          dontText="추정 진행률을 채워 넣거나 응답 중에 다음 질문을 막아 두지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">보내기 전 자유로운 조정</span>
              <ul className="dsd-koa-dodont-list">
                <li>1. 손잡이 드래그 또는 ↑·↓ 키로 우선순위 변경</li>
                <li>2. 연필 아이콘으로 문구 편집 (Enter 저장 · Esc 취소)</li>
                <li>3. 위 화살표로 현재 답변 중단 후 즉시 전송</li>
              </ul>
            </div>
          }
          doText="보내기 전 편집·순서 이동·즉시 전송·삭제를 모두 열어 사용자가 실행 시점을 결정하게 해요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">수정 불가 자동 발송</span>
              <p className="dsd-koa-dodont-meta">
                대기 줄에 들어간 질문은 취소나 편집 없이 순서대로 자동 전송돼요.
              </p>
            </div>
          }
          dontText="한 번 대기 줄에 넣은 질문을 지우거나 고치지 못하게 막지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <ReflowTable
          head={["항목", "실제 구현 기준"]}
          rows={[
            [
              "키보드 순서 이동",
              "손잡이 버튼(aria-label='{text} 순서 이동 · 화살표로 옮겨요')에서 ↑·↓ 키로 순서를 바꾸고 onMoved로 이동 위치를 알려요.",
            ],
            [
              "인라인 편집과 초점",
              "편집 시작 시 입력칸(aria-label='대기 중인 질문 편집')에 자동 초점·전체 선택하고, 한글 조합(isComposing)을 존중하며 Enter 저장·Esc 취소 뒤 편집 버튼으로 초점을 돌려줘요.",
            ],
            [
              "터치 기기 노출",
              "@media (hover: hover)에서만 행 동작 아이콘을 숨기고, 터치 기기에서는 항상 표시하며 입력칸을 16px(text-base)로 맞춰 자동 확대를 막아요.",
            ],
            [
              "동작 줄이기",
              "MOTION_DURATION 토큰(micro 120ms · enter 200ms · exit 160ms)과 <MotionConfig reducedMotion='user'>를 따르고, 동작 줄이기 설정에서 전환을 줄여요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/ai-prompt",
              title: "AI Prompt",
              description: "응답 중 Enter로 대기 줄에 질문을 넘기는 연구 도우미 입력창",
            },
            {
              route: "components/ai-tool-calls",
              title: "AI Tool Calls",
              description: "현재 진행 중인 답변의 작업 상태를 보여 주는 줄",
            },
            {
              route: "components/ai-loading",
              title: "AI Loading",
              description: "응답을 기다리는 동안 대기 상태를 알리는 표시",
            },
            {
              route: "patterns/assistant-input",
              title: "연구 도우미 입력창",
              description: "질문 입력·대기 줄·근거 확인 전체 흐름",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "연구 도우미 입력창 대기 줄(ComposerQueue)",
              file: "src/components/ai/ComposerCommands.tsx",
            },
            {
              where: "연구 도우미 사이드 창",
              file: "src/pages/ResearchAssistant.tsx",
            },
            {
              where: "대기 줄 원본 부품(QueueList)",
              file: "src/components/kokonut/ai-message-queue.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import { QueueList, type QueuedMessage } from "@/components/kokonut/ai-message-queue";

<QueueList
  queue={items}
  paused={false}
  progress={0}
  onMoved={(text, position) => toast.info(\`\${text}을(를) \${position}번째로 옮겼어요.\`)}
  onReorder={setItems}
  onEdit={(id, text) => updateQueuedText(id, text)}
  onRemove={(id) => removeQueuedItem(id)}
  onSendNow={(item) => sendNow(item.id)}
  onClear={() => setItems([])}
  onResume={() => {}}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ═════════════════════════ 4. AI Attachment ═════════════════════════ */

function AIAttachmentDoc() {
  return (
    <>
      <Preview
        scale={1.25}
        minHeight={280}
        caption="보낸 질문 말풍선 바로 위에 오른쪽 정렬로 붙어, 그 질문이 참고한 파일 이름과 확인된 정보만 보여 줘요."
        code={`<MessageFileChips
  files={[
    { kind: "attachments", id: "draft", title: "2장_선행연구_비교.pdf", page: 4 },
    { kind: "attachments", id: "notes", title: "교수님_코멘트_정리.md" },
  ]}
  attachments={[
    { id: "draft", size: 1_840_000 },
    { id: "notes", size: 220_000 },
  ]}
/>`}
      >
        <div className="dsd-koa-turn">
          <MessageFileChips
            files={[
              {
                kind: "attachments",
                id: "draft",
                title: "2장_선행연구_비교.pdf",
                page: 4,
              },
              {
                kind: "attachments",
                id: "notes",
                title: "교수님_코멘트_정리.md",
              },
            ]}
            attachments={[
              { id: "draft", size: 1_840_000 },
              { id: "notes", size: 220_000 },
            ]}
          />
          <p className="dsd-koa-bubble">
            4쪽 비교표에서 교수님 코멘트와 어긋나는 기준이 있는지 확인해 줘
          </p>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="접힌 문서 모양 확장자 뱃지, 한 줄 파일 이름, 실제로 확인된 메타 정보 줄 세 부분으로 구성돼요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram">
              <PinRail pins={[1, 2, 3]} align="around" />
              <MessageFileChips
                files={[
                  {
                    kind: "attachments",
                    id: "anatomy-pdf",
                    title: "2장_선행연구_비교_v3.pdf",
                    page: 4,
                  },
                ]}
                attachments={[{ id: "anatomy-pdf", size: 1_840_000 }]}
              />
            </div>
          }
          parts={[
            "확장자 뱃지(32×40px, 모서리 6px: 8px 접힌 모서리와 대문자 확장자를 --danger-soft 바탕에 표시하고, 확장자가 없거나 4자를 넘으면 FILE을 써요)",
            "파일 이름(13px, medium: 240px 폭 안에서 한 줄 말줄임(truncate)으로 넘침을 막아요)",
            "확인된 메타 정보(11.5px, tabular-nums: 확인된 쪽 수와 MB 크기만 ‘·’로 이어 적고, 둘 다 없으면 ‘첨부 파일’을 보여 줘요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 MessageFileChips(src/pages/assistant/MessageFileChips.tsx)가 files와 attachments 조합에 따라 표시하는 메타 정보와 확장자 규칙이에요."
      >
        <PropertyBlock
          title="확인된 메타 정보 조합 (file.page · attachment.size)"
          description="확인되지 않은 쪽 수나 크기는 비워 두고, 둘 다 없을 때만 기본 문구 ‘첨부 파일’을 표시해요."
          items={[
            {
              label: "쪽 수 + 크기 모두 확인",
              detail: "4쪽 · 1.8 MB",
              node: (
                <MessageFileChips
                  files={[
                    {
                      kind: "attachments",
                      id: "m1",
                      title: "2장_이론적_배경.pdf",
                      page: 4,
                    },
                  ]}
                  attachments={[{ id: "m1", size: 1_840_000 }]}
                />
              ),
            },
            {
              label: "크기만 확인",
              detail: "0.4 MB",
              node: (
                <MessageFileChips
                  files={[
                    {
                      kind: "attachments",
                      id: "m2",
                      title: "인터뷰_받아쓴_글.txt",
                    },
                  ]}
                  attachments={[{ id: "m2", size: 420_000 }]}
                />
              ),
            },
            {
              label: "쪽 수만 확인",
              detail: "12쪽",
              node: (
                <MessageFileChips
                  files={[
                    {
                      kind: "versions",
                      id: "m3",
                      title: "선행연구_초안_v2.pdf",
                      page: 12,
                    },
                  ]}
                  attachments={[]}
                />
              ),
            },
            {
              label: "메타 정보 없음",
              detail: "기본 문구 ‘첨부 파일’",
              node: (
                <MessageFileChips
                  files={[
                    {
                      kind: "attachments",
                      id: "m4",
                      title: "미팅_참고_자료",
                    },
                  ]}
                  attachments={[]}
                />
              ),
            },
          ]}
        />

        <PropertyBlock
          title="확장자 배지 · 긴 한국어 파일명"
          description="파일명 끝 확장자(4자 이하)를 대문자로 뽑고, 확장자가 없거나 길면 FILE을 써요. 칩 너비는 240px(w-60, 최대 85%)로 고정돼 긴 이름은 말줄임 처리돼요."
          items={[
            {
              label: "MD · 긴 한국어 말줄임",
              node: (
                <MessageFileChips
                  files={[
                    {
                      kind: "attachments",
                      id: "long",
                      title:
                        "2026_2학기_제7차_지도미팅_선행연구_비교표_최종본.md",
                    },
                  ]}
                  attachments={[{ id: "long", size: 180_000 }]}
                />
              ),
            },
            {
              label: "확장자 없음 → FILE",
              node: (
                <MessageFileChips
                  files={[
                    {
                      kind: "attachments",
                      id: "noext",
                      title: "참고문헌_목록_정리본",
                    },
                  ]}
                  attachments={[{ id: "noext", size: 95_000 }]}
                />
              ),
            },
          ]}
        />

        <SubHead>마진에서 원본과 달라진 점</SubHead>
        <ReflowTable
          head={["항목", "원본 Kokonut UI", "마진 적용 (실제 코드 기준)"]}
          rows={[
            [
              "파일 구성",
              "ai-attachment.tsx (파일 칩 + 페이지 썸네일·읽기 진행 띠)",
              "보낸 질문 위 FileChip 클래스 모양만 MessageFileChips.tsx로 옮기고, 썸네일·읽기 진행 띠는 만들지 않았어요.",
            ],
            [
              "확인된 정보만 표시",
              "총 쪽 수·추출 진행 상태 예시 포함",
              "file.page와 size > 0으로 확인된 값만 ‘{page}쪽 · {size} MB’로 적고 추정 쪽 수는 넣지 않아요.",
            ],
            [
              "전송 전 트레이 분리",
              "입력창과 대화에 같은 칩 재사용",
              "전송 전 입력창 트레이에서는 파일은 FileUploadRow(삭제·올리기 진행 지원), 연구 기록은 44px 기록 칩(ComposerAttachmentCards)을 써요.",
            ],
            [
              "색상 토큰화",
              "고정 빨강·회색 팔레트",
              "--surface-raised, --danger-soft, --danger, --text, --text-tertiary 토큰으로 치환해 다크 테마에 대응해요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="마진은 원본 FileChip의 모양을 사용해요. 실제로 확인한 쪽 수와 크기만 표시해요."
      >
        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <MessageFileChips
              files={[
                {
                  kind: "attachments",
                  id: "do-1",
                  title: "2장_선행연구_비교.pdf",
                  page: 4,
                },
              ]}
              attachments={[{ id: "do-1", size: 1_200_000 }]}
            />
          }
          doText="확인된 볼 위치(4쪽)와 파일 크기(1.2 MB)만 표시하고, 모르는 정보는 생략해요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">2장_선행연구_비교.pdf</span>
              <p className="dsd-koa-dodont-meta">
                총 18쪽 중 12쪽 읽음 · 67% 분석 완료 (확인되지 않은 추정치)
              </p>
              <div className="dsd-koa-dodont-bar">
                <span className="dsd-koa-dodont-bar-fill" />
              </div>
            </div>
          }
          dontText="확인하지 않은 전체 쪽 수나 임의 읽기 진행 띠를 만들어 채우지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-koa-dodont-box">
              <FileUploadRow
                name="제7차_미팅_첨부.pdf"
                size={2_400_000}
                state={{ kind: "progress", label: "파일 올리는 중", percent: 55 }}
              />
            </div>
          }
          doText="올리기 진행률·삭제·재시도가 필요한 전송 전 자리에는 공용 FileUploadRow를 써요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <MessageFileChips
                files={[
                  {
                    kind: "attachments",
                    id: "dont-upload",
                    title: "제7차_미팅_첨부.pdf",
                  },
                ]}
                attachments={[{ id: "dont-upload", size: 2_400_000 }]}
              />
              <p className="dsd-koa-dodont-meta">
                읽기 전용 FileChip에는 올리기 취소·삭제·재시도 동작이 없어요.
              </p>
            </div>
          }
          dontText="진행 상태나 제거 버튼이 필요한 파일 올리기 자리에는 MessageFileChips를 쓰지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <ReflowTable
          head={["항목", "실제 구현 기준"]}
          rows={[
            [
              "목록 구조와 이름",
              "<ul aria-label='첨부한 파일'>과 <li>로 마크업해 스크린리더가 첨부 파일 개수와 이름을 순서대로 읽어요.",
            ],
            [
              "장식 뱃지 숨김",
              "왼쪽 32×40px 확장자 아이콘 타일에 aria-hidden='true'를 붙여 파일 이름의 확장자가 두 번 읽히지 않게 해요.",
            ],
            [
              "숫자 폭 · 좁은 화면",
              "메타 줄에 tabular-nums를 쓰고, w-60 max-w-[85%]와 min-w-0 truncate로 390px 화면에서도 가로 넘침이 없어요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/file-upload",
              title: "File Upload",
              description: "올리기 진행·오류·다시 시도가 필요한 파일 행 부품",
            },
            {
              route: "components/ai-prompt",
              title: "AI Prompt",
              description: "전송 전 첨부 파일과 기록 칩이 트레이에 놓이는 입력창",
            },
            {
              route: "components/ai-citations",
              title: "AI Citations",
              description: "첨부 파일이 답변 문장의 인용 근거로 연결될 때 쓰는 부품",
            },
            {
              route: "patterns/file-upload",
              title: "파일 올리기 흐름",
              description: "파일 선택부터 올리기 대기열·완료까지 전체 패턴",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "연구 도우미 보낸 질문 위 파일 칩",
              file: "src/pages/assistant/MessageFileChips.tsx",
            },
            {
              where: "연구 도우미 대화 목록",
              file: "src/pages/ResearchAssistant.tsx",
            },
            {
              where: "입력창 트레이(파일은 FileUploadRow, 기록은 칩)",
              file: "src/components/ai/ComposerCommands.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import { MessageFileChips } from "@/pages/assistant/MessageFileChips";

<MessageFileChips
  files={[
    { kind: "attachments", id: "sample", title: "2장_선행연구_비교_v3.pdf", page: 4 },
  ]}
  attachments={[{ id: "sample", size: 1_840_000 }]}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ═════════════════════════ 5. AI Voice ═════════════════════════ */

function VoiceReviewSample({ playback }: { playback: boolean }) {
  const [listening, setListening] = useState(true);
  useEffect(() => {
    setListening(false);
  }, []);
  return (
    <div className="dsd-koa-voice-card">
      <AIVoice
        demo={false}
        listening={listening}
        level={0.42}
        playback={playback}
        onListeningChange={setListening}
        onDiscard={() => toast.info("가상 음성 입력을 버렸어요.")}
        onSend={() => toast.info("받아쓴 글을 질문으로 보내는 예시예요.")}
      />
    </div>
  );
}

function AIVoiceDoc() {
  const [listening, setListening] = useState(true);
  const [level, setLevel] = useState(0.36);
  const [note, setNote] = useState(
    "실제 마이크에 연결하지 않은 가상 음량 예시예요. 정지 버튼을 눌러 ‘버리기 · 보내기’ 확인 단계로 넘겨 보세요.",
  );

  // 문서 미리보기 전용: 마이크 없이 가상 음량 숫자만 부드럽게 흔들어 파형 동작을 보여 줘요.
  useEffect(() => {
    if (!listening) return;
    let step = 0;
    const id = window.setInterval(() => {
      step += 1;
      const wave =
        0.24 +
        0.42 * Math.abs(Math.sin(step * 0.65) * Math.cos(step * 0.27));
      setLevel(wave);
    }, 140);
    return () => window.clearInterval(id);
  }, [listening]);

  return (
    <>
      <Preview
        scale={1.2}
        minHeight={320}
        caption={note}
        code={`<AIVoice
  demo={false}
  stream={dictation.stream}
  error={dictation.message}
  listening={dictation.listening}
  playback={false}
  onListeningChange={(next) => (next ? startVoiceInput() : stopVoiceInput())}
  onDiscard={restoreDraftBeforeVoice}
  onSend={sendTranscribedDraft}
/>`}
      >
        <div className="dsd-koa-stage-stack">
          <div className="dsd-koa-voice-card">
            <AIVoice
              demo={false}
              listening={listening}
              level={level}
              playback={false}
              onListeningChange={(next) => {
                setListening(next);
                setNote(
                  next
                    ? "가상 파형으로 ‘듣고 있어요’ 상태를 보여 줘요. 마이크는 열지 않아요."
                    : "입력 중지를 눌러 확인 단계로 바꿨어요. 마진은 오디오를 저장하지 않아 재생 버튼이 비활성 상태예요.",
                );
              }}
              onDiscard={() => {
                setListening(false);
                setNote("받아쓴 내용을 버리고 대기 상태로 돌아갔어요.");
              }}
              onSend={() => {
                setListening(false);
                setNote("받아쓴 글을 질문으로 보내는 가상 동작을 실행했어요.");
              }}
            />
          </div>
          <div className="dsd-koa-controls">
            <Button
              size="xs"
              variant={listening ? "secondary" : "outline"}
              onClick={() => setListening(true)}
            >
              듣고 있어요 (가상 파형)
            </Button>
            <Button
              size="xs"
              variant={!listening ? "secondary" : "outline"}
              onClick={() => setListening(false)}
            >
              멈춤 · 보내기/버리기
            </Button>
          </div>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="주 버튼과 음량 링, REC 점과 경과 시간, 48개 파형 막대, 상태 문구와 확인 동작 줄로 이루어져요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram">
              <PinRail pins={[1, 2]} align="around" />
              <div className="dsd-koa-voice-card">
                <AIVoice
                  demo={false}
                  listening
                  level={0.4}
                  playback={false}
                  onListeningChange={noop}
                />
              </div>
              <PinRail pins={[3, 4]} position="bottom" align="around" />
            </div>
          }
          parts={[
            "주 버튼·음량 링(64×64px, 모서리 16px: 마이크·정지·재생·일시 중지 4개 아이콘이 블러 교차 전환되고, 입력 중 뒤 링이 음량에 맞춰 최대 약 1.19배 커져요)",
            "경과 시간·REC 점(tabular-nums 00:00: 입력 중일 때만 왼쪽에 6px --danger 점이 켜지고 250ms마다 초를 갱신해요)",
            "파형 48개 막대(240×32px, 막대 3px·간격 2px: 입력 중 70ms마다 새 막대가 들어와 좌우 18%~92% 페이드 마스크로 흘러요)",
            "상태 문구·확인 버튼(높이 28px: ‘눌러서 말해 주세요’ → ‘듣고 있어요’ → ‘버리기 · 보내기’ 두 버튼으로 바뀌어요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 AIVoice(src/components/kokonut/ai-voice.tsx)의 대기·입력 중·확인 단계와 마진의 재생 비활성 옵션이에요."
      >
        <PropertyBlock
          title="세 가지 단계 (idle · recording · review)"
          description="listening prop과 사용자 클릭에 따라 대기 → 입력 중 → 확인 단계를 오가요. 확인 단계에서는 전체 파형이 48개 막대로 압축돼요."
          items={[
            {
              label: "대기 (idle)",
              detail: "REST_LEVEL 0.12 · 눌러서 말해 주세요",
              node: (
                <div className="dsd-koa-voice-card">
                  <AIVoice
                    demo={false}
                    listening={false}
                    playback={false}
                    onListeningChange={noop}
                  />
                </div>
              ),
            },
            {
              label: "음성 입력 중 (recording)",
              detail: "REC 점 · 70ms 파형 스크롤",
              node: (
                <div className="dsd-koa-voice-card">
                  <AIVoice
                    demo={false}
                    listening
                    level={0.44}
                    playback={false}
                    onListeningChange={noop}
                  />
                </div>
              ),
            },
            {
              label: "확인 · 마진 기본 (playback={false})",
              detail: "다시 듣기 비활성 · 버리기/보내기",
              node: <VoiceReviewSample playback={false} />,
            },
          ]}
        />

        <PropertyBlock
          title="재생 옵션 비교 (playback={false} vs true)"
          description="마진은 받아쓴 글만 남기고 음성을 저장하지 않아 playback={false}(기본값)를 써요. 오디오 재생을 붙인 화면에서만 playback={true}를 켤 수 있어요."
          items={[
            {
              label: "playback={false} (마진 기본 · 받아쓰기 전용)",
              detail: "확인 단계 주 버튼 비활성",
              node: <VoiceReviewSample playback={false} />,
            },
            {
              label: "playback={true} (오디오 재생 연결 시)",
              detail: "재생 헤드 clipPath 이동",
              node: <VoiceReviewSample playback />,
            },
          ]}
        />

        <SubHead>마진에서 원본과 달라진 점</SubHead>
        <ReflowTable
          head={["항목", "원본 Kokonut UI", "마진 적용 (실제 코드 기준)"]}
          rows={[
            [
              "자동 데모 파형",
              "demo={true} 기본값(가상 음성 시뮬레이터 자동 반복)",
              "ResearchAssistant.tsx에서 demo={false}로 고정해 사용자가 음성 입력을 시작한 뒤에만 파형을 움직여요.",
            ],
            [
              "실제 마이크 분석",
              "숫자 level prop만 제공",
              "stream?: MediaStream | null을 추가해 AudioContext · AnalyserNode(fftSize 512, smoothing 0.35)로 실제 입력 음량을 읽어요.",
            ],
            [
              "재생 버튼 기본값",
              "확인 단계에서 항상 가상 재생",
              "음성을 저장하지 않는 받아쓰기 질문이라 playback={false}를 기본으로 두고 확인 단계 주 버튼을 비활성화해요.",
            ],
            [
              "오류 시 복귀",
              "별도 오류 상태 없음",
              "error prop이 들어오면 즉시 mode를 idle로 초기화하고 바깥 role='alert'로 권한·실패 원인을 알려요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="실제 파형은 사용자가 음성 입력을 시작한 뒤에 표시해요. 미리보기는 마이크에 연결하지 않아요."
      >
        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">demo={"{false}"} · 시작 후 파형 동작</span>
              <p className="dsd-koa-dodont-meta">
                마이크 권한을 얻어 실제 받아쓰기가 시작된 뒤에만 stream 음량으로 파형을 움직여요.
              </p>
            </div>
          }
          doText="실제 화면에서는 demo={false}로 두고 사용자가 음성 입력을 켠 뒤에만 파형을 표시해요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">마이크 미연결 상태에서 데모 파형 실행</span>
              <p className="dsd-koa-dodont-meta">
                demo={"{true}"}를 켜 두면 마이크가 꺼져 있는데도 녹음 중인 것처럼 파형이 움직여요.
              </p>
            </div>
          }
          dontText="마이크에 연결되지 않았는데 시뮬레이터 파형을 실제 음성 입력처럼 보여 주지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">받아쓰기 전용: playback={"{false}"}</span>
              <p className="dsd-koa-dodont-meta">
                음성 파일을 남기지 않으면 재생 버튼을 비활성화하고 ‘버리기 · 보내기’만 열어 둬요.
              </p>
            </div>
          }
          doText="오디오를 저장하지 않는 받아쓰기 질문에서는 playback={false}를 유지해요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">소리 없는 가짜 다시 듣기</span>
              <p className="dsd-koa-dodont-meta">
                오디오 파일이 없는데 재생 헤드만 파형 위를 지나가면 녹음이 저장된 것처럼 오해해요.
              </p>
            </div>
          }
          dontText="실제 저장된 음성이 없는데 다시 듣기 재생 바를 움직이지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <ReflowTable
          head={["항목", "실제 구현 기준"]}
          rows={[
            [
              "상태 알림 (<output>)",
              "<output aria-live='polite' className='sr-only'>가 실제 조작(!isDemo)일 때만 ‘음성 입력 중’·‘음성 입력을 보낼 수 있어요’를 읽어요.",
            ],
            [
              "주 버튼 이름 · 초점 복귀",
              "단계별 aria-label(‘음성 입력 시작’ · ‘음성 입력 멈추기’ · ‘녹음 다시 듣기’ · ‘재생 일시 중지’)과 aria-pressed를 제공하고, 보내기·버리기 후 주 버튼으로 초점을 돌려줘요.",
            ],
            [
              "파형 숨김 · 화면 밖 정지",
              "48개 파형 막대와 REC 점은 aria-hidden='true'로 숨기고, IntersectionObserver로 화면 밖에 나가면 rAF 루프를 멈춰요.",
            ],
            [
              "동작 줄이기",
              "useReducedMotion()이 켜지면 파형 스크롤 대신 고정 막대(STILL_LEVELS)를 보여 주고 motion-reduce:transition-none을 적용해요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/ai-prompt",
              title: "AI Prompt",
              description: "받아쓴 질문을 채워 넣고 전송하는 연구 도우미 입력창",
            },
            {
              route: "patterns/meeting-record",
              title: "미팅 기록",
              description: "미팅 전체 녹음과 받아쓰기·받아쓴 글 관리 패턴",
            },
            {
              route: "patterns/assistant-input",
              title: "연구 도우미 입력창",
              description: "음성 입력을 포함한 질문 입력 전체 흐름",
            },
            {
              route: "foundations/motion",
              title: "움직임",
              description: "움직임 토큰과 동작 줄이기 대응 기준",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "연구 도우미 입력창 음성 받아쓰기",
              file: "src/pages/ResearchAssistant.tsx",
            },
            {
              where: "원본 이식 및 패딩 토큰 적용 부품",
              file: "src/components/kokonut/ai-voice.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import AIVoice from "@/components/kokonut/ai-voice";

<AIVoice
  demo={false}
  stream={dictation.stream}
  error={dictation.message}
  listening={dictation.listening}
  playback={false}
  onListeningChange={(listening) => (listening ? startVoice() : stopVoice())}
  onDiscard={onDiscardVoice}
  onSend={onSendVoice}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ═════════════════════════ 6. AI Model Selector ═════════════════════════ */

function AIModelSelectorDoc() {
  const [selection, setSelection] = useState<ModelSelection>({
    model: "neon",
    effort: "medium",
  });
  const [placement, setPlacement] = useState<"top" | "bottom">("bottom");

  const activeModel =
    SELECTOR_MODELS.find((m) => m.id === selection.model) ?? SELECTOR_MODELS[0];
  const activeEffort = activeModel.efforts.find(
    (e) => e.id === selection.effort,
  );

  return (
    <>
      <div className="dsd-koa-stage-open dsd-koa-tall-stage">
        <Preview
          scale={1.1}
          minHeight={420}
          caption={`현재 선택: ${activeModel.name} · ${activeEffort?.label ?? "깊이 없음"} (모델을 바꾸거나 답변 깊이 슬라이더를 끌어 보세요.)`}
          code={`<AIModelSelector
  placement="bottom"
  models={models}
  value={selection}
  onChange={setSelection}
/>`}
        >
          <div className="dsd-koa-selector-hero">
            <div className="dsd-koa-controls">
              <Button
                size="xs"
                variant={placement === "bottom" ? "secondary" : "outline"}
                onClick={() => setPlacement("bottom")}
              >
                아래로 열기 (bottom)
              </Button>
              <Button
                size="xs"
                variant={placement === "top" ? "secondary" : "outline"}
                onClick={() => setPlacement("top")}
              >
                위로 열기 (top)
              </Button>
            </div>
            <div className="dsd-koa-selector-center">
              <AIModelSelector
                key={placement}
                models={SELECTOR_MODELS}
                value={selection}
                onChange={setSelection}
                defaultOpen={placement === "bottom"}
                placement={placement}
              />
            </div>
          </div>
        </Preview>
      </div>

      <DocSection
        title="구성"
        description="44px 트리거 막대와 288px 팝업 패널(모델 라디오 목록, 답변 깊이 스냅 슬라이더, 고정 높이 설명 줄)으로 이루어져요."
      >
        <div className="dsd-koa-stage-open">
          <Anatomy
            figure={
              <div className="dsx-anatomy-diagram is-full">
                <PinRail pins={[1, 2]} align="around" />
                <div className="dsd-koa-selector-anatomy">
                  <AIModelSelector
                    models={SELECTOR_MODELS.slice(0, 2)}
                    defaultValue={{ model: "neon", effort: "medium" }}
                    defaultOpen
                    placement="bottom"
                  />
                </div>
                <PinRail pins={[3, 4]} position="bottom" align="around" />
              </div>
            }
            parts={[
              "트리거 막대(높이 44px, 안쪽 버튼 32px: 모델 이름, 3px 신호 막대형 깊이 표시, 열림 화살표가 놓여요)",
              "모델 라디오 목록(role='radiogroup', 폭 288px: 모델 이름·한 줄 설명·체크 표시를 보여 주고 disabled 모델은 건너뛰어요)",
              "답변 깊이 트랙(EffortTrack, role='slider', 높이 32px: 클릭·드래그·← → 키로 모델이 지원하는 깊이만 스냅 이동해요)",
              "깊이 설명 줄(고정 높이 32px h-8: 단계가 바뀌어도 팝업 높이가 흔들리지 않게 한 줄 설명을 유지해요)",
            ]}
          />
        </div>
      </DocSection>

      <DocSection
        title="속성"
        description="실제 AIModelSelector(src/components/kokonut/ai-model-selector.tsx)의 열림 방향, 지원 깊이 자동 맞춤, 비활성 상태예요."
      >
        <div className="dsd-koa-stage-open">
          <PropertyBlock
            title="열리는 방향 (placement)"
            description="원본 기본값은 위(top)예요. 설정 대화상자 위쪽처럼 위 공간이 좁을 때는 마진이 추가한 placement='bottom'으로 아래로 열어요."
            minHeight={220}
            items={[
              {
                label: 'placement="top" (원본 기본 · 하단 입력·작업대)',
                node: (
                  <AIModelSelector
                    models={SELECTOR_MODELS}
                    defaultValue={{ model: "neon", effort: "medium" }}
                    placement="top"
                  />
                ),
              },
              {
                label: 'placement="bottom" (마진 추가 · 설정 창 상단)',
                node: (
                  <AIModelSelector
                    models={SELECTOR_MODELS}
                    defaultValue={{ model: "neon", effort: "medium" }}
                    placement="bottom"
                  />
                ),
              },
            ]}
          />
        </div>

        <div className="dsd-koa-stage-open">
          <PropertyBlock
            title="깊이 자동 맞춤 · 비활성 (efforts · disabled)"
            description="모델을 바꾸면 carryEffort가 같은 단계 또는 상대 위치로 깊이를 맞추고, efforts가 비어 있으면 깊이 구역을 숨겨요. disabled로 전체 또는 개별 모델을 잠글 수 있어요."
            minHeight={220}
            items={[
              {
                label: "2단계 모델 (Low · Medium만 표시)",
                node: (
                  <AIModelSelector
                    models={[SELECTOR_MODELS[1], SELECTOR_MODELS[0]]}
                    defaultValue={{ model: "hydrogen", effort: "low" }}
                    placement="bottom"
                  />
                ),
              },
              {
                label: "disabled={true} (실행 중 · 미리보기 모드)",
                node: (
                  <AIModelSelector
                    models={SELECTOR_MODELS}
                    defaultValue={{ model: "neon", effort: "medium" }}
                    disabled
                    placement="bottom"
                  />
                ),
              },
            ]}
          />
        </div>

        <SubHead>마진에서 원본과 달라진 점</SubHead>
        <ReflowTable
          head={["항목", "원본 Kokonut UI", "마진 적용 (실제 코드 기준)"]}
          rows={[
            [
              "아래로 열기 (placement)",
              "항상 위로만(bottom-full) 열림",
              "설정 대화상자 위쪽에서 창 밖으로 잘리지 않게 placement='bottom'(top-full) 옵션을 추가했어요.",
            ],
            [
              "대화상자 안 Esc 차단",
              "버블 단계 Esc 처리",
              "window 캡처 단계에서 Esc를 받아 stopPropagation()으로 멈춰 설정 창 전체가 닫히지 않고 목록만 닫혀요.",
            ],
            [
              "불러오기·실패 래퍼",
              "고정 DEMO_MODELS 기본 표시",
              "src/components/ai/AIModelSelector.tsx가 서버 목록이 비어 있거나 로딩·실패 시 상태 버튼(‘모델 불러오는 중’ 등)으로 대체해요.",
            ],
            [
              "쓰는 자리 구분",
              "단일 모델 선택기",
              "설정 창, AI 작업대, 연구 도우미 입력창이 모두 이 부품을 써요. 입력창에서는 바탕 없는 모양(plain)이에요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="모델이 지원하는 깊이만 보여 줘요. 설정 창 위쪽에서는 목록을 아래로 열고 Esc로 목록부터 닫아요."
      >
        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">설정 창 위쪽 › placement="bottom"</span>
              <AIModelSelector
                models={SELECTOR_MODELS.slice(0, 2)}
                defaultValue={{ model: "neon", effort: "medium" }}
                placement="bottom"
              />
              <p className="dsd-koa-dodont-meta">
                대화상자 상단에서는 아래로 열고, Esc를 누르면 목록부터 닫혀요.
              </p>
            </div>
          }
          doText="창 위쪽에 놓일 때는 placement='bottom'으로 열어 팝업이 모달 밖으로 잘리지 않게 해요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">모달 맨 위에서 위로 열기</span>
              <p className="dsd-koa-dodont-meta">
                위 공간이 좁은 설정 창 첫 필드에 placement='top'을 쓰면 모델 목록 위쪽이 화면 밖으로 잘려요.
              </p>
            </div>
          }
          dontText="위쪽 여유가 없는 자리에서 기본 placement='top'을 그대로 쓰지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">서버 목록이 없을 때</span>
              <Button variant="secondary" size="sm" disabled>
                모델을 불러오지 못했어요
              </Button>
              <p className="dsd-koa-dodont-meta">
                실제 상태를 비활성 버튼으로 보여 주고 ‘모델 다시 불러오기’를 함께 둬요.
              </p>
            </div>
          }
          doText="서버에서 확인한 모델과 지원 깊이만 보여 주고, 불러오기 실패 시 상태를 그대로 알려요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">연결 실패 시 가짜 기본 모델 채움</span>
              <div className="dsd-koa-dodont-chips">
                <Badge tone="negative">임시 모델 (오프라인)</Badge>
                <Badge tone="negative">최대 깊이</Badge>
              </div>
              <p className="dsd-koa-dodont-meta">
                서버와 연결되지 않았는데 선택 가능한 모델 목록을 임의로 채우지 않아요.
              </p>
            </div>
          }
          dontText="미리보기나 오류 상태에서 가짜 모델 목록이나 미지원 깊이를 만들어 넣지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <ReflowTable
          head={["항목", "실제 구현 기준"]}
          rows={[
            [
              "트리거 속성",
              "aria-label='AI 모델 · {model}', aria-expanded, aria-controls로 팝업 패널과 연결해요.",
            ],
            [
              "모델 라디오 그룹",
              "role='radiogroup' · role='radio' · aria-checked를 쓰고 선택 항목만 tabIndex={0}을 줘 ↑·↓로 이동하며 disabled 항목은 건너뛰어요.",
            ],
            [
              "답변 깊이 슬라이더",
              "role='slider'에 aria-labelledby · aria-valuemin/max/now · aria-valuetext를 두고 ← · → · ↑ · ↓ · Home · End 키로 조절해요.",
            ],
            [
              "Esc 닫기 · 동작 줄이기",
              "Esc로 목록만 닫고 패널 안에 초점이 있었으면 트리거로 초점을 돌려줘요. <MotionConfig reducedMotion='user'>와 motion-reduce:transition-none을 적용해요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/ai-prompt",
              title: "AI Prompt",
              description: "연구 도우미 입력창에서 모델·깊이 단추와 함께 쓰는 입력창",
            },
            {
              route: "components/select",
              title: "Select",
              description: "일반 단일 선택 드롭다운과 검색 가능한 선택기",
            },
            {
              route: "components/dialog",
              title: "Dialog",
              description: "설정 창처럼 Esc 전파 차단이 필요한 두꺼운 유리 대화상자",
            },
            {
              route: "patterns/assistant-input",
              title: "연구 도우미 입력창",
              description: "모델과 답변 깊이 선택이 쓰이는 전체 흐름",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "모델 선택기 마진 래퍼",
              file: "src/components/ai/AIModelSelector.tsx",
            },
            {
              where: "계정 설정 › AI 기본 모델",
              file: "src/pages/settings/AssistantSection.tsx",
            },
            {
              where: "미팅 정리 · 피드백 수정 방법 작업대",
              file: "src/pages/student/AIWorkbench.tsx",
            },
            {
              where: "원본 이식 및 패딩 토큰 적용 부품",
              file: "src/components/kokonut/ai-model-selector.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import AIModelSelector from "@/components/kokonut/ai-model-selector";

<AIModelSelector
  placement="bottom"
  models={[
    {
      id: "neon",
      name: "Gemini 4 Neon",
      description: "긴 원고와 근거 비교에 균형 있게 답해요",
      efforts: [
        { id: "low", label: "Low", hint: "핵심만 빠르게 답해요." },
        { id: "medium", label: "Medium", hint: "근거를 정리해 답해요." },
      ],
      defaultEffort: "medium",
    },
  ]}
  value={selection}
  onChange={setSelection}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ═════════════════════════ 7. AI Tool Calls ═════════════════════════ */

const TOOL_CALL_PRESETS: Record<
  "running" | "done" | "error",
  { calls: ToolCallItem[]; answer?: string }
> = {
  running: {
    calls: [
      {
        id: "answer-run",
        tool: "answer",
        running: "답변을 기다리고 있어요",
        detail: "제7차 미팅 메모 · 2장 원고",
        state: "input-available",
      },
    ],
  },
  done: {
    calls: [
      {
        id: "answer-done",
        tool: "answer",
        running: "답변 요청",
        done: "답변 받음",
        detail: "미팅 메모 · 피드백 12건 확인",
        result: "1건",
        state: "output-available",
      },
    ],
    answer:
      "제7차 미팅 메모에서 비교 기준 관련 피드백 2건을 찾았어요. 표 2-1 출처 보강과 참여 맥락 기준 추가가 남아 있어요.",
  },
  error: {
    calls: [
      {
        id: "read-ok",
        tool: "read_file",
        done: "원고 읽음",
        detail: "2장_선행연구_비교_v3.pdf",
        result: "4쪽",
        state: "output-available",
      },
      {
        id: "web-fail",
        tool: "web_search",
        done: "웹 검색",
        detail: "선행연구 비교 기준",
        error: "응답 시간 초과",
        state: "output-error",
      },
    ],
  },
};

function AIToolCallsDoc() {
  const [mode, setMode] = useState<"running" | "done" | "error">("done");
  const current = TOOL_CALL_PRESETS[mode];

  return (
    <>
      <div className="dsd-koa-tall-stage">
        <Preview
          stack
          scale={1.15}
          minHeight={300}
          caption="완료 상태에서 ‘작업 1개’ 머리를 눌러 세부 행을 펼치고, 아래 버튼으로 대기·완료·실패 상태를 비교해 보세요."
          code={`<AIToolCalls
  calls={[
    {
      id: "answer",
      tool: "answer",
      running: "답변 요청",
      done: "답변 받음",
      detail: "미팅 메모 · 피드백 12건 확인",
      state: "output-available",
    },
  ]}
/>`}
        >
          <div className="dsd-koa-stage-stack">
            <div className="dsd-koa-card">
              <AIToolCalls
                key={mode}
                className="max-w-none"
                prompt="제7차 미팅에서 나온 비교 기준 피드백을 정리해 줘"
                calls={current.calls}
                answer={current.answer}
              />
            </div>
            <div className="dsd-koa-controls">
              <Button
                size="xs"
                variant={mode === "done" ? "secondary" : "outline"}
                onClick={() => setMode("done")}
              >
                완료 (접힘 · 펼쳐 보기)
              </Button>
              <Button
                size="xs"
                variant={mode === "running" ? "secondary" : "outline"}
                onClick={() => setMode("running")}
              >
                1~10초 대기 (실행 중)
              </Button>
              <Button
                size="xs"
                variant={mode === "error" ? "secondary" : "outline"}
                onClick={() => setMode("error")}
              >
                실패 포함
              </Button>
            </div>
          </div>
        </Preview>
      </div>

      <DocSection
        title="구성"
        description="요약 머리 버튼, 세로 연결선과 작업 행 목록, 오른쪽 경과·결과 표시로 이루어져요. 모든 작업이 끝나면 650ms(FOLD_DELAY) 뒤 목록이 접히고 아래에 답변(answer)이 열려요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram is-full">
              <PinRail pins={[1, 3]} align="between" />
              <div className="dsd-koa-card">
                <AIToolCalls
                  className="max-w-none"
                  calls={[
                    {
                      id: "a1",
                      tool: "read_file",
                      done: "기록 확인",
                      detail: "제7차 미팅 메모",
                      result: "1건",
                      state: "output-available",
                    },
                    {
                      id: "a2",
                      tool: "web_search",
                      running: "웹 검색 중",
                      detail: "비교 기준 사례",
                      state: "input-available",
                    },
                  ]}
                />
              </div>
              <PinRail pins={[2]} position="bottom" align="center" />
            </div>
          }
          parts={[
            "요약 머리 버튼(높이 28px: 실행 중에는 14px 회전 스피너와 ‘처리 중’, 완료 시 20px 아이콘 묶음과 ‘작업 N개’·접힘 화살표로 바뀌어요)",
            "세로 연결선과 작업 행(CallRow, 높이 32px: 도구 이름에 맞는 아이콘, 동작명, detail 인자를 한 줄에 배치해요)",
            "오른쪽 경과·결과(tabular-nums: 실행 중 0.1초 단위 경과 시간, 완료 시 result, 실패 시 --danger 오류 문구를 표시해요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 AIToolCalls(src/components/kokonut/ai-tool-calls.tsx)가 처리하는 작업 상태(ToolCallState)와 도구 이름별 아이콘 매핑이에요."
      >
        <PropertyBlock
          title="작업 상태 (ToolCallState)"
          description="output-available · output-error · output-denied는 종료 상태로, 나머지(input-streaming · input-available 등)는 실행 중으로 표시해요."
          stack
          minHeight={260}
          items={[
            {
              label: 'state="input-available" (마진 1~10초 대기 한 행)',
              node: (
                <div className="dsd-koa-card">
                  <AIToolCalls
                    className="max-w-none"
                    calls={[
                      {
                        id: "p-run",
                        tool: "answer",
                        running: "답변을 기다리고 있어요",
                        state: "input-available",
                      },
                    ]}
                  />
                </div>
              ),
            },
            {
              label: 'state="output-available" (마진 AnswerSteps 완료 요약)',
              node: (
                <div className="dsd-koa-card">
                  <AIToolCalls
                    className="max-w-none"
                    calls={[
                      {
                        id: "p-done",
                        tool: "answer",
                        running: "답변 요청",
                        done: "답변 받음",
                        detail: "미팅 메모 · 피드백 12건 확인",
                        state: "output-available",
                      },
                    ]}
                  />
                </div>
              ),
            },
            {
              label: 'state="output-error" (실패 카운트 + 빨강 링)',
              node: (
                <div className="dsd-koa-card">
                  <AIToolCalls
                    className="max-w-none"
                    calls={TOOL_CALL_PRESETS.error.calls}
                  />
                </div>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="도구 이름별 자동 아이콘 (tool · icon)"
          description="icon을 따로 주지 않으면 tool 문자열 패턴(search → Search, read|fetch|page|file → FileText, calendar|availab|book → CalendarCheck, 그 외 → Wrench)으로 아이콘을 골라요."
          stack
          minHeight={220}
          items={[
            {
              label: "4종 자동 아이콘 매핑 (열어 보기)",
              node: (
                <div className="dsd-koa-card">
                  <AIToolCalls
                    className="max-w-none"
                    calls={[
                      {
                        id: "ic-1",
                        tool: "web_search",
                        done: "웹 검색 (search)",
                        detail: "Search 아이콘",
                        state: "output-available",
                      },
                      {
                        id: "ic-2",
                        tool: "read_file",
                        done: "문서 읽기 (file)",
                        detail: "FileText 아이콘",
                        state: "output-available",
                      },
                      {
                        id: "ic-3",
                        tool: "check_calendar",
                        done: "일정 확인 (calendar)",
                        detail: "CalendarCheck 아이콘",
                        state: "output-available",
                      },
                      {
                        id: "ic-4",
                        tool: "answer",
                        running: "기본 작업 (기타 → Wrench)",
                        detail: "Wrench 아이콘",
                        state: "input-available",
                      },
                    ]}
                  />
                </div>
              ),
            },
          ]}
        />

        <SubHead>마진에서 원본과 달라진 점</SubHead>
        <ReflowTable
          head={["항목", "원본 Kokonut UI", "마진 적용 (실제 코드 기준)"]}
          rows={[
            [
              "확인된 작업 한 행만 표시",
              "여러 도구 단계를 차례로 재생하는 데모",
              "서버가 세부 도구 이벤트를 주지 않으므로 AssistantThinking · AnswerSteps는 실제 요청 1행(id='answer')만 넘겨요.",
            ],
            [
              "1초 · 10초 대기 전환",
              "항상 즉시 표시",
              "AssistantThinking은 1초 미만은 숨기고, 1~10초는 AIToolCalls 1행, 10초 초과는 AIWaitStatus 상세 대기로 전환해요.",
            ],
            [
              "질문·답변 틀 분리",
              "prompt · answer를 부품 안에 함께 그림",
              "대화 말풍선과 마크다운 답변은 ResearchAssistant.tsx가 그리고, 이 부품에는 calls만 넘겨요.",
            ],
            [
              "이미 끝난 메시지",
              "마운트 시 완료 항목도 펼쳐졌다 접힘 가능",
              "doneAtMount가 true면 처음부터 접힌 상태로 시작하고 잘못된 경과 시간을 표시하지 않아요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="마진은 서버에서 확인한 작업만 한 행으로 표시해요. 세부 단계나 진행률을 추정해서 채우지 않아요."
      >
        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsd-koa-card">
              <AIToolCalls
                className="max-w-none"
                calls={[
                  {
                    id: "do-call",
                    tool: "answer",
                    running: "답변 요청",
                    done: "답변 받음",
                    detail: "미팅 메모 · 원고 확인",
                    state: "output-available",
                  },
                ]}
              />
            </div>
          }
          doText="서버에서 실제로 확인한 작업만 한 행으로 넘기고 명시적인 state를 함께 지정해요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">관측하지 않은 가상 단계 나열</span>
              <ul className="dsd-koa-dodont-list">
                <li>1. 문헌 14건 분석 중 · 1.2s</li>
                <li>2. 교수님 의도 추론 중 · 2.4s</li>
                <li>3. 답변 문장 다듬는 중 · 0.9s</li>
              </ul>
            </div>
          }
          dontText="서버가 보내지 않은 내부 추론 단계를 추정해서 여러 행으로 쪼개지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">이전 대화 불러오기</span>
              <AIToolCalls
                className="max-w-none"
                calls={[
                  {
                    id: "old-1",
                    tool: "answer",
                    done: "답변 받음",
                    detail: "웹 검색 · 미팅 메모",
                    state: "output-available",
                  },
                ]}
              />
            </div>
          }
          doText="이미 끝난 대화에는 종료 state를 넘겨 경과 시간 없이 접힌 요약 한 줄로 조용히 둬요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">state 생략으로 데모 타이머 재생</span>
              <p className="dsd-koa-dodont-meta">
                calls의 state를 모두 비워 두면 duration(기본 1000ms)마다 가짜 재생 애니메이션이 돌아요.
              </p>
            </div>
          }
          dontText="실제 화면에서 state를 비워 데모 자동 재생 모드가 켜지지 않게 해요."
        />
      </DocSection>

      <DocSection title="접근성">
        <ReflowTable
          head={["항목", "실제 구현 기준"]}
          rows={[
            [
              "펼침 제어 · 진행 중 잠금",
              "머리 버튼에 aria-controls={listId}와 aria-expanded={open}을 두고, 진행 중(!finished)에는 disabled로 잠가요.",
            ],
            [
              "실시간 상태 낭독",
              "하단 <p aria-live='polite' className='sr-only'>가 진행 중인 작업명 또는 완료 요약(‘작업 N개’)을 읽어 줘요.",
            ],
            [
              "장식 숨김 · 숫자 폭",
              "스피너·도구 아이콘·접힘 화살표에 aria-hidden='true'를 두고, 경과 시간과 개수에 tabular-nums를 적용해요.",
            ],
            [
              "동작 줄이기",
              "<MotionConfig reducedMotion='user'>로 아이콘 스택·목록 펼침·답변 등장 전환을 줄여요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/ai-loading",
              title: "AI Loading",
              description: "작업대와 1~10초 대기에서 쓰는 단계형 로딩 부품",
            },
            {
              route: "components/ai-citations",
              title: "AI Citations",
              description: "답변 본문 안에서 인용 근거를 문장 옆에 연결하는 부품",
            },
            {
              route: "components/ai-message-queue",
              title: "AI Message Queue",
              description: "작업이 진행되는 동안 다음 질문을 쌓는 대기 줄",
            },
            {
              route: "components/spinner",
              title: "Spinner",
              description: "작업 목록이 필요 없는 단순 요청 대기 스피너",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "연구 도우미 1~10초 대기 · 완료 요약(AnswerSteps)",
              file: "src/pages/assistant/AssistantThinking.tsx",
            },
            {
              where: "연구 도우미 대화 목록",
              file: "src/pages/ResearchAssistant.tsx",
            },
            {
              where: "원본 이식 및 패딩 토큰 적용 부품",
              file: "src/components/kokonut/ai-tool-calls.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import AIToolCalls from "@/components/kokonut/ai-tool-calls";

<AIToolCalls
  calls={[
    {
      id: "answer",
      tool: "answer",
      running: "답변을 기다리고 있어요",
      done: "답변 받음",
      detail: "미팅 메모 · 피드백 확인",
      state: isDone ? "output-available" : "input-available",
    },
  ]}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ═════════════════════════ 8. AI Loading ═════════════════════════ */

const LOADING_PRESETS: Record<"margin" | "multi" | "done" | "error", AgentStep[]> =
  {
    margin: [
      {
        id: "wait",
        label: "미팅 메모에서 피드백을 정리하고 있어요",
        status: "running",
        detail: ["제7차 논문 지도 메모 · 1,420자"],
      },
    ],
    multi: [
      { id: "s1", label: "미팅 메모 확인", status: "done" },
      {
        id: "s2",
        label: "수정 방법 후보를 정리하고 있어요",
        status: "running",
        detail: [
          "미해결 피드백 4건 확인",
          "2장 선행연구 비교표 문단 대조",
          "중복 제안 정리",
        ],
      },
      { id: "s3", label: "받은 결과를 정리해요", status: "pending" },
    ],
    done: [
      { id: "d1", label: "요청을 보냈어요", status: "done" },
      { id: "d2", label: "수정 방법을 정리했어요", status: "done" },
    ],
    error: [
      { id: "e1", label: "요청을 보냈어요", status: "done" },
      { id: "e2", label: "미팅 메모 정리", status: "error" },
    ],
  };

function AILoadingDoc() {
  const [preset, setPreset] = useState<"margin" | "multi" | "done" | "error">(
    "margin",
  );

  return (
    <>
      <Preview
        stack
        scale={1.15}
        minHeight={290}
        caption="버튼으로 마진의 1줄 대기 방식과 원본의 다단계·완료·오류 상태를 비교해 보세요. 단계 예시는 문서용 가상 데이터예요."
        code={`<AILoadingState
  steps={[
    {
      id: "wait",
      label: "미팅 메모에서 피드백을 정리하고 있어요",
      status: "running",
      detail: ["제7차 논문 지도 메모 · 1,420자"],
    },
  ]}
/>`}
      >
        <div className="dsd-koa-stage-stack">
          <div className="dsd-koa-card">
            <AILoadingState
              key={preset}
              steps={LOADING_PRESETS[preset]}
              collapseWhenDone={preset === "done"}
            />
          </div>
          <div className="dsd-koa-controls">
            <Button
              size="xs"
              variant={preset === "margin" ? "secondary" : "outline"}
              onClick={() => setPreset("margin")}
            >
              마진 1줄 대기
            </Button>
            <Button
              size="xs"
              variant={preset === "multi" ? "secondary" : "outline"}
              onClick={() => setPreset("multi")}
            >
              다단계 예시 (가상)
            </Button>
            <Button
              size="xs"
              variant={preset === "done" ? "secondary" : "outline"}
              onClick={() => setPreset("done")}
            >
              완료 (자동 접힘)
            </Button>
            <Button
              size="xs"
              variant={preset === "error" ? "secondary" : "outline"}
              onClick={() => setPreset("error")}
            >
              오류 멈춤
            </Button>
          </div>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="상태 요약 머리 버튼, 4상태 아이콘과 세로 레일, 밝기 파동 단계명, 최대 3줄 로그 영역으로 이루어져요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram is-full">
              <PinRail pins={[1, 3]} align="between" />
              <div className="dsd-koa-card">
                <AILoadingState
                  steps={LOADING_PRESETS.multi}
                  collapseWhenDone={false}
                />
              </div>
              <PinRail pins={[2, 4]} position="bottom" align="around" />
            </div>
          }
          parts={[
            "요약 머리 버튼(<output> · 경과 시간 · 접힘 화살표: 진행 중 500ms 주기로 경과 초를 갱신하고, 완료·오류 시 요약 문구로 바뀌어요)",
            "상태 아이콘과 세로 연결선(StepIcon 16×16px: pending 6px 점 · running 14px 0.8s 스피너 · done 체크 드로잉 · error 빨강 ×)",
            "단계 이름(WaveText: 실행 중인 단계 글자에 0.05s 간격, 1.6s 주기의 밝기 파동을 주고 완료 단계 오른쪽에 소요 시간을 적어요)",
            "세부 로그(StepLog, 줄 높이 24px · 최대 3줄: 실행 중인 단계의 detail 배열을 번호와 함께 표시하고 3줄이 넘으면 위로 밀어 올려요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 AILoadingState(src/components/kokonut/ai-loading.tsx)의 4가지 단계 상태, 완료 시 접힘 옵션, 마진 대기 규칙이에요."
      >
        <PropertyBlock
          title="단계 상태 4종 (pending · running · done · error)"
          description="AgentStep.status 값에 따라 아이콘과 글자 색이 바뀌고, error가 하나라도 있으면 머리 제목이 ‘{label}에서 멈췄어요’로 전환돼요."
          stack
          minHeight={260}
          items={[
            {
              label: "running 단일 행 (마진 AIWaitStatus 1~10초 기본)",
              node: (
                <div className="dsd-koa-card">
                  <AILoadingState steps={LOADING_PRESETS.margin} />
                </div>
              ),
            },
            {
              label: "done + running + pending (원본 다단계 견본)",
              node: (
                <div className="dsd-koa-card">
                  <AILoadingState
                    steps={LOADING_PRESETS.multi}
                    collapseWhenDone={false}
                  />
                </div>
              ),
            },
            {
              label: "error (중단 알림 + 빨강 × 아이콘)",
              node: (
                <div className="dsd-koa-card">
                  <AILoadingState steps={LOADING_PRESETS.error} />
                </div>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="완료 시 자동 접힘 (collapseWhenDone)"
          description="기본값 true에서는 모든 단계가 done이 되면 요약 한 줄(‘완료 · 단계 N개’)로 접혀요. false를 주면 완료 뒤에도 목록을 펼친 채 유지해요."
          stack
          minHeight={200}
          items={[
            {
              label: "collapseWhenDone={true} (기본 · 접힌 상태로 시작)",
              node: (
                <div className="dsd-koa-card">
                  <AILoadingState
                    steps={LOADING_PRESETS.done}
                    collapseWhenDone
                  />
                </div>
              ),
            },
            {
              label: "collapseWhenDone={false} (펼친 상태 유지)",
              node: (
                <div className="dsd-koa-card">
                  <AILoadingState
                    steps={LOADING_PRESETS.done}
                    collapseWhenDone={false}
                  />
                </div>
              ),
            },
          ]}
        />

        <SubHead>마진에서 원본과 달라진 점 · 대기 시간 규칙</SubHead>
        <ReflowTable
          head={["구간 · 항목", "원본 Kokonut UI", "마진 적용 (AIWaitStatus · ai-wait.ts)"]}
          rows={[
            [
              "1초 미만 (0~999ms)",
              "즉시 단계 목록 표시",
              "aiWaitLevel이 'none'을 돌려줘 아무것도 그리지 않아 짧은 응답의 깜빡임을 막아요.",
            ],
            [
              "1~10초 (spinner)",
              "여러 단계·로그 자동 재생",
              "AIWaitStatus가 AILoadingState에 실제 대기 상태 1줄({ id: 'wait', status: 'running' })만 넘겨요.",
            ],
            [
              "10초 초과 (detailed)",
              "같은 목록 유지",
              "자체 3단계(요청 보냄 → 현재 단계 → 결과 정리), 경과 시간·보통 시간(5~30초 / 10~40초 / 10~60초), 화면 이탈 안내로 전환해요.",
            ],
            [
              "연구 도우미 vs 작업대",
              "단독 로딩 부품",
              "미팅 정리·수정 방법 작업대(WorkbenchLoading)는 1~10초부터 이 부품을, 연구 도우미 대화(AssistantThinking)는 1~10초에 AIToolCalls를 써요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="마진은 응답 대기 상태 한 줄에 이 부품을 써요. 문서 견본의 단계는 가상 데이터예요."
      >
        <SubHead>대기 시간 · 화면별 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "1초 미만 응답",
              variant: <code>aiWaitLevel === "none"</code>,
              count: "표시 안 함",
              usage: "짧은 응답에서 스피너가 잠깐 깜빡였다 사라지는 현상을 막을 때",
            },
            {
              level: "1~10초 작업대 대기",
              variant: (
                <>
                  <code>AIWaitStatus</code> → <code>AILoadingState</code> (1줄)
                </>
              ),
              count: "작업대당 1개",
              usage: "미팅 정리·수정 방법 제안·원고 점검처럼 작업대 안 요청 대기",
            },
            {
              level: "1~10초 연구 도우미",
              variant: (
                <>
                  <code>AIToolCalls</code> (1행)
                </>
              ),
              count: "응답당 1개",
              usage: "대화 흐름 안에서 응답 후 AnswerSteps 요약으로 자연스럽게 바꿀 때",
            },
            {
              level: "10초 초과 긴 대기",
              variant: (
                <>
                  <code>AIWaitStatus</code> 상세 3단계
                </>
              ),
              count: "요청당 1개",
              usage: "지난 시간·보통 걸리는 시간·화면 이탈 시 중단 여부를 함께 알릴 때",
            },
            {
              level: "배치를 아는 화면 로딩",
              variant: <code>Skeleton</code>,
              count: "자리 수 그대로",
              usage: "연구 홈·참고문헌 목록처럼 AI 생성이 아닌 데이터 불러오기",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsd-koa-card">
              <AILoadingState steps={LOADING_PRESETS.margin} />
            </div>
          }
          doText="서버가 세부 단계를 주지 않으면 실제 확인된 대기 상태 한 줄만 steps로 넘겨요."
          dontContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">가짜 진행률 막대 (72%)</span>
              <div className="dsd-koa-dodont-bar">
                <span className="dsd-koa-dodont-bar-fill" />
              </div>
              <p className="dsd-koa-dodont-meta">
                약 4초 남음 · 문맥 분석 72% (서버가 주지 않는 추정치)
              </p>
            </div>
          }
          dontText="진행률을 알 수 없는 AI 요청에 퍼센트 진행 막대나 남은 시간을 지어내지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-koa-dodont-card">
              <span className="dsd-koa-dodont-title">참고문헌 목록 불러오기 → Skeleton</span>
              <SkeletonText lines={2} />
            </div>
          }
          doText="도착할 화면 배치를 미리 아는 목록·카드 로딩에는 Skeleton을 써요."
          dontContent={
            <div className="dsd-koa-card">
              <AILoadingState
                steps={[
                  {
                    id: "bad-list",
                    label: "참고문헌 목록을 불러오는 중",
                    status: "running",
                  },
                ]}
              />
            </div>
          }
          dontText="일반 데이터 목록 로딩에 AI 전용 단계 로딩 부품을 쓰지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <ReflowTable
          head={["항목", "실제 구현 기준"]}
          rows={[
            [
              "상태 알림 · 글자 파동 분리",
              "머리 안 <output>(암묵적 role='status')이 현재 단계명을 낭독하고, WaveText는 글자별 <span>을 aria-hidden으로 숨긴 채 sr-only로 온전한 문장을 따로 둬요.",
            ],
            [
              "펼침 제어 · 장식 숨김",
              "머리 버튼에 aria-controls={listId} · aria-expanded={isOpen}을 연결하고, StepLog와 SVG 아이콘에는 aria-hidden='true'를 붙여요.",
            ],
            [
              "초 단위 낭독 절제",
              "마진 래퍼 AIWaitStatus는 매초 경과 시간을 읽지 않고 대기 단계(spinner ↔ detailed)가 바뀔 때만 aria-live='polite'로 알려요.",
            ],
            [
              "동작 줄이기 · 화면 밖 정지",
              "prefers-reduced-motion에서 스피너(motion-safe:animate-spin)·밝기 파동(.kokonut-ai-wave)·로그 이동을 멈추고, 데모 루프는 IntersectionObserver로 화면 밖에서 정지해요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/ai-tool-calls",
              title: "AI Tool Calls",
              description: "연구 도우미 대화에서 1~10초 대기와 완료 요약에 쓰는 부품",
            },
            {
              route: "components/skeleton",
              title: "Skeleton",
              description: "도착할 카드·목록 배치를 미리 알 때 쓰는 자리 표시",
            },
            {
              route: "components/progress-circle",
              title: "Progress Circle",
              description: "파일 올리기처럼 확정 진행률을 원으로 알릴 때",
            },
            {
              route: "components/spinner",
              title: "Spinner",
              description: "버튼 안이나 짧은 단일 요청에 쓰는 기본 스피너",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "AI 대기 표시 래퍼(1~10초 단일 단계)",
              file: "src/components/assistant-wait/AIWaitStatus.tsx",
            },
            {
              where: "작업대 로딩(WorkbenchLoading이 AIWaitStatus로 감쌈). 연구 도우미 대기는 AIToolCalls를 써요",
              file: "src/pages/assistant/AssistantThinking.tsx",
            },
            {
              where: "미팅 정리 · 수정 방법 제안 · AI 작업대",
              file: "src/components/meetings/OrganizeParts.tsx · src/pages/student/RevisionSuggestions.tsx · src/pages/student/AIWorkbench.tsx",
            },
            {
              where: "원본 이식 및 패딩 토큰 적용 부품",
              file: "src/components/kokonut/ai-loading.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import AILoadingState from "@/components/kokonut/ai-loading";

<AILoadingState
  steps={[
    {
      id: "wait",
      label: "답변을 기다리는 중",
      status: "running",
    },
  ]}
/>`}</Code>
      </DocSection>
    </>
  );
}

/** Kokonut AI 부품 앞쪽 8개 문서. 부품 id → SEED 구성 문서 본문. 비어 있는 id는 공통 틀(catalog-entry.tsx)로 그려요. */
export const kokonutDocsA: Record<string, (() => ReactNode) | undefined> = {
  "ai-prompt": () => <AIPromptDoc />,
  "ai-input-search": () => <AIInputSearchDoc />,
  "ai-message-queue": () => <AIMessageQueueDoc />,
  "ai-attachment": () => <AIAttachmentDoc />,
  "ai-voice": () => <AIVoiceDoc />,
  "ai-model-selector": () => <AIModelSelectorDoc />,
  "ai-tool-calls": () => <AIToolCallsDoc />,
  "ai-loading": () => <AILoadingDoc />,
};
