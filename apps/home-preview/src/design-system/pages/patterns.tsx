import { useMemo, useState } from "react";
import { Checkbox } from "@montage-ui/core";
import { toast } from "sonner";
import { EmptyState } from "@/components/common";
import { Icon } from "@/components/icons";
import { Asset } from "@/components/ui/asset";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Chip, TagGroup } from "@/components/ui/chip";
import { GlassSurface } from "@/components/ui/glass";
import { FormField, Input, SearchField } from "@/components/ui/input";
import {
  DateTile,
  Kbd,
  ListRow,
  Meter,
  Section,
  Stepper,
  TextAction,
} from "@/components/ui/patterns";
import { Avatar } from "@/components/ui/avatar";
import { SegmentedControl } from "@/components/ui/segmented";
import { koreanScore } from "@/lib/hangul-search";
import { t } from "@/lib/i18n";
import {
  Code,
  DocPage,
  DocSection,
  DoDont,
  Preview,
  RelatedDocs,
  SpecTable,
} from "../doc";
import {
  FlowSteps,
  PatternStage,
  UsageSplit,
  UsedInList,
} from "./work-patterns";

/* ───────────────────────── 빈 상태 · 피드백 · 폼 ───────────────────────── */

export function CommonPatternsPage() {
  const [tab, setTab] = useState<"empty" | "feedback" | "form">("empty");
  const [meetingTitle, setMeetingTitle] = useState("제7차 논문 지도");
  const [titleError, setTitleError] = useState("");

  function saveSampleForm() {
    if (!meetingTitle.trim()) {
      setTitleError("미팅 제목을 적어 주세요.");
      return;
    }
    setTitleError("");
    toast.success("미팅 정보를 저장했어요.");
  }

  return (
    <DocPage
      eyebrow={t("공통 패턴")}
      title={t("빈 상태 · 피드백 · 폼")}
      description={t(
        "화면이 비었을 때, 동작이 끝났을 때, 입력이 필요할 때 다음에 할 일을 알려 줘요.",
      )}
    >
      <PatternStage
        controls={
          <SegmentedControl
            size="small"
            label="공통 패턴 미리보기 전환"
            value={tab}
            onValueChange={(next) =>
              setTab(next as "empty" | "feedback" | "form")
            }
            options={[
              { value: "empty", label: "빈 상태" },
              { value: "feedback", label: "피드백" },
              { value: "form", label: "폼" },
            ]}
          />
        }
        caption="세 가지 공통 흐름을 실제 패딩 부품으로 확인해 보세요. 탭을 바꾸면 빈 상태·실행 피드백·입력 검증 예시가 전환돼요."
      >
        <div className="wp-sheet">
          {tab === "empty" ? (
            <EmptyState
              icon="calendar"
              title="아직 미팅이 없어요."
              description="첫 미팅을 만들면 가져갈 항목과 녹음 기록을 한곳에 모을 수 있어요."
              action={
                <Button
                  size="sm"
                  onClick={() => toast.info("미팅 만들기 창을 열어요.")}
                >
                  미팅 만들기
                </Button>
              }
            />
          ) : tab === "feedback" ? (
            <>
              <Callout
                tone="info"
                title="검토 링크를 만들었어요."
                action={
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => toast.success("검토 링크를 복사했어요.")}
                  >
                    링크 복사
                  </Button>
                }
              >
                링크를 만든 것만으로 자동 전송되지 않아요. 복사해서 교수님께
                직접 전달해 주세요.
              </Callout>
              <div className="wp-sheet-foot">
                <p className="wp-sheet-foot-note">
                  저장·복사처럼 잠깐 알려도 되는 결과는 토스트로 보여 줘요.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toast.success("수정 결과를 저장했어요.")}
                >
                  저장 토스트 보기
                </Button>
              </div>
            </>
          ) : (
            <div className="wp-field-stack">
              <FormField
                label="미팅 제목"
                required
                hint="교수님과 진행할 회차나 주제를 짧게 적어요."
                error={titleError || undefined}
              >
                <Input
                  value={meetingTitle}
                  placeholder="예: 제7차 논문 지도"
                  onChange={(e) => {
                    setMeetingTitle(e.target.value);
                    if (titleError) setTitleError("");
                  }}
                />
              </FormField>
              <div className="wp-sheet-foot">
                <p className="wp-sheet-foot-note">
                  비운 채 ‘저장’을 누르면 입력칸 바로 아래에 오류 문구가 떠요.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMeetingTitle("");
                    setTitleError("");
                  }}
                >
                  비우기
                </Button>
                <Button size="sm" onClick={saveSampleForm}>
                  저장
                </Button>
              </div>
            </div>
          )}
        </div>
      </PatternStage>

      <DocSection title="흐름">
        <FlowSteps
          steps={[
            {
              title: "빈 상태는 이유와 첫 행동 하나",
              detail:
                "비어 있는 상태만 적지 않고 지금 화면에서 시작할 첫 행동을 버튼 하나로 안내해요.",
            },
            {
              title: "피드백은 머무는 시간에 맞춰 선택",
              detail:
                "계속 남아 있어야 할 조건은 Callout, 잠깐 확인하면 되는 완료 알림은 토스트로 나눠요.",
            },
            {
              title: "폼 오류는 입력칸 바로 아래에 표시",
              detail:
                "라벨·힌트·오류를 칸 가까이에 두고, 하단 버튼 줄은 보조(취소) 왼쪽·주 행동(저장) 오른쪽으로 맞춰요.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="언제 쓰나 · 쓰지 않나">
        <UsageSplit
          whenToUse={[
            "처음 진입한 목록이 비어 있거나 검색 결과가 없을 때 다음 행동을 안내할 때",
            "저장·복사·오류 결과를 사용자가 놓치지 않게 알맞은 위치에 보여 줄 때",
            "필수 입력과 형식 오류를 제출 전에 명확히 복구할 수 있게 할 때",
          ]}
          whenNotToUse={[
            "빈 화면에 설명 문장만 길게 적고 행동 버튼이나 이동 경로를 두지 않을 때",
            "오류 해결이 필요한 경고를 3초 만에 사라지는 토스트로만 띄울 때",
            "폼 하단에 주 행동 버튼을 두 개 이상 진하게 나란히 놓을 때",
          ]}
        />
      </DocSection>

      <DocSection title="쓰는 부품">
        <RelatedDocs
          items={[
            {
              route: "components/feedback",
              title: "Empty & Toast",
              description: t("빈 목록에서 첫 행동을 안내해요."),
            },
            {
              route: "foundations/feedback",
              title: t("피드백 부품 고르기"),
              description: t("결과를 알릴 위치에 맞춰 표시를 골라요."),
            },
            {
              route: "components/input",
              title: "Input & Field",
              description: t(
                "입력칸 가까이에 라벨과 오류 메시지를 표시해요.",
              ),
            },
            {
              route: "foundations/layout",
              title: t("레이아웃·그리드"),
              description: t("폼 하단 버튼 줄에 취소와 저장을 배치해요."),
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── 명령 팔레트 ───────────────────────── */

interface PaletteItem {
  id: string;
  group: "화면 이동" | "최근 기록" | "만들기";
  icon: string;
  label: string;
  meta: string;
  keywords: string[];
  shortcut?: string[];
}

const PALETTE_ITEMS: PaletteItem[] = [
  {
    id: "go-meetings",
    group: "화면 이동",
    icon: "calendar",
    label: "미팅 목록",
    meta: "화면",
    keywords: ["미팅 목록", "미팅", "일정", "회의"],
    shortcut: ["G", "M"],
  },
  {
    id: "go-writing",
    group: "화면 이동",
    icon: "edit",
    label: "글·자료",
    meta: "화면",
    keywords: ["글 자료", "원고", "문서", "PDF"],
    shortcut: ["G", "D"],
  },
  {
    id: "rec-meeting7",
    group: "최근 기록",
    icon: "mic",
    label: "제7차 논문 지도",
    meta: "미팅 · 11월 28일",
    keywords: ["제7차 논문 지도", "미팅", "선행연구 비교 기준"],
  },
  {
    id: "rec-draft2",
    group: "최근 기록",
    icon: "file",
    label: "2장 이론적 배경 (2.3 선행연구 비교 기준)",
    meta: "원고 · v2",
    keywords: ["2장 이론적 배경", "선행연구 비교 기준", "원고"],
  },
  {
    id: "new-review",
    group: "만들기",
    icon: "send",
    label: "검토 요청 만들기",
    meta: "명령",
    keywords: ["검토 요청 만들기", "교수님 보내기", "링크"],
    shortcut: ["N", "R"],
  },
];

export function CommandPalettePage() {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return PALETTE_ITEMS;
    return PALETTE_ITEMS.map((item) => ({
      item,
      score: Math.max(
        koreanScore(item.label, q),
        ...item.keywords.map((kw) => koreanScore(kw, q) * 0.8),
      ),
    }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);
  }, [query]);

  const groups = (["화면 이동", "최근 기록", "만들기"] as const)
    .map((group) => ({
      group,
      items: filtered.filter((item) => item.group === group),
    }))
    .filter((entry) => entry.items.length > 0);

  return (
    <DocPage
      eyebrow={t("공통 패턴")}
      title={t("명령 팔레트")}
      description={t(
        "⌘K 또는 Ctrl+K로 열어요. 화면, 연구 기록, 만들기 명령을 초성 검색까지 포함해 한곳에서 찾아요.",
      )}
    >
      <PatternStage
        controls={
          <TagGroup label="초성 검색 예시 채우기">
            {(["ㅁㅌ", "ㄱㅌ", "비교 기준"] as const).map((sample) => (
              <Chip
                key={sample}
                size="sm"
                selected={query === sample}
                onSelectedChange={() =>
                  setQuery((prev) => (prev === sample ? "" : sample))
                }
              >
                {sample}
              </Chip>
            ))}
          </TagGroup>
        }
        caption="검색칸에 ‘ㅁㅌ’(미팅)이나 ‘ㄱㅌ’(검토)처럼 초성을 입력해 보세요. 실제 앱의 koreanScore 한글 초성 검색 규칙이 그대로 동작해요."
      >
        <GlassSurface
          material="thick"
          radius={20}
          className="wp-palette-surface"
          role="region"
          aria-label="명령 팔레트 예시"
        >
          <div className="wp-palette-search">
            <div className="wp-palette-search-input">
              <SearchField
                aria-label="명령 팔레트 검색"
                placeholder="기록 제목, 메모 본문, 화면을 찾아요"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onReset={() => setQuery("")}
              />
            </div>
            <Kbd>esc</Kbd>
          </div>

          {groups.length === 0 ? (
            <p className="wp-sheet-note">
              ‘{query.trim()}’와 맞는 항목이 없어요.
            </p>
          ) : (
            groups.map(({ group, items }) => (
              <div key={group} className="wp-palette-group">
                <p className="wp-palette-group-title">{group}</p>
                <ul className="ds-list wp-palette-list">
                  {items.map((item) => (
                    <li key={item.id}>
                      <ListRow
                        as="button"
                        lead={<Asset icon={item.icon} shape="square" size="sm" />}
                        title={item.label}
                        meta={item.meta}
                        trail={
                          item.shortcut ? (
                            <span className="wp-people">
                              {item.shortcut.map((k) => (
                                <Kbd key={k}>{k}</Kbd>
                              ))}
                            </span>
                          ) : undefined
                        }
                        onClick={() =>
                          toast.info(`‘${item.label}’ 항목을 열어요.`)
                        }
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}

          <p className="wp-palette-help" aria-hidden="true">
            <span>
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> 이동
            </span>
            <span>
              <Kbd>Enter</Kbd> 열기
            </span>
            <span>초성으로도 찾아요 (ㅁㅌ → 미팅)</span>
          </p>
        </GlassSurface>
      </PatternStage>

      <DocSection title="흐름">
        <FlowSteps
          steps={[
            {
              title: "어느 화면에서나 ⌘K / Ctrl+K로 열기",
              detail:
                "작업 공간 상단 검색 버튼이나 단축키로 두꺼운 유리 대화상자 형태의 명령 팔레트를 열어요.",
            },
            {
              title: "제목·본문 발췌·한글 초성으로 검색",
              detail:
                "화면·기록 이름뿐 아니라 ‘ㅁㅌ’ 같은 초성이나 2글자 이상 본문 발췌로도 바로 좁혀요.",
            },
            {
              title: "키보드로 이동하고 IME 조합 중 오동작 방지",
              detail:
                "방향키로 순환 이동하고 Enter로 실행하되, 한글 조합 중 Enter는 무시해요.",
            },
            {
              title: "이전 화면 복귀 경로 전달",
              detail:
                "팔레트로 기록을 열면 직전 화면 제목을 함께 넘겨 ‘돌아가기’가 끊기지 않게 해요.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="언제 쓰나 · 쓰지 않나">
        <UsageSplit
          whenToUse={[
            "메뉴 깊이를 거치지 않고 다른 화면이나 특정 미팅·원고 기록으로 바로 이동할 때",
            "새 미팅·검토 요청 만들기 같은 빠른 실행 명령을 키보드로 호출할 때",
          ]}
          whenNotToUse={[
            "현재 열려 있는 목록 안의 필터·정렬을 대신할 때(목록 도구 줄의 SearchField·Chip 사용)",
            "복잡한 여러 필드를 입력해야 하는 작성 폼을 팔레트 안에 직접 넣을 때",
          ]}
        />
      </DocSection>

      <DocSection title="쓰는 부품">
        <RelatedDocs
          items={[
            {
              route: "components/dialog",
              title: "Dialog",
              description: "두꺼운 유리 팝업 대화상자 틀",
            },
            {
              route: "components/search-field",
              title: "Search Field",
              description: "검색어 입력과 지우기 버튼",
            },
            {
              route: "patterns/list",
              title: "Section & List row",
              description: "그룹별 결과 행 구성",
            },
            {
              route: "patterns/small",
              title: "Date · Meter · Kbd",
              description: "단축키 표시 Kbd 조각",
            },
          ]}
        />
      </DocSection>

      <DocSection title={t("쓰는 화면")}>
        <UsedInList
          items={[
            {
              where: t("로그인 후 작업 공간 · 통합 찾기"),
              file: "components/CommandPalette.tsx",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Section & List row ───────────────────────── */

export function ListPatternPage() {
  const [done, setDone] = useState([false, false, true]);
  const rows = [
    {
      title: "비교 기준을 세 개로 줄인 이유 한 문장 쓰기",
      meta: "카톡 피드백 · 제6차 미팅",
      due: <Badge tone="cautionary">오늘</Badge>,
    },
    {
      title: "2장 표에 빠진 출처 확인하기",
      meta: "한글 파일 · 표 2-1",
      due: <span>미팅 전</span>,
    },
    {
      title: "참여자 모집 문구 초안 쓰기",
      meta: "제6차 미팅",
      due: <span>11월 24일</span>,
    },
  ];
  return (
    <DocPage
      eyebrow={t("공통 패턴")}
      title="Section & List row"
      description="홈·미팅·고칠 것·자료에서 똑같이 반복되던 ‘제목 + 개수 + 모두 보기’, ‘체크 + 제목 + 출처 + 기한’을 두 부품으로 묶었어요. 카드 안에 카드를 넣지 않고, 줄 사이 선 하나로 나눠요."
    >
      <DocSection title="예">
        <Preview backdrop="canvas" align="start" stack minHeight={300}>
          <div className="wp-sheet">
            <Section
              title="할 일"
              count={done.filter((d) => !d).length}
              action={<TextAction>모두 보기</TextAction>}
            >
              <ul className="ds-list">
                {rows.map((row, i) => (
                  <li key={row.title}>
                    <ListRow
                      lead={
                        <Checkbox
                          checked={done[i]}
                          onCheckedChange={() =>
                            setDone((d) => d.map((x, j) => (j === i ? !x : x)))
                          }
                          aria-label={row.title}
                        />
                      }
                      title={row.title}
                      meta={row.meta}
                      trail={row.due}
                      done={done[i]}
                    />
                  </li>
                ))}
              </ul>
            </Section>
          </div>
        </Preview>
      </DocSection>
      <DocSection title="구성">
        <SpecTable
          head={["칸", "규칙"]}
          rows={[
            ["앞(lead)", "체크박스 또는 20px 아이콘. 색 상자에 넣지 않음"],
            ["제목", "body2 · 500, 한 줄 말줄임"],
            ["설명(meta)", "caption1 · tertiary. 출처 · 미팅 이름"],
            ["뒤(trail)", "판단이 필요한 기한만 배지, 나머지는 글자"],
            ["줄 높이", "최소 56px, 사이에 1px 선"],
          ]}
        />
        <Code>{`
<Section title="할 일" count={3} action={<TextAction>모두 보기</TextAction>}>
  <ul className="ds-list">
    <li><ListRow lead={<Checkbox …/>} title="…" meta="카톡 피드백" trail={<Badge tone="cautionary">오늘</Badge>} /></li>
  </ul>
</Section>`}</Code>
      </DocSection>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={
            <ul className="ds-list dsx-full-w">
              <li>
                <ListRow
                  title="2장 표에 빠진 출처 확인하기"
                  meta="한글 파일"
                  trail="미팅 전"
                />
              </li>
              <li>
                <ListRow
                  title="참여자 모집 문구 초안 쓰기"
                  meta="제6차 미팅"
                  trail="11월 24일"
                />
              </li>
            </ul>
          }
          doText="줄과 선만으로 목록을 만들어요."
          dontContent={
            <div className="dsx-stack-sm">
              {["2장 표에 빠진 출처", "참여자 모집 문구"].map((label) => (
                <div key={label} className="dsx-dont-list-card">
                  <span className="dsx-dont-icon-box">
                    <Icon name="sparkles" size={16} />
                  </span>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          }
          dontText="줄마다 테두리 상자를 두고, 아이콘 상자 색을 제멋대로 칠하지 않아요. 아이콘 틀이 필요하면 회색 Asset 하나로 맞춰요. 화면이 ‘AI가 만든 카드 묶음’처럼 보이는 가장 큰 원인이에요."
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Stepper ───────────────────────── */

export function StepperPatternPage() {
  const [current, setCurrent] = useState(1);
  const labels = ["문헌 검토", "연구 설계", "자료 수집", "분석", "논문 작성"];
  return (
    <DocPage
      eyebrow={t("공통 패턴")}
      title="Stepper"
      description="연구 흐름 5단계와 미팅의 준비→미팅→기록→정리를 같은 모양으로 보여 줘요. 지난 단계는 옅은 파랑, 지금 단계는 진한 파랑과 굵은 글자예요."
    >
      <DocSection title="연구 흐름">
        <Preview backdrop="canvas" stack minHeight={200}>
          <div className="wp-sheet">
            <Stepper
              label="연구 흐름"
              onSelect={(key) => setCurrent(labels.indexOf(key))}
              steps={labels.map((l, i) => ({
                key: l,
                label: l,
                state:
                  i < current
                    ? "done"
                    : i === current
                      ? "current"
                      : "upcoming",
              }))}
            />
          </div>
        </Preview>
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Date · Meter · Kbd · Avatar ───────────────────────── */

export function SmallPatternsPage() {
  return (
    <DocPage
      eyebrow={t("공통 패턴")}
      title="Date, Meter, Kbd, Avatar"
      description="작지만 여러 화면에서 같은 모양이어야 하는 조각이에요."
    >
      <DocSection title="날짜 칸 · 진행 수">
        <Preview backdrop="canvas">
          <DateTile date={new Date(2026, 10, 28)} />
          <Meter value={2} max={3} label="준비" />
          <Meter value={3} max={3} label="준비" />
        </Preview>
      </DocSection>
      <DocSection title="단축키 · 사람">
        <Preview backdrop="canvas">
          <span className="dsx-kbd-sample">
            찾기 <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
          <Avatar me name="김학생" />
          <Avatar name="박교수" size={40} />
        </Preview>
      </DocSection>
    </DocPage>
  );
}
