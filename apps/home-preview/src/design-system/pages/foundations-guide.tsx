import { useState, type CSSProperties } from "react";
import { IconCheck, IconCircleCheckFill, IconMicrophone, IconSendFill } from "@montage-ui/icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@montage-ui/core";
import { Input } from "@/components/ui/input";
import {
  CopyToken,
  DocPage,
  DocSection,
  DoDont,
  Preview,
  RelatedDocs,
  SpecTable,
} from "../doc";
import {
  MOTION_TOKEN_NAMES,
  OPACITY_TOKENS,
  useComputedTokens,
} from "../tokens-data";

export function MotionPage({ go }: { go?: (route: string) => void }) {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const computed = useComputedTokens(MOTION_TOKEN_NAMES);

  const tracks = [
    { name: "micro", durVar: "--motion-duration-micro", easeVar: "--motion-ease-standard", role: "색·호버·밑줄 미세 반응" },
    { name: "enter", durVar: "--motion-duration-enter", easeVar: "--motion-ease-standard", role: "메뉴·팝오버·배너 등장" },
    { name: "exit", durVar: "--motion-duration-exit", easeVar: "--motion-ease-exit", role: "레이어 닫힘·퇴장" },
    { name: "page", durVar: "--motion-duration-page", easeVar: "--motion-ease-standard", role: "화면 전환·패널 여닫힘" },
    { name: "slide", durVar: "--motion-duration-slide", easeVar: "--motion-ease-slide", role: "렌즈·손잡이 이동(넘침 2.8%)" },
    { name: "spring", durVar: "--motion-duration-spring", easeVar: "--motion-ease-spring", role: "누름 복귀·알약 결합(넘침 9.5%)" },
    { name: "morph", durVar: "--motion-duration-morph", easeVar: "--motion-ease-glide", role: "상단 막대 → 유리 알약 수축" },
  ] as const;

  return (
    <DocPage
      eyebrow="파운데이션 · 움직임"
      title="움직임 (Motion)"
      description="움직임은 ‘눌렀다·옮겨 갔다·끝났다’는 결과를 알릴 때만 씁니다. 값은 실시간 CSS 변수(--motion-*)에서 읽어 표시합니다."
    >
      <DocSection
        id="sec-concept"
        title="개념"
        description="기본 3단계(micro · enter/exit · page)는 모든 화면 전환의 기준이고, 스프링 곡선(slide · spring · morph)은 유리 렌즈와 플로팅 도구에만 절제해 씁니다."
      >
        <div className="dsx-motion-list">
          {tracks.map((item) => (
            <div key={item.name} className="dsx-motion-row">
              <div className="dsx-motion-meta">
                <strong>{item.name}</strong>
                <span>
                  {computed[item.durVar] || "—"} · {item.role}
                </span>
              </div>
              <div className="dsx-motion-track" data-on={on[item.name] || undefined}>
                <span
                  className="dsx-motion-dot"
                  style={
                    {
                      "--dsx-motion-dur": `var(${item.durVar})`,
                      "--dsx-motion-ease": `var(${item.easeVar})`,
                    } as CSSProperties
                  }
                />
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setOn((prev) => ({ ...prev, [item.name]: !prev[item.name] }))}
              >
                움직이기
              </Button>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        id="sec-tokens"
        title="움직임 토큰"
        description="누르면 CSS 변수 이름이 복사됩니다. 값은 현재 문서의 getComputedStyle 결과입니다."
      >
        <SpecTable
          head={["토큰", "계산된 값", "역할"]}
          rows={MOTION_TOKEN_NAMES.map((token) => [
            <CopyToken key={token} token={token} />,
            <code key={`${token}-val`} className="dsx-code-ellipsis">
              {computed[token] || "—"}
            </code>,
            token.includes("duration")
              ? "전환 지속 시간"
              : token.includes("ease")
                ? "가속·스프링 타이밍 곡선"
                : "누를 때 축소 배율",
          ])}
        />
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-inline-row">
              <Button variant="default" size="sm">
                저장하기
              </Button>
              <Badge tone="green">저장됨</Badge>
            </div>
          }
          doText="행동에 대한 피드백(누름, 위치 이동, 상태 완료)에만 짧은 전환을 쓰고, prefers-reduced-motion에서는 즉시 전환합니다."
          dontContent={
            <div className="dsx-inline-row">
              <Badge tone="blue" live>
                새 소식
              </Badge>
              <Badge tone="amber" live>
                오늘
              </Badge>
              <Badge tone="violet" live>
                AI
              </Badge>
            </div>
          }
          dontText="진행 중이 아닌 정적 배지나 카드마다 끊임없이 흔들리거나 빛나는 장식 애니메이션을 붙이지 않습니다."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/state", title: "상태 (State)", description: "호버·누름·포커스 상태 전환 규칙" },
            { route: "foundations/accessibility", title: "접근성", description: "prefers-reduced-motion 동작 줄이기 기준" },
            { route: "foundations/elevation", title: "그림자·층위", description: "떠 있는 유리 층의 깊이 규칙" },
            { route: "components/action-button", title: "Action Button", description: "대기→완료→오류 모션 전환 예시" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function StatePage({ go }: { go?: (route: string) => void }) {
  const [selectedNav, setSelectedNav] = useState("meeting");
  const [checked, setChecked] = useState(true);
  const [option, setOption] = useState("brief");

  return (
    <DocPage
      eyebrow="파운데이션 · 상태"
      title="상태 (State)"
      description="현재 위치, 고른 값, 완료, 비활성은 서로 다른 시각 신호를 씁니다. 한눈에 구분되도록 불투명도와 시맨틱 채움 규칙을 고정합니다."
    >
      <DocSection
        id="sec-concept"
        title="상태 구분 원칙"
        description="마진에서는 ‘현재 위치(회색 채움 + 굵은 글자)’와 ‘고른 값(브랜드 옅은 채움 + 브랜드 선)’, ‘완료(체크 + 초록)’를 절대 섞지 않습니다."
      >
        <Preview
          backdrop="canvas"
          caption="위 줄은 현재 위치(중립 채움), 아래 줄은 고른 값(브랜드 옅은 채움)과 완료 체크입니다."
          code={`/* 현재 위치 */
background: var(--navigation-selected-fill);
font-weight: 600;

/* 고른 값 */
background: var(--selected-fill);
border-color: var(--selected-line);`}
        >
          <div className="dsx-state-playground">
            <div className="dsx-state-group">
              <span className="dsx-state-label">현재 위치 (중립)</span>
              <div className="dsx-inline-row">
                {(["home", "meeting", "writing"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="dsx-state-nav-btn"
                    aria-current={selectedNav === k ? "page" : undefined}
                    onClick={() => setSelectedNav(k)}
                  >
                    {k === "home" ? "홈" : k === "meeting" ? "미팅" : "원고"}
                  </button>
                ))}
              </div>
            </div>

            <div className="dsx-state-group">
              <span className="dsx-state-label">고른 값 (브랜드)</span>
              <div className="dsx-inline-row">
                {(["brief", "normal", "deep"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="dsx-state-choice-btn"
                    aria-pressed={option === k}
                    onClick={() => setOption(k)}
                  >
                    {k === "brief" ? "간단히" : k === "normal" ? "보통" : "자세히"}
                  </button>
                ))}
              </div>
            </div>

            <div className="dsx-state-group">
              <span className="dsx-state-label">완료 · 오류 · 비활성</span>
              <div className="dsx-inline-row">
                <label className="dsx-check-inline">
                  <Checkbox checked={checked} onCheckedChange={(v) => setChecked(Boolean(v))} />
                  <span data-done={checked || undefined}>2장 비교표 출처 확인</span>
                </label>
                <Button size="sm" variant="outline" disabled>
                  비활성 버튼
                </Button>
              </div>
            </div>
          </div>
        </Preview>
      </DocSection>

      <DocSection
        id="sec-tokens"
        title="상태 · 불투명도 토큰 (15단계)"
        description="Montage 불투명도 15단계(--opacity-*)와 마진 상호작용 토큰입니다. 토큰을 누르면 복사됩니다."
      >
        <SpecTable
          head={["상태", "토큰", "미리보기", "쓰는 곳"]}
          rows={[
            [
              "호버 채움",
              <CopyToken key="hover" token="--hover-fill" />,
              <span key="hover-p" className="dsx-state-chip is-hover" />,
              "목록 행, 메뉴 항목, 보조 버튼 호버",
            ],
            [
              "현재 위치",
              <CopyToken key="nav" token="--navigation-selected-fill" />,
              <span key="nav-p" className="dsx-state-chip is-nav" />,
              "사이드바·탭·문서 목록의 지금 위치",
            ],
            [
              "고른 값",
              <CopyToken key="sel" token="--selected-fill" />,
              <span key="sel-p" className="dsx-state-chip is-selected" />,
              "선택된 필터 칩, 켜진 도구, 선택 옵션",
            ],
            [
              "포커스 링",
              <CopyToken key="foc" token="--semantic-line-brand-focus" />,
              <span key="foc-p" className="dsx-state-chip is-focus" />,
              "키보드 Tab 탐색 시 2px 외곽선",
            ],
            [
              "비활성 전경",
              <CopyToken key="dis" token="--semantic-foreground-disable-primary" />,
              <span key="dis-p" className="dsx-state-chip is-disabled" />,
              "실행할 수 없는 입력·버튼 글자",
            ],
          ]}
        />

        <div className="dsx-opacity-grid">
          {OPACITY_TOKENS.map((item) => (
            <div key={item.cssVar} className="dsx-opacity-card">
              <div className="dsx-opacity-preview">
                <span
                  className="dsx-opacity-fill"
                  style={{ "--dsx-op": `var(${item.cssVar})` } as CSSProperties}
                />
              </div>
              <CopyToken token={item.cssVar} />
              <span className="dsx-token-val">{item.value}</span>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-inline-row">
              <span className="dsx-state-nav-btn" aria-current="page">
                미팅
              </span>
              <span className="dsx-state-choice-btn" aria-pressed="true">
                진행 중
              </span>
            </div>
          }
          doText="현재 메뉴 위치는 중립 회색 채움, 고른 필터·옵션은 브랜드 옅은 채움으로 역할을 분리합니다."
          dontContent={
            <div className="dsx-inline-row">
              <span className="dsx-state-choice-btn" aria-pressed="true">
                미팅
              </span>
              <span className="dsx-state-choice-btn" aria-pressed="true">
                진행 중
              </span>
              <span className="dsx-state-choice-btn" aria-pressed="true">
                완료
              </span>
            </div>
          }
          dontText="메뉴 위치, 필터 선택, 완료 상태를 모두 파란 채움 하나로 칠하면 지금 행동할 버튼이 묻힙니다."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/color", title: "색 (Color)", description: "시맨틱 전경·표면·선 162개 변수" },
            { route: "foundations/motion", title: "움직임 (Motion)", description: "상태 전환 시간과 스프링 곡선" },
            { route: "foundations/accessibility", title: "접근성", description: "포커스 링, aria-current, aria-pressed 규칙" },
            { route: "components/button", title: "Button", description: "버튼 호버·누름·비활성·로딩 상태" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function WritingPage({ go }: { go?: (route: string) => void }) {
  return (
    <DocPage
      eyebrow="파운데이션 · 문구"
      title="문구 (UX Writing)"
      description="문구는 장식이 아니라 기능입니다. 마진은 해요체를 쓰고, 연구자가 다음 행동을 실수 없이 알 수 있도록 용어와 상태를 하나로 고정합니다."
    >
      <DocSection
        id="sec-voice"
        title="말투와 짧게 쓰기 규칙"
        description="보이스는 ‘연구를 함께 정리해 주는 차분한 조교’입니다. 정확하고 짧으며 재촉하지 않습니다."
      >
        <SpecTable
          head={["원칙", "기준", "바른 예"]}
          rows={[
            ["해요체 통일", "본문·안내·오류·완료 문장은 모두 해요체(‘~합니다’·‘~하십시오’ 금지)", "수정 결과를 저장했어요."],
            ["버튼·탭·배지", "2~6자 명사형 또는 ‘~하기’. ‘~해요’로 끝내지 않음", "저장 · 기록 남기기 · 검토 요청"],
            ["잡초 뽑기", "‘이제’, ‘한번’, ‘손쉽게’, ‘다양한’, ‘효과적으로’ 같은 빈 수식어 제거", "지난 피드백과 남은 할 일을 확인하세요."],
            ["오류 문구", "무엇이 안 됐는지 + 이유 + 해결 방법 + 입력 유지 여부", "파일을 올리지 못했어요. 크기(20MB 이하)를 확인해 주세요."],
            ["빈 화면", "현재 상태 한 문장 + 다음 행동 버튼 하나(‘~해 볼까요?’ 금지)", "아직 미팅이 없어요. [미팅 만들기]"],
            ["시각·단위", "숫자와 단위 붙임(2개, 3건, 20MB). 기본 24시간제(14:00)", "11월 28일 (토) 14:00 · 3건"],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-terms"
        title="마진 확정 용어표"
        description="녹음·받아쓰기·피드백·검토 전 화면에서 아래 용어를 고정해 씁니다. DB 필드나 API 식별자는 바꾸지 않고 화면 문구만 통일합니다."
      >
        <SpecTable
          head={["개념", "쓰는 말", "피하는 말"]}
          rows={[
            ["음성을 글로 옮기는 일", <strong key="t1">받아쓰기</strong>, "전사, 트랜스크립션, STT"],
            ["실시간·AI로 옮겨 적힌 텍스트", <strong key="t2">받아쓴 글</strong>, "전사문, 전사본, 녹취록"],
            ["AI 다듬기 전의 원본 기록", <strong key="t3">원문</strong>, "원본 전사, 로우 텍스트"],
            ["AI 정밀 음성 인식 실행", <strong key="t4">AI 받아쓰기</strong>, "AI 정밀 전사, 재전사"],
            ["문장부호·용어·화자 정리", <strong key="t5">AI 다듬기</strong>, "AI 보정, 문장부호 정리"],
            ["저장된 음성으로 다시 인식", <strong key="t6">다시 받아쓰기</strong>, "재전사 실행"],
            ["음성·PDF 파일 추가", <strong key="t7">올리기</strong>, "업로드, 파일 첨부하기"],
            ["해야 할 일 (task)", <strong key="t8">할 일</strong>, "작업, 이어갈 작업"],
            ["AI가 제안한 고칠 방법", <strong key="t9">수정 방법</strong>, "수정 방안, 방안"],
            ["아직 고르지 않은 AI 결과", <strong key="t10">AI 제안</strong>, "후보, 채택 대기 결과"],
            ["AI 제안을 고름", <strong key="t11">선택</strong>, "채택, 채택함"],
            ["비교용으로 남긴 문서 상태", <strong key="t12">버전</strong>, "스냅샷, 보존 버전"],
            ["학생이 교수에게 확인 부탁", <strong key="t13">검토 요청</strong>, "검토 의뢰, 공유 요청"],
            ["교수 검토 결과", <strong key="t14">수정 내용 확인 · 추가 수정 필요</strong>, "승인, 통과, 반려"],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-state-distinction"
        title="서로 다른 상태 섞지 않기"
        description="쉬운 말로 다듬더라도 제품 불변 조건에 해당하는 아래 경계는 절대 흐리지 않습니다."
      >
        <SpecTable
          head={["이것은", "이것이 아님", "화면 문구"]}
          rows={[
            ["AI 제안을 선택함", "할 일을 끝냄", "이 방법 선택 → 할 일로 추가"],
            ["검토 링크를 만듦", "교수님께 자동 발송됨", "링크를 만들었어요. 복사해서 교수님께 전달해 주세요."],
            ["수정 내용 확인", "논문 최종 승인", "수정 내용 확인 (승인·합격 금지)"],
            ["문서 자동 저장됨", "비교용 버전이 생김", "저장됨 / 지금 버전 남기기"],
            ["음성만 공유", "비공개 받아쓴 글 공개", "음성을 공유해도 비공개 받아쓴 글은 공개되지 않아요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-writing-card">
              <strong>아직 받아쓴 글이 없어요.</strong>
              <span>녹음을 시작하거나 음성 파일을 올려 받아쓰기를 시작할 수 있어요.</span>
              <div className="dsx-inline-row">
                <Button size="sm" variant="default">
                  <IconMicrophone width={16} height={16} aria-hidden="true" />
                  녹음 시작
                </Button>
                <Button size="sm" variant="outline">
                  음성 파일 올리기
                </Button>
              </div>
            </div>
          }
          doText="확정 용어(받아쓴 글·올리기), 해요체, 상태 설명 + 구체적 행동 버튼 조합을 씁니다."
          dontContent={
            <div className="dsx-writing-card">
              <strong>전사본을 만들어 볼까요?</strong>
              <span>이제 다양한 연구 맥락을 한눈에 손쉽게 연결하실 수 있습니다!</span>
              <div className="dsx-inline-row">
                <Button size="sm" variant="default">
                  트랜스크립션 시작해요
                </Button>
              </div>
            </div>
          }
          dontText="질문형 권유, 빈 수식어(이제·다양한·손쉽게), 합쇼체, 버튼의 ‘~해요’ 말투, 미확정 외래어를 쓰지 않습니다."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/typography", title: "타이포그래피", description: "제목·본문·설명 크기 위계 19단계" },
            { route: "foundations/accessibility", title: "접근성", description: "보이는 글자와 일치하는 접근성 이름(WCAG 2.5.3)" },
            { route: "components/feedback", title: "Empty & Toast", description: "빈 화면과 완료 알림 문구 예시" },
            { route: "components/callout", title: "Callout", description: "오류·주의 안내 문구 패턴" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function AccessibilityPage({ go }: { go?: (route: string) => void }) {
  return (
    <DocPage
      eyebrow="파운데이션 · 접근성"
      title="접근성 (Accessibility)"
      description="키보드만으로 모든 작업을 끝낼 수 있고, 화면 낭독기·동작 줄이기·한글 조합 입력(IME)에서도 실수가 생기지 않도록 기준을 정합니다."
    >
      <DocSection
        id="sec-checklist"
        title="핵심 기준"
        description="패딩 컴포넌트와 마진 화면이 반드시 지켜야 하는 여섯 가지 접근성 규칙입니다."
      >
        <SpecTable
          head={["영역", "기준", "구현 방법"]}
          rows={[
            ["포커스 표시", "키보드 탐색 시 2px 브랜드 포커스 링 항상 표시", ":focus-visible { outline: 2px solid var(--semantic-line-brand-focus); outline-offset: 2px; }"],
            ["누름 영역", "데스크톱 최소 32×32px, 터치·모바일 최소 40×40px", "아이콘이 16·20px이어도 버튼 박스 크기 32~40px 유지"],
            ["색 대비", "일반 글자 4.5:1 이상, 큰 글자·UI 아이콘 3:1 이상 (WCAG AA)", "라이트·다크 모두 시맨틱 전경 토큰 사용, 색만으로 상태 구분 금지"],
            ["접근성 이름", "보이는 글자가 있으면 aria-label을 덮어쓰지 않거나 같은 말로 시작(WCAG 2.5.3)", "아이콘만 있는 버튼은 동작 설명(‘동영상 일시정지’), 장식 아이콘은 aria-hidden=\"true\""],
            ["동작·투명도 줄이기", "prefers-reduced-motion에서 자동 재생·스프링 정지, prefers-reduced-transparency에서 불투명 면 대체", "@media (prefers-reduced-motion: reduce), @media (prefers-reduced-transparency: reduce)"],
            ["한글 IME 조합", "한글 조합 중 Enter로 제출·선택이 중복 실행되지 않게 방지", "onKeyDown에서 e.nativeEvent.isComposing 확인"],
          ]}
        />
      </DocSection>

      <DocSection
        id="sec-examples"
        title="실제 적용 예시"
        description="키보드 Tab으로 아래 버튼과 입력칸을 이동해 포커스 링과 접근성 속성 동작을 확인해 보세요."
      >
        <Preview
          backdrop="canvas"
          code={`{/* 아이콘만 있는 버튼: aria-label + 40px 누름 영역 */}
<button type="button" className="dsx-icon-btn" aria-label="교수님께 보내기">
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
            <Badge tone="green">
              <IconCircleCheckFill width={14} height={14} aria-hidden="true" />
              완료됨
            </Badge>
          </div>
        </Preview>
      </DocSection>

      <DocSection id="sec-rules" title="사용 규칙">
        <DoDont
          doContent={
            <div className="dsx-inline-row">
              <button type="button" className="dsx-a11y-hit" aria-label="항목 완료 표시">
                <IconCheck width={20} height={20} aria-hidden="true" />
              </button>
              <Badge tone="red">2일 지남</Badge>
            </div>
          }
          doText="40px 누름 영역과 명확한 aria-label을 두고, 상태는 색과 글자(또는 fill 아이콘)를 함께 보여 줍니다."
          dontContent={
            <div className="dsx-inline-row">
              <span className="dsx-a11y-tiny-dont" aria-hidden="true">
                <IconCheck width={12} height={12} />
              </span>
              <span className="dsx-a11y-dot-dont" aria-hidden="true" />
            </div>
          }
          dontText="16px 이하 작은 클릭 영역이나 글자 없는 빨간 점만으로 중요 상태를 전달하지 않습니다."
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/iconography", title: "아이콘", description: "line·fill 구분과 32·40px 누름 영역" },
            { route: "foundations/motion", title: "움직임", description: "동작 줄이기(prefers-reduced-motion) 대응" },
            { route: "foundations/writing", title: "문구", description: "접근성 이름과 명확한 오류 안내" },
            { route: "foundations/color", title: "색", description: "라이트·다크 대비가 검증된 시맨틱 색" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
