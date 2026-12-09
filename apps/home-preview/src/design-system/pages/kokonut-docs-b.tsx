import { useRef, useState, type ReactNode } from "react";
import {
  AIAutocomplete,
  AcceptBar,
  AutocompleteGhost,
} from "@/components/kokonut/ai-autocomplete";
import AICitations, {
  type AnswerPart,
  type CitationSource,
} from "@/components/kokonut/ai-citations";
import AIContextMeter, {
  type ContextSegment,
} from "@/components/kokonut/ai-context-meter";
import AIInlineEdit, {
  InlineDiffPreview,
  PromptBar,
  ReviewBar,
} from "@/components/kokonut/ai-inline-edit";
import AISchedule, { type ScheduleSlot } from "@/components/kokonut/ai-schedule";
import AISend, { type DraftEmail } from "@/components/kokonut/ai-send";
import ClipTrimmer, { type ClipRange } from "@/components/kokonut/clip-trimmer";
import ProfileDropdown, {
  ProfileThemeRow,
  type Account,
  type AccountTheme,
  type ProfileMenuItem,
} from "@/components/kokonut/profile-dropdown";
import { Icon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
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
import "./dsd-kob.css";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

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
    <div className="dsd-kob-reflow">
      <SpecTable reflow head={head} rows={rows} />
    </div>
  );
}

/* ───────────────────────── 1. AI Citations ───────────────────────── */

const CITATION_HERO_SOURCES: CitationSource[] = [
  {
    id: "meeting-7",
    title: "7차 지도 미팅 받아쓴 글",
    url: "",
    site: "미팅",
    meta: "미팅 · 11월 28일",
    icon: <Icon name="calendar" size={12} />,
    snippet:
      "선행연구 비교표에서 인터뷰 방식과 표본 크기 두 열을 먼저 맞추고, 다음 주까지 2.3절 초안을 교수님께 보내기로 했어요.",
  },
  {
    id: "paper-2",
    title: "선행연구_비교표_v2.pdf",
    url: "",
    site: "파일",
    meta: "파일 · 4쪽",
    icon: <Icon name="file" size={12} />,
    snippet:
      "기존 질적 연구 6편 중 4편은 사후 회고 인터뷰만 사용해 현장 맥락 기록이 빠져 있어요.",
  },
  {
    id: "feedback-12",
    title: "교수 피드백: 비교 기준 통일",
    url: "",
    site: "피드백",
    meta: "피드백 · 수정 전",
    icon: <Icon name="feedback" size={12} />,
    snippet:
      "연구마다 기록 단위가 다르니 방법·참여 맥락·자료 세부 수준 세 기준으로 표를 묶어 주세요.",
  },
];

const CITATION_HERO_PARTS: AnswerPart[] = [
  {
    text: "7차 미팅에서 정한 다음 할 일은 2.3절 비교표의 열 기준을 맞추고 초안을 교수님께 보내는 일이에요.",
    cite: ["meeting-7"],
  },
  { text: " " },
  {
    text: "올린 비교표 자료와 교수님 피드백을 함께 보면 방법·참여 맥락·자료 세부 수준 세 기준으로 묶는 편이 맞아요.",
    cite: ["paper-2", "feedback-12"],
  },
];

const CITATION_WEB_SOURCES: CitationSource[] = [
  {
    id: "w3c",
    title: "WCAG 2.2 Contrast (Minimum)",
    url: "https://example.com/wcag-contrast",
    site: "w3.org",
    snippet: "일반 본문 텍스트는 최소 4.5:1 이상의 명도 대비를 유지해요.",
  },
  {
    id: "mdn",
    title: "prefers-reduced-motion",
    url: "https://example.com/reduced-motion",
    site: "MDN",
    snippet: "사용자가 OS에서 동작 줄이기를 켰는지 미디어 쿼리로 감지해요.",
  },
];

