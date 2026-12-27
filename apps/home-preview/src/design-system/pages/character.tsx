import { useState, type CSSProperties } from "react";
import { Majini } from "@/components/brand/Majini";
import { MAJINI_MOODS, type MajiniMood } from "@/components/brand/majini-motion";
import {
  MAJINI_COLORS,
  MAJINI_PALETTES,
  type MajiniColor,
} from "@/components/brand/majini-palette";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented";
import { setMajiniColor, useMajiniColor } from "@/lib/majini-color";
import {
  DocPage,
  DocSection,
  DoDont,
  Preview,
  RelatedDocs,
  SpecTable,
  UsedIn,
} from "../doc";
import "./character.css";

const COLOR_NOTES: Record<MajiniColor, { name: string; mood: string }> = {
  blue: { name: "파랑", mood: "기본. 마진의 브랜드 파랑과 가장 가까워 처음 만나는 사람에게 보여요." },
  sky: { name: "하늘", mood: "가볍고 맑은 쪽. 오전 작업이나 자료 정리처럼 부담 없는 일에 어울려요." },
  mint: { name: "민트", mood: "차분한 쪽. 긴 원고를 고치며 오래 함께할 때 눈이 편해요." },
  lime: { name: "라임", mood: "활기 있는 쪽. 아이디어를 넓히는 초기 단계에 어울려요." },
  sand: { name: "살구", mood: "따뜻한 쪽. 밤늦게 일하거나 마감 전에 긴장을 덜어 줘요." },
};

const MOOD_NOTES: Record<MajiniMood, { label: string; when: string; text: string; motion: string }> = {
  idle: { label: "기본", when: "도우미가 기다릴 때", text: "무엇을 도와드릴까요?", motion: "숨쉬기·깜빡임만" },
  curious: { label: "궁금", when: "도우미 첫 화면, 질문을 기다릴 때", text: "어떤 기록을 찾을까요?", motion: "살짝 올려다보고 눈동자가 위로" },
  thinking: { label: "생각", when: "답을 만들거나 자료를 읽는 동안", text: "답변을 기다리고 있어요", motion: "눈은 위, 안쪽 빛이 천천히 돌며 밝아짐" },
  happy: { label: "기쁨", when: "요청한 일을 마쳤을 때", text: "초안을 정리했어요", motion: "눈웃음, 한 번 통 튀기" },
  attention: { label: "확인", when: "다시 시도나 확인이 필요할 때", text: "연결이 끊겼어요. 다시 시도해 주세요.", motion: "눈을 조금 크게, 앞으로 살짝" },
  sleep: { label: "쉼", when: "빈 화면, 미리보기처럼 할 일이 없을 때", text: "아직 기록이 없어요", motion: "눈 감고 느리게 숨쉬기" },
};

