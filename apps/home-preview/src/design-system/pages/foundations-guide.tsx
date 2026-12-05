import { useState, type CSSProperties } from "react";
import { Switch } from "@montage-ui/core";
import { IconCircleCheckFill, IconMoon, IconSun } from "@montage-ui/icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";
import {
  CopyToken,
  DocPage,
  DocSection,
  DoDont,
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
      title="움직임"
      description="움직임은 ‘눌렀다·옮겨 갔다·끝났다’는 결과를 알릴 때만 써요. 값은 실시간 CSS 변수(--motion-*)에서 읽어 보여 줘요."
    >
      <DocSection
        id="sec-concept"
        title="개념"
        description="기본 3단계(micro · enter/exit · page)는 모든 화면 전환의 기준이고, 스프링 곡선(slide · spring · morph)은 유리 렌즈와 플로팅 도구에만 절제해 써요."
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
        description="누르면 CSS 변수 이름이 복사돼요. 값은 현재 문서의 getComputedStyle 결과예요."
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
              <Badge tone="positive" live>
                AI
              </Badge>
            </div>
          }
          dontText="진행 중이 아닌 정적 배지나 카드마다 끊임없이 흔들리거나 빛나는 장식 애니메이션을 붙이지 않아요."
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
  branch: string;
  visual: string;
  onPress: string;
  combinable: string;
}[] = [
  {
    key: "enabled",
    label: "기본 (enabled)",
    branch: "—",
    visual: "원래 모습",
    onPress: "4절 반응",
    combinable: "모두",
  },
  {
    key: "hover",
    label: "마우스 올림 (hover)",
    branch: "상호작용",
    visual: "겹침 층 5% (Montage normal). 터치 기기에서는 없음",
    onPress: "—",
    combinable: "선택",
  },
  {
    key: "pressed",
    label: "누름 (pressed)",
    branch: "상호작용",
    visual: "겹침 층 12% + 2px 축소 (피드백 4절)",
    onPress: "—",
    combinable: "선택",
  },
  {
    key: "focus",
    label: "키보드 초점 (focus)",
    branch: "상호작용",
    visual: "2px 초점 테두리, 겹침 층 없음",
    onPress: "—",
    combinable: "모두",
  },
  {
    key: "selected",
    label: "선택 (selected)",
    branch: "옵션",
    visual: "브랜드 색 또는 유리 렌즈, 아이콘은 fill",
    onPress: "축소만, 색 유지",
    combinable: "누름, 초점",
  },
  {
    key: "disabled",
    label: "비활성 (disabled)",
    branch: "옵션",
    visual: "글자 --semantic-foreground-disable-primary, 면 --semantic-surface-disable-primary",
    onPress: "반응 없음",
    combinable: "없음",
  },
  {
    key: "loading",
    label: "불러오는 중 (loading)",
    branch: "옵션",
    visual: "자리 그대로 스피너 또는 ‘저장 중’",
    onPress: "반응 없음, 추가 입력 막음",
    combinable: "없음",
  },
  {
    key: "error",
    label: "오류 (error)",
    branch: "옵션",
    visual: "테두리·글자 --semantic-foreground-negative-primary + 오류 문장",
    onPress: "4절 반응",
    combinable: "초점",
  },
];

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

  return (
    <DocPage
      eyebrow="파운데이션 · 상태"
      title="상태"
      description="상태는 두 갈래예요. 상호작용 상태는 사용자 입력에 따라 바뀌고(마우스 올림, 누름, 키보드 초점), 옵션 상태는 부품에 준 값으로 정해져요(선택, 비활성, 불러오는 중, 오류). 둘은 함께 나타날 수 있어요."
    >
      <DocSection
        id="sec-matrix"
        title="8개 상태 비교 표 (버튼 · 스위치 · 탭)"
        description="같은 버튼, 스위치, 탭에 8개 상태를 나란히 놓았어요. 오른쪽 테마 전환 버튼으로 라이트·다크 차이를 바로 확인해 보세요."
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
          <table className="dsx-table dsx-state-matrix">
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
                    <Badge
                      tone={
                        row.branch === "상호작용"
                          ? "neutral"
                          : row.branch === "옵션"
                            ? "active"
                            : "neutral"
                      }
                    >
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
        <SpecTable
          head={["상태", "갈래", "표현", "누를 때", "함께 나타날 수 있는 상태"]}
          rows={STATE_SPEC_ROWS.map((row) => [
            row.label,
            row.branch,
            row.visual,
            row.onPress,
            row.combinable,
          ])}
        />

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
        description="Montage 불투명도 15단계(--opacity-*)와 마진 상호작용 토큰이에요. 토큰을 누르면 복사돼요."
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
              "키보드 Tab 탐색 시 2px 초점 테두리",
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