function AICitationsDoc() {
  const [openedId, setOpenedId] = useState<string | null>(null);
  const openedSource = CITATION_HERO_SOURCES.find((item) => item.id === openedId);

  return (
    <>
      <Preview
        minHeight={280}
        caption="해당 문장에 연결된 근거만 번호로 표시해요. 칩에 마우스를 올리거나 초점을 맞추면 미리보기 카드가 열리고, 아래 ‘근거 3개’를 누르면 전체 목록이 펼쳐져요."
        code={`<AICitations
  parts={[
    { text: "2.3절 비교표의 열 기준을 먼저 맞춰요.", cite: ["meeting-7"] },
    { text: " 방법·참여 맥락·세부 수준으로 묶어요.", cite: ["paper-2", "feedback-12"] },
  ]}
  sources={[
    {
      id: "meeting-7",
      title: "7차 지도 미팅 받아쓴 글",
      url: "",
      site: "미팅",
      meta: "미팅 · 11월 28일",
      icon: <Icon name="calendar" size={12} />,
      snippet: "인터뷰 방식과 표본 크기 두 열을 먼저 맞추기로 했어요.",
    },
  ]}
  onOpenSource={(id) => openSourceDrawer(id)}
/>`}
      >
        <div className="dsd-kob-pop-stage">
          <div className="dsd-kob-card">
            <AICitations
              parts={CITATION_HERO_PARTS}
              sources={CITATION_HERO_SOURCES}
              onOpenSource={(id) => setOpenedId(id)}
            />
          </div>
          {openedSource ? (
            <p className="dsd-kob-status-line" role="status">
              열린 근거(가상): <strong>{openedSource.title}</strong> ({openedSource.meta})
            </p>
          ) : null}
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="답변 문장 끝의 마지막 단어와 칩을 한 덩어리(whitespace-nowrap)로 묶어 칩만 다음 줄 첫머리에 떨어지지 않게 해요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram dsd-kob-anatomy-box">
              <PinRail pins={[1, 2]} align="around" />
              <div className="dsd-kob-card is-compact">
                <AICitations
                  parts={[
                    {
                      text: "세 기준으로 표를 묶어 다음 미팅 전에 확인해요.",
                      cite: ["paper-2", "feedback-12"],
                    },
                  ]}
                  sources={CITATION_HERO_SOURCES}
                  onOpenSource={() => {}}
                />
              </div>
              <PinRail pins={[3, 4]} position="bottom" align="around" />
            </div>
          }
          parts={[
            "근거가 연결된 문장(칩을 열거나 아래 목록에 마우스를 올리면 선택 채움과 밑줄로 함께 강조돼요)",
            "인라인 근거 칩(높이 20px, 기록 아이콘 또는 사이트 첫 글자 모노그램 + 이름 + 복수일 때 +N)",
            "떠 있는 미리보기 카드(최대 폭 288px, 출처 종류·번호·제목·발췌 최대 3줄, 화면 위 공간이 좁으면 아래로 자동 전환)",
            "하단 근거 목록(최대 4개 모노그램 겹침 + ‘근거 N개’ 펼치기 버튼과 번호 목록)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 AICitations(src/components/kokonut/ai-citations.tsx)가 제공하는 단일·복수 인용, 내부 기록(icon · meta) 대 웹 출처, 마크다운 본문 삽입(renderAnswer) 옵션이에요."
      >
        <PropertyBlock
          title="단일 근거 · 복수 근거 (+N)"
          description="cite 배열 길이가 2개 이상이면 첫 출처 이름 뒤에 +N을 붙이고, 미리보기 카드에 연결된 근거를 모두 나란히 보여 줘요."
          stack
          minHeight={200}
          items={[
            {
              label: "단일 근거 (cite 1개)",
              detail: "호버 120ms 뒤 열림 · 400ms 안 이동 시 즉시 전환",
              node: (
                <div className="dsd-kob-pop-stage">
                  <div className="dsd-kob-card is-compact">
                    <AICitations
                      parts={[
                        {
                          text: "7차 미팅에서 2.3절 초안 일정을 확정했어요.",
                          cite: ["meeting-7"],
                        },
                      ]}
                      sources={CITATION_HERO_SOURCES}
                      onOpenSource={() => {}}
                    />
                  </div>
                </div>
              ),
            },
            {
              label: "복수 근거 (cite 2개 · +1 표시)",
              detail: "첫 출처 + 나머지 개수",
              node: (
                <div className="dsd-kob-pop-stage">
                  <div className="dsd-kob-card is-compact">
                    <AICitations
                      parts={[
                        {
                          text: "비교표 자료와 교수님 피드백이 같은 기준을 가리켜요.",
                          cite: ["paper-2", "feedback-12"],
                        },
                      ]}
                      sources={CITATION_HERO_SOURCES}
                      onOpenSource={() => {}}
                    />
                  </div>
                </div>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="내부 기록 근거 (icon · meta) vs 웹 검색 근거 (site · url)"
          description="마진 내부 기록은 호스트 주소 대신 기록 종류 아이콘과 쪽 수·날짜(meta)를 쓰고, 웹 검색 답변은 사이트 이름과 모노그램을 써요."
          stack
          minHeight={200}
          items={[
            {
              label: "내부 기록 (AssistantMessageText 방식)",
              detail: "icon + meta + onOpenSource",
              node: (
                <div className="dsd-kob-pop-stage">
                  <div className="dsd-kob-card is-compact">
                    <AICitations
                      parts={[
                        {
                          text: "4쪽 비교표에서 사후 인터뷰 편중을 확인할 수 있어요.",
                          cite: ["paper-2"],
                        },
                      ]}
                      sources={[CITATION_HERO_SOURCES[1]]}
                      onOpenSource={() => {}}
                    />
                  </div>
                </div>
              ),
            },
            {
              label: "웹 검색 근거 (WebGroundedText 방식)",
              detail: "site 모노그램 + 외부 링크",
              node: (
                <div className="dsd-kob-pop-stage">
                  <div className="dsd-kob-card is-compact">
                    <AICitations
                      parts={[
                        {
                          text: "일반 본문 대비 기준과 동작 줄이기 미디어 쿼리를 함께 확인해요.",
                          cite: ["w3c", "mdn"],
                        },
                      ]}
                      sources={CITATION_WEB_SOURCES}
                      onOpenSource={() => {}}
                    />
                  </div>
                </div>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="커스텀 본문 렌더 (renderAnswer)"
          description="renderAnswer(citation)을 넘기면 마크다운 굵은 글자나 목록 안에 원하는 위치로 인용 칩을 끼워 넣을 수 있어요."
          minHeight={180}
        >
          <div className="dsd-kob-pop-stage">
            <div className="dsd-kob-card is-compact">
              <AICitations
                parts={[
                  { text: "", cite: ["meeting-7"] },
                  { text: "", cite: ["paper-2"] },
                ]}
                sources={CITATION_HERO_SOURCES}
                onOpenSource={() => {}}
                renderAnswer={(citation) => (
                  <div className="dsd-kob-markdown-demo">
                    <p>
                      <strong>다음 미팅 준비:</strong> 2.3절 표 열을 먼저 통일해요.{" "}
                      {citation(0)}
                    </p>
                    <p>
                      <strong>참고 자료:</strong> 올린 비교표 4쪽의 분류를 기준으로 삼아요.{" "}
                      {citation(1)}
                    </p>
                  </div>
                )}
              />
            </div>
          </div>
        </PropertyBlock>

        <SubHead>마진 맞춤 변경 (Kokonut 원본과 달라진 점)</SubHead>
        <ReflowTable
          head={["항목", "Kokonut 원본", "마진 적용"]}
          rows={[
            [
              "출처 표시",
              "외부 URL의 호스트 이름과 첫 글자 모노그램만 표시",
              "CitationSource에 icon·meta를 추가해 내부 기록은 기록 종류 아이콘과 쪽 수·날짜를 표시해요.",
            ],
            [
              "본문 렌더링",
              "parts 배열의 평문 span만 순서대로 나열",
              "renderAnswer 콜백을 추가해 AssistantMessageText · WebGroundedText의 안전한 Markdown 안에 칩을 삽입해요.",
            ],
            [
              "근거 열기",
              "목록 항목이 항상 외부 href 링크로 이동",
              "onOpenSource를 추가해 주소가 없는 첨부·삭제 기록도 근거 보기로 열고, ⌘/Ctrl/Shift 클릭 시 내부 경로는 새 탭으로 열어요.",
            ],
            [
              "시각 토큰",
              "원본 zinc · blue 유틸리티와 고정 전환 시간",
              "패딩 시맨틱 토큰(--text, --brand, --selected-fill, kn-*, --motion-duration-*)으로 흡수했어요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="답변이 실제로 읽고 인용한 문장 바로 뒤에 근거 칩을 붙여, 사용자가 주장을 원문과 바로 대조하게 해요."
      >
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <AICitations
                parts={[
                  {
                    text: "7차 미팅에서 2.3절 초안 제출을 다음 주 화요일로 정했어요.",
                    cite: ["meeting-7"],
                  },
                ]}
                sources={[CITATION_HERO_SOURCES[0]]}
                onOpenSource={() => {}}
              />
            </div>
          }
          doText="해당 문장을 뒷받침하는 실제 기록만 번호·칩으로 연결하고, 미리보기에는 원문 발췌를 넣어요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span>7차 미팅에서 초안 제출을 정했어요.</span>
              <span className="dsd-kob-dodont-warn">
                #source-01 · #source-02 · #source-03 · #source-04 · #source-05
              </span>
            </div>
          }
          dontText="문장과 무관한 자료를 모두 달거나, 내부 식별자(#source-1 등)를 그대로 노출하지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <div className="dsx-inline-row is-tight">
                <Icon name="file" size={14} />
                <strong>선행연구_비교표_v2.pdf</strong>
              </div>
              <span className="dsd-kob-dodont-meta">파일 · 4쪽</span>
            </div>
          }
          doText="내부 자료는 종류 아이콘과 확인된 쪽 수(meta)만 간결하게 표시해요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <strong>https://internal.app/r/8f2a/attachments/c91d</strong>
              <span className="dsd-kob-dodont-warn">확인되지 않은 12쪽 중 4쪽 (추정)</span>
            </div>
          }
          dontText="내부 URL 전체나 확인되지 않은 전체 쪽 수를 추정해 채우지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "실제 동작"]}
          rows={[
            [
              "인용 칩 이름",
              "각 칩 버튼에 aria-label='근거: {출처 목록}'을 붙이고, 미리보기가 열리면 aria-describedby로 연결해요.",
            ],
            [
              "키보드 · 터치",
              "Tab 초점(onFocus)과 터치 탭(onClick)으로 즉시 열고, Escape · blur · 바깥 탭(pointerdown)으로 닫아요.",
            ],
            [
              "목록 확장 · 연동",
              "하단 ‘근거 N개’ 버튼에 aria-expanded · aria-controls를 두고, 목록 항목에 초점을 올리면 본문의 연결 문장이 함께 강조돼요.",
            ],
            [
              "동작 줄이기",
              "MotionConfig reducedMotion='user'와 kokonut-tokens.css 규칙으로 미리보기 이동·목록 펼침 전환을 줄여요.",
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
              description: "연구 도우미에 질문과 자료를 보내는 기본 입력창",
            },
            {
              route: "components/ai-attachment",
              title: "AI Attachment",
              description: "보낸 질문 위에 붙인 파일·기록 칩 표시",
            },
            {
              route: "components/tooltip",
              title: "Tooltip",
              description: "짧은 아이콘 이름·단축키 안내를 띄우는 공용 힌트",
            },
            {
              route: "patterns/assistant-input",
              title: "연구 도우미 입력창",
              description: "질문 입력부터 답변·근거 확인까지의 전체 흐름",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "연구 도우미 대화 답변 근거 연결",
              file: "src/pages/assistant/AssistantMessageText.tsx",
            },
            {
              where: "웹 검색 답변 근거 연결",
              file: "src/pages/assistant/WebGroundedText.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`<AICitations
  parts={[
    { text: "미팅 전에 비교 기준을 정리해요.", cite: ["meeting-7"] },
  ]}
  sources={[
    {
      id: "meeting-7",
      title: "7차 지도 미팅 받아쓴 글",
      url: "",
      site: "미팅",
      meta: "미팅 · 11월 28일",
      icon: <Icon name="calendar" size={12} />,
      snippet: "인터뷰 방식과 표본 크기 두 열을 먼저 맞추기로 했어요.",
    },
  ]}
  onOpenSource={(id) => openSource(id)}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 2. AI Autocomplete ───────────────────────── */

const AUTOCOMPLETE_PREFIX =
  "기존 연구에서는 참여자의 회고 인터뷰에 주로 의존했으나,";
const AUTOCOMPLETE_SUGGESTION =
  "본 연구에서는 미팅 직후 남긴 기록과 원고 수정 이력을 함께 비교해요.";
const AUTOCOMPLETE_INPUT_INITIAL =
  "2.3 선행연구 비교 기준\n\n기존 연구에서는 참여자의 회고 인터뷰에 주로 의존했으나, ";

function fakeKoreanSuggest(text: string): Promise<string | null> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      const trimmed = text.trimEnd();
      if (!trimmed) {
        resolve(null);
        return;
      }
      if (trimmed.endsWith("의존했으나,")) {
        resolve(
          "본 연구에서는 미팅 직후 남긴 기록과 원고 수정 이력을 함께 비교해요.",
        );
        return;
      }
      if (trimmed.includes("비교해요")) {
        resolve("이를 통해 연구자의 판단이 바뀐 시점을 구체적으로 추적할 수 있어요.");
        return;
      }
      resolve("다음 문단에서는 각 비교 기준을 표로 정리해 제시해요.");
    }, 180);
  });
}

function AIAutocompleteDoc() {
  const [acceptedText, setAcceptedText] = useState(AUTOCOMPLETE_PREFIX);
  const [ghostText, setGhostText] = useState(AUTOCOMPLETE_SUGGESTION);
  const [heroBatch, setHeroBatch] = useState(0);
  const [draft, setDraft] = useState(AUTOCOMPLETE_INPUT_INITIAL);
  const [ghostBatch, setGhostBatch] = useState(0);
  const [barVisible, setBarVisible] = useState(true);
  const [barAction, setBarAction] = useState("아직 수락 전이에요.");

  const acceptAllHero = () => {
    if (!ghostText) return;
    setAcceptedText((prev) => `${prev} ${ghostText}`);
    setGhostText("");
  };

  const acceptWordHero = () => {
    if (!ghostText) return;
    const match = /^\s*\S+/.exec(ghostText);
    if (!match) {
      acceptAllHero();
      return;
    }
    const word = match[0].trimStart();
    const rest = ghostText.slice(match[0].length).trimStart();
    setAcceptedText((prev) => `${prev} ${word}`);
    setGhostText(rest);
  };

  const resetHero = () => {
    setAcceptedText(AUTOCOMPLETE_PREFIX);
    setGhostText(AUTOCOMPLETE_SUGGESTION);
    setHeroBatch((n) => n + 1);
  };

  return (
    <>
      <Preview
        scale={1.12}
        minHeight={280}
        caption="제안은 흐린 글자로 표시해요. Tab으로 전체, 오른쪽 화살표로 한 단어를 넣고 Esc로 닫아요. 아래 ‘반영’ · ‘한 단어’ 버튼으로 마진 원고 편집기의 수락 동작을 바로 시험해 보세요."
        code={`<p>
  {prefix}{" "}
  <AutocompleteGhost ghost={suggestion} batch={batch} />
</p>
<AcceptBar
  visible={Boolean(suggestion)}
  onAccept={acceptAll}
  onWord={acceptOneWord}
/>`}
      >
        <div className="dsd-kob-stage-col">
          <div className="dsd-kob-card is-flush">
            <div className="dsd-kob-card-head">
              <strong>원고 초안 · 2.3 선행연구 비교 기준</strong>
              <span>{ghostText ? "이어쓰기 제안 표시 중" : "제안 반영됨"}</span>
            </div>
            <div className="dsd-kob-card-body">
              <p className="dsd-kob-manuscript">
                {acceptedText}
                {ghostText ? (
                  <>
                    {" "}
                    <AutocompleteGhost ghost={ghostText} batch={heroBatch} />
                  </>
                ) : null}
              </p>
            </div>
            <AcceptBar
              visible={Boolean(ghostText)}
              onAccept={acceptAllHero}
              onWord={acceptWordHero}
            />
          </div>
          <div className="dsx-inline-row is-center">
            <Button size="xs" variant="outline" onClick={resetHero}>
              {ghostText ? "단어 등장 다시 보기" : "제안 다시 띄우기"}
            </Button>
          </div>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="마진 원고 편집기(TipTap)에서는 전체 입력창 대신 AutocompleteGhost와 AcceptBar 두 조각을 분리해 커서 장식과 하단 막대로 붙여요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram dsd-kob-anatomy-box">
              <PinRail pins={[1, 2, 3]} />
              <div className="dsd-kob-card is-flush">
                <div className="dsd-kob-card-body">
                  <p className="dsd-kob-manuscript">
                    미팅 전에{" "}
                    <AutocompleteGhost
                      ghost="선행연구 비교 기준 세 가지를 표로 정리해요."
                      batch={0}
                    />
                  </p>
                </div>
                <AcceptBar visible onAccept={() => {}} onWord={() => {}} />
              </div>
              <PinRail pins={[4]} position="bottom" align="center" />
            </div>
          }
          parts={[
            "작성 중인 원문과 커서(제안은 커서 바로 뒤에 붙고 문서 내용에는 반영 전까지 저장되지 않아요)",
            "흐린 이어쓰기 제안(AutocompleteGhost: --text-tertiary 색, 단어별 28ms 지연·180ms 페이드)",
            "Tab 힌트 배지(마지막 단어와 whitespace-nowrap으로 묶여 다음 줄로 홀로 떨어지지 않아요)",
            "수락 막대(AcceptBar: 터치·마우스용 ‘반영’·‘한 단어’ 버튼과 데스크톱 ‘Esc 닫기’ 안내)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 ai-autocomplete.tsx가 내보내는 AutocompleteGhost, AcceptBar, AIAutocomplete 세 조각의 속성과 동작이에요."
      >
        <PropertyBlock
          title="AutocompleteGhost (원고 커서 장식 조각)"
          description="마진 TipTap 확장(AIAutocompleteGhost)이 커서 위치에 꽂는 순수 고스트 조각이에요. batch 값을 올리면 단어별 순차 등장(최대 12단어 × 28ms)을 다시 재생해요."
          minHeight={190}
        >
          <div className="dsd-kob-stage-col">
            <div className="dsd-kob-card is-compact">
              <p className="dsd-kob-manuscript">
                7차 미팅 피드백을 반영해{" "}
                <AutocompleteGhost
                  ghost="인터뷰 표본 기준과 기록 단위를 본문 앞부분에 먼저 밝혔어요."
                  batch={ghostBatch}
                />
              </p>
            </div>
            <Button
              size="xs"
              variant="outline"
              onClick={() => setGhostBatch((n) => n + 1)}
            >
              단어 등장 다시 보기 (batch: {ghostBatch})
            </Button>
          </div>
        </PropertyBlock>

        <PropertyBlock
          title="AcceptBar (터치 · 마우스 수락 막대)"
          description="Tab 키가 없는 터치 기기를 위한 막대예요. visible={false}일 때는 높이를 유지한 채 opacity-0 · pointer-events-none으로 숨겨 레이아웃이 덜컹거리지 않아요."
          stack
          minHeight={200}
          items={[
            {
              label: barVisible ? "visible={true} (제안 표시 중)" : "visible={false} (숨김 · 공간 유지)",
              detail: barAction,
              node: (
                <div className="dsd-kob-stage-col">
                  <div className="dsd-kob-card is-compact is-flush">
                    <div className="dsd-kob-card-body">
                      <AcceptBar
                        visible={barVisible}
                        onAccept={() => setBarAction("전체 제안을 반영했어요.")}
                        onWord={() => setBarAction("앞 한 단어만 반영했어요.")}
                      />
                    </div>
                  </div>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => setBarVisible((v) => !v)}
                  >
                    {barVisible ? "visible={false} 보기" : "visible={true} 보기"}
                  </Button>
                </div>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="독립 입력창 (AIAutocomplete · delay={400})"
          description="Kokonut 원본의 단일 textarea + 거울 레이어 입력창이에요. 문장 끝에 공백이나 글자를 입력하고 멈추면 가상 suggest 함수가 제안을 띄우고, 커서를 중간으로 옮기면 제안을 숨겨요."
          minHeight={220}
        >
          <div className="dsd-kob-stage-col">
            <div className="dsd-kob-card is-compact is-flush">
              <AIAutocomplete
                value={draft}
                onValueChange={setDraft}
                suggest={fakeKoreanSuggest}
                delay={400}
                label="독립 자동완성 입력창 예시"
                placeholder="문장을 이어 써 보세요."
              />
            </div>
            <Button
              size="xs"
              variant="outline"
              onClick={() => setDraft(AUTOCOMPLETE_INPUT_INITIAL)}
            >
              예시 문장으로 되돌리기
            </Button>
          </div>
        </PropertyBlock>

        <SubHead>마진 맞춤 변경 (Kokonut 원본과 달라진 점)</SubHead>
        <ReflowTable
          head={["항목", "Kokonut 원본", "마진 적용"]}
          rows={[
            [
              "편집기 연결",
              "단일 <textarea> + 거울 <div>로 고스트 텍스트를 겹쳐 표시",
              "TipTap 리치 텍스트 편집기에 맞추려고 AutocompleteGhost · AcceptBar만 꺼내 ProseMirror Decoration.widget으로 연결했어요.",
            ],
            [
              "호출 시점",
              "입력이 멈춘 뒤 delay(기본 400ms)마다 자동으로 suggest 호출",
              "의도하지 않은 AI 호출·크레딧 소모를 막기 위해 ‘AI 이어쓰기’ 버튼을 눌렀을 때만 커서 앞 최대 600자를 보내요.",
            ],
            [
              "원문 변경 검증",
              "타이핑이 바뀌면 request 번호를 올려 이전 응답 무시",
              "저장 전 변경이 있으면 먼저 저장(saveFirst)하고, 응답 도착 시 본문·커서가 바뀌었으면 제안을 폐기해요.",
            ],
            [
              "조합·모달 보호",
              "textarea onKeyDown에서만 Tab · → · Esc 처리",
              "WritingAutocomplete에서 한글 조합 중(isComposing)이나 대화상자가 열린 상태에서는 단축키를 가로채지 않아요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="이어쓰기는 사용자가 수락하기 전까지 본문을 바꾸지 않는 조용한 제안으로 유지해요."
      >
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <p className="dsd-kob-manuscript">
                미팅 전에{" "}
                <AutocompleteGhost ghost="비교 기준을 정리해요." />
              </p>
              <span className="dsd-kob-dodont-meta">
                Tab 전체 · → 한 단어 · Esc 닫기
              </span>
            </div>
          }
          doText="본문과 뚜렷이 구분되는 흐린 글자(--text-tertiary)로 제안하고, 수락할 때만 본문에 넣어요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <p className="dsd-kob-manuscript">
                미팅 전에 비교 기준을 정리해요. (자동 삽입됨)
              </p>
              <span className="dsd-kob-dodont-warn">
                지우려면 사용자가 직접 선택해 삭제해야 해요
              </span>
            </div>
          }
          dontText="사용자가 수락하기 전에 제안 문장을 본문에 먼저 써 넣지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <div className="dsx-inline-row is-tight">
                <Button size="xs" variant="ghost">
                  <Icon name="sparkles" variant="fill" size={14} />
                  AI 이어쓰기
                </Button>
                <span className="dsd-kob-dodont-meta">필요할 때만 요청</span>
              </div>
            </div>
          }
          doText="명시적 버튼으로 요청하고, 제안이 열리면 터치용 AcceptBar를 함께 보여 줘요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span className="dsd-kob-dodont-warn">
                매 문장 멈출 때마다 자동 AI 호출 · 크레딧 차감
              </span>
            </div>
          }
          dontText="원고를 쓰는 매 순간 자동으로 AI를 호출해 흐름을 방해하거나 크레딧을 쓰지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "실제 동작"]}
          rows={[
            [
              "키보드 조작",
              "Tab으로 전체 반영, 커서 끝에서 →로 한 단어 반영, Esc로 제안 닫기를 지원해요. 한글 조합 중 무시는 원고 편집기(WritingAutocomplete)에만 있고, 독립 AIAutocomplete에는 없어요.",
            ],
            [
              "초점 유지",
              "AcceptBar 버튼은 tabIndex={-1}과 onMouseDown preventDefault로 클릭·터치해도 편집기 초점과 커서 위치를 잃지 않아요.",
            ],
            [
              "스크린리더 안내",
              "AIAutocomplete는 aria-live='polite' 숨김 문단으로 ‘제안: {text} · Tab으로 반영해요’를 제안당 1회 낭독하고, 거울·장식 요소는 aria-hidden='true'로 숨겨요.",
            ],
            [
              "동작 줄이기",
              "prefers-reduced-motion: reduce에서는 .ai-autocomplete-word 애니메이션 길이를 1ms로 줄여 흐림·등장 움직임을 없애요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/ai-inline-edit",
              title: "AI Inline Edit",
              description: "선택한 문장을 원문과 단어 단위로 비교해 고쳐 쓰는 막대",
            },
            {
              route: "components/textarea",
              title: "Textarea",
              description: "일반 여러 줄 입력 칸과 자동 높이 규칙",
            },
            {
              route: "patterns/professor-suggestion",
              title: "교수 수정 제안 카드",
              description: "교수님이 남긴 문장 수정 제안을 원고에 반영하는 흐름",
            },
            {
              route: "foundations/motion",
              title: "움직임",
              description: "마이크로·진입 전환 시간과 동작 줄이기 기준",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "원고 편집기 AI 이어쓰기 (AutocompleteGhost · AcceptBar)",
              file: "src/pages/writing/WritingAutocomplete.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`// 원고 편집기(TipTap)에서 쓰는 조각 조합
<AutocompleteGhost ghost="비교 기준을 정리해요." batch={1} />
<AcceptBar
  visible={Boolean(suggestion)}
  onAccept={acceptAll}
  onWord={acceptOneWord}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 3. AI Inline Edit ───────────────────────── */

const INLINE_DIFF_SAMPLES = [
  {
    id: "concise",
    label: "더 간결하게",
    before:
      "선행연구의 경우에는 참여자의 경험을 회고 인터뷰를 통해서만 기록하고 있다는 한계가 존재한다고 볼 수 있다.",
    after:
      "선행연구는 참여자 경험을 회고 인터뷰로만 기록했다는 한계가 있어요.",
  },
  {
    id: "professor",
    label: "교수 수정 제안",
    before:
      "미팅 전에 할 일을 확인하고 지난 원고를 다시 살펴보았다.",
    after:
      "미팅 전에 비교 기준 3가지를 정리하고 2.3절 초안을 점검했어요.",
  },
] as const;

const INLINE_DOC_PARAGRAPHS = [
  "기존 연구에서는 참여자의 경험을 회고 인터뷰로만 수집해 현장 맥락이 빠지기 쉬웠어요.",
  "본 연구에서는 미팅 직후 받아쓴 글과 원고 수정 이력을 함께 비교해 판단이 바뀐 지점을 기록해요.",
];

async function fakeKoreanRewrite(
  text: string,
  instruction: string,
  attempt: number,
  signal: AbortSignal,
): Promise<string> {
  await wait(320);
  if (signal.aborted) {
    throw new DOMException("중단했어요.", "AbortError");
  }
  if (instruction.includes("간결")) {
    return attempt % 2 === 0
      ? text.replace("수집해 현장 맥락이 빠지기 쉬웠어요.", "모아 현장 맥락이 비기 쉬웠어요.")
      : "기존 연구는 회고 인터뷰에만 의존해 현장 맥락이 빠지기 쉬웠어요.";
  }
  if (instruction.includes("명확")) {
    return `${text.replace(/\.$/, "")} (기준 3가지로 정리했어요.)`;
  }
  return attempt % 2 === 0
    ? `${text.replace("쉬웠어요.", "어려웠어요.").replace("기록해요.", "남겨요.")}`
    : text.replace("함께 비교해", "나란히 대조해");
}

function AIInlineEditDoc() {
  const [sampleIndex, setSampleIndex] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const [heroNote, setHeroNote] = useState(
    "삭제된 단어는 취소선, 추가된 단어는 긍정 색 틴트로 표시해요.",
  );
  const [promptText, setPromptText] = useState("더 간결하게 줄여 주세요");
  const [barVersion, setBarVersion] = useState(1);
  const promptInputRef = useRef<HTMLInputElement>(null);
  const acceptRef = useRef<HTMLButtonElement>(null);
  const discardRef = useRef<HTMLButtonElement>(null);
  const sample = INLINE_DIFF_SAMPLES[sampleIndex];

  return (
    <>
      <Preview
        scale={1.12}
        minHeight={280}
        caption="제안을 적용하기 전에 선택한 원문이 그대로인지 확인해요. 쓰는 사람이 언제든 제안을 버릴 수 있어요."
        code={`<InlineDiffPreview
  before="미팅 전에 할 일을 확인해요."
  after="미팅 전에 비교 기준을 정리해요."
/>
<InlineEditBar
  focusPrompt={false}
  phase="review"
  instruction={instruction}
  onInstruction={setInstruction}
  onRun={runInlineEdit}
  onStop={discardInline}
  onAccept={applyInlineEdit}
  onDiscard={discardInline}
  unchanged={before === after}
  label="더 간결하게"
  position={toolbarPosition}
/>`}
      >
        <div className="dsd-kob-stage-col">
          <div className="dsd-kob-card is-flush">
            <div className="dsd-kob-card-head">
              <strong>단어 비교 미리보기 · {sample.label}</strong>
              <Badge tone="positive">제안 확인 중</Badge>
            </div>
            <InlineDiffPreview
              key={`${sample.id}-${replayKey}`}
              before={sample.before}
              after={sample.after}
            />
            <div className="dsd-kob-bar-foot">
              <ReviewBar
                label={sample.label}
                mod="⌘"
                count={2}
                version={sampleIndex}
                unchanged={false}
                acceptRef={acceptRef}
                discardRef={discardRef}
                onVersion={(next) => {
                  setSampleIndex(next);
                  setHeroNote(
                    `${INLINE_DIFF_SAMPLES[next].label} 예시로 전환했어요.`,
                  );
                }}
                onAgain={() => {
                  setReplayKey((n) => n + 1);
                  setHeroNote("단어 비교 애니메이션을 다시 재생했어요.");
                }}
                onDiscard={() =>
                  setHeroNote("제안을 버렸어요. 원문은 바뀌지 않아요.")
                }
                onAccept={() =>
                  setHeroNote(
                    "제안을 반영했어요. 되돌리려면 ⌘Z(Ctrl+Z)를 눌러요.",
                  )
                }
              />
            </div>
          </div>
          <p className="dsd-kob-status-line" role="status">
            {heroNote}
          </p>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="마진 원고 편집기(WritingReview)에서는 단어 비교(InlineDiffPreview)와 떠 있는 조작 막대(InlineEditBar)를 포털로 띄워 원문 위에 겹쳐 보여 줘요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram dsd-kob-anatomy-box">
              <PinRail pins={[1, 2]} align="around" />
              <div className="dsd-kob-card is-compact is-flush">
                <InlineDiffPreview
                  before="미팅 전에 할 일을 확인해요."
                  after="미팅 전에 비교 기준을 정리해요."
                />
                <div className="dsd-kob-bar-foot">
                  <ReviewBar
                    label="더 간결하게"
                    mod="⌘"
                    count={1}
                    version={0}
                    unchanged={false}
                    acceptRef={acceptRef}
                    discardRef={discardRef}
                    onVersion={() => {}}
                    onAgain={() => {}}
                    onDiscard={() => {}}
                    onAccept={() => {}}
                  />
                </div>
              </div>
              <PinRail pins={[3, 4]} position="bottom" align="around" />
            </div>
          }
          parts={[
            "삭제된 원문(<del>: 흐린 글자와 빨간 취소선으로 빠질 단어를 먼저 보여 줘요)",
            "추가된 제안(<ins>: --success 14% 틴트 바탕과 긍정 색 글자로 새 단어를 표시해요)",
            "지시 요약 · 다시 쓰기(요청한 지시 문구와 같은 지시로 다시 요청하는 회전 아이콘 버튼)",
            "버리기 · 반영 버튼(언제든 원문을 유지한 채 닫거나 ⌘↵/Ctrl+↵로 확정해요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 ai-inline-edit.tsx가 제공하는 3단계 막대(prompt · thinking · review)와 전체 카드형 AIInlineEdit(문장 선택 → 고쳐 쓰기)이에요."
      >
        <PropertyBlock
          title="조작 막대 단계 (PromptBar · thinking · ReviewBar)"
          description="InlineEditBar는 prompt(지시 입력 + 4개 프리셋) → thinking(생성 중 + 중단) → review(버전·다시 쓰기·버리기·반영) 순으로 부드럽게 높이를 바꿔요."
          stack
          minHeight={220}
          items={[
            {
              label: "prompt 단계 (PromptBar · 기본 프리셋 4개)",
              detail: "더 간결하게 · 더 명확하게 · 더 자연스럽게 · 문장 다듬기",
              node: (
                <div className="dsd-kob-inline-bar-shell">
                  <PromptBar
                    instruction={promptText}
                    onInstruction={setPromptText}
                    onRun={(text) => setPromptText(text)}
                    inputRef={promptInputRef}
                  />
                </div>
              ),
            },
            {
              label: "thinking 단계 (응답 대기 · 중단 가능)",
              detail: "AbortController로 진행 중 요청 취소",
              node: (
                <div className="dsd-kob-inline-bar-shell">
                  <div className="dsd-kob-thinking-bar">
                    <span className="dsx-inline-row is-tight">
                      <span className="dsd-kob-thinking-dots" aria-hidden="true">
                        <span className="dsd-kob-thinking-dot" />
                        <span className="dsd-kob-thinking-dot" />
                        <span className="dsd-kob-thinking-dot" />
                      </span>
                      <span>문장을 고쳐 쓰는 중 · 더 간결하게</span>
                    </span>
                    <Button size="xs" variant="ghost">
                      <Icon name="stop" size={12} />
                      중단
                    </Button>
                  </div>
                </div>
              ),
            },
            {
              label: "review 단계 (ReviewBar · 버전 비교 · unchanged 비활성)",
              detail: "원문과 같으면 ‘반영’ 버튼 비활성",
              node: (
                <div className="dsd-kob-stage-col">
                  <div className="dsd-kob-inline-bar-shell">
                    <ReviewBar
                      label={barVersion === 1 ? "더 간결하게" : "이미 자연스러운 문장이에요"}
                      mod="⌘"
                      count={2}
                      version={barVersion}
                      unchanged={barVersion === 0}
                      acceptRef={acceptRef}
                      discardRef={discardRef}
                      onVersion={setBarVersion}
                      onAgain={() => setBarVersion((v) => (v === 0 ? 1 : 0))}
                      onDiscard={() => {}}
                      onAccept={() => {}}
                    />
                  </div>
                </div>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="전체 문서 카드 체험 (AIInlineEdit)"
          description="아래 문장 일부를 마우스로 드래그해 선택하면 최대 폭 384px의 고쳐 쓰기 막대가 열려요. 가상 rewrite 함수로 동작하며 실제 AI를 호출하지 않아요."
          minHeight={260}
        >
          <div className="dsd-kob-pop-stage dsd-kob-inline-edit-host">
            <AIInlineEdit
              title="2.3 선행연구 비교 기준"
              paragraphs={INLINE_DOC_PARAGRAPHS}
              rewrite={fakeKoreanRewrite}
            />
          </div>
        </PropertyBlock>

        <SubHead>마진 맞춤 변경 (Kokonut 원본과 달라진 점)</SubHead>
        <ReflowTable
          head={["항목", "Kokonut 원본", "마진 적용"]}
          rows={[
            [
              "편집기 연결",
              "자체 카드 안에서 평문 paragraphs 배열을 직접 수정",
              "InlineDiffPreview와 InlineEditBar만 분리해 TipTap 편집기 위에 createPortal로 띄워요(WritingReview.tsx).",
            ],
            [
              "초점 진입",
              "문장을 선택하자마자 지시 입력칸으로 자동 포커스",
              "focusPrompt={false}를 추가해 단순 선택·복사 시 초점을 빼앗지 않고, ⌘/(Ctrl+/)로 지시칸에 진입해요.",
            ],
            [
              "교수 수정 제안",
              "AI 고쳐 쓰기 전용",
              "교수 수정 제안(propose)을 원고에 띄울 때도 같은 비교·반영 막대를 재사용해요.",
            ],
            [
              "원문 일치 검증",
              "선택 범위 인덱스를 그대로 교체",
              "반영 직전 editor.state.doc.textBetween과 원문 일치를 다시 검사해 그사이 바뀐 문장은 덮어쓰지 않아요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="원고 편집기 안의 세 가지 AI 도움(이어쓰기·선택 고쳐 쓰기·문장 점검)과 교수 수정 제안의 자리를 섞지 않아요."
      >
        <SubHead>원고 수정 흐름 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "선택 문장 고쳐 쓰기",
              variant: <code>InlineEditBar + InlineDiffPreview</code>,
              count: "선택당 1개",
              usage: "한 문장·문단을 더 간결하거나 명확하게 다듬고 단어 차이 확인 뒤 반영",
            },
            {
              level: "교수 수정 제안 반영",
              variant: <code>propose() → InlineEditBar</code>,
              count: "제안당 1개",
              usage: "교수님이 남긴 대체 문장을 원고 자리에서 바로 비교·적용",
            },
            {
              level: "커서 뒤 이어쓰기",
              variant: <code>AutocompleteGhost + AcceptBar</code>,
              count: "커서 1곳",
              usage: "막힌 문단 뒤로 한두 문장을 이어 볼 때",
            },
            {
              level: "전체·긴 문단 점검",
              variant: <code>AI 문장 점검 패널</code>,
              count: "여백 패널 1개",
              usage: "논리 흐름·근거 누락처럼 여러 제안을 모아 검토할 때",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <InlineDiffPreview
                before="할 일을 확인해요."
                after="비교 기준을 정리해요."
              />
              <span className="dsd-kob-dodont-meta">
                반영 전 원문 일치 확인 · ⌘Z 되돌리기 지원
              </span>
            </div>
          }
          doText="바뀌는 단어를 먼저 보여 주고, 사용자가 ‘반영’을 누른 뒤에도 원문이 그대로인지 확인해 적용해요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span>비교 기준을 정리해요.</span>
              <span className="dsd-kob-dodont-warn">
                비교 없이 선택 문장을 즉시 덮어씀
              </span>
            </div>
          }
          dontText="차이를 보여 주지 않고 본문을 바로 바꾸거나, 사용자가 버릴 수 없게 막지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <strong>focusPrompt=&#123;false&#125;</strong>
              <span className="dsd-kob-dodont-meta">
                드래그 선택 중에는 편집기 초점 유지 · ⌘/로 입력칸 진입
              </span>
            </div>
          }
          doText="리치 텍스트 편집기에서는 드래그 복사·서식 적용을 방해하지 않게 자동 포커스를 꺼요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span className="dsd-kob-dodont-warn">
                글자만 긁어도 ⌘C 대신 AI 입력칸에 초점이 끌려감
              </span>
            </div>
          }
          dontText="문장을 선택할 때마다 강제로 지시 입력칸에 포커스를 옮기지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "실제 동작"]}
          rows={[
            [
              "역할 · 단축키",
              "role='group', aria-label='AI로 고쳐 쓰기'를 두고 focusPrompt={false}일 때 aria-keyshortcuts='Meta+/ Control+/'를 표기해요.",
            ],
            [
              "시맨틱 차이 표시",
              "삭제는 <del>, 추가는 <ins> 태그를 쓰고, review 단계 진입 시 aria-live='polite'로 ‘수정안을 확인하고 반영하거나 버려 주세요.’를 낭독해요.",
            ],
            [
              "키보드 · 조합 보호",
              "Esc로 단계 되돌리기·중단·버리기, ⌘↵(Ctrl+↵)로 반영하며, 한글 입력 조합 중(isComposing · keyCode 229)에는 단축키를 무시해요.",
            ],
            [
              "동작 줄이기",
              "useReducedMotion() 감지 시 단어별 스트리밍(16·26·34ms+)과 settling(180ms)·discarding(160ms) 지연을 건너뛰고 즉시 전환해요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/ai-autocomplete",
              title: "AI Autocomplete",
              description: "커서 뒤에 이어쓰기 문장을 흐리게 제안하는 조각",
            },
            {
              route: "patterns/professor-suggestion",
              title: "교수 수정 제안 카드",
              description: "교수님의 수정 제안을 원고에 연결해 확인하는 패턴",
            },
            {
              route: "patterns/version",
              title: "원고 버전",
              description: "큰 수정 전후를 비교하고 되돌리는 버전 관리",
            },
            {
              route: "components/button-group",
              title: "Button Group",
              description: "원고에서 글 선택 시 뜨는 유리 도구 막대",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "원고 편집기 선택 문장 고쳐 쓰기 · 교수 수정 제안",
              file: "src/pages/writing/WritingReview.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`<InlineDiffPreview
  before={original}
  after={rewritten}
/>
<InlineEditBar
  focusPrompt={false}
  phase={busy ? "thinking" : "review"}
  instruction={instruction}
  onInstruction={setInstruction}
  onRun={runInlineEdit}
  onStop={discard}
  onAccept={apply}
  onDiscard={discard}
  unchanged={original === rewritten}
  label={instruction}
  position={toolbarPosition}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 4. AI Send ───────────────────────── */

const SEND_HERO_DRAFT: DraftEmail = {
  from: "마진 · 검토 요청 알림",
  toName: "신교수님",
  toEmail: "advisor@example.com",
  subject: "[마진] 2.3절 선행연구 비교표 2차 검토 요청",
  body: "‘2.3절 선행연구 비교표’ 검토 요청이 공유되었어요. 아래 링크에서 수정 내용과 첨부 파일을 확인할 수 있어요.\n\nhttps://margin-research.pages.dev/reviews/demo-2",
};

const SEND_INVITE_DRAFT: DraftEmail = {
  from: "마진 · 연구 초대",
  toName: "coauthor@example.com",
  toEmail: "coauthor@example.com",
  subject: "마진 연구 초대",
  body: "공동연구자로 연구에 초대해요. 메일의 초대 링크에서 초대를 수락할 수 있어요.",
};

function AISendDoc() {
  const [heroKey, setHeroKey] = useState(0);
  const [failKey, setFailKey] = useState(0);
  const [heroLog, setHeroLog] = useState(
    "‘메일 발송 요청하기’를 누르면 5초 원형 카운트다운과 ‘되돌리기’ 버튼이 나타나요.",
  );

  return (
    <>
      <Preview
        scale={1.05}
        minHeight={380}
        caption="마진에서 본문은 읽기 전용이에요. 보내기를 누른 다음 5초 안에 취소할 수 있어요. (가상 전송, 실제 메일은 나가지 않아요)"
        code={`<AISend
  draft={{
    from: "마진 · 검토 요청 알림",
    toName: "신교수님",
    toEmail: "advisor@example.com",
    subject: "[마진] 2.3절 선행연구 비교표 2차 검토 요청",
    body: "‘2.3절 선행연구 비교표’ 검토 요청이 공유되었어요.",
  }}
  readOnly
  undoSeconds={5}
  sendLabel="메일 발송 요청하기"
  onSend={async () => {
    await requestReviewNotify(requestId);
  }}
/>`}
      >
        <div className="dsd-kob-stage-col">
          <div className="dsd-kob-send-wrap">
            <AISend
              key={heroKey}
              draft={SEND_HERO_DRAFT}
              readOnly
              undoSeconds={5}
              sendLabel="메일 발송 요청하기"
              onSend={async () => {
                await wait(500);
                setHeroLog(
                  "가상 발송 요청을 마쳤어요. ‘초기화’로 다시 시험해 볼 수 있어요.",
                );
              }}
            />
          </div>
          <div className="dsx-inline-row is-center">
            <p className="dsd-kob-status-line" role="status">
              {heroLog}
            </p>
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                setHeroKey((n) => n + 1);
                setHeroLog(
                  "초안으로 되돌렸어요. 5초 카운트다운과 되돌리기를 다시 시험해 보세요.",
                );
              }}
            >
              초안 초기화
            </Button>
          </div>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="발송 전 수신자·제목·포함 내용을 한 카드에서 확인하고, 보내기 뒤에는 같은 카드가 부드럽게(AutoHeight 300ms) 완료 한 줄로 접혀요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram dsd-kob-anatomy-box">
              <PinRail pins={[1, 2]} align="around" />
              <div className="dsd-kob-send-wrap">
                <AISend
                  draft={SEND_INVITE_DRAFT}
                  readOnly
                  undoSeconds={5}
                  sendLabel="초대 메일 보내기"
                  onSend={async () => wait(400)}
                />
              </div>
              <PinRail pins={[3, 4]} position="bottom" align="around" />
            </div>
          }
          parts={[
            "수신자 · 제목 머리(<dl>: 받는 사람 이름·이메일과 메일 제목을 한 줄씩 표시해요)",
            "메일 본문(<textarea rows={6}>: 마진은 서버 고정 템플릿이므로 readOnly로 잠가요)",
            "발신 출처(draft.from: ‘마진 · 검토 요청 알림’처럼 어떤 알림인지 왼쪽 하단에 적어요)",
            "보내기 · 5초 되돌리기 영역(누르면 5초 원형 SVG 링이 줄어들며 왼쪽에 ‘되돌리기’ 버튼이 나타나요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 AISend(src/components/kokonut/ai-send.tsx)가 제공하는 readOnly, disabled, writing, undoSeconds, sendLabel, 실패 복구와 대화 문맥(prompt · message) 옵션이에요."
      >
        <PropertyBlock
          title="상태 (writing · disabled · 발송 실패 복구)"
          description="writing이나 disabled일 때는 보내기 버튼을 비활성화하고, onSend가 오류를 던지면 초안 상태로 돌아와 role='alert' 오류 문구를 보여 줘요."
          stack
          minHeight={240}
          items={[
            {
              label: "writing={true} · disabled (초안 준비 중 또는 전송 불가)",
              detail: "본문 읽기 전용 · 보내기 버튼 50% 흐림",
              node: (
                <div className="dsd-kob-send-wrap">
                  <AISend
                    draft={SEND_INVITE_DRAFT}
                    readOnly
                    writing
                    sendLabel="초대 메일 보내기"
                    onSend={async () => {}}
                  />
                </div>
              ),
            },
            {
              label: "실패 시 초안 복구 (undoSeconds={2} · 눌러서 확인)",
              detail: "2초 뒤 가상 오류 발생 → 초안 복귀 + role='alert'",
              node: (
                <div className="dsd-kob-stage-col">
                  <div className="dsd-kob-send-wrap">
                    <AISend
                      key={failKey}
                      draft={SEND_INVITE_DRAFT}
                      readOnly
                      undoSeconds={2}
                      sendLabel="실패 시험하기"
                      onSend={async () => {
                        await wait(300);
                        throw new Error(
                          "메일 서버에 연결하지 못했어요. 링크를 복사해 직접 전해 주세요.",
                        );
                      }}
                    />
                  </div>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => setFailKey((n) => n + 1)}
                  >
                    실패 예시 초기화
                  </Button>
                </div>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="대화형 문맥 (prompt · message)"
          description="Kokonut 원본처럼 질문 말풍선(prompt)과 안내 줄(message)을 위에 붙일 수 있어요. 마진 대화상자·설정 화면에서는 생략하고 카드만 단독으로 써요."
          minHeight={260}
        >
          <div className="dsd-kob-send-wrap">
            <AISend
              prompt="교수님께 2차 검토 링크를 메일로 알려 줘"
              message="보내기 전에 받는 사람과 내용을 확인해 주세요."
              draft={SEND_HERO_DRAFT}
              readOnly
              undoSeconds={5}
              sendLabel="메일 발송 요청하기"
              onSend={async () => wait(400)}
            />
          </div>
        </PropertyBlock>

        <SubHead>마진 맞춤 변경 (Kokonut 원본과 달라진 점)</SubHead>
        <ReflowTable
          head={["항목", "Kokonut 원본", "마진 적용"]}
          rows={[
            [
              "본문 편집",
              "사용자가 카드 안 textarea에서 본문을 직접 고칠 수 있음",
              "readOnly · disabled · sendLabel 속성을 추가했고, 서버가 고정 템플릿만 보내므로 본문을 readOnly로 잠가요.",
            ],
            [
              "완료 문구",
              "‘Sent to {name}’처럼 전달 완료로 표시",
              "‘{name}에게 메일 발송을 요청했어요’로 바꿔 실제 도착 여부를 단정하지 않아요.",
            ],
            [
              "대상 변경 취소",
              "내부 상태만 유지",
              "ReviewNotifyBar와 ProjectInvites에서 대상이 바뀌면 key를 교체해 진행 중인 5초 예약을 즉시 취소해요.",
            ],
            [
              "배치",
              "채팅 말풍선 + 안내 문장 아래 배치",
              "검토 요청 대화상자(ReviewNotifyBar)와 연구 설정 초대 폼(ProjectInvites) 안에 카드만 단독 배치해요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="외부로 나가는 메일은 보내기 전 내용 확인과 5초 되돌리기 여유를 반드시 함께 제공해요."
      >
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <strong>신교수님에게 메일 발송을 요청했어요 · 방금</strong>
              <span className="dsd-kob-dodont-meta">
                도착 여부는 이 화면에서 알 수 없어요.
              </span>
            </div>
          }
          doText="요청 사실만 분명히 알리고, 5초 안에 취소할 수 있는 되돌리기 여유를 둬요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span className="dsd-kob-dodont-warn">
                교수님께 메일이 성공적으로 도착했어요!
              </span>
            </div>
          }
          dontText="확인할 수 없는 수신·열람 여부를 성공으로 단정하거나 취소 없이 즉시 발송하지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <strong>readOnly=&#123;true&#125; + key=&#123;target&#125;</strong>
              <span className="dsd-kob-dodont-meta">
                고정 본문 잠금 · 수신자 변경 시 예약 자동 취소
              </span>
            </div>
          }
          doText="서버가 본문 수정을 지원하지 않으면 readOnly로 잠그고, 대상이 바뀌면 key로 예약을 초기화해요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span className="dsd-kob-dodont-warn">
                본문을 고쳐도 서버 템플릿이 그대로 전송됨
              </span>
            </div>
          }
          dontText="실제로 반영되지 않는 편집 칸을 열어 두어 사용자가 수정된 줄 착각하게 만들지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "실제 동작"]}
          rows={[
            [
              "구조 · 라벨",
              "수신자·제목은 <dl>/<dt>/<dd>로 구조화하고, 본문 <textarea>에 sr-only <label htmlFor> ‘메일 내용’을 연결해요.",
            ],
            [
              "초점 복귀",
              "5초 카운트다운 중 ‘되돌리기’를 누르면 requestAnimationFrame으로 보내기 버튼에 초점을 돌려줘요.",
            ],
            [
              "상태 · 오류 낭독",
              "aria-live='polite' 숨김 영역이 ‘{N}초 뒤 메일 발송을 요청해요’·‘메일 발송 요청함’을 알리고, 실패 오류는 role='alert'로 즉시 낭독해요.",
            ],
            [
              "동작 줄이기",
              "MotionConfig reducedMotion='user'로 카드 높이 전환·체크 스프링·숫자 이동을 줄여요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/action-button",
              title: "Action Button",
              description: "링크 복사처럼 되돌리기 창 없이 1-3초 안에 끝나는 단일 실행 버튼",
            },
            {
              route: "components/dialog",
              title: "Dialog",
              description: "ReviewNotifyBar에서 메일 초안을 감싸는 유리 대화상자",
            },
            {
              route: "patterns/review-request",
              title: "검토 요청",
              description: "검토 링크 생성과 교수님께 메일로 알리기 전체 흐름",
            },
            {
              route: "screens/send",
              title: "교수님께 보내기",
              description: "검토 요청 발송 화면 시안",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "검토 요청 메일 알림 대화상자",
              file: "src/pages/reviews/ReviewNotifyBar.tsx",
            },
            {
              where: "연구 설정 공동연구자 · 지도교수 초대",
              file: "src/pages/settings/ProjectInvites.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`<AISend
  key={\`\${requestId}:\${professorEmail}\`}
  draft={{
    from: "마진 · 검토 요청 알림",
    toName: professorEmail,
    toEmail: professorEmail,
    subject: "[마진] 2.3절 검토 요청",
    body: "검토 요청이 공유되었어요.",
  }}
  readOnly
  undoSeconds={5}
  sendLabel="메일 발송 요청하기"
  onSend={sendNow}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 5. AI Schedule ───────────────────────── */

const SCHEDULE_HERO_SLOTS: ScheduleSlot[] = [
  {
    id: "thu-14",
    weekday: "목",
    month: "12월",
    day: 11,
    time: "14:00 – 14:30",
    at: [14, 14.5],
    you: [],
    them: [],
    note: "3/3명 가능",
  },
  {
    id: "fri-10",
    weekday: "금",
    month: "12월",
    day: 12,
    time: "10:00 – 10:30",
    at: [10, 10.5],
    you: [[10, 10.5]],
    them: [],
    note: "2/3명 가능",
  },
  {
    id: "mon-16",
    weekday: "월",
    month: "12월",
    day: 15,
    time: "16:00 – 16:30",
    at: [16, 16.5],
    you: [],
    them: [[16, 16.5]],
    note: "2/3명 가능",
  },
];

function AIScheduleDoc() {
  const [selectedIds, setSelectedIds] = useState<string[]>(["thu-14"]);
  const [singleKey, setSingleKey] = useState(0);

  const toggleSlot = (id: string, next: boolean) => {
    setSelectedIds((prev) =>
      next ? [...prev, id] : prev.filter((item) => item !== id),
    );
  };

  return (
    <>
      <Preview
        scale={1.04}
        minHeight={380}
        caption="마진에서는 한 사람이 여러 시간대를 고를 수 있어요. 후보를 누르면 8:00–18:00 하루 막대(DayLanes)가 펼쳐져요. 선택한 시간대를 외부 달력에 보내지 않아요."
        code={`<AISchedule
  slots={slots}
  title="8차 지도 미팅 시간 조율"
  duration="시간 조율"
  timezone="Asia/Seoul"
  with={{ name: "참여자 3명", initials: "3" }}
  me={{ name: "내 선택", initials: "나" }}
  availability={{
    ids: available,
    disabled: !editable,
    onToggle,
  }}
/>`}
      >
        <div className="dsd-kob-stage-col">
          <div className="dsd-kob-schedule-wrap">
            <AISchedule
              slots={SCHEDULE_HERO_SLOTS}
              title="8차 지도 미팅 시간 조율"
              duration="시간 조율"
              timezone="Asia/Seoul"
              with={{ name: "참여자 3명", initials: "3" }}
              me={{ name: "내 선택", initials: "나" }}
              availability={{
                ids: selectedIds,
                disabled: false,
                onToggle: toggleSlot,
              }}
            />
          </div>
          <p className="dsd-kob-status-line" role="status">
            선택한 후보: {selectedIds.length}개 (여러 시간대를 동시에 선택할 수 있어요)
          </p>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="바깥 24px 둥근 틀 안에 상단 메타 줄, 흰색 20px 후보 목록 카드, 하단 범례(또는 확정 상태)를 겹쳐 놓은 구조예요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram dsd-kob-anatomy-box">
              <PinRail pins={[1, 2]} align="around" />
              <div className="dsd-kob-schedule-wrap">
                <AISchedule
                  slots={SCHEDULE_HERO_SLOTS.slice(0, 2)}
                  title="8차 지도 미팅"
                  duration="시간 조율"
                  timezone="Asia/Seoul"
                  with={{ name: "참여자 3명", initials: "3" }}
                  me={{ name: "내 선택", initials: "나" }}
                  availability={{
                    ids: ["thu-14"],
                    disabled: false,
                    onToggle: () => {},
                  }}
                />
              </div>
              <PinRail pins={[3, 4]} position="bottom" align="around" />
            </div>
          }
          parts={[
            "상단 요약 줄(duration · 참여자 이름 또는 인원 · 시간대)",
            "후보 행(40px 날짜 타일 · 요일과 24시간제 시각 · 응답 수 note · 체크/라디오 표시)",
            "하루 시간대 비교 막대(DayLanes: 선택한 후보 아래 펼쳐지며 기본 8:00–18:00 구간에 내 선택·상대 막대와 파란 후보 블록 표시)",
            "하단 범례 · 확정 구역(투표 중에는 ‘선택 안 함 · 후보 시간’ 범례, 단일 확정 모드에서는 ‘시간 확정’ 버튼, 확정 뒤에는 참여자 아바타와 체크 표시)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 AISchedule(src/components/kokonut/ai-schedule.tsx)이 제공하는 다중 투표(availability), 원본 단일 확정(onBook), 확정 완료(confirmedSlotId), 읽기 전용(availability.disabled) 상태예요."
      >
        <PropertyBlock
          title="단일 확정 모드 (원본 onBook · radio) vs 확정 완료 (confirmedSlotId)"
          description="availability를 넘기지 않으면 원본처럼 라디오 1개 선택 + ‘시간 확정’ 버튼이 나타나고, confirmedSlotId를 넘기면 확정된 1개 후보만 남긴 완료 카드로 열려요."
          stack
          minHeight={260}
          items={[
            {
              label: "원본 단일 확정 모드 (onBook · 눌러서 확정 전환 체험)",
              detail: "radio 선택 + ‘시간 확정’ 버튼 → 400ms 뒤 확정 상태",
              node: (
                <div className="dsd-kob-stage-col">
                  <div className="dsd-kob-schedule-wrap">
                    <AISchedule
                      key={singleKey}
                      slots={SCHEDULE_HERO_SLOTS.slice(0, 2)}
                      title="8차 지도 미팅"
                      duration="30분"
                      timezone="Asia/Seoul"
                      with={{ name: "신교수님", initials: "신" }}
                      me={{ name: "김연구", initials: "김" }}
                      onBook={async () => wait(400)}
                      confirmation={(slot) =>
                        `${slot.weekday} ${slot.time}으로 미팅 시간을 확정했어요.`
                      }
                    />
                  </div>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => setSingleKey((n) => n + 1)}
                  >
                    다시 고르기
                  </Button>
                </div>
              ),
            },
            {
              label: "확정 완료 상태 (confirmedSlotId='thu-14')",
              detail: "다른 후보 접힘 · ‘확정된 시간’ 배지 · 조작 잠금",
              node: (
                <div className="dsd-kob-schedule-wrap">
                  <AISchedule
                    slots={SCHEDULE_HERO_SLOTS}
                    title="8차 지도 미팅"
                    duration="시간 조율"
                    timezone="Asia/Seoul"
                    with={{ name: "참여자 3명", initials: "3" }}
                    me={{ name: "내 선택", initials: "나" }}
                    confirmedSlotId="thu-14"
                    availability={{
                      ids: ["thu-14"],
                      disabled: true,
                      onToggle: () => {},
                    }}
                  />
                </div>
              ),
            },
          ]}
        />

        <SubHead>마진 맞춤 변경 (Kokonut 원본과 달라진 점)</SubHead>
        <ReflowTable
          head={["항목", "Kokonut 원본", "마진 적용"]}
          rows={[
            [
              "선택 방식",
              "radio로 후보 1개만 고르고 ‘시간 확정’ 버튼으로 예약",
              "availability 속성을 추가해 checkbox 다중 선택으로 바꿨고, 투표 모드에서는 하단 확정 버튼을 숨겨요.",
            ],
            [
              "확정 상태 표시",
              "버튼을 눌러야만 booked 상태로 진입",
              "confirmedSlotId 속성을 추가해 이미 확정된 시간 조율은 처음부터 확정 카드로 표시해요.",
            ],
            [
              "외부 달력 연동",
              "확정 시 화상 회의 초대장 발송 데모 문구 포함",
              "외부 달력(Google Calendar 등)에 보내지 않고, AvailabilityGrid에서 실제 참석자 응답 수({count}/{total}명 가능)만 연결해요.",
            ],
            [
              "시간대 · 시각",
              "고정 ‘CET’·영어 요일",
              "브라우저 시간대와 lib/time-format.ts 설정(기본 24시간제)으로 각 후보 시각을 표시해요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="미팅 시간 조율은 여러 후보를 동시에 고르게 하고, 실제 저장되지 않은 외부 달력 등록을 약속하지 않아요."
      >
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <strong>목 · 14:00 – 14:30</strong>
              <span className="dsd-kob-dodont-meta">
                3/3명 가능 · 다중 선택 가능
              </span>
            </div>
          }
          doText="24시간제 시각과 실제 참석자 응답 집계를 보여 주고, 여러 후보를 겹쳐 고르게 해요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <strong>목 · 14:00 – 14:30</strong>
              <span className="dsd-kob-dodont-warn">
                선택하면 Google 캘린더에 자동 초대돼요
              </span>
            </div>
          }
          dontText="연결되지 않은 외부 달력 전송이나 자동 화상 링크 생성을 있는 것처럼 적지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <div className="dsx-inline-row is-tight">
                <strong>8차 지도 미팅</strong>
                <Badge tone="active">확정된 시간</Badge>
              </div>
              <span className="dsd-kob-dodont-meta">
                confirmedSlotId로 나머지 후보 접고 잠금
              </span>
            </div>
          }
          doText="시간이 확정되면 confirmedSlotId로 확정된 후보만 남기고 체크 변경을 잠가요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span className="dsd-kob-dodont-warn">
                확정 뒤에도 모든 후보 체크박스가 계속 눌림
              </span>
            </div>
          }
          dontText="확정이 끝난 투표에서 선택 상태를 계속 바꿀 수 있게 열어 두지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "실제 동작"]}
          rows={[
            [
              "그룹 · 잠금",
              "후보 목록을 <fieldset>과 sr-only <legend> ‘가능한 시간 선택’으로 묶고, 확정·읽기 전용 시 fieldset disabled로 일괄 잠가요.",
            ],
            [
              "키보드 · 초점",
              "각 행은 <label> 안 sr-only <input type='checkbox' | 'radio'>를 써서 Tab·Space·화살표로 조작하고 has-[input:focus-visible] 링을 표시해요.",
            ],
            [
              "상태 · 오류 낭독",
              "aria-live='polite' 숨김 영역이 ‘확정하는 중’·‘시간을 확정했어요’를 낭독하고, 오류는 role='alert'로 알려요.",
            ],
            [
              "동작 줄이기",
              "MotionConfig reducedMotion='user'로 후보 접힘·DayLanes 막대·체크 경로 애니메이션을 줄여요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/controls",
              title: "Checkbox & Switch",
              description: "단순 다중 선택 목록에 쓰는 패딩 기본 체크박스",
            },
            {
              route: "components/ai-send",
              title: "AI Send",
              description: "확정 뒤 검토 알림·초대 메일을 보내는 확인 카드",
            },
            {
              route: "patterns/meeting-record",
              title: "미팅 기록",
              description: "일정 조율 이후 미팅 준비·녹음·정리 흐름",
            },
            {
              route: "foundations/i18n",
              title: "국제화",
              description: "24시간제 시각 표기와 날짜 형식 기준",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "미팅 시간 조율 투표 (다중 선택 · 확정 표시)",
              file: "src/components/meeting/AvailabilityGrid.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`<AISchedule
  key={\`\${poll.id}:\${poll.selectedOptionId ?? ""}\`}
  slots={slots}
  title={poll.title}
  duration="시간 조율"
  timezone={Intl.DateTimeFormat().resolvedOptions().timeZone}
  with={{ name: "참여자 3명", initials: "3" }}
  me={{ name: "내 선택", initials: "나" }}
  confirmedSlotId={poll.selectedOptionId ?? undefined}
  availability={{ ids: available, disabled: !editable, onToggle }}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 6. Clip Trimmer ───────────────────────── */

function formatSec(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = (seconds % 60).toFixed(1).padStart(4, "0");
  return `${m}:${s}`;
}

function ClipTrimmerDoc() {
  const [range, setRange] = useState<ClipRange>({ start: 3, end: 13.5 });

  return (
    <>
      <Preview
        minHeight={360}
        caption="마진은 이 부품을 녹음 재생과 반복에 연결해요. 미리보기에서는 실제 음성 없이 구간만 조절해요. 양끝 손잡이를 끌거나 키보드 화살표(0.1초 · Shift 1초)로 움직여 보세요."
        code={`<ClipTrimmer
  src=""
  alt="7차 지도 미팅 · 선행연구 비교 기준 피드백"
  duration={18}
  defaultRange={{ start: 3, end: 13.5 }}
  minLength={1}
  onRangeChange={onTrimRange}
/>`}
      >
        <div className="dsd-kob-stage-col">
          <div className="dsd-kob-trimmer-wrap">
            <ClipTrimmer
              src=""
              alt="7차 지도 미팅 · 선행연구 비교 기준 피드백"
              duration={18}
              defaultRange={{ start: 3, end: 13.5 }}
              minLength={1}
              onRangeChange={setRange}
            />
          </div>
          <p className="dsd-kob-status-line" role="status">
            선택한 구간: {formatSec(range.start)} – {formatSec(range.end)} (길이{" "}
            {(range.end - range.start).toFixed(1)}초)
          </p>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="위쪽 미리보기 프레임, 가운데 10칸 필름스트립과 양끝 손잡이(폭 16px), 초 단위 눈금자, 하단 길이·초기화 줄 네 부분으로 이뤄져요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram dsd-kob-anatomy-box">
              <PinRail pins={[1, 2]} align="around" />
              <div className="dsd-kob-trimmer-wrap">
                <ClipTrimmer
                  src=""
                  alt="7차 지도 미팅 녹음 구간"
                  duration={12}
                  defaultRange={{ start: 2, end: 9 }}
                  minLength={1}
                />
              </div>
              <PinRail pins={[3, 4]} position="bottom" align="around" />
            </div>
          }
          parts={[
            "녹음 제목 · 재생 영역(src=''일 때 녹음 제목을 가운데 두고, 왼쪽 아래 현재 시각과 오른쪽 아래 재생·정지 버튼을 배치해요)",
            "선택 구간과 양끝 손잡이(높이 56px 트랙, 16px 손잡이는 정수 초 5px 안에서 자석처럼 붙고, 가운데 선택 구간을 통째로 끌 수 있어요)",
            "초 단위 눈금자(정수 초 눈금을 그리고 손잡이가 스냅된 눈금은 브랜드 색으로 강조해요)",
            "선택 길이 · 초기화 줄(선택 길이 / 전체 길이를 고정폭 숫자로 보이고, 전체 구간일 때는 ‘구간 초기화’를 비활성화해요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 ClipTrimmer(src/components/kokonut/clip-trimmer.tsx)가 제공하는 음성 제목 모드(src=''), 비활성(disabled), 최소 구간 길이(minLength), 이미지 필름스트립(src) 옵션이에요."
      >
        <PropertyBlock
          title="음성 제목 모드 (src='') vs 이미지 필름스트립 (src)"
          description="마진은 녹음 전용이라 src=''로 제목만 띄우고, 이미지 경로를 넘기면 10칸(FRAMES=10) 필름스트립을 채워요."
          stack
          minHeight={260}
          items={[
            {
              label: "비활성 상태 (disabled={true} · 녹음 없거나 불러오는 중)",
              detail: "재생·드래그·키보드 손잡이(tabIndex=-1) 모두 잠금",
              node: (
                <div className="dsd-kob-trimmer-wrap">
                  <ClipTrimmer
                    src=""
                    alt="재생할 수 있는 녹음이 없어요."
                    duration={10}
                    defaultRange={{ start: 0, end: 10 }}
                    disabled
                  />
                </div>
              ),
            },
            {
              label: "이미지 필름스트립 · minLength={3} (로컬 자산 견본)",
              detail: "최소 3초 아래로는 손잡이가 좁혀지지 않아요",
              node: (
                <div className="dsd-kob-trimmer-wrap">
                  <ClipTrimmer
                    src="/brand/symbol-blue.svg"
                    alt="녹음 구간 필름스트립 견본"
                    duration={12}
                    defaultRange={{ start: 2, end: 8 }}
                    minLength={3}
                  />
                </div>
              ),
            },
          ]}
        />

        <SubHead>마진 맞춤 변경 (Kokonut 원본과 달라진 점)</SubHead>
        <ReflowTable
          head={["항목", "Kokonut 원본", "마진 적용"]}
          rows={[
            [
              "미디어 연결",
              "requestAnimationFrame 내부 타이머로 사진 팬닝 데모 재생",
              "media({ time, playing, onSeek, onToggle }) · disabled · onReset을 추가해 실제 <audio> 재생·탐색과 동기화해요(SourceAudioClip.tsx).",
            ],
            [
              "프레임 영역",
              "외부 파노라마 이미지를 16:9 영상 프레임과 10칸 필름스트립에 표시",
              "음성 녹음 전용이라 src=''를 넘겨 빈 이미지 대신 녹음 제목(alt)을 보여 줘요.",
            ],
            [
              "앞뒤 여유 · 반복",
              "전달받은 구간만 반복 루프",
              "피드백 발화 맥락이 끊기지 않게 앞 1.5초(CLIP_LEAD_MS)·뒤 0.5초(CLIP_TAIL_MS) 여유를 더하고, 바깥에 ‘반복 재생’과 ‘전체 녹음으로 이동’을 연결해요.",
            ],
            [
              "오류 · 내려받기",
              "오류 UI 없음",
              "SourceAudioClip에서 브라우저 미지원 형식이면 role='alert' 오류와 ‘음성 내려받기’ 대체 버튼을 제공해요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="출처 녹음 구간은 실제 음성 파일이 확인될 때만 열고, 포인터 없이 키보드만으로도 같은 정밀도로 조절할 수 있게 해요."
      >
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <strong>src=&quot;&quot; + alt=&quot;7차 지도 미팅 녹음&quot;</strong>
              <span className="dsd-kob-dodont-meta">
                녹음 없음 → disabled=&#123;true&#125; + 이유 한 줄
              </span>
            </div>
          }
          doText="음성 구간에는 src=''와 녹음 제목을 넘기고, 재생할 녹음이 없으면 disabled와 이유를 함께 안내해요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span className="dsd-kob-dodont-warn">
                음성 녹음 위에 장식용 외부 사진이나 가짜 파형 채우기
              </span>
            </div>
          }
          dontText="실제 영상이나 분석된 파형이 없는데 장식용 사진·가짜 파형을 넣지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <strong>앞 1.5초 · 뒤 0.5초 여유 + minLength 1초</strong>
              <span className="dsd-kob-dodont-meta">
                화살표 0.1초 · Shift+화살표 1초 · Home/End 양끝
              </span>
            </div>
          }
          doText="인식 지연을 감안해 앞뒤 여유 구간을 두고 최소 길이(1초)를 지켜 시작·끝점이 겹치지 않게 해요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span className="dsd-kob-dodont-warn">
                minLength=0으로 시작·끝 손잡이가 겹쳐 조작 불가
              </span>
            </div>
          }
          dontText="최소 구간 길이 없이 손잡이가 겹치게 두거나, 마우스 드래그로만 조작하게 만들지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "실제 동작"]}
          rows={[
            [
              "슬라이더 역할",
              "양끝 손잡이에 role='slider', aria-label='시작 위치' | '끝 위치', aria-valuemin={0}, aria-valuemax={duration}, aria-valuenow, aria-valuetext='{seconds}초'를 제공해요.",
            ],
            [
              "키보드 정밀 조절",
              "←/→/↑/↓로 0.1초, Shift + 방향키로 1초, Home/End로 양끝 이동을 지원해요. disabled일 때는 tabIndex={-1}과 aria-disabled로 잠가요.",
            ],
            [
              "재생 버튼 · 눈금",
              "재생 버튼은 상태에 따라 aria-label을 ‘녹음 구간 재생’·‘녹음 구간 정지’로 바꾸고, 장식 눈금자는 aria-hidden으로 숨겨요.",
            ],
            [
              "터치 · 포인터 캡처",
              "트랙에 touch-none과 setPointerCapture를 적용해 손잡이를 끌 때 화면 스크롤이나 포인터 이탈을 막아요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "patterns/meeting-record",
              title: "미팅 기록",
              description: "녹음 시작·받아쓰기·출처 구간 재생이 이어지는 미팅 흐름",
            },
            {
              route: "components/button",
              title: "Button",
              description: "트리머 아래 ‘반복 재생’ 토글과 보조 동작 버튼",
            },
            {
              route: "components/controls",
              title: "Checkbox & Switch",
              description: "재생 옵션·설정에 쓰는 패딩 기본 조작 부품",
            },
            {
              route: "foundations/inclusive-design",
              title: "포용적 디자인",
              description: "드래그 대체 키보드 조작과 누름 영역 접근성 기준",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "피드백 출처 녹음 구간 재생 (media · disabled · onReset 연결)",
              file: "src/components/recording/SourceAudioClip.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`<ClipTrimmer
  src=""
  alt={recording?.title || "녹음 구간"}
  duration={length / 1000}
  defaultRange={{ start: 0, end: length / 1000 }}
  minLength={Math.min(1, length / 1000)}
  disabled={!recording || loading}
  media={{ time, playing, onSeek, onToggle }}
  onRangeChange={onTrimRange}
  onReset={resetClip}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 7. AI Context Meter ───────────────────────── */

const METER_HERO_SEGMENTS: ContextSegment[] = [
  { id: "records", label: "연구 기록 (미팅·피드백)", tokens: 26_000 },
  { id: "files", label: "붙인 PDF 자료 (2개)", tokens: 18_000 },
  { id: "history", label: "최근 대화 기록", tokens: 14_000 },
];

function AIContextMeterDoc() {
  const [segments, setSegments] = useState<ContextSegment[]>(METER_HERO_SEGMENTS);
  const [compactNote, setCompactNote] = useState(
    "오른쪽 고리 버튼으로 팝오버를 열고, 안의 ‘새 대화’를 눌러 450ms 보간 전환을 확인해 보세요.",
  );

  const handleResetChat = () => {
    setSegments([
      { id: "records", label: "연구 기록 (미팅·피드백)", tokens: 26_000 },
      { id: "files", label: "붙인 PDF 자료 (2개)", tokens: 18_000 },
      { id: "history", label: "최근 대화 기록", tokens: 0 },
    ]);
    setCompactNote(
      "대화 기록 구간을 비워 새 대화 상태로 전환했어요. (가상 상태)",
    );
  };

  return (
    <>
      <div className="dsd-kob-notice">
        <Callout
          tone="warning"
          title="지금 마진 실제 화면에서는 쓰지 않는 원본 참고 견본이에요"
        >
          현재 마진은 연구 도우미 입력창 아래에 서버에서 정산한 실제 크레딧 사용량(
          <code>AIComposerUsage</code>,{" "}
          <code>src/components/ai/AIComposerBanner.tsx</code>)을 표시해요. 고리형
          문맥 미터는 문자 기준 래퍼(<code>ComposerContextMeter</code>)만 코드에
          보존되어 있고 실제 화면에는 연결하지 않은 원본 참고용이에요.
        </Callout>
      </div>

      <Preview
        minHeight={440}
        caption="현재 마진은 입력창 아래 실제 사용량을 표시해요. 고리 형태는 원본 참고용이에요. (가상 데이터, defaultOpen={true})"
        code={`<AIContextMeter
  model="보내는 내용 크기 · 문자 기준"
  limit={82000}
  compactAt={0.8}
  defaultOpen
  segments={[
    { id: "records", label: "연구 기록 (미팅·피드백)", tokens: 26000 },
    { id: "files", label: "붙인 PDF 자료 (2개)", tokens: 18000 },
    { id: "history", label: "최근 대화 기록", tokens: 14000 },
  ]}
  onCompact={() => startNewConversation()}
/>`}
      >
        <div className="dsd-kob-pop-stage">
          <div className="dsd-kob-meter-open-stage">
            <div className="dsd-kob-meter-wrap">
              <AIContextMeter
                model="보내는 내용 크기 · 참고 견본"
                limit={82_000}
                compactAt={0.8}
                defaultOpen
                segments={segments}
                onCompact={handleResetChat}
              />
            </div>
            <div className="dsx-inline-row is-center">
              <p className="dsd-kob-status-line" role="status">
                {compactNote}
              </p>
              <Button
                size="xs"
                variant="outline"
                onClick={() => {
                  setSegments(METER_HERO_SEGMENTS);
                  setCompactNote("초기 가상 사용량(71%)으로 되돌렸어요.");
                }}
              >
                초기화
              </Button>
            </div>
          </div>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="높이 44px(h-11) 바닥 막대와 위로 열리는 폭 288px(w-72) 세부 내역 팝오버로 이뤄져요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram dsd-kob-anatomy-box">
              <PinRail pins={[1, 2]} />
              <div className="dsd-kob-meter-wrap">
                <AIContextMeter
                  model="Gemini 4 Neon"
                  limit={82_000}
                  compactAt={0.8}
                  segments={[
                    { id: "records", label: "연구 기록", tokens: 18_000 },
                    { id: "history", label: "대화 기록", tokens: 12_000 },
                  ]}
                  onCompact={() => {}}
                />
              </div>
              <PinRail pins={[3, 4]} position="bottom" align="around" />
            </div>
          }
          parts={[
            "왼쪽 기준 이름(model: 모델 이름 또는 ‘보내는 내용 크기 · 문자 기준’ 라벨)",
            "오른쪽 고리 · 백분율 버튼(16×16 SVG 고리와 고정폭 백분율, 임계치에 따라 색 변화)",
            "위로 열리는 누적 막대 · 기준선(bottom-full 팝오버 안 8px 누적 막대와 compactAt 세로 눈금)",
            "출처별 내역 · ‘새 대화’ 버튼(항목 호버 시 막대 강조, onCompact 전달 시 40% 이상에서 버튼 활성)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 AIContextMeter(src/components/kokonut/ai-context-meter.tsx)가 제공하는 임계치별 상태 색(compactAt)과 onCompact 활성 조건(40%)이에요."
      >
        <PropertyBlock
          title="임계치별 상태 색 (levelColor · compactAt={0.8} 기준)"
          description="사용 비율이 compactAt - 0.1(70%) 미만이면 기본 색(--text), 70% 이상이면 주의(--warning), compactAt + (1 - compactAt)/2(90%) 이상이면 위험(--danger)으로 바뀌어요."
          stack
          minHeight={240}
          items={[
            {
              label: "보통 · 35% (--text)",
              detail: "compactAt - 0.1 미만",
              node: (
                <div className="dsd-kob-pop-stage">
                  <div className="dsd-kob-meter-wrap">
                    <AIContextMeter
                      model="여유 상태"
                      limit={100_000}
                      compactAt={0.8}
                      segments={[
                        { id: "records", label: "연구 기록", tokens: 25_000 },
                        { id: "history", label: "대화 기록", tokens: 10_000 },
                      ]}
                    />
                  </div>
                </div>
              ),
            },
            {
              label: "주의 · 74% (--warning)",
              detail: "70% 이상 ~ 90% 미만",
              node: (
                <div className="dsd-kob-pop-stage">
                  <div className="dsd-kob-meter-wrap">
                    <AIContextMeter
                      model="주의 구간"
                      limit={100_000}
                      compactAt={0.8}
                      segments={[
                        { id: "records", label: "연구 기록", tokens: 44_000 },
                        { id: "history", label: "대화 기록", tokens: 30_000 },
                      ]}
                    />
                  </div>
                </div>
              ),
            },
            {
              label: "위험 · 92% (--danger)",
              detail: "90% 이상 · ‘새 대화’ 권장",
              node: (
                <div className="dsd-kob-pop-stage">
                  <div className="dsd-kob-meter-wrap">
                    <AIContextMeter
                      model="한도 임박"
                      limit={100_000}
                      compactAt={0.8}
                      segments={[
                        { id: "records", label: "연구 기록", tokens: 52_000 },
                        { id: "history", label: "대화 기록", tokens: 40_000 },
                      ]}
                      onCompact={() => {}}
                    />
                  </div>
                </div>
              ),
            },
          ]}
        />

        <SubHead>마진 맞춤 변경 (Kokonut 원본과 달라진 점)</SubHead>
        <ReflowTable
          head={["항목", "Kokonut 원본", "마진 적용"]}
          rows={[
            [
              "실제 화면 사용 여부",
              "프롬프트 하단에 토큰 문맥 고리를 항상 배치",
              "2026-11-16 결정으로 입력창에서 제거했고, 실제 화면은 정산 크레딧(AIComposerUsage)만 표시해요.",
            ],
            [
              "측정 단위 (보존 래퍼)",
              "모델 토큰 수(기본 limit 200,000)",
              "ComposerContextMeter는 문자 수(근거 50,000 + 대화 30,000 + 질문 2,000 = 82,000자, compactAt=1)로 연결해 두었으나 미렌더 상태예요.",
            ],
            [
              "하단 동작 문구",
              "‘Compact’ 버튼으로 대화를 요약 치환",
              "‘새 대화에서 시작해요’ · ‘새 대화’ 버튼으로 용어를 맞췄고, 일부 영어 보조 문구(of · Compacts at · Free)는 참고 견본에 남아 있어요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="실제 화면의 AI 사용량 표시는 서버에서 확인된 값만 쓰고, 추정 토큰 고리를 실제 과금·한도처럼 보여 주지 않아요."
      >
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <strong>이번 요청 실제 사용 · 14크레딧</strong>
              <span className="dsd-kob-dodont-meta">
                AIComposerUsage: 서버가 정산한 실제 크레딧만 표시
              </span>
            </div>
          }
          doText="실제 화면의 사용량은 서버에서 정산한 크레딧으로 보여 주고, 미연결 상태면 그 사실을 알려요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span className="dsd-kob-dodont-warn">
                추정 토큰 61k / 200k (로컬 시뮬레이션)
              </span>
            </div>
          }
          dontText="확인되지 않은 추정 토큰이나 자동 증가 데모 수치를 실제 AI 사용량처럼 표시하지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <strong>74% · 주의 구간</strong>
              <span className="dsd-kob-dodont-meta">
                고리 색(--warning) + 숫자(%) + 다음 행동(새 대화) 함께 제공
              </span>
            </div>
          }
          doText="임계치를 알릴 때는 색과 백분율 숫자, 해결 행동(‘새 대화’)을 함께 제시해요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span className="dsd-kob-dodont-warn">
                색만 빨간 고리로 바꾸고 수치·대응 안내 생략
              </span>
            </div>
          }
          dontText="색 변화만으로 한도 임박 상태를 전달하지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "실제 동작"]}
          rows={[
            [
              "트리거 이름 · 확장",
              "고리 버튼에 aria-expanded, aria-controls={panelId}, aria-label='보내는 내용 {percent}% · 자세히 보기'를 두고 SVG 고리는 aria-hidden='true'로 숨겨요.",
            ],
            [
              "초점 순서 · Esc",
              "팝오버를 DOM상 트리거 바로 뒤에 두어 위로 열리면서도 Tab 순서가 이어지고, Esc로 닫을 때 패널 안에 초점이 있으면 트리거로 돌려줘요.",
            ],
            [
              "대비 기준",
              "주의·위험 색을 12px에서도 읽히는 --warning · --danger 시맨틱 토큰으로 연결했어요.",
            ],
            [
              "동작 줄이기",
              "useTweened가 prefers-reduced-motion: reduce를 감지하면 450ms 보간 없이 숫자와 고리를 바로 갱신하고, 막대에도 motion-reduce:transition-none을 적용해요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/progress-circle",
              title: "Progress Circle",
              description: "파일 올리기 등 확정 진행률을 그리는 패딩 공용 원형 표시",
            },
            {
              route: "components/ai-prompt",
              title: "AI Prompt",
              description: "현재 실제 크레딧 사용량(AIComposerUsage)이 아래에 붙는 입력창",
            },
            {
              route: "patterns/assistant-input",
              title: "연구 도우미 입력창",
              description: "입력창 위 추천 띠와 아래 사용량 배치 규칙",
            },
            {
              route: "foundations/state",
              title: "상태",
              description: "주의·위험 상태 색과 대비 기준",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "현재 실제 화면 미사용 · 문자 기준 래퍼만 보존",
              file: "src/components/ai/ComposerCommands.tsx",
            },
            {
              where: "현재 마진 입력창 사용량 표시 (대체 부품)",
              file: "src/components/ai/AIComposerBanner.tsx",
            },
          ]}
        />
        <SubHead>참고 코드</SubHead>
        <Code>{`// 참고 견본용 호출 (실제 화면에는 AIComposerUsage 사용)
<AIContextMeter
  model="보내는 내용 크기 · 문자 기준"
  limit={82_000}
  compactAt={1}
  segments={[
    { id: "sources", label: "근거 (2/8개)", tokens: 18_400 },
    { id: "history", label: "대화 기록 (최근 4/10개)", tokens: 9_200 },
    { id: "question", label: "질문", tokens: 120 },
  ]}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 8. Profile Dropdown ───────────────────────── */

const PROFILE_SINGLE_ACCOUNT: Account[] = [
  {
    id: "student",
    name: "김연구",
    email: "student@example.com",
    initials: "김",
    plan: "Free",
  },
];

const PROFILE_MULTI_ACCOUNTS: Account[] = [
  ...PROFILE_SINGLE_ACCOUNT,
  {
    id: "coauthor",
    name: "이공동",
    email: "coauthor@example.com",
    initials: "이",
    plan: "Free",
  },
];

function ProfileDropdownDoc() {
  const [lastAction, setLastAction] = useState(
    "트리거를 눌러 아래로 열리는 288px 포털 메뉴와 길게 눌러 로그아웃을 확인해 보세요.",
  );
  const [standaloneTheme, setStandaloneTheme] = useState<AccountTheme>("light");

  const menuItems: ProfileMenuItem[] = [
    {
      label: "계정 설정",
      icon: <Icon name="settings" size={16} />,
      onSelect: () => setLastAction("계정 설정을 선택했어요. (문서 견본)"),
    },
    {
      label: "AI 사용 내역",
      icon: <Icon name="chart" size={16} />,
      value: "Free",
      onSelect: () => setLastAction("AI 사용 내역을 선택했어요. (문서 견본)"),
    },
  ];

  return (
    <>
      <div className="dsd-kob-notice">
        <Callout
          tone="warning"
          title="지금 마진 실제 화면에서는 쓰지 않는 이전 버전 참고 견본이에요"
        >
          현재 마진은 2026-12-02에 재설계한 패딩 계정 메뉴(
          <code>AccountMenuPanel</code>,{" "}
          <code>src/components/AccountMenuPanel.tsx</code> →{" "}
          <code>WorkspaceShell.tsx</code>)를 사용해요. 이 부품은 패딩 부품으로
          대체하기 전 Kokonut 적용 형태와 모션·키보드 구조를 참고할 때만 봐요.
        </Callout>
      </div>

      <Preview
        scale={1.15}
        minHeight={280}
        caption="현재 마진은 패딩 계정 메뉴를 사용해요. 이 부품은 이전 적용 형태를 확인할 때 참고해요. (테마 선택은 견본 내부 상태만 바뀌어요)"
        code={`// 이전 적용 형태 참고 (현재 앱은 AccountMenuPanel.tsx 사용)
<ProfileDropdown
  accounts={[
    { id: "student", name: "김연구", email: "student@example.com", plan: "Free" },
  ]}
  placement="bottom"
  defaultTheme="light"
  items={[
    { label: "계정 설정", icon: <Icon name="settings" size={16} />, onSelect: openSettings },
  ]}
  holdDuration={1200}
  onSignOut={handleSignOut}
/>`}
      >
        <div className="dsd-kob-stage-col">
          <div className="dsd-kob-profile-wrap">
            <ProfileDropdown
              accounts={PROFILE_SINGLE_ACCOUNT}
              placement="bottom"
              defaultTheme="light"
              items={menuItems}
              holdDuration={1200}
              onThemeChange={(next) =>
                setLastAction(`견본 테마를 ‘${next}’로 골랐어요.`)
              }
              onSignOut={() =>
                setLastAction("1.2초 길게 눌러 로그아웃 동작이 실행됐어요. (가상)")
              }
            />
          </div>
          <p className="dsd-kob-status-line" role="status">
            {lastAction}
          </p>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="접힌 트리거 버튼(아바타 32px)에서 폭 288px 포털 패널로 clip-path 모핑되며 열리고, 아바타·이름·이메일이 공유 layoutId로 이동해요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram dsd-kob-anatomy-box">
              <PinRail pins={[1, 2]} align="around" />
              <div className="dsd-kob-stage-col">
                <div className="dsd-kob-profile-card-wrap">
                  <ProfileDropdown
                    accounts={PROFILE_SINGLE_ACCOUNT}
                    placement="bottom"
                    defaultTheme="light"
                    items={menuItems}
                  />
                </div>
                <div className="dsd-kob-theme-row-card">
                  <ProfileThemeRow
                    uid="anatomy-theme"
                    theme="light"
                    onChange={() => {}}
                    reduced={false}
                    menu={false}
                  />
                </div>
              </div>
              <PinRail pins={[3, 4]} position="bottom" align="around" />
            </div>
          }
          parts={[
            "트리거 버튼(32px 아바타 · 이름 · 이메일 · 상하 화살표, 접힌 사이드바 CSS에서는 40×40px 아바타만 노출)",
            "포털 패널과 열림 방향(폭 288px · 모서리 16px, placement='top'은 위로 · 'bottom'은 아래로 clip-path 확장)",
            "화면 테마 줄(ProfileThemeRow: 라이트 · 다크 · 시스템 3칸 라디오와 스프링 슬라이딩 인디케이터)",
            "길게 눌러 로그아웃(HoldSignOut: 기본 1200ms 동안 왼쪽에서 오른쪽으로 반전 채움이 차며 실수 방지)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 ProfileDropdown(src/components/kokonut/profile-dropdown.tsx)이 제공하는 placement 방향, 단일·다중 계정(accounts), 독립 테마 줄(ProfileThemeRow) 옵션이에요."
      >
        <PropertyBlock
          title="열림 방향 (placement) · 다중 계정 전환 (accounts)"
          description="placement='bottom'은 마진 상단 줄 아바타를 위해 추가한 방향이고, accounts가 2개 이상이면 ‘계정 전환’ 2페이지가 자동으로 생겨요."
          minHeight={220}
          items={[
            {
              label: "placement='bottom' · 단일 계정",
              detail: "마진 이전 적용 구성 (전환 없음)",
              node: (
                <div className="dsd-kob-profile-wrap">
                  <ProfileDropdown
                    accounts={PROFILE_SINGLE_ACCOUNT}
                    placement="bottom"
                    defaultTheme="light"
                    items={menuItems}
                  />
                </div>
              ),
            },
            {
              label: "placement='top' · 다중 계정 (2개)",
              detail: "원본 방향 · ‘계정 전환’ 2페이지 활성",
              node: (
                <div className="dsd-kob-profile-wrap">
                  <ProfileDropdown
                    accounts={PROFILE_MULTI_ACCOUNTS}
                    placement="top"
                    defaultTheme="light"
                    items={menuItems}
                  />
                </div>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="ProfileThemeRow 단독 (menu={false})"
          description="menu={false}를 넘기면 role='radiogroup' · role='radio'로 동작해 메뉴 바깥(설정 화면 등)에 단독으로 놓을 수 있어요. 현재 마진은 패딩 ThemeSwitch.tsx를 써요."
          minHeight={180}
        >
          <div className="dsd-kob-theme-row-card">
            <ProfileThemeRow
              uid="prop-standalone-theme"
              theme={standaloneTheme}
              onChange={setStandaloneTheme}
              reduced={false}
              menu={false}
            />
          </div>
        </PropertyBlock>

        <SubHead>마진 맞춤 변경 (Kokonut 원본과 달라진 점)</SubHead>
        <ReflowTable
          head={["항목", "Kokonut 원본", "마진 적용 · 대체 이력"]}
          rows={[
            [
              "현재 앱 적용",
              "계정 메뉴 본체로 사용",
              "2026-12-02 패딩 AccountMenuPanel.tsx(유리 메뉴 · 길게 누르기 1000ms)와 ThemeSwitch.tsx로 완전 대체했어요.",
            ],
            [
              "열림 방향",
              "사이드바 하단에서 위로 자라는 top 고정",
              "IA v2 상단 줄 아바타에 맞추려고 placement='bottom'을 추가해 오른쪽 위에서 아래로 자라게 했어요.",
            ],
            [
              "접속 상태 · 계정 전환",
              "Online/Away/DND 상태 줄과 다중 계정 전환 표시",
              "실제 접속 상태를 추적하지 않아 StatusRow와 아바타 상태 점(status={undefined})을 빼고 단일 계정으로 연결했어요.",
            ],
            [
              "포털 렌더링",
              "트리거 내부 absolute 패널",
              "createPortal(..., document.body)로 옮겨 상단 바·사이드바의 overflow: hidden 잘림을 막았어요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="새 화면이나 계정 메뉴 수정에는 이 참고 견본 대신 패딩 계정 메뉴(AccountMenuPanel)와 Menu 부품을 써요."
      >
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <strong>AccountMenuPanel.tsx (패딩 유리 메뉴)</strong>
              <span className="dsd-kob-dodont-meta">
                실제 설정 · 테마 · 1초 길게 눌러 로그아웃 · 상태 점 없음
              </span>
            </div>
          }
          doText="계정 메뉴는 패딩 공용 AccountMenuPanel을 쓰고, 추적하지 않는 접속 상태 점은 그리지 않아요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span className="dsd-kob-dodont-warn">
                참고 견본 ProfileDropdown을 새 화면에 연결하거나 가짜 Online 점 표시
              </span>
            </div>
          }
          dontText="대체된 Kokonut 참고 견본을 새 화면에 다시 쓰거나 가짜 접속 상태·계정 전환을 넣지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-kob-dodont-card">
              <strong>길게 눌러 로그아웃 (포인터 + Enter/Space)</strong>
              <span className="dsd-kob-dodont-meta">
                일찍 떼면 ‘계속 누르면 실행돼요’ 안내
              </span>
            </div>
          }
          doText="길게 누르기 확인을 쓸 때는 키보드(Enter/Space) 대안과 짧은 안내 문구를 함께 제공해요."
          dontContent={
            <div className="dsd-kob-dodont-card">
              <span className="dsd-kob-dodont-warn">
                마우스 꾹 누르기만 받고 키보드 Enter는 무시
              </span>
            </div>
          }
          dontText="포인터 전용 제스처로만 로그아웃을 구현해 키보드 사용자가 빠져나가지 못하게 만들지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "실제 동작"]}
          rows={[
            [
              "메뉴 역할 · 비활성 페이지",
              "트리거에 aria-haspopup='menu' · aria-expanded · aria-controls를 두고, 열린 패널은 role='menu', 항목은 menuitem · menuitemradio, 숨은 페이지는 inert로 초점을 막아요.",
            ],
            [
              "키보드 탐색",
              "트리거 ↑/↓로 즉시 열기, 패널 안 ↑/↓/Home/End 행 이동, ←/→ 테마 라디오·계정 전환 이동, Backspace 뒤로, Esc/Tab 닫기 후 트리거 초점 복귀를 지원해요.",
            ],
            [
              "길게 누르기 대안",
              "HoldSignOut은 포인터뿐 아니라 Enter/Space 길게 누르기를 지원하고, sr-only 문구 ‘계속 누르면 실행돼요’를 함께 둬요.",
            ],
            [
              "동작 줄이기",
              "useReducedMotion() 감지 시 300ms clip-path 스프링과 200ms 테마 인디케이터 스프링을 duration: 0(INSTANT)으로 바꿔요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/menu",
              title: "Menu",
              description: "현재 계정 메뉴와 더보기 메뉴의 바탕이 되는 패딩 유리 메뉴",
            },
            {
              route: "components/surface",
              title: "Glass Surface",
              description: "떠 있는 메뉴 패널에 쓰는 리퀴드 글라스 재질 기준",
            },
            {
              route: "components/controls",
              title: "Checkbox & Switch",
              description: "설정 화면의 켜기·끄기와 선택 조작 부품",
            },
            {
              route: "foundations/material",
              title: "유리 재질",
              description: "떠 있는 층 유리 적용 범위와 불투명 유지 규칙",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "현재 실제 화면 미사용 · 디자인 시스템 카탈로그 참고 견본",
              file: "src/design-system/pages/kokonut-components.tsx",
            },
            {
              where: "현재 마진 계정 메뉴 (패딩 대체 부품)",
              file: "src/components/AccountMenuPanel.tsx",
            },
          ]}
        />
        <SubHead>참고 코드</SubHead>
        <Code>{`// 참고 견본 호출 (새 화면은 AccountMenuPanel.tsx 사용)
<ProfileDropdown
  accounts={[
    { id: "student", name: "김연구", email: "student@example.com", plan: "Free" },
  ]}
  placement="bottom"
  items={[{ label: "계정 설정", onSelect: openSettings }]}
  onSignOut={handleSignOut}
/>`}</Code>
      </DocSection>
    </>
  );
}

/** Kokonut AI 부품 뒤쪽 8개 문서. 부품 id → SEED 구성 문서 본문. 비어 있는 id는 공통 틀(catalog-entry.tsx)로 그려요. */
export const kokonutDocsB: Record<string, (() => ReactNode) | undefined> = {
  "ai-citations": () => <AICitationsDoc />,
  "ai-autocomplete": () => <AIAutocompleteDoc />,
  "ai-inline-edit": () => <AIInlineEditDoc />,
  "ai-send": () => <AISendDoc />,
  "ai-schedule": () => <AIScheduleDoc />,
  "clip-trimmer": () => <ClipTrimmerDoc />,
  "ai-context-meter": () => <AIContextMeterDoc />,
  "profile-dropdown": () => <ProfileDropdownDoc />,
};
