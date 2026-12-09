import { useState, type CSSProperties } from "react";
import { Switch } from "@montage-ui/core";
import {
  IconCircleCheck,
  IconCircleCheckFill,
  IconMoon,
  IconSun,
} from "@montage-ui/icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented";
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
  MOTION_TOKEN_NAMES,
  OPACITY_TOKENS,
  useComputedTokens,
} from "../tokens-data";
import "./dsf-b.css";

const ALL_MOTION_TOKENS = [
  ...MOTION_TOKEN_NAMES,
  "--motion-duration-switch",
  "--motion-ease-switch",
] as const;

const MOTION_TOKEN_ROLES: Record<string, string> = {
  "--motion-duration-micro": "색·호버·밑줄 미세 전환 시간 (src/design/tokens.css)",
  "--motion-duration-enter": "메뉴·팝오버·배너 등장 시간 (src/design/tokens.css)",
  "--motion-duration-exit": "레이어 닫힘·퇴장 시간 (src/design/tokens.css)",
  "--motion-duration-page": "화면 전환·패널 여닫힘 시간 (src/design/tokens.css)",
  "--motion-duration-switch": "스위치·슬라이더 손잡이 전환 시간 (src/design/glass.css)",
  "--motion-duration-slide": "세그먼트·탭 유리 렌즈 이동 시간 (src/design/glass.css)",
  "--motion-duration-spring": "버튼 누름·액션 완료·화살표 스프링 시간 (src/design/glass.css)",
  "--motion-duration-morph": "물방울 결합·아코디언 높이 전환 시간 (src/design/glass.css)",
  "--motion-ease-standard": "기본 감속 곡선 (tokens.css · src/lib/motion.ts T_MICRO/T_ENTER/T_PAGE)",
  "--motion-ease-exit": "퇴장 가속 곡선 (tokens.css · src/lib/motion.ts T_EXIT)",
  "--motion-ease-switch": "스위치 손잡이 스프링 곡선 (ω 15 / ζ 0.68 · 넘침 5.5%)",
  "--motion-ease-slide": "세그먼트·탭 렌즈 스프링 곡선 (ω 14 / ζ 0.75 · 넘침 2.8%)",
  "--motion-ease-spring": "누름 복귀·액션 완료 스프링 곡선 (ω 16 / ζ 0.6 · 넘침 9.5%)",
  "--motion-ease-glide": "넘침 없는 부드러운 곡선 (액션 물방울 결합·아코디언 높이)",
  "--press-scale": "누를 때 버튼 축소 배율 (src/design/glass.css)",
};