/** 파운데이션 › 캐릭터. 연구 도우미 마진이를 누가, 언제, 어떻게 쓰는지 정리한 내부 문서예요. */
export function CharacterPage({ go }: { go?: (route: string) => void }) {
  const chosen = useMajiniColor();
  const [mood, setMood] = useState<MajiniMood>("curious");
  const [still, setStill] = useState(false);
  const next = () => {
    const i = MAJINI_COLORS.indexOf(chosen);
    setMajiniColor(MAJINI_COLORS[(i + 1) % MAJINI_COLORS.length]);
  };
  const note = MOOD_NOTES[mood];

  return (
    <DocPage
      eyebrow="파운데이션 · 캐릭터"
      title="마진이"
      description="연구 기록을 함께 읽고 다음 할 일을 챙기는 연구 도우미예요. 젤리 같은 몸 안에 은은한 빛이 있고, 다섯 가지 색 중 하나를 사용자가 골라요. 안내와 AI 도우미 자리에만 나오고, 상태는 언제나 옆의 글자가 알려요."
      hero={
        <div className="dsc-hero" aria-label="마진이 다섯 색">
          {MAJINI_COLORS.map((color) => (
            <figure key={color}>
              <Majini color={color} size={128} follow className="is-grounded" />
              <figcaption>{COLOR_NOTES[color].name}</figcaption>
            </figure>
          ))}
        </div>
      }
    >
      <DocSection
        title="누구인가요"
        description="보이스와 톤의 ‘차분한 조교’를 몸으로 보여 주는 캐릭터예요. 말보다 표정으로 지금 하는 일을 알려 주되, 화면의 주인공은 언제나 연구 기록이에요."
      >
        <SpecTable
          head={["항목", "정한 것"]}
          rows={[
            ["이름", "마진이 (일본어 マジニ). 나만의 연구 도우미 이름을 정하면 그 이름으로 불러요."],
            ["역할", "연구 도우미(AI)와 처음 쓰는 사람 안내. 그 밖의 자리에는 나오지 않아요."],
            ["성격", "차분하고 성실해요. 먼저 나서지 않고, 물으면 기록을 근거로 답해요."],
            ["몸", "젤리. 중력에 눌리고 출렁이며, 안쪽의 빛이 몸을 따라 쏠려요(캐릭터 개편안 D-DS-23)."],
            ["얼굴", "눈 두 개뿐. 입은 없고 눈의 모양으로 웃음과 놀람을 보여요."],
          ]}
        />
      </DocSection>

      <DocSection
        title="표정 여섯 가지"
        description="예전 16장 그림을 여섯 표정으로 줄였어요. 표정은 늘 같은 뜻의 글자와 함께 써요."
      >
        <Preview minHeight={320} caption="표정을 바꾸면 상태가 바뀔 때 한 번만 하는 반응도 볼 수 있어요.">
          <div className="dsc-mood">
            <SegmentedControl
              size="small"
              label="마진이 표정"
              value={mood}
              onValueChange={(value) => setMood(value as MajiniMood)}
              options={MAJINI_MOODS.map((value) => ({ value, label: MOOD_NOTES[value].label }))}
            />
            <div className="dsc-mood-stage">
              <Majini mood={mood} size={160} follow className="is-grounded" />
              <div className="dsc-mood-copy">
                <span>{note.when}</span>
                <strong>{note.text}</strong>
              </div>
            </div>
          </div>
        </Preview>
        <SpecTable
          reflow
          head={["표정", "쓰는 때", "함께 쓰는 글자 예", "움직임"]}
          rows={MAJINI_MOODS.map((value) => [
            <code key={value}>{value}</code>,
            MOOD_NOTES[value].when,
            MOOD_NOTES[value].text,
            MOOD_NOTES[value].motion,
          ])}
        />
      </DocSection>

      <DocSection
        title="색 다섯 가지"
        description="설정 › 연구 도우미에서 사용자가 골라요. 캐릭터 색은 그림 색이라 캐릭터 몸과 도우미 자리의 은은한 빛(--majini-mid, --majini-glow)에만 써요. 버튼·링크·상태 색은 바꾸지 않아요."
      >
        <SpecTable
          reflow
          head={["색", "안쪽 빛", "성격(제안)"]}
          rows={MAJINI_COLORS.map((color) => {
            const palette = MAJINI_PALETTES[color];
            return [
              <span key={color} className="dsc-color-name">
                <span
                  className="dsc-swatch"
                  style={
                    {
                      "--swatch-deep": palette.deep,
                      "--swatch-mid": palette.mid,
                      "--swatch-glow": palette.glow,
                    } as CSSProperties
                  }
                  aria-hidden="true"
                />
                {COLOR_NOTES[color].name} <code>{color}</code>
              </span>,
              <span key="chips" className="dsc-chips">
                {[palette.deep, palette.mid, palette.glow].map((hex) => (
                  <span key={hex}>
                    <i style={{ background: hex }} aria-hidden="true" />
                    {hex}
                  </span>
                ))}
              </span>,
              COLOR_NOTES[color].mood,
            ];
          })}
        />
      </DocSection>

      <DocSection
        title="움직임"
        description="가만히 있을 때는 숨쉬기와 깜빡임만 해요. 몸 전체가 움직이는 일은 상태가 바뀔 때 한 번뿐이라 오래 켜 둬도 정신없지 않아요."
      >
        <Preview minHeight={300} caption="색 바꾸기: 제자리에서 한 바퀴 돌다 등을 보이는 순간 색이 바뀌고, 다 돌면 한 번 웃어요.">
          <div className="dsc-spin">
            <Majini size={176} animate={!still} follow className="is-grounded" />
            <div className="dsc-spin-actions">
              <Button size="sm" onClick={next}>
                다음 색으로 바꾸기
              </Button>
              <Button size="sm" variant="outline" onClick={() => setStill((value) => !value)}>
                {still ? "움직임 다시 켜기" : "움직임 줄이기로 보기"}
              </Button>
            </div>
          </div>
        </Preview>
        <SpecTable
          reflow
          head={["움직임", "값", "까닭"]}
          rows={[
            ["숨쉬기", "키 ±0.8%, 약 2.7초 주기", "살아 있다는 느낌만. 눈에 띄면 오래 볼 때 피곤해요."],
            ["깜빡임", "약 3.4초마다(자리마다 어긋남) · 감기 0.09초, 뜨기 0.15초", "사람처럼 뜰 때가 더 느려요. 여러 마리가 한꺼번에 깜빡이지 않게 해요."],
            ["시선", "포인터를 눈이 먼저, 몸이 반쯤 뒤따라 봐요", "크게 보이는 한두 자리(도우미 첫 화면, 설정 카드)에서만 켜요."],
            ["색 바꾸기", "0.95초 한 바퀴 · 등을 보이는 0.3~0.7 사이에 색 변경", "옷을 갈아입듯 바뀌어 색이 뚝 끊기지 않아요. 시작할 때 한 번 깜빡이고 끝나면 웃어요."],
            ["상태 반응", "상태가 바뀔 때 0.8초 한 번", "끝나면 통 튀고, 확인이 필요하면 고개를 들어요. 반복하지 않아요."],
            ["움직임 줄이기", "자세 고정 · 색은 0.3초 겹쳐 바꾸기", "운영체제의 ‘동작 줄이기’를 켠 사람에게는 돌지 않아요."],
            ["성능", "보이는 자리만 초당 30장(반응 중 60장) · 56px보다 작으면 한 장만", "WebGL 하나를 모든 자리가 함께 써요. 없으면 정지 그림으로 대신해요."],
          ]}
        />
      </DocSection>

      <DocSection title="쓰는 곳과 쓰지 않는 곳">
        <DoDont
          doContent={
            <div className="dsc-dodont">
              <Majini mood="happy" size={72} animate={false} />
              <span>초안을 정리했어요</span>
            </div>
          }
          doText="도우미가 하는 일을 글자로 말하고, 캐릭터는 그 옆에서 표정으로 거들어요."
          dontContent={
            <div className="dsc-dodont">
              <Majini mood="happy" size={72} animate={false} />
              <span>교수님 확인 완료</span>
            </div>
          }
          dontText="교수님이 판단하거나 확인하는 장면에는 넣지 않아요. AI가 승인한 것처럼 보일 수 있어요."
        />
        <SpecTable
          head={["하지 않는 것", "까닭"]}
          rows={[
            ["캐릭터만으로 상태 알리기", "화면 읽기 프로그램에는 캐릭터가 숨겨져 있어요. 상태는 글자가 알려요."],
            ["한 화면에 큰 마진이 둘 이상", "주인공은 하나. 나머지는 작게 두거나 움직이지 않게 해요."],
            ["캐릭터 색으로 버튼·상태 칠하기", "빨강은 기한 지남, 주황은 주의, 파랑은 추가 수정 필요를 알려요."],
            ["다른 서비스 캐릭터 흉내", "모양·말투·동작을 따라 하지 않아요."],
          ]}
        />
      </DocSection>

      <DocSection title="쓰는 자리">
        <UsedIn
          items={[
            { where: "연구 도우미 첫 화면(88px, 시선 따라보기)", file: "pages/ResearchAssistant.tsx" },
            { where: "설정 › 연구 도우미 캐릭터 고르기(색 점 알약 토글 + 112px)", file: "pages/settings/MajiniSetting.tsx" },
            { where: "AI 작업 중 제목 옆(생각 표정)", file: "pages/student/AIWorkbench.tsx" },
            { where: "오류 상자(36px, 정지)", file: "pages/ResearchAssistant.tsx" },
            { where: "빈 화면: 할 일을 다 마침(쉼)·연구 단계가 아직 없음(궁금, 72px)", file: "components/common.tsx EmptyState" },
            { where: "처음 둘러보기 안내자(56px, 장면 쪽을 바라봄·휴대폰 40px)", file: "components/onboarding/FeatureTour.tsx" },
            { where: "입력창 아래 사용량 80% 넘을 때(확인, 20px)", file: "components/ai/AIComposerBanner.tsx" },
            { where: "소개 사이트 맨 아래 글자 그림", file: "components/marketing/FooterGlyphField.tsx" },
            { where: "공용 부품", file: "components/brand/Majini.tsx" },
          ]}
        />
      </DocSection>

      <DocSection title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/voice-tone", title: "보이스와 톤", description: "마진이가 말할 때의 ‘차분한 조교’ 기준" },
            { route: "foundations/motion", title: "움직임", description: "움직임 토큰과 동작 줄이기" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