export function MotionPage({ go }: { go?: (route: string) => void }) {
  const [heroRace, setHeroRace] = useState(false);
  const [heroStageTab, setHeroStageTab] = useState("prep");
  const [on, setOn] = useState<Record<string, boolean>>({});
  const computed = useComputedTokens(ALL_MOTION_TOKENS);

  const heroLanes = [
    { name: "micro", durVar: "--motion-duration-micro", easeVar: "--motion-ease-standard", note: "미세 반응" },
    { name: "enter", durVar: "--motion-duration-enter", easeVar: "--motion-ease-standard", note: "등장" },
    { name: "slide", durVar: "--motion-duration-slide", easeVar: "--motion-ease-slide", note: "렌즈 2.8%" },
    { name: "spring", durVar: "--motion-duration-spring", easeVar: "--motion-ease-spring", note: "스프링 9.5%" },
  ] as const;

  const tracks = [
    { name: "micro", durVar: "--motion-duration-micro", easeVar: "--motion-ease-standard", role: "색·호버·밑줄 미세 반응" },
    { name: "enter", durVar: "--motion-duration-enter", easeVar: "--motion-ease-standard", role: "메뉴·팝오버·배너 등장" },
    { name: "exit", durVar: "--motion-duration-exit", easeVar: "--motion-ease-exit", role: "레이어 닫힘·퇴장" },
    { name: "page", durVar: "--motion-duration-page", easeVar: "--motion-ease-standard", role: "화면 전환·패널 여닫힘" },
    { name: "switch", durVar: "--motion-duration-switch", easeVar: "--motion-ease-switch", role: "스위치·슬라이더 손잡이(넘침 5.5%)" },
    { name: "slide", durVar: "--motion-duration-slide", easeVar: "--motion-ease-slide", role: "렌즈·탭 이동(넘침 2.8%)" },
    { name: "spring", durVar: "--motion-duration-spring", easeVar: "--motion-ease-spring", role: "누름 복귀·알약 결합(넘침 9.5%)" },
    { name: "morph", durVar: "--motion-duration-morph", easeVar: "--motion-ease-glide", role: "물방울 결합·아코디언 높이(넘침 0%)" },
  ] as const;

  return (
    <DocPage
      eyebrow="파운데이션 · 움직임"
      title="움직임"
      description="움직임은 ‘눌렀다·옮겨 갔다·끝났다’는 결과를 알릴 때만 써요. 값은 실시간 CSS 변수(--motion-*)와 src/lib/motion.ts에서 읽어 일관되게 적용해요."
    >
      <Preview
        minHeight={280}
        caption="‘함께 움직이기’로 기본 곡선과 유리 스프링의 속도·넘침 차이를 비교하고, 아래 세그먼트를 눌러 실제 렌즈 이동을 확인해 보세요."
      >
        <div className="dsf-b-stage">
          <div className="dsf-b-bar">
            <SegmentedControl
              size="small"
              label="미팅 단계 유리 렌즈 예시"
              value={heroStageTab}
              onValueChange={setHeroStageTab}
              options={[
                { value: "prep", label: "미팅 준비" },
                { value: "live", label: "기록 중" },
                { value: "done", label: "정리 완료" },
              ]}
            />
            <Button size="sm" onClick={() => setHeroRace((v) => !v)}>
              {heroRace ? "처음으로 되돌리기" : "함께 움직이기"}
            </Button>
          </div>

          <div className="dsf-b-motion-race">
            {heroLanes.map((lane) => (
              <div key={lane.name} className="dsf-b-motion-lane">
                <div className="dsf-b-motion-lane-label">
                  <strong>{lane.name}</strong>
                  <span>
                    {computed[lane.durVar] || "—"} · {lane.note}
                  </span>
                </div>
                <div className="dsf-b-motion-rail" data-on={heroRace ? "true" : "false"}>
                  <span
                    className="dsf-b-motion-puck"
                    style={
                      {
                        "--dsf-b-dur": `var(${lane.durVar})`,
                        "--dsf-b-ease": `var(${lane.easeVar})`,
                      } as CSSProperties
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="세 가지 원칙"
        description="연구 흐름을 끊지 않고 결과만 분명하게 전하는 패딩 움직임 기준이에요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>결과를 알리는 순간에만 움직이기</strong>
              <span>
                원고 저장, 미팅 단계 전환, 교수님께 보내기 완료처럼 실제로 상태가 바뀌었을 때만 짧은
                전환을 써요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>일반 전환과 유리 스프링을 구분하기</strong>
              <span>
                화면 전환은 micro(120ms)·enter(200ms)·exit(160ms)·page(300ms)로 간결하게 끝내고,
                linear() 스프링은 유리 렌즈·스위치·알약에만 절제해 써요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>시선을 빼앗는 반복 움직임 금지</strong>
              <span>
                2초 넘는 움직임이나 정적 카드의 반복 흔들림을 쓰지 않고, 흐르는 빛(Badge live)은
                실제 진행 중 항목 하나에만 둬요.
              </span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-concept"
        title="트랙별 직접 비교"
        description="기본 4단계(micro · enter · exit · page)와 유리·스프링 4단계(switch · slide · spring · morph)를 개별 재생해 보세요."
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
        title="움직임 토큰과 스프링 기준"
        description="누르면 CSS 변수 이름이 복사돼요. 값은 현재 문서의 getComputedStyle 결과이고, JS 전환은 src/lib/motion.ts(T_MICRO · T_ENTER · T_EXIT · T_PAGE · T_INSTANT)를 써요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["토큰 (클릭 복사)", "계산된 값", "쓰임"]}
            rows={ALL_MOTION_TOKENS.map((token) => [
              <CopyToken key={token} token={token} />,
              <code key={`${token}-val`} className="dsx-code-ellipsis">
                {computed[token] || "—"}
              </code>,
              MOTION_TOKEN_ROLES[token] ?? "전환 토큰",
            ])}
          />
        </div>

        <SubHead>유리·조작 부품 스프링 곡선 (src/design/glass.css)</SubHead>
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["토큰", "원본 ω / ζ", "시간", "넘침", "쓰는 곳"]}
            rows={[
              [<CopyToken key="sp-slide" token="--motion-ease-slide" />, "14 / 0.75", "520ms", "2.8%", "세그먼트·탭 렌즈 이동"],
              [<CopyToken key="sp-switch" token="--motion-ease-switch" />, "15 / 0.68", "420ms", "5.5%", "스위치·슬라이더 손잡이(튐 0.1 이하)"],
              [<CopyToken key="sp-spring" token="--motion-ease-spring" />, "16 / 0.6", "570ms", "9.5%", "버튼 누름·액션 완료·아코디언 화살표"],
              [<CopyToken key="sp-glide" token="--motion-ease-glide" />, "cubic-bezier", "450ms", "0%", "액션 물방울 합쳐짐·아코디언 높이"],
            ]}
          />
        </div>
      </DocSection>

      <DocSection
        id="sec-rules"
        title="사용 가이드"
        description="진행 상태 표시와 전환 토큰 적용에서 지켜야 하는 기준이에요."
      >
        <DoDont
          doContent={
            <div className="dsx-inline-row">
              <Button variant="default" size="sm">
                저장하기
              </Button>
              <Badge tone="positive">저장됨</Badge>
            </div>
          }
          doText="행동에 대한 피드백(누름, 위치 이동, 상태 완료)에만 짧은 전환을 쓰고, prefers-reduced-motion에서는 즉시 전환해요."
          dontContent={
            <div className="dsx-inline-row">
              <Badge tone="active" live>
                새 소식
              </Badge>
              <Badge tone="cautionary" live>
                오늘
              </Badge>
              <Badge tone="active" live>
                AI
              </Badge>
            </div>
          }
          dontText="진행 중이 아닌 정적 배지나 카드마다 끊임없이 흔들리거나 빛나는 장식 애니메이션을 붙이지 않아요."
        />

        <DoDont
          doContent={
            <div className="dsx-token-code-sample">
              <code>transition: opacity var(--motion-duration-enter) var(--motion-ease-standard);</code>
              <code>motionTransition(T_ENTER, reduced);</code>
            </div>
          }
          doText="CSS는 --motion-* 변수, JS(motion/react)는 src/lib/motion.ts 상수를 써서 속도와 동작 줄이기를 하나로 맞춰요."
          dontContent={
            <div className="dsx-token-code-sample">
              <code>transition: all 850ms cubic-bezier(0.3, 1.8, 0.4, 1);</code>
              <code>animation: pulse 2.8s infinite;</code>
            </div>
          }
          dontText="임의 밀리초 숫자나 크게 튀는 곡선, 2초 넘는 반복 애니메이션을 화면마다 직접 적지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["동작 줄이기 (CSS)", "prefers-reduced-motion: reduce에서는 부풂·튐·축소 전환을 끄고 상태만 바로 바꿔요."],
            ["동작 줄이기 (JS)", "motion/react 전환은 MotionConfig reducedMotion='user'나 motionTransition(transition, reduced)로 T_INSTANT(0초)를 돌려줘요."],
            ["길이·깜빡임 제한", "2초 넘는 지속 움직임을 쓰지 않고 1초에 3번 넘게 깜빡이지 않아요. Badge live는 한 화면에 1개만 둬요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/state", title: "상태", description: "상호작용 상태와 옵션 상태 8가지 기준" },
            { route: "foundations/feedback", title: "피드백", description: "겹침 층·2px 축소·유리 부풂 누름 반응" },
            { route: "foundations/inclusive-design", title: "포용적 디자인", description: "prefers-reduced-motion 동작 줄이기 기준" },
            { route: "components/action-button", title: "Action Button", description: "대기→완료→오류 모션 전환 예시" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 상태 (3절) ───────────────────────── */
type StateKey =
  | "enabled"
  | "hover"
  | "pressed"
  | "focus"
  | "selected"
  | "disabled"
  | "loading"
  | "error";

const STATE_SPEC_ROWS: {
  key: StateKey;
  label: string;
  shortLabel: string;
  branch: string;
  visual: string;
  onPress: string;
  combinable: string;
}[] = [
  {
    key: "enabled",
    label: "기본 (enabled)",
    shortLabel: "기본",
    branch: "기본",
    visual: "원래 모습",
    onPress: "피드백 기준 반응",
    combinable: "모두",
  },
  {
    key: "hover",
    label: "마우스 올림 (hover)",
    shortLabel: "마우스 올림",
    branch: "상호작용",
    visual: "겹침 층 5% (Montage normal). 터치 기기에서는 없음",
    onPress: "—",
    combinable: "선택",
  },
  {
    key: "pressed",
    label: "누름 (pressed)",
    shortLabel: "누름",
    branch: "상호작용",
    visual: "겹침 층 12% + 2px 축소 (피드백 기준)",
    onPress: "—",
    combinable: "선택",
  },
  {
    key: "focus",
    label: "키보드 초점 (focus)",
    shortLabel: "키보드 초점",
    branch: "상호작용",
    visual: "2px 초점 테두리, 겹침 층 없음",
    onPress: "—",
    combinable: "모두",
  },
  {
    key: "selected",
    label: "선택 (selected)",
    shortLabel: "선택",
    branch: "옵션",
    visual: "브랜드 색 또는 유리 렌즈, 아이콘은 fill",
    onPress: "축소만, 색 유지",
    combinable: "누름, 초점",
  },
  {
    key: "disabled",
    label: "비활성 (disabled)",
    shortLabel: "비활성",
    branch: "옵션",
    visual: "글자 --semantic-foreground-disable-primary, 면 --semantic-surface-disable-primary",
    onPress: "반응 없음",
    combinable: "없음",
  },
  {
    key: "loading",
    label: "불러오는 중 (loading)",
    shortLabel: "불러오는 중",
    branch: "옵션",
    visual: "자리 그대로 스피너 또는 ‘저장 중’",
    onPress: "반응 없음, 추가 입력 막음",
    combinable: "없음",
  },
  {
    key: "error",
    label: "오류 (error)",
    shortLabel: "오류",
    branch: "옵션",
    visual: "테두리·글자 --semantic-foreground-negative-primary + 오류 문장",
    onPress: "피드백 기준 반응",
    combinable: "초점",
  },
];

const STATE_TOKEN_NAMES = [
  "--hover-fill",
  "--navigation-selected-fill",
  "--selected-fill",
  "--semantic-line-brand-focus",
  "--semantic-foreground-disable-primary",
  "--semantic-surface-disable-primary",
  "--semantic-foreground-negative-primary",
] as const;

function StateControlCell({ kind, state }: { kind: "button" | "switch" | "tab"; state: StateKey }) {
  if (kind === "button") {
    return (
      <div className="dsx-st-cell">
        <span className="dsx-st-btn" data-state={state} aria-hidden="true">
          {state === "selected" ? (
            <IconCircleCheckFill width={14} height={14} />
          ) : null}
          {state === "loading" ? (
            <>
              <span className="dsx-st-spinner" />
              <span>저장 중</span>
            </>
          ) : (
            <span>저장</span>
          )}
        </span>
        {state === "disabled" ? (
          <small className="dsx-st-hint">바뀐 내용이 없어요.</small>
        ) : state === "error" ? (
          <small className="dsx-st-err">저장하지 못했어요.</small>
        ) : null}
      </div>
    );
  }

  if (kind === "switch") {
    const checked = state === "selected";
    const disabled = state === "disabled" || state === "loading";
    return (
      <div className="dsx-st-cell">
        <span className="dsx-st-switch-wrap" data-state={state}>
          <Switch
            checked={checked}
            disabled={disabled}
            onCheckedChange={() => {}}
            aria-label={`스위치 ${state} 상태 예시`}
          />
          {state === "loading" ? <span className="dsx-st-mini-note">저장 중</span> : null}
        </span>
        {state === "error" ? <small className="dsx-st-err">변경하지 못했어요.</small> : null}
      </div>
    );
  }

  return (
    <div className="dsx-st-cell">
      <div className="dsx-st-tab-bar" data-state={state} aria-hidden="true">
        <span className="dsx-st-tab-item is-target" data-state={state}>
          {state === "selected" ? (
            <IconCircleCheckFill width={14} height={14} />
          ) : null}
          {state === "loading" ? "불러오는 중" : "미팅"}
        </span>
        <span className="dsx-st-tab-item">원고</span>
      </div>
      {state === "error" ? <small className="dsx-st-err">불러오지 못했어요.</small> : null}
    </div>
  );
}

export function StatePage({ go }: { go?: (route: string) => void }) {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const stateComputed = useComputedTokens(STATE_TOKEN_NAMES);

  return (
    <DocPage
      eyebrow="파운데이션 · 상태"
      title="상태"
      description="상태는 두 갈래예요. 상호작용 상태는 사용자 입력에 따라 바뀌고(마우스 올림, 누름, 키보드 초점), 옵션 상태는 부품에 준 값으로 정해져요(선택, 비활성, 불러오는 중, 오류). 둘은 함께 나타날 수 있어요."
    >
      <Preview
        minHeight={280}
        caption="같은 ‘저장’ 버튼의 8개 상태를 한눈에 비교하는 견본이에요. 오른쪽 위 버튼으로 라이트·다크 차이를 바로 볼 수 있어요."
      >
        <div className="dsf-b-stage">
          <div className="dsf-b-bar">
            <div className="dsx-inline-row is-tight">
              <Badge tone="neutral">상호작용 3종</Badge>
              <Badge tone="active">옵션 4종</Badge>
              <Badge tone="positive">현재 테마: {isDark ? "다크" : "라이트"}</Badge>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setTheme(isDark ? "light" : "dark")}
            >
              {isDark ? (
                <IconSun width={16} height={16} aria-hidden="true" />
              ) : (
                <IconMoon width={16} height={16} aria-hidden="true" />
              )}
              {isDark ? "라이트 모드로 보기" : "다크 모드로 보기"}
            </Button>
          </div>

          <div className="dsf-b-state-strip">
            {STATE_SPEC_ROWS.map((row) => (
              <div key={row.key} className="dsf-b-state-tile">
                <span className="dsx-st-btn" data-state={row.key} aria-hidden="true">
                  {row.key === "selected" ? (
                    <IconCircleCheckFill width={14} height={14} />
                  ) : null}
                  {row.key === "loading" ? (
                    <>
                      <span className="dsx-st-spinner" />
                      <span>저장 중</span>
                    </>
                  ) : (
                    <span>저장</span>
                  )}
                </span>
                <div className="dsf-b-state-tile-meta">
                  <strong>{row.shortLabel}</strong>
                  <span>{row.branch}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Preview>

      <DocSection
        id="sec-principles"
        title="세 가지 원칙"
        description="버튼·스위치·탭이 어떤 조합에서도 예측 가능하게 보이도록 지키는 기준이에요."
      >
        <ol className="dsx-principles">
          <li>
            <div>
              <strong>상호작용과 옵션 두 갈래로 나누기</strong>
              <span>
                사용자 입력(올림·누름·초점)과 부품 값(선택·비활성·불러오는 중·오류)을 분리하고,
                비활성·로딩에서는 호버와 누름 반응을 꺼요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>색만으로 상태를 말하지 않기</strong>
              <span>
                선택은 아이콘 line → fill과 체크 표시를 함께 쓰고, 비활성은 이유 한 줄, 오류는 해결
                문장을 꼭 붙여요.
              </span>
            </div>
          </li>
          <li>
            <div>
              <strong>현재 위치와 고른 값을 분명히 가르기</strong>
              <span>
                사이드바·탭의 현재 위치는 중립 채움(--navigation-selected-fill), 필터 선택은 브랜드
                옅은 채움(--selected-fill)으로 나눠요.
              </span>
            </div>
          </li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-matrix"
        title="8개 상태 비교 표 (버튼 · 스위치 · 탭)"
        description="같은 버튼, 스위치, 탭에 8개 상태를 나란히 놓았어요. 테마 전환 버튼으로 라이트·다크 차이를 바로 확인해 보세요."
      >
        <div className="dsx-filter-bar">
          <div className="dsx-inline-row is-tight">
            <Badge tone="neutral">상호작용 3종</Badge>
            <Badge tone="active">옵션 4종</Badge>
            <Badge tone="positive">현재 테마: {isDark ? "다크" : "라이트"}</Badge>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setTheme(isDark ? "light" : "dark")}
          >
            {isDark ? (
              <IconSun width={16} height={16} aria-hidden="true" />
            ) : (
              <IconMoon width={16} height={16} aria-hidden="true" />
            )}
            {isDark ? "라이트 모드로 보기" : "다크 모드로 보기"}
          </Button>
        </div>

        <div className="dsx-table-wrap">
          <table className="dsx-table dsx-state-matrix dsf-b-state-matrix">
            <thead>
              <tr>
                <th scope="col">상태</th>
                <th scope="col">갈래</th>
                <th scope="col">버튼</th>
                <th scope="col">스위치</th>
                <th scope="col">탭</th>
              </tr>
            </thead>
            <tbody>
              {STATE_SPEC_ROWS.map((row) => (
                <tr key={row.key}>
                  <td>{row.label}</td>
                  <td>
                    <Badge tone={row.branch === "옵션" ? "active" : "neutral"}>
                      {row.branch}
                    </Badge>
                  </td>
                  <td>
                    <StateControlCell kind="button" state={row.key} />
                  </td>
                  <td>
                    <StateControlCell kind="switch" state={row.key} />
                  </td>
                  <td>
                    <StateControlCell kind="tab" state={row.key} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection
        id="sec-spec"
        title="상태 명세와 조합 규칙"
        description="각 상태의 시각 표현, 누를 때의 반응, 함께 나타날 수 있는 상태를 정리했어요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["상태", "갈래", "표현", "누를 때", "함께 나타날 수 있는 상태"]}
            rows={STATE_SPEC_ROWS.map((row) => [
              row.label,
              row.branch,
              row.visual,
              row.onPress,
              row.combinable,
            ])}
          />
        </div>

        <ol className="dsx-rule-list">
          <li>비활성은 다른 상호작용 상태와 함께 보이지 않아요.</li>
          <li>비활성은 ‘지금은 못 하지만 조건이 바뀌면 할 수 있다’는 뜻이에요. 왜 못 하는지 옆에 짧게 알려 줘요. (예: 저장 버튼 옆 ‘바뀐 내용이 없어요.’)</li>
          <li>색만으로 상태를 알리지 않아요. 글자·아이콘 모양(line→fill)·체크 표시를 함께 써요.</li>
          <li>불러오는 중에는 버튼 폭이 바뀌지 않게 같은 자리에서 글자만 바꿔요.</li>
        </ol>
      </DocSection>

      <DocSection
        id="sec-tokens"
        title="상태 · 불투명도 토큰 (15단계)"
        description="Montage 불투명도 15단계(--opacity-*)와 마진 상호작용 토큰이에요. 토큰을 누르면 복사되고, 값은 현재 테마의 실시간 계산 값이에요."
      >
        <div className="dsf-b-reflow">
          <SpecTable
            reflow
            head={["상태", "토큰 (클릭 복사)", "미리보기", "계산된 값", "쓰는 곳"]}
            rows={[
              [
                "호버 채움",
                <CopyToken key="hover" token="--hover-fill" />,
                <span key="hover-p" className="dsx-state-chip is-hover" />,
                <code key="hover-v">{stateComputed["--hover-fill"] || "—"}</code>,
                "목록 행, 메뉴 항목, 보조 버튼 호버",
              ],
              [
                "현재 위치",
                <CopyToken key="nav" token="--navigation-selected-fill" />,
                <span key="nav-p" className="dsx-state-chip is-nav" />,
                <code key="nav-v">{stateComputed["--navigation-selected-fill"] || "—"}</code>,
                "사이드바·탭·문서 목록의 지금 위치",
              ],
              [
                "고른 값",
                <CopyToken key="sel" token="--selected-fill" />,
                <span key="sel-p" className="dsx-state-chip is-selected" />,
                <code key="sel-v">{stateComputed["--selected-fill"] || "—"}</code>,
                "선택된 필터 칩, 켜진 도구, 선택 옵션",
              ],
              [
                "포커스 링",
                <CopyToken key="foc" token="--semantic-line-brand-focus" />,
                <span key="foc-p" className="dsx-state-chip is-focus" />,
                <code key="foc-v">{stateComputed["--semantic-line-brand-focus"] || "—"}</code>,
                "키보드 Tab 탐색 시 2px 초점 테두리",
              ],
              [
                "비활성 전경",
                <CopyToken key="dis" token="--semantic-foreground-disable-primary" />,
                <span key="dis-p" className="dsx-state-chip is-disabled" />,
                <code key="dis-v">{stateComputed["--semantic-foreground-disable-primary"] || "—"}</code>,
                "실행할 수 없는 입력·버튼 글자",
              ],
            ]}
          />
        </div>

        <SubHead>불투명도 15단계 (--opacity-*)</SubHead>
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

      <DocSection
        id="sec-rules"
        title="사용 가이드"
        description="원고 저장 비활성 안내와 메뉴 현재 위치·필터 선택 구분 기준이에요."
      >
        <DoDont
          doContent={
            <div className="dsx-inline-row">
              <Button size="sm" variant="outline" disabled>
                저장
              </Button>
              <span className="dsx-st-hint">바뀐 내용이 없어요.</span>
            </div>
          }
          doText="비활성 버튼 옆에 이유를 짧게 알려 주고, 비활성 상태에서는 호버·누름 반응을 꺼요."
          dontContent={
            <div className="dsx-inline-row">
              <Button size="sm" variant="outline" disabled>
                저장
              </Button>
            </div>
          }
          dontText="이유 없이 버튼만 비활성으로 두어 사용자가 왜 누를 수 없는지 추측하게 하지 않아요."
        />

        <DoDont
          doContent={
            <div className="dsx-inline-row">
              <span className="dsf-b-state-nav-sample">현재 위치 · 미팅</span>
              <span className="dsf-b-state-sel-sample">
                <IconCircleCheckFill width={16} height={16} aria-hidden="true" />
                필터 · 피드백 있음
              </span>
            </div>
          }
          doText="메뉴 현재 위치는 중립 채움, 고른 필터는 브랜드 옅은 채움과 fill 아이콘으로 역할을 나눠요."
          dontContent={
            <div className="dsx-inline-row">
              <Button size="sm">미팅</Button>
              <Button size="sm">
                <IconCircleCheck width={16} height={16} aria-hidden="true" />
                피드백 있음
              </Button>
            </div>
          }
          dontText="현재 위치와 선택 필터를 모두 진한 주 버튼 색으로 칠해 핵심 행동과 시선이 부딪히게 하지 않아요."
        />
      </DocSection>

      <DocSection id="sec-a11y" title="접근성">
        <SpecTable reflow
          head={["항목", "기준"]}
          rows={[
            ["키보드 초점", "focus-visible에 2px solid var(--semantic-line-brand-focus)를 유지하고 겹침 층 없이 모든 상태와 결합해요."],
            ["비활성 이유 연결", "disabled 버튼에는 aria-describedby로 이유 한 줄(예: 바뀐 내용이 없어요.)을 연결해요."],
            ["로딩·오류 상태 알림", "loading 중에는 추가 입력을 막고, error는 aria-invalid='true'와 해결 문장을 함께 제공해요."],
            ["색 외 신호", "선택 상태는 aria-selected · aria-pressed · aria-checked와 fill 아이콘을 함께 바꿔요."],
          ]}
        />
      </DocSection>

      <DocSection id="sec-related" title="관련 문서">
        <RelatedDocs
          go={go}
          items={[
            { route: "foundations/feedback", title: "피드백", description: "겹침 층·2px 축소·유리 부풂 누름 반응" },
            { route: "foundations/color", title: "색", description: "시맨틱 전경·표면·선 162개 변수" },
            { route: "foundations/motion", title: "움직임", description: "상태 전환 시간과 스프링 곡선" },
            { route: "foundations/inclusive-design", title: "포용적 디자인", description: "2px 키보드 초점과 색 외 보조 신호 기준" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
