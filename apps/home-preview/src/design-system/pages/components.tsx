import { useState, type ReactNode } from "react";
import { Checkbox, Switch } from "@montage-ui/core";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CompactCombobox } from "@/components/ui/compact-select";
import { t } from "@/lib/i18n";
import { ActionButton } from "@/components/ui/action-button";
import { SegmentedControl } from "@/components/ui/segmented";
import { Tabs } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { GlassSurface } from "@/components/ui/glass";
import {
  ButtonGroup,
  ButtonGroupItem,
  ButtonGroupSeparator,
} from "@/components/ui/button-group";
import { Accordion } from "@/components/ui/accordion";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input, SearchField } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Hint } from "@/components/ui/hint";
import { Choice } from "@/components/experience";
import { EmptyState, Field, InlineEmpty } from "@/components/common";
import { useConfirm } from "@/components/ConfirmDialog";
import { SlideToConfirm } from "@/components/SlideToConfirm";
import { Icon } from "@/components/icons";
import { Asset, AssetAccCheck, AssetAccDot } from "@/components/ui/asset";
import { ListRow } from "@/components/ui/patterns";
import { Callout } from "@/components/ui/callout";
import { Chip, TagGroup } from "@/components/ui/chip";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { ProgressCircle } from "@/components/ui/progress-circle";
import { NotificationBadge } from "@/components/ui/notification-badge";
import {
  Anatomy,
  BackdropArt,
  Code,
  DocPage,
  DocSection,
  DoDont,
  HierarchyTable,
  NarrowState,
  Preview,
  PropertyBlock,
  RelatedDocs,
  Specimens,
  SpecTable,
  SubHead,
  UsedIn,
} from "../doc";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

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

function PinCol({ pins, inset = false }: { pins: number[]; inset?: boolean }) {
  return (
    <div className={inset ? "dsx-pin-col is-inset" : "dsx-pin-col"} aria-hidden="true">
      {pins.map((n) => (
        <span key={n} className="dsx-pin-col-tag">
          <b>{n}</b>
        </span>
      ))}
    </div>
  );
}

/* ───────────────────────── Button ───────────────────────── */
export function ButtonPage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 행동"
      title="Button"
      description="미팅 시작, 원고 저장, 교수님께 보내기처럼 한 가지 행동을 실행하는 버튼이에요. 본문에는 불투명 Montage 버튼을 쓰고, 그림이나 본문 위에 떠 있는 자리에서만 유리 버튼을 써요."
    >
      <Preview
        scale={1.25}
        minHeight={280}
        code={`<Button variant="outline">미리 보기</Button>
<Button>
  <Icon name="send" />
  교수님께 보내기
</Button>`}
      >
        <div className="dsx-inline-row is-md is-center">
          <Button variant="outline">미리 보기</Button>
          <Button>
            <Icon name="send" />
            교수님께 보내기
          </Button>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="글자 앞뒤에 아이콘을 넣으면 자동으로 leadingContent · trailingContent 슬롯에 맞춰 배치돼요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram">
              <PinRail pins={[1, 2, 3]} />
              <Button size="lg">
                <Icon name="send" />
                교수님께 보내기
                <Icon name="chevron-right" />
              </Button>
              <PinRail pins={[4]} position="bottom" align="center" />
            </div>
          }
          parts={[
            "앞 아이콘(뜻을 도울 때만 선택적으로 넣어요)",
            "라벨(동사나 짧은 명사형으로 행동을 적어요)",
            "뒤 아이콘(다음 단계나 외부 이동 방향을 보일 때 써요)",
            "몸체(variant와 size에 따라 면과 높이가 정해져요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 Button 부품(components/ui/button.tsx)이 제공하는 크기, 변형, 아이콘 레이아웃, 상태, 너비 옵션이에요."
      >
        <PropertyBlock
          title="크기 (size)"
          description="글자 버튼 높이는 28 · 32 · 40 · 48px 네 단계예요. 기본 높이는 40px(default)예요."
          items={[
            { label: "xs", detail: "28px", node: <Button size="xs">추가</Button> },
            { label: "sm", detail: "32px", node: <Button size="sm">추가</Button> },
            { label: "default", detail: "40px", node: <Button>추가</Button> },
            { label: "lg", detail: "48px", node: <Button size="lg">추가</Button> },
          ]}
        />

        <PropertyBlock
          title="레이아웃 (아이콘 · 아이콘 전용)"
          description="앞·뒤 아이콘 조합과 정사각형 아이콘 전용 크기(icon-xs · icon-sm · icon · icon-lg)를 지원해요."
          items={[
            {
              label: "앞 아이콘",
              node: (
                <Button>
                  <Icon name="plus" />
                  미팅 잡기
                </Button>
              ),
            },
            {
              label: "뒤 아이콘",
              node: (
                <Button variant="outline">
                  원고 열기
                  <Icon name="chevron-right" />
                </Button>
              ),
            },
            {
              label: "icon-xs",
              node: (
                <Button variant="outline" size="icon-xs" aria-label="추가">
                  <Icon name="plus" size={14} />
                </Button>
              ),
            },
            {
              label: "icon-sm",
              node: (
                <Button variant="outline" size="icon-sm" aria-label="찾기">
                  <Icon name="search" size={16} />
                </Button>
              ),
            },
            {
              label: "icon",
              node: (
                <Button variant="outline" size="icon" aria-label="링크 복사">
                  <Icon name="link" size={18} />
                </Button>
              ),
            },
            {
              label: "icon-lg",
              node: (
                <Button variant="outline" size="icon-lg" aria-label="설정">
                  <Icon name="settings" size={20} />
                </Button>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="변형 (variant)"
          description="본문에서 쓰는 여섯 가지 불투명 변형이에요. 한 화면에 default(주 행동)는 하나만 둬요."
          code={`<Button>미팅 준비하기</Button>
<Button variant="secondary">기록 열기</Button>
<Button variant="outline">취소</Button>
<Button variant="ghost">모두 보기</Button>
<Button variant="link">원고로 이동</Button>
<Button variant="destructive">연구 삭제</Button>`}
          items={[
            { label: "default", detail: "주 행동", node: <Button>미팅 준비하기</Button> },
            { label: "secondary", detail: "보조 채움", node: <Button variant="secondary">기록 열기</Button> },
            { label: "outline", detail: "보조 테두리", node: <Button variant="outline">취소</Button> },
            { label: "ghost", detail: "글자 보조", node: <Button variant="ghost">모두 보기</Button> },
            { label: "link", detail: "브랜드 링크", node: <Button variant="link">원고로 이동</Button> },
            { label: "destructive", detail: "위험 행동", node: <Button variant="destructive">연구 삭제</Button> },
          ]}
        />

        <PropertyBlock
          title="유리 변형 (glass · glass-primary)"
          description="떠 있는 녹음기나 사진·원고 위에 겹치는 자리에서만 써요. 본문 일반 버튼에는 유리를 쓰지 않아요."
          backdrop="art"
          switchable
          minHeight={240}
          code={`<Button variant="glass">자료 열기</Button>
<Button variant="glass-primary">미팅 시작</Button>
<Button variant="glass" size="icon" aria-label="닫기"><Icon name="close" /></Button>`}
          items={[
            { label: "glass", node: <Button variant="glass">자료 열기</Button> },
            { label: "glass-primary", node: <Button variant="glass-primary">미팅 시작</Button> },
            {
              label: "glass · icon",
              node: (
                <Button variant="glass" size="icon" aria-label="닫기">
                  <Icon name="close" />
                </Button>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="상태 (loading · disabled)"
          description="요청을 기다릴 때는 loading으로 진행 표시를 켜고, 조건이 안 맞을 때는 disabled와 이유 한 줄을 함께 둬요."
          items={[
            { label: "기본", node: <Button>교수님께 보내기</Button> },
            { label: "loading", node: <Button loading>보내는 중</Button> },
            { label: "disabled", node: <Button disabled>교수님께 보내기</Button> },
            { label: "outline · disabled", node: <Button variant="outline" disabled>이전 버전 비교</Button> },
          ]}
        />

        <PropertyBlock
          title="너비 (fullWidth)"
          description="기본은 글자 너비에 맞추고, fullWidth로 부모 너비를 채워요. 'mobile'(768px 미만)과 'desktop'(992px 이상) 반응형 값도 지원해요."
          stack
          minHeight={180}
          items={[
            { label: "기본 (내용 너비)", node: <Button>다음 미팅 잡기</Button> },
            { label: "fullWidth={true}", node: <Button fullWidth>교수님께 검토 요청 보내기</Button> },
          ]}
        />
      </DocSection>

      <NarrowState label={t("지난 미팅에서 정리한 수정 사항을 교수님께 보내기")}>
        <div className="dsx-inline-row">
          <Button className="max-w-full">
            <span className="whitespace-normal">{t("지난 미팅에서 정리한 수정 사항을 교수님께 보내기")}</span>
          </Button>
          <Button variant="outline">{t("취소")}</Button>
        </div>
      </NarrowState>

      <DocSection
        title="가이드라인"
        description="한 화면에서 가장 중요한 행동 하나만 시선을 끌도록 변형과 개수를 나눠 써요."
      >
        <SubHead>강조 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "높음 (주 행동)",
              variant: <code>default</code>,
              count: "화면당 1개",
              usage: "교수님께 보내기, 미팅 시작, 저장처럼 화면의 핵심 완료 행동",
            },
            {
              level: "중간 (보조 행동)",
              variant: (
                <>
                  <code>secondary</code> · <code>outline</code>
                </>
              ),
              count: "구역당 1-2개",
              usage: "취소, 기록 열기, 이전 원고 비교처럼 주 행동을 돕는 선택지",
            },
            {
              level: "낮음 (글자 행동)",
              variant: (
                <>
                  <code>ghost</code> · <code>link</code>
                </>
              ),
              count: "제한 없음",
              usage: "모두 보기, 원고로 이동처럼 시선을 빼앗지 않는 가벼운 이동",
            },
            {
              level: "위험 (파괴 행동)",
              variant: <code>destructive</code>,
              count: "확인창 1개",
              usage: "연구 삭제, 공유 중지처럼 되돌리기 어려운 확정 행동",
            },
            {
              level: "떠 있는 층 전용",
              variant: (
                <>
                  <code>glass</code> · <code>glass-primary</code>
                </>
              ),
              count: "떠 있는 막대 1개",
              usage: "떠 있는 녹음기, 사진·원고 위에 겹치는 도구 막대",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <span className="dsx-inline-row">
              <Button variant="outline">취소</Button>
              <Button>교수님께 보내기</Button>
            </span>
          }
          doText="주 행동 하나만 default로 두고, 취소 같은 보조 행동은 outline으로 낮춰요."
          dontContent={
            <span className="dsx-inline-row">
              <Button>임시 저장</Button>
              <Button>교수님께 보내기</Button>
            </span>
          }
          dontText="진한 파란 버튼을 나란히 두지 않아요. 무엇이 최종 행동인지 흐려져요."
        />
        <DoDont
          doContent={
            <span className="dsx-inline-row">
              <Button size="sm">검토 링크 만들기</Button>
              <Button size="sm" variant="outline">원고 비교</Button>
            </span>
          }
          doText="누르면 일어나는 일을 짧은 동사·명사형으로 적어요."
          dontContent={
            <span className="dsx-inline-row">
              <Button size="sm">확인해요</Button>
              <Button size="sm" variant="outline">여기를 눌러 진행</Button>
            </span>
          }
          dontText="버튼에 해요체 문장이나 모호한 ‘확인’만 쓰지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "기준"]}
          rows={[
            ["아이콘 전용 버튼", "size가 icon*일 때는 반드시 aria-label로 동작 이름을 적어요."],
            ["링크 버튼", "asChild로 라우터 Link를 감싸면 button의 type 속성을 제거하고 링크 역할을 유지해요."],
            ["비활성 이유", "disabled 버튼에는 useDisabledReason과 aria-describedby로 꺼진 이유 한 줄을 연결해요."],
            ["포커스·움직임", "focus-visible 브랜드 테두리를 유지하고, 동작 줄이기 설정에서는 호버·누름 확대를 꺼요."],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            { route: "components/action-button", title: "Action Button", description: "링크 복사·보내기처럼 결과가 버튼 위에 바로 나타나는 실행 버튼" },
            { route: "components/button-group", title: "Button Group", description: "글 선택 막대와 PDF 확대처럼 관련 행동을 하나로 묶는 막대" },
            { route: "components/dialog-footer", title: "Dialog Footer", description: "대화상자 하단의 [취소][주 행동] 버튼 줄 규칙" },
            { route: "foundations/material", title: "유리 재질", description: "유리 버튼을 써도 되는 자리와 불투명 유지 기준" },
          ]}
        />
        <UsedIn
          items={[
            { where: "작업 공간 전체 행동 버튼(85개 파일)", file: "components/ui/button.tsx" },
            { where: "유리 변형: 떠 있는 녹음기, 그림 위 행동", file: 'variant="glass" | "glass-primary"' },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Action Button ───────────────────────── */
export function ActionButtonPage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 행동"
      title="Action Button"
      description="한 번 누르면 결과가 버튼 위에 나타나는 버튼이에요. 화살표 물방울이 본체로 합쳐지며 실행 중을 알리고, 끝나면 체크로 바뀐 뒤 잠시 후 돌아와요. 링크 복사·보내기·AI 정리처럼 결과가 바로 나오는 행동에 써요."
      hero={
        <div className="dsx-inline-row is-lg is-center">
          <ActionButton onAction={() => wait(1400)} pendingLabel="보내는 중" doneLabel="보냈어요" icon="send" size="lg">
            교수님께 보내기
          </ActionButton>
        </div>
      }
    >
      <DocSection title="상태" description="눌러서 확인해 보세요. 실패하면 빨갛게 바뀌고 다시 누를 수 있어요.">
        <Preview>
          <Specimens
            items={[
              { label: "성공", node: <ActionButton onAction={() => wait(1200)} pendingLabel="복사하는 중" doneLabel="복사했어요" icon="link">초대 링크 복사</ActionButton> },
              {
                label: "실패",
                node: (
                  <ActionButton
                    onAction={async () => {
                      await wait(900);
                      throw new Error("x");
                    }}
                    pendingLabel="정리하는 중"
                    errorLabel="다시 시도"
                    icon="sparkles"
                  >
                    AI로 정리하기
                  </ActionButton>
                ),
              },
              { label: "사용 불가", node: <ActionButton onAction={() => {}} disabled>보내기</ActionButton> },
            ]}
          />
        </Preview>
      </DocSection>
      <DocSection title="종류와 크기">
        <Preview>
          <Specimens
            items={[
              { label: "primary · sm", node: <ActionButton size="sm" onAction={() => wait(800)}>저장</ActionButton> },
              { label: "secondary · md", node: <ActionButton variant="secondary" onAction={() => wait(800)}>내보내기</ActionButton> },
              { label: "assistive · lg", node: <ActionButton variant="assistive" size="lg" onAction={() => wait(800)}>다시 정리</ActionButton> },
            ]}
          />
        </Preview>
      </DocSection>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={<ActionButton onAction={() => wait(900)} doneLabel="복사했어요" icon="link">링크 복사</ActionButton>}
          doText="결과가 1-3초 안에 나오는 한 번짜리 행동이에요."
          dontContent={<ActionButton onAction={() => wait(900)}>저장</ActionButton>}
          dontText="폼 제출에는 쓰지 않아요. 오류를 칸마다 알려야 하므로 일반 Button과 칸 오류를 써요."
        />
      </DocSection>
      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            ["실행 중", "aria-busy, 다시 누름 무시"],
            ["결과 알림", "role=status 영역에 ‘보냈어요’·‘다시 시도해 주세요’"],
            ["너비", "네 글자를 겹쳐 두어 상태가 바뀌어도 버튼 폭이 흔들리지 않음"],
          ]}
        />
        <Code>{`
<ActionButton
  onAction={() => sendToProfessor(draft)}
  pendingLabel="보내는 중"
  doneLabel="보냈어요"
  icon="send"
>
  교수님께 보내기
</ActionButton>`}</Code>
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Segmented Control ───────────────────────── */
export function SegmentedPage() {
  const [heroView, setHeroView] = useState("mine");
  const [period, setPeriod] = useState("week");
  const [fillView, setFillView] = useState("left");
  const [layoutMode, setLayoutMode] = useState("list");
  const [disabledSample, setDisabledSample] = useState("week");

  return (
    <DocPage
      eyebrow="컴포넌트 · 고르기"
      title="Segmented Control"
      description="같은 목록이나 화면의 보기 방식을 바꾸는 전환 부품이에요. 고른 칸 뒤로 유리 렌즈가 미끄러져 이동하고, 화면 안 구역을 옮길 때는 Tabs를 써요."
    >
      <Preview
        scale={1.25}
        minHeight={280}
        code={`<SegmentedControl
  label="할 일 보기"
  size="large"
  value={view}
  onValueChange={setView}
  options={[
    { value: "mine", label: "내 할 일", count: 3 },
    { value: "all", label: "모두", count: 12 },
    { value: "done", label: "끝낸 것" },
  ]}
/>`}
      >
        <SegmentedControl
          label="할 일 보기"
          value={heroView}
          onValueChange={setHeroView}
          size="large"
          options={[
            { value: "mine", label: "내 할 일", count: 3 },
            { value: "all", label: "모두", count: 12 },
            { value: "done", label: "끝낸 것" },
          ]}
        />
      </Preview>

      <DocSection
        title="구성"
        description="고른 칸 뒤의 유리 렌즈가 이동 중 살짝 부풀며 맑아지고, 아래 글자가 1.03배로 부드럽게 강조돼요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram">
              <PinRail pins={[1, 2, 3]} align="around" />
              <SegmentedControl
                label="할 일 보기 구성"
                value="mine"
                onValueChange={() => {}}
                options={[
                  { value: "mine", label: "내 할 일", icon: <Icon name="tasks" size={16} />, count: 3 },
                  { value: "all", label: "모두" },
                ]}
              />
              <PinRail pins={[4, 5]} position="bottom" align="around" />
            </div>
          }
          parts={[
            "앞 아이콘(icon — 목록·카드·달력처럼 보기 모양을 보일 때 선택적으로 넣어요)",
            "라벨(label — 짧은 한두 단어)",
            "개수(count — 항목 수를 함께 보여 줄 때만 붙여요)",
            "유리 렌즈(선택 칸 뒤로 미끄러져 옮겨 가는 강조 면)",
            "트랙(전체 선택 묶음을 감싸는 중립 바탕)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 SegmentedControl(components/ui/segmented.tsx)이 지원하는 크기, 너비 채움, 아이콘·개수, 개별 비활성 옵션이에요."
      >
        <PropertyBlock
          title="크기 (size)"
          description="small(32px)은 카드·설정 안, medium(40px, 기본)은 목록 도구 줄, large(48px)는 강조 전환에 써요."
          stack
          minHeight={220}
          items={[
            {
              label: "small · 32px",
              node: (
                <SegmentedControl
                  label="기간 (small)"
                  size="small"
                  value={period}
                  onValueChange={setPeriod}
                  options={[
                    { value: "week", label: "이번 주" },
                    { value: "month", label: "이번 달" },
                    { value: "all", label: "전체" },
                  ]}
                />
              ),
            },
            {
              label: "medium · 40px (기본)",
              node: (
                <SegmentedControl
                  label="기간 (medium)"
                  size="medium"
                  value={period}
                  onValueChange={setPeriod}
                  options={[
                    { value: "week", label: "이번 주" },
                    { value: "month", label: "이번 달" },
                    { value: "all", label: "전체" },
                  ]}
                />
              ),
            },
            {
              label: "large · 48px",
              node: (
                <SegmentedControl
                  label="기간 (large)"
                  size="large"
                  value={period}
                  onValueChange={setPeriod}
                  options={[
                    { value: "week", label: "이번 주" },
                    { value: "month", label: "이번 달" },
                    { value: "all", label: "전체" },
                  ]}
                />
              ),
            },
          ]}
        />

        <PropertyBlock
          title="너비 (fill)"
          description="기본은 내용 길이에 맞춰 줄어들고, fill을 켜면 부모 폭을 채우며 모든 칸이 같은 너비가 돼요."
          stack
          minHeight={200}
          items={[
            {
              label: "기본 (fit-content)",
              node: (
                <SegmentedControl
                  label="비교 기준 (기본)"
                  value={fillView}
                  onValueChange={setFillView}
                  options={[
                    { value: "left", label: "원고 비교" },
                    { value: "right", label: "최종본만" },
                  ]}
                />
              ),
            },
            {
              label: "fill={true} (100% 균등 분할)",
              node: (
                <SegmentedControl
                  label="비교 기준 (채움)"
                  fill
                  value={fillView}
                  onValueChange={setFillView}
                  options={[
                    { value: "left", label: "원고 비교" },
                    { value: "right", label: "최종본만" },
                  ]}
                />
              ),
            },
          ]}
        />

        <PropertyBlock
          title="아이콘 · 개수 · 비활성 항목"
          description="옵션마다 icon, count, disabled를 조합할 수 있어요. disabled 항목은 키보드 이동에서도 자동으로 건너뛰어요."
          items={[
            {
              label: "icon 조합",
              node: (
                <SegmentedControl
                  label="보기 방식"
                  value={layoutMode}
                  onValueChange={setLayoutMode}
                  options={[
                    { value: "list", label: "목록", icon: <Icon name="list" /> },
                    { value: "grid", label: "카드", icon: <Icon name="grid" /> },
                    { value: "calendar", label: "달력", icon: <Icon name="calendar" /> },
                  ]}
                />
              ),
            },
            {
              label: "disabled 옵션 포함",
              node: (
                <SegmentedControl
                  label="기간 선택"
                  value={disabledSample}
                  onValueChange={setDisabledSample}
                  options={[
                    { value: "week", label: "이번 주" },
                    { value: "month", label: "이번 달" },
                    { value: "year", label: "작년", disabled: true },
                  ]}
                />
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="같은 데이터를 다르게 볼 때 2-4개 이내로 쓰고, 화면 구역 이동에는 Tabs를 써요."
      >
        <SubHead>크기 · 배치 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "도구 줄 전환",
              variant: <code>size="medium"</code>,
              count: "목록 위 1개",
              usage: "내 할 일/모두, 목록/달력처럼 같은 화면의 보기 방식을 바꿀 때",
            },
            {
              level: "카드 · 설정 전환",
              variant: <code>size="small"</code>,
              count: "카드·행당 1개",
              usage: "12시간/24시간, 언어, 미리보기 배경처럼 좁은 자리에 넣을 때",
            },
            {
              level: "강조 · 전체 폭",
              variant: (
                <>
                  <code>size="large"</code> + <code>fill</code>
                </>
              ),
              count: "화면·모달당 1개",
              usage: "모바일 상단이나 대화상자 안에서 두세 모드를 크게 고를 때",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <SegmentedControl
              label="할 일 필터"
              value="a"
              onValueChange={() => {}}
              options={[
                { value: "a", label: "남은 것" },
                { value: "b", label: "고친 것" },
              ]}
            />
          }
          doText="두세 개의 짧은 이름으로 같은 자리의 내용만 바꿔요."
          dontContent={
            <SegmentedControl
              label="화면 이동"
              size="small"
              value="a"
              onValueChange={() => {}}
              options={[
                { value: "a", label: "홈" },
                { value: "b", label: "미팅" },
                { value: "c", label: "원고" },
                { value: "d", label: "자료" },
                { value: "e", label: "설정" },
              ]}
            />
          }
          dontText="5개 이상 메뉴나 화면 이동에는 쓰지 않아요. Tabs나 탐색 메뉴를 써요."
        />
        <DoDont
          doContent={
            <SegmentedControl
              label="미팅 보기"
              value="a"
              onValueChange={() => {}}
              options={[
                { value: "a", label: "예정" },
                { value: "b", label: "지난 미팅" },
              ]}
            />
          }
          doText="칸마다 글자 길이를 비슷하게 맞춰 균형 있게 배치해요."
          dontContent={
            <SegmentedControl
              label="불균형 보기"
              size="small"
              value="a"
              onValueChange={() => {}}
              options={[
                { value: "a", label: "오늘" },
                { value: "b", label: "교수님과 논의 예정 항목" },
              ]}
            />
          }
          dontText="한 칸만 문장처럼 길면 같은 너비 규칙 때문에 다른 칸까지 지나치게 넓어져요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            ["역할", "role='radiogroup'과 role='radio'로 구현해 선택 칸 하나에만 Tab 포커스가 닿아요."],
            ["키보드", "← →(↑ ↓), Home, End로 이동하면 포커스와 선택이 함께 바뀌고, disabled 항목은 건너뛰어요."],
            ["아이콘 전용 칸", "글자 없이 아이콘만 넣을 때는 옵션의 aria-label을 반드시 적고, 묶음에는 label을 줘요."],
            ["동작·투명도 줄이기", "prefers-reduced-motion에서는 렌즈 이동·부풂·확대를 끄고, reduced-transparency에서는 불투명 면으로 바꿔요."],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            { route: "components/tabs", title: "Tabs", description: "미팅 준비·기록처럼 한 화면 안의 다른 구역으로 옮기는 탭" },
            { route: "components/chip", title: "Chip", description: "여러 조건을 동시에 켜고 끄는 다중 필터와 키워드" },
            { route: "components/button-group", title: "Button Group", description: "글 선택 막대와 PDF 확대처럼 행동을 묶는 유리 막대" },
            { route: "foundations/material", title: "유리 재질", description: "유리 렌즈 토큰과 움직임 절제 기준" },
          ]}
        />
        <UsedIn
          items={[
            { where: "목록 보기 전환 19개 파일(Segments)", file: "components/experience.tsx → ui/segmented.tsx" },
            { where: "언어 · 시간 형식 · 테마 전환", file: "LanguageSwitch · HourStyleSwitch" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Tabs ───────────────────────── */
export function TabsPage() {
  const [heroTab, setHeroTab] = useState("prep");
  const [underlineTab, setUnderlineTab] = useState("draft");
  const [chipTab, setChipTab] = useState("feedback");
  const [sizeTab, setSizeTab] = useState("prep");
  const [scrollTab, setScrollTab] = useState("m1");
  const [narrowScroll, setNarrowScroll] = useState(false);

  return (
    <DocPage
      eyebrow="컴포넌트 · 이동"
      title="Tabs"
      description="한 화면 안에서 서로 다른 하위 구역을 오가는 탭이에요. 선택 표시가 다음 탭으로 미끄러져 이동하고, 같은 목록의 보기 전환은 Segmented Control을 써요."
    >
      <Preview
        scale={1.2}
        minHeight={280}
        code={`<Tabs
  label="미팅 단계"
  value={tab}
  onChange={setTab}
  size="medium"
  options={[
    { value: "prep", label: "준비" },
    { value: "meet", label: "미팅" },
    { value: "record", label: "기록", count: 2 },
    { value: "wrap", label: "정리" },
  ]}
/>`}
      >
        <div className="dsx-tabs-stage-box">
          <Tabs
            label="미팅 단계"
            value={heroTab}
            onChange={setHeroTab}
            size="medium"
            options={[
              { value: "prep", label: "준비" },
              { value: "meet", label: "미팅" },
              { value: "record", label: "기록", count: 2 },
              { value: "wrap", label: "정리" },
            ]}
          />
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="밑줄 탭은 화면 폭에 맞춰 1px 기준선 위에 놓이고, 넘치면 줄바꿈 대신 가로 스크롤과 끝 흐림 마스크를 보여 줘요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram dsx-tabs-anatomy-box">
              <PinRail pins={[1, 2]} align="around" />
              <Tabs
                label="미팅 단계 구성"
                value="record"
                onChange={() => {}}
                size="medium"
                options={[
                  { value: "prep", label: "준비" },
                  { value: "meet", label: "미팅" },
                  { value: "record", label: "기록", count: 2 },
                  { value: "wrap", label: "정리" },
                ]}
              />
              <PinRail pins={[3, 4]} position="bottom" align="around" />
            </div>
          }
          parts={[
            "탭 항목(label — 짧은 명사형, 줄바꿈 없이 한 줄 유지)",
            "개수 표시(count — 0보다 큰 숫자를 넘길 때만 이름 옆에 붙어요)",
            "탭 목록(TabsList — aria-label로 탭 묶음의 주제를 알려 줘요)",
            "선택 표시(tab-indicator — 밑줄 또는 솔리드 캡슐이 다음 탭으로 미끄러져요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 Tabs(components/ui/tabs.tsx)가 제공하는 변형, 크기, 개수 표시, 가로 넘침 스크롤 동작이에요."
      >
        <PropertyBlock
          title="변형 (variant)"
          description="화면 머리의 큰 구역 전환에는 underline(기본)을, 좁은 패널이나 보조 구역에는 chip을 써요."
          stack
          minHeight={220}
          code={`<Tabs variant="underline" label="검토 구역" value={v} onChange={setV} options={[...]} />
<Tabs variant="chip" label="사이드 패널" value={v} onChange={setV} options={[...]} />`}
          items={[
            {
              label: "underline (기본)",
              node: (
                <Tabs
                  label="검토 구역"
                  variant="underline"
                  size="medium"
                  value={underlineTab}
                  onChange={setUnderlineTab}
                  options={[
                    { value: "draft", label: "원고" },
                    { value: "comments", label: "검토 의견", count: 4 },
                    { value: "versions", label: "버전" },
                  ]}
                />
              ),
            },
            {
              label: "chip",
              node: (
                <Tabs
                  label="사이드 패널 구역"
                  variant="chip"
                  value={chipTab}
                  onChange={setChipTab}
                  options={[
                    { value: "feedback", label: "피드백", count: 3 },
                    { value: "tasks", label: "할 일" },
                    { value: "notes", label: "메모" },
                  ]}
                />
              ),
            },
          ]}
        />

        <PropertyBlock
          title="크기 (size)"
          description="small(기본)은 좁은 패널·보조 구역에, medium·large는 본문 상단 주 탭 높이에 맞춰 써요."
          stack
          minHeight={200}
          items={[
            {
              label: "small (기본)",
              node: (
                <Tabs
                  label="미팅 단계 (small)"
                  size="small"
                  value={sizeTab}
                  onChange={setSizeTab}
                  options={[
                    { value: "prep", label: "준비" },
                    { value: "meet", label: "미팅" },
                    { value: "record", label: "기록", count: 2 },
                  ]}
                />
              ),
            },
            {
              label: "medium / large",
              node: (
                <Tabs
                  label="미팅 단계 (medium)"
                  size="medium"
                  value={sizeTab}
                  onChange={setSizeTab}
                  options={[
                    { value: "prep", label: "준비" },
                    { value: "meet", label: "미팅" },
                    { value: "record", label: "기록", count: 2 },
                  ]}
                />
              ),
            },
          ]}
        />

        <PropertyBlock
          title="개수 표시 (count) · 좁은 폭 가로 스크롤"
          description="0보다 큰 count만 이름 옆에 표시하고, 탭이 컨테이너보다 넓어지면 줄바꿈 대신 가로 스크롤과 24px 끝 흐림 마스크를 보여 줘요."
          stack
          minHeight={200}
        >
          <div className="dsx-stack-md">
            <div className={narrowScroll ? "dsx-box-320" : "dsx-full-w"}>
              <Tabs
                label="연구 단계 목록"
                value={scrollTab}
                onChange={setScrollTab}
                options={
                  narrowScroll
                    ? [
                        { value: "m1", label: "제1차 지도" },
                        { value: "m2", label: "제2차 지도" },
                        { value: "m3", label: "제3차 지도", count: 3 },
                        { value: "m4", label: "제4차 지도" },
                        { value: "m5", label: "제5차 지도" },
                      ]
                    : [
                        { value: "m1", label: "제1차 지도" },
                        { value: "m2", label: "제2차 지도" },
                        { value: "m3", label: "제3차 지도", count: 3 },
                      ]
                }
              />
            </div>
            <div className="dsx-inline-row">
              <Button size="xs" variant="outline" onClick={() => setNarrowScroll((prev) => !prev)}>
                {narrowScroll ? "기본 너비로 돌아가기" : "320px 넘침 상태 보기"}
              </Button>
            </div>
          </div>
        </PropertyBlock>
      </DocSection>

      <DocSection
        title="가이드라인"
        description="화면 안 하위 구역을 나눌 때 쓰고, 같은 목록의 보기 방식 전환이나 다중 필터와 섞지 않아요."
      >
        <SubHead>전환 부품 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "화면 안 주 구역",
              variant: <code>Tabs variant="underline"</code>,
              count: "화면 머리 1줄",
              usage: "미팅의 준비·미팅·기록·정리, 검토의 원고·의견·버전처럼 다른 구역을 오갈 때",
            },
            {
              level: "패널 안 하위 구역",
              variant: <code>Tabs variant="chip"</code>,
              count: "패널당 1줄",
              usage: "사이드 창이나 카드 안에서 두세 보조 구역을 가볍게 나눌 때",
            },
            {
              level: "같은 목록 보기 전환",
              variant: <code>Segmented Control</code>,
              count: "도구 줄 1개",
              usage: "내 할 일/모두, 목록/달력처럼 같은 데이터를 다른 방식으로 볼 때",
            },
            {
              level: "다중 조건 필터",
              variant: <code>Chip</code>,
              count: "목록 위 1줄",
              usage: "미완료만 + 교수 피드백처럼 여러 조건을 함께 켜고 끌 때",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsx-full-w">
              <Tabs
                label="미팅 구역"
                value="meet"
                onChange={() => {}}
                options={[
                  { value: "prep", label: "준비" },
                  { value: "meet", label: "미팅" },
                  { value: "record", label: "기록", count: 2 },
                  { value: "wrap", label: "정리" },
                ]}
              />
            </div>
          }
          doText="2-4개의 짧은 명사로 각 구역의 성격을 분명히 나눠요."
          dontContent={
            <div className="dsx-full-w">
              <Tabs
                label="긴 탭 예시"
                value="a"
                onChange={() => {}}
                options={[
                  { value: "a", label: "미팅 전 준비하기" },
                  { value: "b", label: "받아쓴 글 확인하기" },
                ]}
              />
            </div>
          }
          dontText="문장형·동사형으로 길게 쓰면 탭이 넓어지고 다른 구역과 한눈에 비교하기 어려워요."
        />
        <DoDont
          doContent={
            <SegmentedControl
              label="보기 전환"
              value="list"
              onValueChange={() => {}}
              options={[
                { value: "list", label: "목록" },
                { value: "calendar", label: "달력" },
              ]}
            />
          }
          doText="같은 미팅 목록을 목록·달력으로 바꿔 볼 때는 Segmented Control을 써요."
          dontContent={
            <div className="dsx-full-w">
              <Tabs
                label="잘못된 보기 탭"
                value="list"
                onChange={() => {}}
                options={[
                  { value: "list", label: "목록으로 보기" },
                  { value: "calendar", label: "달력으로 보기" },
                ]}
              />
            </div>
          }
          dontText="같은 데이터의 정렬·보기 방식 전환에 밑줄 Tabs를 쓰지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            ["역할·이름", "Base UI Tabs가 role='tablist'·role='tab'·aria-selected를 제공하고, label이 aria-label로 붙어요."],
            ["키보드 탐색", "← →, Home, End 키로 포커스를 옮기고, 포커스 받은 탭이 가려져 있으면 scrollIntoView로 끌어와요."],
            ["동작 줄이기", "prefers-reduced-motion 설정에서는 선택 밑줄 미끄러짐과 선택 글자 확대(1.03배)를 꺼요."],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            { route: "components/segmented", title: "Segmented Control", description: "같은 목록을 목록·카드·달력으로 전환하는 보기 컨트롤" },
            { route: "components/chip", title: "Chip", description: "여러 조건을 독립적으로 켜고 끄는 필터 칩" },
            { route: "patterns/stepper", title: "Stepper", description: "연구 흐름 5단계처럼 순서가 정해진 단계 표시" },
            { route: "foundations/state", title: "상태", description: "현재 위치와 선택 상태의 색 구분 원칙" },
          ]}
        />
        <UsedIn items={[{ where: "미팅 · 검토 · 할 일 화면 안 구역(7개 파일)", file: "components/ui/tabs.tsx" }]} />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Badge ───────────────────────── */
export function BadgePage() {
  const tones = ["neutral", "active", "positive", "cautionary", "negative"] as const;
  const toneLabels: Record<(typeof tones)[number], { text: string; detail: string }> = {
    neutral: { text: "카톡 피드백", detail: "출처 · 시작 전" },
    active: { text: "진행 중", detail: "지금 · 새 소식" },
    positive: { text: "반영 완료", detail: "완료 · 확정" },
    cautionary: { text: "오늘 마감", detail: "기한 · 보류" },
    negative: { text: "2일 지남", detail: "지남 · 오류" },
  };

  return (
    <DocPage
      eyebrow="컴포넌트 · 표시"
      title="Badge"
      description="기한, 반영 여부, 교수 검토 결과 같은 상태를 짧게 알리는 표시예요. 색은 역할마다 뜻이 정해져 있고, 흐르는 빛(live)은 지금 실행 중인 단 하나에만 써요."
    >
      <Preview
        scale={1.25}
        minHeight={280}
        code={`<Badge tone="negative" live size="md">녹음 중 12:04</Badge>
<Badge tone="cautionary" size="md">오늘 마감</Badge>
<Badge tone="positive" variant="outline" size="md" icon={<Icon name="check" size={14} />}>
  수정 내용 확인
</Badge>`}
      >
        <div className="dsx-inline-row is-md is-center">
          <Badge tone="negative" live size="md">녹음 중 12:04</Badge>
          <Badge tone="cautionary" size="md">오늘 마감</Badge>
          <Badge tone="positive" variant="outline" size="md" icon={<Icon name="check" size={14} />}>
            수정 내용 확인
          </Badge>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="색만으로 뜻을 전달하지 않도록 앞 점이나 아이콘과 짧은 상태 문구를 함께 둬요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram">
              <PinRail pins={[1, 2]} align="around" />
              <Badge tone="positive" variant="outline" size="md" icon={<Icon name="check" size={14} />}>
                수정 내용 확인
              </Badge>
              <PinRail pins={[3]} position="bottom" align="center" />
            </div>
          }
          parts={[
            "앞 표시(dot 또는 icon — 진행 중 점이나 교수 확인 체크처럼 뜻을 보탤 때 넣어요)",
            "상태 이름(children — ‘오늘 마감’, ‘수정 내용 확인’처럼 짧은 상태 문구)",
            "바탕·테두리(variant와 tone에 따라 학생 상태와 교수 결과를 모양으로 구분해요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 Badge(components/ui/badge.tsx)가 제공하는 톤, 변형, 크기, 앞 표시(dot · icon), 실시간(live) 옵션이에요."
      >
        <PropertyBlock
          title="톤 (tone)"
          description="색 이름이 아니라 역할 이름 다섯 가지만 받아요. 같은 톤이 모든 화면에서 같은 뜻을 가져요."
          items={tones.map((tone) => ({
            label: tone,
            detail: toneLabels[tone].detail,
            node: <Badge tone={tone}>{toneLabels[tone].text}</Badge>,
          }))}
        />

        <PropertyBlock
          title="변형 (variant) · 실시간 (live)"
          description="학생 작업 상태는 soft, 교수 결과는 outline + 아이콘, 숫자 강조는 solid, 실시간 진행 하나만 live를 써요."
          code={`<Badge tone="active">진행 중</Badge>
<Badge tone="active" variant="solid">3</Badge>
<Badge tone="positive" variant="outline" icon={<Icon name="check" size={14} />}>수정 내용 확인</Badge>
<Badge tone="active" live>정리하는 중</Badge>`}
          items={[
            { label: "soft (기본)", detail: "학생 상태", node: <Badge tone="active">진행 중</Badge> },
            { label: "solid", detail: "개수 · 강한 강조", node: <Badge tone="active" variant="solid">3</Badge> },
            {
              label: "outline",
              detail: "교수 검토 결과",
              node: (
                <Badge tone="positive" variant="outline" icon={<Icon name="check" size={14} />}>
                  수정 내용 확인
                </Badge>
              ),
            },
            { label: "live", detail: "화면당 1개", node: <Badge tone="active" live>정리하는 중</Badge> },
          ]}
        />

        <PropertyBlock
          title="유리 변형 (variant='glass')"
          description="떠 있는 녹음기나 그림 위에 올라가는 단계 표시처럼 떠 있는 면 위에서만 써요."
          backdrop="art"
          switchable
          minHeight={220}
          items={[
            { label: "glass", node: <Badge variant="glass">2 / 5 단계</Badge> },
            { label: "glass · dot", node: <Badge variant="glass" tone="active" dot>받아쓰기 저장됨</Badge> },
          ]}
        />

        <PropertyBlock
          title="크기 (size) · 앞 표시 (dot · icon)"
          description="목록 행 안은 sm(기본), 제목 옆이나 요약 머리에는 md를 써요. dot과 icon을 함께 넣을 수도 있어요."
          items={[
            { label: "sm (기본)", node: <Badge tone="cautionary" size="sm">오늘</Badge> },
            { label: "md", node: <Badge tone="cautionary" size="md">오늘</Badge> },
            { label: "dot", node: <Badge tone="active" dot>미팅 진행 중</Badge> },
            {
              label: "icon",
              node: (
                <Badge tone="negative" variant="outline" icon={<Icon name="warning" size={14} />}>
                  추가 수정 필요
                </Badge>
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="학생 작업 완료와 교수 검토 결과를 같은 모양으로 합치지 않고, live는 화면에 하나만 둬요."
      >
        <SubHead>강조 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "가장 높음 (실시간)",
              variant: (
                <>
                  <code>live</code> (<code>negative</code> · <code>active</code>)
                </>
              ),
              count: "화면당 1개",
              usage: "녹음 중, 연구 도우미 정리 중처럼 지금 진행 중인 단 하나의 작업",
            },
            {
              level: "높음 (강조 · 개수)",
              variant: <code>variant="solid"</code>,
              count: "구역당 1-2개",
              usage: "읽지 않은 피드백 수처럼 숫자를 또렷하게 띄울 때",
            },
            {
              level: "중간 (교수 결과)",
              variant: (
                <>
                  <code>variant="outline"</code> + <code>icon</code>
                </>
              ),
              count: "항목당 1개",
              usage: "‘수정 내용 확인’·‘추가 수정 필요’처럼 학생 상태와 구분할 때",
            },
            {
              level: "기본 (판단 상태)",
              variant: (
                <>
                  <code>soft</code> (<code>positive</code> · <code>cautionary</code> · <code>negative</code>)
                </>
              ),
              count: "행당 1개",
              usage: "오늘 마감, 2일 지남, 반영 완료처럼 행동 판단이 필요한 상태",
            },
            {
              level: "낮음 (출처 · 분류)",
              variant: (
                <>
                  <code>soft</code> (<code>neutral</code>)
                </>
              ),
              count: "필요할 때만",
              usage: "카톡 피드백, 한글 파일, 시작 전처럼 색 뜻이 없는 구분",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <span className="dsx-inline-row is-tight">
              <Badge>카톡 피드백</Badge>
              <Badge tone="cautionary">오늘 마감</Badge>
            </span>
          }
          doText="출처는 중립(neutral)으로 두고, 판단이 필요한 기한에만 색을 써요."
          dontContent={
            <span className="dsx-inline-row is-tight">
              <Badge tone="active">카톡 피드백</Badge>
              <Badge tone="positive">한글 파일</Badge>
              <Badge tone="cautionary">미팅</Badge>
            </span>
          }
          dontText="출처나 파일 종류마다 색을 나눠 칠하면 상태 색의 뜻이 흐려져요."
        />
        <DoDont
          doContent={
            <span className="dsx-inline-row is-tight">
              <Badge tone="negative" live>녹음 중 12:04</Badge>
              <Badge tone="cautionary">오늘</Badge>
            </span>
          }
          doText="흐르는 빛(live)은 지금 진행 중인 작업 하나에만 남겨요."
          dontContent={
            <span className="dsx-inline-row is-tight">
              <Badge tone="negative" live>오늘</Badge>
              <Badge tone="active" live>진행 중</Badge>
              <Badge tone="active" live>AI</Badge>
            </span>
          }
          dontText="live 배지를 여러 개 동시에 켜면 시선이 분산되고 정적인 상태와 섞여요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            ["읽기 전용", "배지는 누르는 부품이 아니에요. 켜고 끄는 필터는 Chip을, 실행 동작은 Button을 써요."],
            ["색 외 보조 신호", "앞 점은 aria-hidden으로 숨기고, ‘오늘 마감’·‘추가 수정 필요’처럼 글자로 뜻을 함께 적어요."],
            ["숫자·움직임", "tabular-nums로 녹음 시간 폭이 흔들리지 않게 유지하고, 동작 줄이기에서는 live 애니메이션을 멈춰요."],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            { route: "components/notification-badge", title: "Notification Badge", description: "아이콘이나 버튼 모서리에 붙는 새 알림 점과 숫자 배지" },
            { route: "components/chip", title: "Chip", description: "사용자가 눌러서 켜고 끄는 필터와 삭제 가능한 키워드" },
            { route: "components/callout", title: "Callout", description: "본문 안에서 이유와 해결 행동을 함께 알리는 안내 배너" },
            { route: "foundations/color", title: "색", description: "active · positive · cautionary · negative 의미 토큰 규칙" },
          ]}
        />
        <UsedIn items={[{ where: "StatusBadge(16개 파일) 및 상태 표시", file: "components/common.tsx → ui/badge.tsx" }]} />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Slide to Confirm ───────────────────────── */
export function SlidePage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 확인"
      title="Slide to Confirm"
      description="되돌리기 어려운 행동을 손으로 끝까지 밀어야 실행되게 해요. 쉬는 손잡이는 흰 원판, 끄는 동안 맑은 유리 렌즈로 부풀고 뒤로 색이 따라와요."
      hero={
        <div className="dsx-box-360">
          <SlideToConfirm label="밀어서 공유 중지" confirmLabel="공유를 중지하는 중" onConfirm={() => wait(1200)} />
        </div>
      }
    >
      <DocSection title="종류">
        <Preview stack>
          <SlideToConfirm label="밀어서 공유 중지" onConfirm={() => wait(1000)} />
          <SlideToConfirm tone="danger" label="밀어서 연구 완전 삭제" confirmLabel="삭제하는 중" onConfirm={() => wait(1000)} />
          <SlideToConfirm label="사용할 수 없음" disabled onConfirm={() => {}} />
        </Preview>
      </DocSection>
      <DocSection title="키보드">
        <SpecTable
          head={["키", "동작"]}
          rows={[
            ["→ / ←", "10%씩 옮김"],
            ["Enter·Space 길게", "끝까지 미끄러져 실행"],
            ["손을 떼면", "처음으로 돌아감(끝까지 밀어야 실행)"],
          ]}
        />
      </DocSection>
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn
          items={[
            { where: "연구 완전 삭제", file: "components/PermanentResearchDelete.tsx" },
            { where: "검토 공유 중지", file: "pages/reviews/ReviewDetailPage.tsx" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Glass Surface ───────────────────────── */
export function SurfacePage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 표면"
      title="Glass Surface"
      description="떠 있는 면을 만드는 바탕 부품이에요(원본의 GlassCard). 떠 있는 녹음기, 파일 올리기 진행, 둘러보기 안내처럼 본문 위에 잠시 떠 있는 것에만 써요."
      hero={
        <>
          <BackdropArt />
          <GlassSurface material="regular" radius={20} className="dsx-glass-recorder-demo">
            <Badge tone="negative" live>녹음 중</Badge>
            <span className="dsx-recorder-time">12:04</span>
            <span className="dsx-spacer" />
            <Button variant="glass" size="icon-sm" aria-label="일시 정지"><Icon name="pause" /></Button>
            <Button variant="glass-primary" size="sm">끝내기</Button>
          </GlassSurface>
        </>
      }
    >
      <DocSection title="재질" description="얇음·보통·두꺼움. 배경을 바꿔 보세요.">
        <Preview backdrop="art" switchable minHeight={220}>
          {(["thin", "regular", "thick"] as const).map((m) => (
            <GlassSurface key={m} material={m} className="dsx-glass-tier-demo">
              {m}
            </GlassSurface>
          ))}
        </Preview>
      </DocSection>
      <DocSection title="쓰는 곳">
        <UsedIn
          items={[
            { where: "떠 있는 녹음기", file: "components/recording/MiniRecorder.tsx" },
            { where: "파일 올리기 진행", file: "components/materials/UploadQueueTray.tsx" },
            { where: "둘러보기 안내", file: "components/home/HomeTour.tsx" },
          ]}
        />
        <Code>{`<GlassSurface material="regular" radius={20}>…</GlassSurface>`}</Code>
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Button Group ───────────────────────── */
export function ButtonGroupPage() {
  const [mark, setMark] = useState(false);
  return (
    <DocPage
      eyebrow="컴포넌트 · 행동"
      title="Button Group"
      description="관련된 행동 몇 개를 하나의 몸체로 묶어요. 글을 고르면 뜨는 막대, PDF 확대 막대, AI 답변 아래 도구처럼 떠 있는 자리에서는 유리로, 화면에 붙은 자리에서는 옅은 면으로 써요."
      hero={
        <>
          <BackdropArt />
          <ButtonGroup label="고른 글로 할 일">
            <ButtonGroupItem icon={<Icon name="feedback" />}>피드백</ButtonGroupItem>
            <ButtonGroupItem icon={<Icon name="tasks" />}>할 일</ButtonGroupItem>
            <ButtonGroupSeparator />
            <ButtonGroupItem icon={<Icon name="edit" />} shortcut="H" pressed={mark} onClick={() => setMark((m) => !m)}>
              형광펜
            </ButtonGroupItem>
          </ButtonGroup>
        </>
      }
    >
      <DocSection title="종류">
        <Preview backdrop="art" switchable>
          <ButtonGroup label="PDF 보기">
            <ButtonGroupItem icon={<Icon name="minus" />} aria-label="축소" />
            <ButtonGroupItem>100%</ButtonGroupItem>
            <ButtonGroupItem icon={<Icon name="plus" />} aria-label="확대" />
          </ButtonGroup>
          <ButtonGroup label="답변 도구" material="plain">
            <ButtonGroupItem icon={<Icon name="copy" />}>복사</ButtonGroupItem>
            <ButtonGroupItem icon={<Icon name="tasks" />}>할 일로</ButtonGroupItem>
            <ButtonGroupItem icon={<Icon name="refresh" />} aria-label="다시 만들기" />
          </ButtonGroup>
        </Preview>
      </DocSection>
      <DocSection title="키보드">
        <SpecTable head={["키", "동작"]} rows={[["← →", "묶음 안에서 옮김"], ["Home / End", "처음 / 끝"], ["Tab", "묶음 밖으로"]]} />
      </DocSection>
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn
          items={[
            { where: "받아쓴 글·원고 선택 막대", file: "components/recording/SelectionPopover.tsx" },
            { where: "PDF 확대 막대", file: "components/PdfViewer.tsx" },
            { where: "AI 답변 도구", file: "pages/assistant/AnswerActions.tsx" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Accordion ───────────────────────── */
export function AccordionPage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 펼치기"
      title="Accordion"
      description="여러 질문 중 몇 개를 펼쳐 보는 목록이에요. 접힌 항목은 옅은 알약, 펼치면 흰 카드로 떠오르며 + 표시가 − 로 돌아가요."
    >
      <DocSection title="기본">
        <Preview stack minHeight={320}>
          <Accordion
            defaultValue={["a"]}
            items={[
              { value: "a", title: "교수님도 가입해야 하나요?", content: "아니요. 학생이 보낸 링크로 원고와 되짚기를 바로 읽고 답할 수 있어요." },
              { value: "b", title: "녹음 파일은 어디에 저장되나요?", content: "연구별 비공개 저장소에 저장되고, 연구 구성원만 열 수 있어요." },
              { value: "c", title: "AI가 피드백을 대신 쓰나요?", content: "아니요. AI는 받은 말을 나누어 보여 줄 뿐이고, 무엇을 할 일로 남길지는 직접 골라요." },
            ]}
          />
        </Preview>
      </DocSection>
      <DocSection title="Disclosure와 고르기">
        <SpecTable
          head={["부품", "언제"]}
          rows={[
            ["Accordion", "같은 모양의 항목이 여러 개(자주 묻는 질문, 설정 자세히)"],
            ["Disclosure", "한 덩어리를 접고 펴기(보관 폴더, 받아쓴 글 비교)"],
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Dialog ───────────────────────── */
export function DialogPage() {
  const [openSend, setOpenSend] = useState(false);
  const [openLocked, setOpenLocked] = useState(false);
  const [confirmDialog, confirm] = useConfirm();

  return (
    <DocPage
      eyebrow="컴포넌트 · 겹침"
      title="Dialog"
      description="현재 작업을 잠시 멈추고 한 가지 입력이나 확정을 마치는 겹침 창이에요. 넓은 화면은 가운데 팝업(최대 520px), 768px 미만은 아래 시트로 열리며 두꺼운 유리 재질을 써요."
    >
      <Preview
        minHeight={360}
        code={`<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>교수님께 보내기</DialogTitle>
      <DialogDescription>2장 초안과 질문 하나를 검토 요청으로 보내요.</DialogDescription>
    </DialogHeader>
    <DialogBody>
      <Field label="한마디">
        <Textarea rows={3} defaultValue="교수님, 2장 비교 기준을 세 개로 줄였는데 이대로 가도 될까요?" />
      </Field>
    </DialogBody>
    <DialogFooter caption="보낸 설명과 원고 버전이 함께 저장돼요.">
      <Button variant="outline" onClick={() => setOpen(false)}>취소</Button>
      <Button>메일로 보내기</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>`}
      >
        <div className="dsx-dialog-stage-wrap">
          <GlassSurface material="thick" radius={20} className="dsx-dialog-stage-card">
            <div className="dsx-dialog-stage-head">
              <div>
                <h3>교수님께 보내기</h3>
                <p>2장 초안과 질문 하나를 검토 요청으로 보내요.</p>
              </div>
              <Button variant="ghost" size="icon-sm" aria-label="예시 닫기" onClick={() => setOpenSend(true)}>
                <Icon name="close" size={16} />
              </Button>
            </div>
            <Field label="한마디">
              <Textarea
                rows={2}
                defaultValue="교수님, 2장 초안 보내드려요. 비교 기준을 세 개로 줄였는데 이대로 가도 될까요?"
              />
            </Field>
            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setOpenSend(true)}>
                취소
              </Button>
              <Button size="sm" onClick={() => setOpenSend(true)}>
                메일로 보내기
              </Button>
            </DialogFooter>
          </GlassSurface>
          <Button variant="outline" size="sm" onClick={() => setOpenSend(true)}>
            실제 대화상자 열어 보기
          </Button>
        </div>
      </Preview>

      <Dialog open={openSend} onOpenChange={setOpenSend}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>교수님께 보내기</DialogTitle>
            <DialogDescription>2장 초안과 질문 하나를 검토 요청으로 보내요.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Field label="한마디">
              <Textarea
                defaultValue="교수님, 2장 초안 보내드려요. 비교 기준을 세 개로 줄였는데 이대로 가도 될까요?"
                rows={3}
              />
            </Field>
          </DialogBody>
          <DialogFooter caption="보낸 설명과 당시 원고가 그대로 보존돼요.">
            <Button variant="outline" onClick={() => setOpenSend(false)}>취소</Button>
            <ActionButton
              onAction={async () => {
                await wait(1000);
                setTimeout(() => setOpenSend(false), 600);
              }}
              pendingLabel="보내는 중"
              doneLabel="보냈어요"
              icon="send"
            >
              메일로 보내기
            </ActionButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={openLocked} onOpenChange={setOpenLocked}>
        <DialogContent showCloseButton={false} disableEscapeKeyDownClose disableOutsideClickClose>
          <DialogHeader>
            <DialogTitle>원고 버전 저장 중</DialogTitle>
            <DialogDescription>저장이 끝날 때까지 닫기 버튼과 Esc 닫기를 잠시 잠가요.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <p className="dsx-dialog-stage-note">
              <code>showCloseButton=&#123;false&#125;</code>, <code>disableEscapeKeyDownClose</code>,{" "}
              <code>disableOutsideClickClose</code>를 함께 설정한 상태예요.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button onClick={() => setOpenLocked(false)}>예시 닫기</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {confirmDialog}

      <DocSection
        title="구성"
        description="DialogHeader, DialogBody, DialogFooter 세 구역으로 나누고, 본문이 길어지면 DialogBody만 스크롤돼요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-side">
              <GlassSurface material="thick" radius={20} className="dsx-dialog-stage-card">
                <div className="dsx-dialog-stage-head">
                  <div>
                    <h3>새 미팅 잡기</h3>
                    <p>다음 지도 일정과 가져갈 것을 적어요.</p>
                  </div>
                  <Button variant="ghost" size="icon-sm" aria-label="닫기 표시" disabled>
                    <Icon name="close" size={16} />
                  </Button>
                </div>
                <p className="dsx-dialog-stage-note">DialogBody · 입력 묶음 사이 20px, 길면 이 구역만 스크롤</p>
                <DialogFooter caption="연구 구성원에게 바로 보여요.">
                  <Button variant="outline" size="sm">취소</Button>
                  <Button size="sm">미팅 잡기</Button>
                </DialogFooter>
              </GlassSurface>
              <PinCol pins={[1, 2, 3, 4]} />
            </div>
          }
          parts={[
            "머리(DialogHeader — 행동 이름 DialogTitle과 한 줄 DialogDescription, 오른쪽 위 닫기 버튼)",
            "본문(DialogBody — 입력 묶음 사이 20px, 내용이 길면 이 영역만 스크롤돼요)",
            "하단 설명(DialogFooter caption — 저장 위치나 공개 범위처럼 결정 전 알릴 짧은 안내)",
            "버튼 줄(DialogFooter — [취소][주 행동] 순서로 오른쪽 정렬, 600px 이하에서는 가로 균등 배치)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 Dialog(components/ui/dialog.tsx)와 확인 창(ConfirmDialog.tsx)의 변형, 닫기 잠금, 하단 버튼 줄 옵션이에요."
      >
        <PropertyBlock
          title="대화상자 종류 (입력 Dialog · 확인 ConfirmAlert · 위험 ConfirmAlert)"
          description="눌러서 실제 겹침 창과 두꺼운 유리 딤머, 닫은 뒤 포커스 복귀를 확인해 보세요."
          items={[
            {
              label: "입력 Dialog",
              detail: "Dialog + Body + Footer",
              node: (
                <Button size="sm" onClick={() => setOpenSend(true)}>
                  교수님께 보내기 열기
                </Button>
              ),
            },
            {
              label: "확인 ConfirmAlert",
              detail: "useConfirm",
              node: (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const ok = await confirm({
                      title: "검토 링크를 만들까요?",
                      description: "링크를 만든 뒤 메일이나 메신저로 직접 전달해 주세요.",
                      confirmLabel: "링크 만들기",
                    });
                    if (ok) toast.success("검토 링크를 만들었어요");
                  }}
                >
                  확인창 열기
                </Button>
              ),
            },
            {
              label: "위험 ConfirmAlert",
              detail: "destructive={true}",
              node: (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={async () => {
                    const ok = await confirm({
                      title: "미팅 기록을 휴지통으로 옮길까요?",
                      description: "휴지통에서 다시 복원할 수 있어요.",
                      confirmLabel: "휴지통으로 옮기기",
                      destructive: true,
                    });
                    if (ok) toast("휴지통으로 옮겼어요", { action: { label: "되돌리기", onClick: () => {} } });
                  }}
                >
                  위험 확인창 열기
                </Button>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="닫기 잠금 옵션"
          description="저장 중처럼 도중에 닫히면 안 될 때 showCloseButton={false}, disableEscapeKeyDownClose, disableOutsideClickClose를 함께 써요."
          items={[
            {
              label: "저장 중 잠금 예시",
              detail: "닫기 버튼 · Esc · 바깥 클릭 차단",
              node: (
                <Button variant="secondary" size="sm" onClick={() => setOpenLocked(true)}>
                  잠긴 대화상자 보기
                </Button>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="하단 버튼 줄 (DialogFooter)"
          description="Montage ActionArea(compact) 기반이에요. caption을 주면 왼쪽에 짧은 안내가 함께 배치돼요."
          stack
          minHeight={200}
          items={[
            {
              label: "기본 [취소][주 행동]",
              node: (
                <div className="dsx-empty-card">
                  <DialogFooter>
                    <Button variant="outline" size="sm">취소</Button>
                    <Button size="sm">저장</Button>
                  </DialogFooter>
                </div>
              ),
            },
            {
              label: "caption 포함",
              node: (
                <div className="dsx-empty-card">
                  <DialogFooter caption="보낸 설명과 원고 버전이 함께 저장돼요.">
                    <Button variant="outline" size="sm">취소</Button>
                    <Button size="sm">교수님께 보내기</Button>
                  </DialogFooter>
                </div>
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="한 번에 한 가지만 묻고, 제목과 주 행동 버튼에 실행할 일을 구체적으로 적어요."
      >
        <SubHead>겹침 창 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "입력 · 작성 완료",
              variant: <code>Dialog</code>,
              count: "화면당 1개",
              usage: "교수님께 보내기, 새 미팅 잡기처럼 짧은 폼 입력을 마칠 때",
            },
            {
              level: "단순 여부 확인",
              variant: <code>ConfirmAlert</code>,
              count: "화면당 1개",
              usage: "저장하지 않고 닫기, 초대 취소처럼 예·아니오 확인만 필요할 때",
            },
            {
              level: "되돌릴 수 없는 삭제",
              variant: (
                <>
                  <code>Dialog</code> + <code>SlideToConfirm</code>
                </>
              ),
              count: "화면당 1개",
              usage: "연구 완전 삭제, 검토 공유 중지처럼 실수를 막아야 할 때",
            },
            {
              level: "보조 목록 서랍",
              variant: <code>Sheet</code>,
              count: "화면당 1개",
              usage: "알림 목록, 좁은 화면의 연구 메뉴처럼 옆에서 열고 닫을 때",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsx-dialog-sample dsx-full-w">
              <strong>교수님께 보내기</strong>
              <p>2장 초안과 질문 하나를 검토 요청으로 보내요.</p>
              <div className="dsx-dialog-sample-actions">
                <Button variant="outline" size="sm">취소</Button>
                <Button size="sm">보내기</Button>
              </div>
            </div>
          }
          doText="제목과 주 버튼에 구체적인 행동 이름을 써서 무엇을 확정하는지 바로 알게 해요."
          dontContent={
            <div className="dsx-dialog-sample dsx-full-w">
              <strong>안내</strong>
              <p>이 작업을 정말 계속 진행하시겠습니까?</p>
              <div className="dsx-dialog-sample-actions">
                <Button variant="outline" size="sm">아니오</Button>
                <Button size="sm">확인</Button>
              </div>
            </div>
          }
          dontText="모호한 제목(‘안내’)과 ‘확인’ 버튼은 사용자가 내용을 다 읽기 전에 실수로 누르기 쉬워요."
        />
        <DoDont
          doContent={
            <div className="dsx-dialog-sample dsx-full-w">
              <strong>제7차 미팅 수정</strong>
              <p>긴 내용은 DialogBody 안에서 스크롤하고, 버튼 줄은 아래에 고정해요.</p>
              <div className="dsx-dialog-sample-actions">
                <Button variant="outline" size="sm">취소</Button>
                <Button size="sm">저장</Button>
              </div>
            </div>
          }
          doText="한 번에 대화상자 하나만 열고, 보조 선택은 창 안의 인라인 필드로 풀어요."
          dontContent={
            <div className="dsx-dialog-sample dsx-full-w">
              <strong>대화상자 안의 대화상자</strong>
              <p>창 위에서 또 다른 모달을 열면 딤머가 겹치고 닫기 순서가 꼬여요.</p>
              <div className="dsx-dialog-sample-actions">
                <Button variant="outline" size="sm">새 창 또 열기</Button>
              </div>
            </div>
          }
          dontText="대화상자 위에 다른 대화상자를 겹쳐 열지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            ["포커스 가두기와 복귀", "열리면 Montage Modal이 포커스를 가두고, 닫히면 useFocusReturn이 원래 눌렀던 버튼으로 포커스를 돌려줘요."],
            ["제목 · 설명 연결", "DialogTitle(h2)과 DialogDescription(p)이 ModalHeading·ModalSummary로 연결돼 열리자마자 낭독돼요."],
            ["닫기 제어", "기본으로 Esc 키와 바깥 클릭으로 닫히며, 닫기 버튼에는 aria-label='닫기'가 붙어요."],
            ["모바일 전환", "768px 미만에서는 자동으로 아래 시트(variant='bottom')로 전환되고, 600px 이하에서는 버튼 줄이 가로 균등 분할돼요."],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            { route: "components/dialog-footer", title: "Dialog Footer", description: "대화상자 하단의 설명과 [취소][주 행동] 버튼 줄" },
            { route: "components/sheet", title: "Sheet", description: "알림과 좁은 화면의 연구 메뉴를 여는 옆 서랍" },
            { route: "components/slide", title: "Slide to Confirm", description: "연구 완전 삭제와 공유 중지를 위한 밀어서 확인" },
            { route: "components/callout", title: "Callout", description: "흐름을 멈추지 않고 본문 안에서 알려 주는 안내 배너" },
          ]}
        />
        <UsedIn items={[{ where: "검토 요청 작성 · 새 미팅 · 설정 등 29개 파일", file: "components/ui/dialog.tsx" }]} />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Menu ───────────────────────── */
export function MenuPage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 겹침"
      title="Menu"
      description="버튼에서 이어져 열리는 행동 목록이에요. 면은 보통 유리, 항목 높이 40, 위험한 행동은 맨 아래 선 뒤에 둬요."
      hero={
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button variant="outline" size="sm">
              <Icon name="more" /> 더 보기
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>제7차 논문 지도</DropdownMenuLabel>
            <DropdownMenuItem>이름 바꾸기</DropdownMenuItem>
            <DropdownMenuItem>링크 복사</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>휴지통으로 옮기기</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      }
    >
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn items={[{ where: "18개 파일(행 더보기, 계정, 연구 전환)", file: "components/ui/dropdown-menu.tsx" }]} />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Select ───────────────────────── */
export function SelectPage() {
  const [v, setV] = useState("professor");
  const [record, setRecord] = useState("meeting");
  return (
    <DocPage
      eyebrow="컴포넌트 · 입력"
      title="Select"
      description="정해진 값 중 하나를 고르는 상자예요. 폼 안은 48, 목록 위 필터는 40이에요. 목록 면은 메뉴와 같은 유리예요."
      hero={
        <div className="dsx-box-280">
          <Choice label="공개 범위" value={v} onChange={setV} options={[{ value: "me", label: "나만" }, { value: "professor", label: "지도교수와 공유" }, { value: "lab", label: "연구실 전체" }]} />
        </div>
      }
    >
      <NarrowState
        label={t("검토 의견을 남길 때 참고한 미팅 기록 선택")}
        description={t("검색창에 ‘ㅁㅌ’을 입력해 미팅 기록을 찾아보세요.")}
      >
        <CompactCombobox
          fullWidth
          searchable
          label={t("검토 의견을 남길 때 참고한 미팅 기록 선택")}
          value={record}
          onChange={setRecord}
          options={[
            { value: "meeting", label: t("제7차 미팅 기록 · 선행연구 비교 기준과 원고 수정 범위 확인") },
            { value: "feedback", label: t("교수님 서면 피드백 · 수정한 표의 출처 확인") },
          ]}
        />
      </NarrowState>
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn items={[
          { where: "19개 파일", file: "components/experience.tsx Choice" },
          { where: t("항목 상세 · 피드백과 기록 연결"), file: "components/item-detail/ItemDetail.tsx" },
        ]} />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Checkbox & Switch ───────────────────────── */
export function ControlsPage() {
  const [prepChecked, setPrepChecked] = useState(true);
  const [notifyOn, setNotifyOn] = useState(true);
  const [checkState, setCheckState] = useState([true, false]);

  return (
    <DocPage
      eyebrow="컴포넌트 · 입력"
      title="Checkbox & Switch"
      description="체크박스는 할 일 완료나 여러 항목 선택에, 스위치는 누르자마자 반영되는 설정 켜기·끄기에 써요. 둘 다 Montage 원본 부품을 쓰고, 스위치는 손잡이 유리 렌즈, 체크박스는 누를 때만 얇은 덮개 유리가 나타나요."
    >
      <Preview
        scale={1.25}
        minHeight={280}
        code={`<label className="dsx-check-row">
  <Checkbox checked={checked} onCheckedChange={setChecked} />
  <span>선행연구 비교표 준비</span>
</label>

<label className="dsx-switch-row">
  <span>미팅 하루 전 알림</span>
  <Switch checked={on} onCheckedChange={setOn} />
</label>`}
      >
        <div className="dsx-controls-hero">
          <label className="dsx-check-row">
            <Checkbox checked={prepChecked} onCheckedChange={setPrepChecked} />
            <span data-done={prepChecked || undefined}>선행연구 비교표 준비</span>
          </label>
          <label className="dsx-switch-row">
            <span>
              미팅 하루 전 알림
              <span className="dsx-switch-sub">가져갈 것이 남아 있을 때만 보내요</span>
            </span>
            <Switch checked={notifyOn} onCheckedChange={setNotifyOn} />
          </label>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="체크박스는 목록에 여러 개 놓이므로 평소엔 유리 없이 조용히 두고, 스위치는 손잡이 렌즈로 켜짐·꺼짐을 또렷하게 보여 줘요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram">
              <PinRail pins={[1, 2, 3]} align="between" />
              <div className="dsx-controls-pair">
                <label className="dsx-check-row">
                  <Checkbox checked onCheckedChange={() => {}} />
                  <span>인터뷰 질문지</span>
                </label>
                <Switch checked onCheckedChange={() => {}} aria-label="알림 스위치 구성" />
              </div>
            </div>
          }
          parts={[
            "체크 상자(Checkbox — 선택 · 미선택 · 부분 선택 상태를 표시해요)",
            "항목 이름(글자를 눌러도 바뀌도록 label로 연결해요)",
            "스위치 트랙과 손잡이 렌즈(켜짐은 불투명 브랜드 색, 누르면 손잡이가 1.18×1.10 늘어났다가 스프링으로 돌아와요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="Montage Checkbox와 Switch가 실제로 지원하는 크기(small · medium)와 상태(checked · indeterminate · disabled) 옵션이에요."
      >
        <PropertyBlock
          title="Checkbox 크기 (size)"
          description="목록 행 기본은 medium, 좁은 패널이나 표 머리 안에서는 small을 써요."
          items={[
            { label: "small", node: <Checkbox size="small" checked onCheckedChange={() => {}} aria-label="작은 체크박스" /> },
            { label: "medium (기본)", node: <Checkbox size="medium" checked onCheckedChange={() => {}} aria-label="기본 체크박스" /> },
          ]}
        />

        <PropertyBlock
          title="Checkbox 상태 (checked · indeterminate · disabled)"
          description="할 일 완료와 복수 선택 외에, 일부만 선택된 상위 항목은 indeterminate로 표시해요."
          items={[
            { label: "미선택", node: <Checkbox checked={checkState[1]} onCheckedChange={(v) => setCheckState([checkState[0], v])} aria-label="미선택 체크박스" /> },
            { label: "선택됨", node: <Checkbox checked={checkState[0]} onCheckedChange={(v) => setCheckState([v, checkState[1]])} aria-label="선택됨 체크박스" /> },
            { label: "부분 선택 (indeterminate)", node: <Checkbox indeterminate onCheckedChange={() => {}} aria-label="부분 선택 체크박스" /> },
            { label: "disabled · 미선택", node: <Checkbox disabled aria-label="비활성 미선택 체크박스" /> },
            { label: "disabled · 선택됨", node: <Checkbox disabled checked aria-label="비활성 선택됨 체크박스" /> },
          ]}
        />

        <PropertyBlock
          title="Switch 크기 (size) · 상태 (checked · disabled)"
          description="small과 medium 두 크기와 꺼짐 · 켜짐 · 비활성 상태를 지원해요."
          items={[
            { label: "small · 켜짐", node: <Switch size="small" checked onCheckedChange={() => {}} aria-label="작은 스위치" /> },
            { label: "medium · 꺼짐", node: <Switch checked={false} onCheckedChange={() => {}} aria-label="꺼진 스위치" /> },
            { label: "medium · 켜짐", node: <Switch checked onCheckedChange={() => {}} aria-label="켜진 스위치" /> },
            { label: "disabled · 꺼짐", node: <Switch disabled aria-label="비활성 꺼진 스위치" /> },
            { label: "disabled · 켜짐", node: <Switch disabled checked aria-label="비활성 켜진 스위치" /> },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="저장을 눌러 확정하는 선택·할 일 완료는 Checkbox, 누르자마자 적용되는 설정은 Switch로 구분해요."
      >
        <SubHead>선택 기준 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "할 일 · 복수 선택",
              variant: <code>Checkbox medium</code>,
              count: "목록 행마다 1개",
              usage: "할 일 완료 체크, 미팅 가져갈 것 확인, 검토에 첨부할 파일 고르기",
            },
            {
              level: "전체 선택 머리",
              variant: <code>Checkbox indeterminate</code>,
              count: "목록 머리 1개",
              usage: "하위 항목 중 일부만 골랐을 때 부분 선택 상태 표시",
            },
            {
              level: "즉시 반영 설정",
              variant: <code>Switch medium</code>,
              count: "설정 행마다 1개",
              usage: "미팅 하루 전 알림, 녹음 알림 소리처럼 누르자마자 저장되는 설정",
            },
            {
              level: "좁은 자리 옵션",
              variant: (
                <>
                  <code>Checkbox</code> · <code>Switch</code> <code>small</code>
                </>
              ),
              count: "패널당 1-2개",
              usage: "사이드 창이나 좁은 도구 줄 안의 보조 선택 옵션",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsx-stack-sm">
              <label className="dsx-check-row">
                <Checkbox checked onCheckedChange={() => {}} />
                <span>2장 이론적 배경 초안.pdf</span>
              </label>
              <label className="dsx-check-row">
                <Checkbox checked onCheckedChange={() => {}} />
                <span>선행연구 비교표.xlsx</span>
              </label>
            </div>
          }
          doText="검토 요청에 첨부할 여러 파일 고르기나 할 일 체크에는 Checkbox를 써요."
          dontContent={
            <div className="dsx-stack-sm">
              <label className="dsx-switch-row">
                <span>2장 이론적 배경 초안 첨부</span>
                <Switch checked onCheckedChange={() => {}} />
              </label>
              <Button size="sm" variant="outline">선택 저장</Button>
            </div>
          }
          dontText="저장 버튼을 눌러야 확정되는 복수 선택 폼에는 Switch를 쓰지 않아요."
        />
        <DoDont
          doContent={
            <label className="dsx-switch-row">
              <span>미팅 하루 전 알림</span>
              <Switch checked onCheckedChange={() => {}} />
            </label>
          }
          doText="스위치 라벨은 켜졌을 때 동작하는 기능을 긍정형으로 적어요."
          dontContent={
            <label className="dsx-switch-row">
              <span>미팅 알림 받지 않기</span>
              <Switch checked onCheckedChange={() => {}} />
            </label>
          }
          dontText="‘받지 않기’처럼 부정형 라벨에 스위치를 켜면 켜짐·꺼짐 뜻이 헷갈려요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            ["역할 · 상태", "Checkbox는 role='checkbox'와 aria-checked(true · false · mixed), Switch는 role='switch'와 aria-checked를 제공해요."],
            ["라벨 연결", "라벨 글자를 <label>로 감싸거나 aria-label을 붙여 글자 줄 전체에서 쉽게 누를 수 있게 해요."],
            ["키보드", "Tab으로 이동하고 Space 키로 선택·전환해요. disabled 상태는 조작에서 제외돼요."],
            ["동작 · 투명도 줄이기", "prefers-reduced-motion에서는 손잡이 늘어남과 덮개 확대를 끄고, reduced-transparency에서는 손잡이를 불투명 면으로 바꿔요."],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            { route: "components/chip", title: "Chip", description: "목록 위에서 필터 조건을 켜고 끄는 알약형 토글 칩" },
            { route: "components/segmented", title: "Segmented Control", description: "둘 중 하나가 아니라 보기 모드를 고르는 슬라이딩 전환" },
            { route: "components/input", title: "Input & Field", description: "폼 안에서 텍스트 입력과 오류를 묶는 필드" },
            { route: "patterns/list", title: "Section & List row", description: "체크박스를 앞 칸(lead)에 놓는 할 일 목록 줄" },
          ]}
        />
        <UsedIn
          items={[
            { where: "할 일 체크 · 검토 첨부 선택(16개 파일)", file: "@montage-ui/core Checkbox" },
            { where: "설정 알림 · 소리 · 미팅 주기(3개 파일)", file: "@montage-ui/core Switch" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Input ───────────────────────── */
export function InputPage() {
  const [meetingTitle, setMeetingTitle] = useState("제7차 논문 지도");
  const [searchText, setSearchText] = useState("선행연구");

  return (
    <DocPage
      eyebrow="컴포넌트 · 입력"
      title="Input & Field"
      description="한 줄 입력(Input), 여러 줄 입력(Textarea), 검색 입력(SearchField)을 Field로 묶어 라벨·필수·도움말·오류를 일관되게 보여 줘요. 입력 칸에는 유리를 쓰지 않고 불투명하게 둬요."
    >
      <Preview
        scale={1.1}
        stack
        minHeight={280}
        code={`<Field
  label="미팅 이름"
  required
  hint="교수님과 같은 번호로 부르면 찾기 쉬워요."
>
  <Input value={title} onChange={(e) => setTitle(e.target.value)} />
</Field>`}
      >
        <Field label="미팅 이름" required hint="교수님과 같은 번호로 부르면 찾기 쉬워요.">
          <Input
            value={meetingTitle}
            onChange={(e) => setMeetingTitle(e.target.value)}
            placeholder="예: 제7차 논문 지도"
          />
        </Field>
      </Preview>

      <DocSection
        title="구성"
        description="Field가 안쪽 입력에 id, aria-describedby, aria-invalid를 자동으로 연결하고 오류가 있으면 칸 바로 아래에 표시해요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-side">
              <Field
                label="검토 요청 제목"
                required
                error="제목을 한 문장으로 적어 주세요."
                hint="교수님께 보내는 안내 제목으로 함께 들어가요."
              >
                <Input defaultValue="" placeholder="예: 2장 선행연구 초안 검토 요청" />
              </Field>
              <PinCol pins={[1, 2, 3, 4]} />
            </div>
          }
          parts={[
            "라벨과 필수 표시(label · required — 입력할 내용을 위쪽에 짧게 적고 꼭 필요한 칸만 ‘필수’를 붙여요)",
            "입력 칸(Input · Textarea — Montage TextField / TextArea의 불투명 테두리 상자)",
            "오류 메시지(error — 문제가 있으면 빨간 테두리와 함께 role='alert'로 칸 바로 아래에 표시해요)",
            "도움말(hint — 번호 규칙이나 공개 범위처럼 입력 전에 알아야 할 한 줄 안내)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 Input(components/ui/input.tsx), Textarea(textarea.tsx), SearchField, Field(common.tsx)의 크기·종류·상태예요."
      >
        <PropertyBlock
          title="크기 (fieldSize)"
          description="폼 안 기본 입력은 large(48px), 목록 위 도구 줄이나 좁은 필터에서는 medium(40px)을 써요."
          stack
          minHeight={220}
          items={[
            {
              label: "fieldSize='large' · 48px (폼 기본)",
              node: <Input fieldSize="large" defaultValue="제7차 논문 지도" aria-label="폼 기본 크기 입력" />,
            },
            {
              label: "fieldSize='medium' · 40px (도구 줄)",
              node: <Input fieldSize="medium" placeholder="할 일 빠르게 추가" aria-label="도구 줄 크기 입력" />,
            },
          ]}
        />

        <PropertyBlock
          title="입력 종류 (Input · Textarea · SearchField)"
          description="한 줄 제목은 Input, 여러 줄 메모는 Textarea(rows 기본 3), 검색어 입력과 지우기는 SearchField를 써요."
          stack
          minHeight={280}
          code={`<Input placeholder="예: 제7차 논문 지도" />
<Textarea rows={3} placeholder="교수님께 전할 한마디를 적어 주세요." />
<SearchField aria-label="원고 검색" placeholder="원고 · 자료 검색" />`}
          items={[
            {
              label: "Input (한 줄 입력)",
              node: <Input placeholder="예: 2장 선행연구 비교 기준" aria-label="한 줄 입력 예시" />,
            },
            {
              label: "Textarea (여러 줄 · 내용에 따라 높이 확장)",
              node: (
                <Textarea
                  rows={3}
                  defaultValue="교수님, 표 2-1 출처를 보강하고 비교 기준을 세 개로 정리했습니다."
                  aria-label="여러 줄 입력 예시"
                />
              ),
            },
            {
              label: "SearchField (40px · 키보드 검색어 지우기 버튼 포함)",
              node: (
                <SearchField
                  aria-label="원고 검색"
                  placeholder="원고 · 미팅 기록 검색"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                />
              ),
            },
          ]}
        />

        <PropertyBlock
          title="상태 (기본 · 오류 · 읽기 전용 · 비활성)"
          description="Field의 error 또는 입력의 aria-invalid가 참이면 Montage negative 상태로 테두리가 빨갛게 바뀌어요."
          stack
          minHeight={300}
          items={[
            {
              label: "기본 (placeholder)",
              node: (
                <Field label="이번 미팅 주제">
                  <Input placeholder="예: 2장 비교 기준 확정" />
                </Field>
              ),
            },
            {
              label: "오류 (error · aria-invalid)",
              node: (
                <Field label="이번 미팅 주제" error="한 문장으로 적어 주세요.">
                  <Input defaultValue="" placeholder="예: 2장 비교 기준 확정" />
                </Field>
              ),
            },
            {
              label: "읽기 전용 (readOnly)",
              node: (
                <Field label="교수 검토 링크" hint="복사 버튼으로 전달할 수 있어요.">
                  <Input readOnly defaultValue="https://margin-research.pages.dev/r/demo-review" />
                </Field>
              ),
            },
            {
              label: "비활성 (disabled)",
              node: (
                <Field label="연구 시작일">
                  <Input disabled defaultValue="2026-09-01" />
                </Field>
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="라벨은 항상 칸 밖에 두고, 오류 메시지는 토스트가 아니라 해당 입력 칸 바로 아래에 적어요."
      >
        <SubHead>입력 부품 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "폼 한 줄 입력",
              variant: (
                <>
                  <code>Field</code> + <code>Input</code> (<code>large</code>)
                </>
              ),
              count: "항목당 1개",
              usage: "미팅 이름, 검토 요청 제목, 연구 제목처럼 폼에서 입력할 때",
            },
            {
              level: "도구 줄 한 줄 입력",
              variant: (
                <>
                  <code>Input</code> (<code>medium</code>)
                </>
              ),
              count: "도구 줄 1개",
              usage: "목록 상단 빠른 할 일 추가처럼 40px 줄 높이에 맞출 때",
            },
            {
              level: "목록 검색",
              variant: <code>SearchField</code>,
              count: "목록당 1개",
              usage: "글·자료, 미팅 기록처럼 검색어 입력과 지우기가 함께 필요할 때",
            },
            {
              level: "여러 줄 서술",
              variant: (
                <>
                  <code>Field</code> + <code>Textarea</code>
                </>
              ),
              count: "항목당 1개",
              usage: "교수님께 전할 한마디, 미팅 요약 메모처럼 두 줄 이상 쓸 때",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsx-full-w">
              <Field label="미팅 이름" required>
                <Input placeholder="예: 제7차 논문 지도" />
              </Field>
            </div>
          }
          doText="라벨을 칸 위에 고정하고 placeholder에는 입력 예시만 적어요."
          dontContent={
            <div className="dsx-full-w">
              <Input placeholder="미팅 이름(필수) — 예: 제7차 논문 지도" aria-label="미팅 이름" />
            </div>
          }
          dontText="라벨 없이 placeholder로 이름을 대신하면 글자를 치는 순간 무슨 칸인지 사라져요."
        />
        <DoDont
          doContent={
            <div className="dsx-full-w">
              <Field label="보낼 질문" error="교수님께 여쭤볼 질문을 한 줄 이상 적어 주세요.">
                <Input defaultValue="" placeholder="예: 비교 기준을 세 개로 줄여도 될까요?" />
              </Field>
            </div>
          }
          doText="오류는 칸 바로 아래에 원인과 해결 방법을 구체적으로 적어요."
          dontContent={
            <div className="dsx-full-w">
              <Field label="보낼 질문" error="입력 오류">
                <Input defaultValue="" />
              </Field>
            </div>
          }
          dontText="‘입력 오류’처럼 원인 없는 말만 적거나, 오류를 토스트로만 띄우고 지나가지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            ["라벨 자동 연결", "Field가 안쪽 입력에 id와 <label htmlFor>를 자동으로 연결해요."],
            ["오류 낭독", "error나 브라우저 필수 검증 오류가 나면 aria-invalid='true', aria-describedby, role='alert'를 함께 붙여요."],
            ["검색어 지우기", "SearchField의 지우기 버튼은 aria-label='검색어 지우기'와 tabIndex=0으로 키보드 접근을 보장해요."],
            ["IME · 불투명 면", "내부는 네이티브 input/textarea를 유지해 한글 조합(IME)이 끊기지 않고, 유리 대신 불투명 면으로 대비를 지켜요."],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            { route: "components/textarea", title: "Textarea", description: "내용에 맞춰 높이가 늘어나는 여러 줄 입력 칸" },
            { route: "components/search-field", title: "Search Field", description: "검색어 입력과 지우기 버튼을 묶은 40px 검색 칸" },
            { route: "components/select", title: "Select", description: "정해진 목록에서 하나를 고르는 선택 상자" },
            { route: "components/controls", title: "Checkbox & Switch", description: "할 일 체크와 설정 켜기·끄기 입력 부품" },
          ]}
        />
        <UsedIn
          items={[
            { where: "한 줄 · 검색 입력(FormField · SearchField · Input)", file: "components/ui/input.tsx" },
            { where: "라벨 · 필수 · 오류 묶음(Field)", file: "components/common.tsx" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Tooltip ───────────────────────── */
export function TooltipPage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 표시"
      title="Tooltip"
      description="아이콘 버튼의 이름과 단축키를 알려 줘요. 첫 줄은 이름, 둘째 줄은 짧은 요약이에요."
      hero={
        <Hint label="찾기" detail="연구 안의 미팅·원고·자료" shortcut="⌘K">
          <Button variant="outline" size="icon" aria-label="찾기">
            <Icon name="search" />
          </Button>
        </Hint>
      }
    >
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn items={[{ where: "10개 파일(레일 버튼, 도구 막대)", file: "components/ui/hint.tsx" }]} />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Empty & Toast ───────────────────────── */
export function FeedbackPage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 알림"
      title="Empty & Toast"
      description="빈 화면(EmptyState · InlineEmpty)은 지금 비어 있는 이유와 첫 행동 하나를 안내하고, 토스트(toast)는 방금 끝난 동작의 결과와 되돌리기를 짧게 알려 줘요."
    >
      <Preview
        minHeight={300}
        code={`<EmptyState
  icon="calendar"
  title="아직 잡힌 미팅이 없어요"
  description="다음 미팅 날짜를 정하면 가져갈 것과 지난번 말씀을 여기서 모아 드려요."
  action={<Button size="sm">미팅 잡기</Button>}
/>`}
      >
        <EmptyState
          icon="calendar"
          title="아직 잡힌 미팅이 없어요"
          description="다음 미팅 날짜를 정하면 가져갈 것과 지난번 말씀을 여기서 모아 드려요."
          action={<Button size="sm">미팅 잡기</Button>}
        />
      </Preview>

      <DocSection
        title="구성"
        description="EmptyState는 Montage FallbackView 위에 아이콘, 제목, 설명, 선택 요점(points), 첫 행동 버튼을 순서대로 쌓아요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-side">
              <EmptyState
                icon="file"
                title="아직 올린 원고가 없어요"
                description="초안을 올리면 교수님과 문장 단위로 의견을 주고받을 수 있어요."
                points={["버전별로 바뀐 문장을 바로 비교해요", "교수님 피드백을 원고 옆에 붙여 둬요"]}
                action={<Button size="sm">원고 올리기</Button>}
              />
              <PinCol pins={[1, 2, 3, 4, 5]} inset />
            </div>
          }
          parts={[
            "아이콘(icon — 비어 있는 주제를 한눈에 보여 줘요)",
            "제목(title — 지금 비어 있는 상태를 해요체 한 줄로 적어요)",
            "설명(description — 채우면 어떤 도움이 되는지 한 줄로 덧붙여요)",
            "요점(points — 처음 쓰는 화면에서만 두세 개 요점을 선택적으로 넣어요)",
            "첫 행동(action — 이 자리에서 바로 시작할 버튼 하나를 둬요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 EmptyState · InlineEmpty(components/common.tsx)와 토스트(sonner · margin-toast)의 변형과 실행 예시예요."
      >
        <PropertyBlock
          title="빈 화면 종류 (EmptyState · InlineEmpty)"
          description="화면 전체가 비면 EmptyState, 카드·사이드 창·검색 결과처럼 작은 구역이 비면 InlineEmpty를 써요."
          stack
          minHeight={260}
          items={[
            {
              label: "EmptyState (기본 · 아이콘 + 제목 + 설명 + 첫 행동)",
              node: (
                <div className="dsx-empty-card">
                  <EmptyState
                    icon="feedback"
                    title="아직 받은 피드백이 없어요"
                    description="미팅이 끝나면 교수님 말씀을 여기에서 할 일로 정리할 수 있어요."
                    action={<Button size="sm" variant="outline">피드백 직접 적기</Button>}
                  />
                </div>
              ),
            },
            {
              label: "InlineEmpty variant='inline' (목록 · 검색 안 한 줄)",
              node: (
                <div className="dsx-empty-card">
                  <InlineEmpty>조건에 맞는 미팅 기록이 없어요.</InlineEmpty>
                </div>
              ),
            },
            {
              label: "InlineEmpty variant='panel' (사이드 창 · 보조 패널)",
              node: (
                <div className="dsx-empty-card">
                  <InlineEmpty variant="panel">아직 저장한 원고 버전이 없어요. 지금 상태를 첫 버전으로 남겨 보세요.</InlineEmpty>
                </div>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="Toast 종류 (기본 · 되돌리기 · 성공 · 안내 · 주의 · 오류)"
          description="버튼을 눌러 실제 토스트(반전 반투명 면 + 32px 흐림)가 오른쪽 아래에 뜨는 모습을 확인해 보세요. 종류는 배경 대신 아이콘 색으로만 나눠요."
          code={`toast("할 일을 끝냈어요", {
  action: { label: "되돌리기", onClick: undo },
});
toast.success("검토 링크를 복사했어요");
toast.info("원고 2장 새 버전을 남겼어요");`}
          items={[
            {
              label: "기본 + 되돌리기",
              node: (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    toast("할 일을 끝냈어요", {
                      action: { label: "되돌리기", onClick: () => toast("원래 상태로 되돌렸어요") },
                    })
                  }
                >
                  완료 + 되돌리기
                </Button>
              ),
            },
            {
              label: "success",
              node: (
                <Button size="sm" variant="outline" onClick={() => toast.success("검토 링크를 복사했어요")}>
                  성공 토스트
                </Button>
              ),
            },
            {
              label: "info",
              node: (
                <Button size="sm" variant="outline" onClick={() => toast.info("원고 2장 새 버전을 남겼어요")}>
                  안내 토스트
                </Button>
              ),
            },
            {
              label: "warning",
              node: (
                <Button size="sm" variant="outline" onClick={() => toast.warning("저장하지 않은 메모가 있어요")}>
                  주의 토스트
                </Button>
              ),
            },
            {
              label: "error",
              node: (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toast.error("임시 저장에 실패했어요. 잠시 후 다시 시도해 주세요.")}
                >
                  오류 토스트
                </Button>
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="빈 화면에는 다음 행동을, 토스트에는 끝난 일의 과거형 알림과 되돌리기를 둬요."
      >
        <SubHead>알림 · 빈 상태 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "화면 전체 빈 상태",
              variant: <code>EmptyState</code>,
              count: "빈 화면당 1개",
              usage: "미팅·원고·자료 목록이 처음 비어 있을 때 역할과 첫 행동 안내",
            },
            {
              level: "구역 · 검색 빈 상태",
              variant: (
                <>
                  <code>InlineEmpty</code> (<code>inline</code> · <code>panel</code>)
                </>
              ),
              count: "구역당 1개",
              usage: "검색 결과가 없거나 사이드 창 목록이 비었을 때 가볍게 안내",
            },
            {
              level: "완료 · 되돌리기 알림",
              variant: (
                <>
                  <code>toast</code> · <code>toast.success</code>
                </>
              ),
              count: "동시 1개",
              usage: "링크 복사, 저장 완료, 휴지통 이동처럼 방금 끝난 동작 확인",
            },
            {
              level: "해결이 필요한 오류",
              variant: (
                <>
                  <code>Field error</code> · <code>Callout danger</code>
                </>
              ),
              count: "문제 위치에 바로",
              usage: "입력 누락이나 불러오기 실패처럼 사용자가 고쳐야 하는 오류",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <EmptyState
              icon="calendar"
              title="아직 잡힌 미팅이 없어요"
              description="다음 미팅 날짜를 정하면 준비할 것을 모아 드려요."
              action={<Button size="sm">미팅 잡기</Button>}
            />
          }
          doText="왜 비어 있는지와 지금 바로 할 수 있는 행동 하나를 함께 보여 줘요."
          dontContent={<InlineEmpty>데이터가 없습니다.</InlineEmpty>}
          dontText="행동 없이 ‘데이터가 없습니다’만 두면 처음 쓰는 학생이 다음 일을 알기 어려워요."
        />
        <DoDont
          doContent={
            <div className="dsx-toast-sample">
              <span className="dsx-toast-icon" aria-hidden="true">
                <Icon name="check-circle" size={18} />
              </span>
              <span>할 일을 끝냈어요</span>
              <Button size="xs" variant="link">되돌리기</Button>
            </div>
          }
          doText="끝난 일을 과거형으로 알리고, 되돌릴 수 있으면 ‘되돌리기’ 버튼 하나를 붙여요."
          dontContent={
            <div className="dsx-toast-sample">
              <span>미팅 이름 칸이 비어 있어 저장할 수 없습니다. 다시 입력해 주세요.</span>
            </div>
          }
          dontText="입력 칸 오류를 자동으로 사라지는 토스트에만 띄우지 않아요. 해당 칸 아래에 남겨요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            ["빈 화면 아이콘", "EmptyState 아이콘은 aria-hidden='true'로 숨겨 제목과 첫 행동만 깔끔하게 읽혀요."],
            ["포커스 유지", "Toast는 화면 포커스를 빼앗지 않으면서 결과를 알리고, closeButton으로 키보드에서도 닫을 수 있어요."],
            ["반전 대비", "토스트는 반전 면(--semantic-surface-neutral-inverse)과 반전 글자를 짝지어 라이트·다크 대비를 유지해요."],
            ["오류 잔류", "사용자가 수정해야 하는 오류는 시간 제한이 있는 토스트 대신 Field error나 Callout role='alert'에 남겨요."],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            { route: "components/callout", title: "Callout", description: "사라지지 않고 본문 안에 머무는 안내·주의·오류 배너" },
            { route: "components/skeleton", title: "Skeleton", description: "빈 화면이 아니라 아직 데이터를 불러오는 중일 때 쓰는 자리 표시" },
            { route: "components/dialog", title: "Dialog", description: "되돌리기 어려운 동작을 실행하기 전에 먼저 묻는 확인 창" },
            { route: "foundations/writing", title: "글쓰기", description: "빈 화면, 완료 알림, 오류 문구 작성 규칙" },
          ]}
        />
        <UsedIn
          items={[
            { where: "빈 목록 · 첫 화면 안내(EmptyState · InlineEmpty)", file: "components/common.tsx" },
            { where: "전역 토스트(ThemedToaster · margin-toast)", file: "sonner + design/montage.css" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Asset ───────────────────────── */
export function AssetPage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 표시"
      title="Asset"
      description="아이콘·이미지·글자를 같은 크기와 모양의 틀에 담아 보여 줘요. 토스 TDS의 Asset(Frame · Content · Union) 구조를 마진 토큰으로 옮겼어요. 목록 앞 아이콘, 파일·사람 표시처럼 틀이 반복되는 곳에 써요."
      hero={
        <div className="dsx-inline-row is-xl">
          <Asset icon="file" shape="square" size="lg" />
          <Asset icon="calendar" shape="circle" size="lg" tone="brand" />
          <Asset icon="file" shape="square" size="lg" acc={<AssetAccCheck />} />
          <Asset icon="folder" shape="square" size="lg" overlap />
        </div>
      }
    >
      <DocSection title="구성" description="틀(Frame)이 크기·모양·바탕을, 내용(Content)이 아이콘·이미지·글자를, 덧붙임(Union)이 모서리 표시와 겹침을 맡아요.">
        <Anatomy
          figure={<Asset icon="file" shape="square" size="lg" acc={<AssetAccDot tone="brand" />} accPosition="top-right" />}
          parts={["틀(Frame): 모양·크기·바탕", "내용(Content): 아이콘 50% · 글자 · 이미지", "모서리 표시(acc): 새 답장, 확인함"]}
        />
      </DocSection>
      <DocSection title="모양과 크기" description="sm 32 · md 40 · lg 56. 네모는 모서리 30%, 직사각형·카드는 8.">
        <Preview>
          <Specimens
            items={(["square", "circle", "rect", "card"] as const).flatMap((shape) =>
              (["sm", "md", "lg"] as const).map((size) => ({
                label: `${shape} ${size}`,
                node: <Asset icon="file" shape={shape} size={size} />,
              })),
            )}
          />
        </Preview>
      </DocSection>
      <DocSection title="색" description="기본은 회색이에요. 색은 뜻이 있을 때만 써요: 파랑은 지금·다음, 초록은 끝남, 주황은 기한, 빨강은 지남.">
        <Preview>
          <Specimens
            items={(["neutral", "brand", "green", "amber", "red", "violet"] as const).map((tone) => ({
              label: tone,
              node: <Asset icon="calendar" tone={tone} />,
            }))}
          />
        </Preview>
      </DocSection>
      <DocSection title="덧붙임">
        <Preview>
          <Specimens
            items={[
              { label: "확인함", node: <Asset icon="file" shape="square" acc={<AssetAccCheck />} /> },
              { label: "새 소식", node: <Asset icon="message" shape="square" acc={<AssetAccDot />} accPosition="top-right" /> },
              { label: "여러 개", node: <Asset icon="folder" shape="square" overlap /> },
              { label: "글자", node: <Asset shape="circle">김</Asset> },
            ]}
          />
        </Preview>
      </DocSection>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={
            <ul className="ds-list dsx-full-w">
              <li><ListRow lead={<Asset icon="file" shape="square" />} title="2장 이론적 배경 초안" meta="11월 24일 보냄" /></li>
              <li><ListRow lead={<Asset icon="file" shape="square" acc={<AssetAccCheck />} />} title="연구계획서 심사 자료" meta="교수님 확인" /></li>
            </ul>
          }
          doText="같은 목록 안에서는 같은 모양·크기·회색 틀. 상태는 모서리 표시로."
          dontContent={
            <span className="dsx-inline-row is-md">
              <Asset icon="file" tone="violet" shape="square" />
              <Asset icon="chat" tone="amber" shape="circle" size="lg" />
              <Asset icon="sparkles" tone="brand" shape="rect" size="sm" />
            </span>
          }
          dontText="항목마다 다른 색·모양·크기를 섞지 않아요. 화면이 어수선해지고 무엇이 중요한지 흐려져요."
        />
        <Code>{`
<ListRow
  lead={<Asset icon="file" shape="square" acc={<AssetAccCheck />} />}
  title="연구계획서 심사 자료"
  meta="교수님 확인"
/>`}</Code>
      </DocSection>
    </DocPage>
  );
}

export type DocEntry = { route: string; title: string; render: () => ReactNode; isNew?: boolean };

export function CalloutPage() {
  const [anatomyOpen, setAnatomyOpen] = useState(true);
  const [showDeadline, setShowDeadline] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const tones = [
    ["neutral", "neutral · 중립", "이 미팅 메모는 나만 볼 수 있어요."],
    ["info", "info · 정보", "검토 링크를 만들면 교수님께 직접 공유할 수 있어요."],
    ["positive", "positive · 성공", "수정 사항을 원고 2장에 모두 반영했어요."],
    ["warning", "warning · 주의", "교수님 검토 링크가 내일 오후 6시에 만료돼요."],
    ["danger", "danger · 위험", "첨부한 PDF 파일을 열지 못했어요. 파일 형식을 확인해 주세요."],
  ] as const;

  return (
    <DocPage
      eyebrow="컴포넌트 · 안내"
      title="Callout"
      description="지금 읽고 있는 화면과 관련된 조건, 주의, 오류를 본문 안에서 보여 주는 안내 배너예요. Montage SectionMessage 기반이며 톤에 맞춰 아이콘과 옅은 바탕이 자동으로 바뀌어요."
    >
      <Preview
        scale={1.1}
        stack
        minHeight={280}
        code={`<Callout
  tone="info"
  title="검토 범위"
  action={<Button size="xs" variant="link">미리 보기</Button>}
>
  이 링크로는 지금 선택한 2장 초안과 질문 목록만 교수님께 보여요.
</Callout>`}
      >
        <Callout
          tone="info"
          title="검토 범위"
          action={
            <Button size="xs" variant="link" onClick={() => toast.info("교수님 화면 미리 보기를 열어요")}>
              미리 보기
            </Button>
          }
        >
          이 링크로는 지금 선택한 2장 초안과 질문 목록만 교수님께 보여요.
        </Callout>
      </Preview>

      <DocSection
        title="구성"
        description="아이콘과 본문이 기본이고, 필요할 때만 제목(title), 해결 행동(action), 닫기 버튼(onClose)을 더해요."
      >
        <Anatomy
          figure={
            anatomyOpen ? (
              <div className="dsx-anatomy-diagram is-full">
                <PinRail pins={[1, 2, 4]} />
                <Callout
                  tone="warning"
                  title="검토 기한"
                  action={
                    <Button
                      size="xs"
                      variant="link"
                      aria-expanded={showDeadline}
                      onClick={() => setShowDeadline(!showDeadline)}
                    >
                      {showDeadline ? "기한 접기" : "상세 기한 보기"}
                    </Button>
                  }
                  onClose={() => setAnatomyOpen(false)}
                >
                  교수님 검토 링크가 내일 만료돼요.
                  {showDeadline && <p>내일 오후 6시까지 열 수 있고, 만료 뒤에는 새 링크를 만들 수 있어요.</p>}
                </Callout>
                <PinRail pins={[3]} position="bottom" align="center" />
              </div>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => setAnatomyOpen(true)}>
                안내 다시 보기
              </Button>
            )
          }
          parts={[
            "아이콘(icon — tone에 따라 자동 지정되며, null을 넘기면 숨길 수 있어요)",
            "제목과 본문(title · children — 본문 길이에 따라 높이가 자연스럽게 늘어나요)",
            "해결 행동(action — 안내 아래에 바로 이어지는 버튼 하나를 둬요)",
            "닫기 버튼(onClose — 사용자가 치워도 되는 안내에만 오른쪽 위에 표시해요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 Callout(components/ui/callout.tsx)이 제공하는 5가지 톤과 제목·행동·닫기·역할(role) 옵션이에요."
      >
        <PropertyBlock
          title="톤 (tone)"
          description="neutral · info · positive · warning · danger 다섯 가지 톤마다 아이콘과 옅은 바탕색이 짝지어져 있어요."
          stack
          minHeight={320}
          items={tones.map(([tone, label, message]) => ({
            label,
            node: <Callout tone={tone}>{message}</Callout>,
          }))}
        />

        <PropertyBlock
          title="옵션 조합 (한 줄 · 제목+행동 · 닫기 가능)"
          description="짧은 사실은 본문만, 해결이 필요한 오류는 title + action + role='alert', 참고 안내는 onClose를 붙여요."
          stack
          minHeight={280}
          code={`<Callout tone="danger" role="alert" title="파일 올리기 실패" action={<Button size="xs" variant="link">다시 시도</Button>}>
  네트워크가 끊겨 2장 초안을 올리지 못했어요.
</Callout>`}
          items={[
            {
              label: "본문만",
              node: <Callout tone="info">받아쓴 글은 녹음이 끝나면 자동으로 정리돼요.</Callout>,
            },
            {
              label: "제목 + 행동 + role='alert' (동적 오류)",
              node: (
                <Callout
                  tone="danger"
                  role="alert"
                  title="파일 올리기 실패"
                  action={
                    <Button size="xs" variant="link" onClick={() => toast.info("다시 올리기를 시작했어요")}>
                      다시 시도
                    </Button>
                  }
                >
                  네트워크가 끊겨 2장 초안을 올리지 못했어요.
                </Callout>
              ),
            },
            {
              label: "닫기 가능 (onClose)",
              node: dismissed ? (
                <Button size="xs" variant="secondary" onClick={() => setDismissed(false)}>
                  닫은 안내 다시 보기
                </Button>
              ) : (
                <Callout tone="neutral" title="연구 도우미 읽기 범위" onClose={() => setDismissed(true)}>
                  연구 도우미는 이 연구에서 볼 수 있는 기록을 모두 읽고 답해요.
                </Callout>
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="본문을 읽는 동안 계속 참고할 조건·주의·오류에만 쓰고, 방금 끝난 동작 확인은 Toast로 보내요."
      >
        <SubHead>톤 · 알림 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "위험 · 오류",
              variant: (
                <>
                  <code>tone="danger"</code> (+ 동적 오류 <code>role="alert"</code>)
                </>
              ),
              count: "문제 구역당 1개",
              usage: "파일 열기 실패, 불러오기 오류처럼 해결이 필요한 실패 안내",
            },
            {
              level: "주의 · 기한",
              variant: <code>tone="warning"</code>,
              count: "구역당 1개",
              usage: "검토 링크 만료 예정, 저장되지 않은 변경처럼 놓치면 곤란한 주의",
            },
            {
              level: "정보 · 범위",
              variant: <code>tone="info"</code>,
              count: "구역당 1개",
              usage: "검토 링크 공개 범위, 교수 화면 안내처럼 작업 전 알아야 할 조건",
            },
            {
              level: "성공 확인",
              variant: <code>tone="positive"</code>,
              count: "필요할 때만",
              usage: "원고 버전 복원 완료처럼 본문 안에서 유지해야 하는 확인",
            },
            {
              level: "중립 참고",
              variant: <code>tone="neutral"</code>,
              count: "필요할 때만",
              usage: "비공개 기록 안내처럼 색 강조 없이 차분히 알릴 참고",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={<Callout tone="warning">교수님 검토 링크가 내일 만료돼요.</Callout>}
          doText="만료 기한이나 오류처럼 판단에 필요한 사실에 맞는 톤을 골라 적어요."
          dontContent={<Callout tone="danger">원고가 한 편 있어요.</Callout>}
          dontText="평범한 정보에 danger를 쓰면 실제 오류와 구분하기 어려워요."
        />
        <DoDont
          doContent={
            <Callout tone="info" title="공개 범위">
              선택한 2장 초안만 교수님께 공유돼요.
            </Callout>
          }
          doText="화면을 보는 동안 계속 알아야 할 조건을 본문 Callout으로 둬요."
          dontContent={<Callout tone="positive">링크를 클립보드에 복사했어요.</Callout>}
          dontText="복사 완료처럼 잠깐 알리고 사라질 결과는 본문 Callout 대신 Toast를 써요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            ["정적 안내 역할", "기본 role='group'을 써서 화면에 놓인 주의·위험 안내가 스크린리더 낭독을 불필요하게 끊지 않아요."],
            ["동적 오류 알림", "불러오기·저장 실패처럼 방금 생긴 오류에만 role='alert'를 지정해요(ErrorNotice 패턴)."],
            ["아이콘 · 닫기 이름", "아이콘은 aria-hidden='true'로 숨기고, onClose 버튼에는 aria-label='안내 닫기'가 자동으로 붙어요."],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            { route: "components/feedback", title: "Empty & Toast", description: "빈 화면 안내와 방금 끝난 동작의 짧은 토스트 알림" },
            { route: "components/dialog", title: "Dialog", description: "계속 진행하기 전에 사용자의 응답이나 확정을 받아야 할 때" },
            { route: "components/badge", title: "Badge", description: "행이나 제목 옆에 짧게 붙이는 상태 표시" },
            { route: "foundations/feedback", title: "피드백", description: "상황별 알림 부품 선택 기준" },
          ]}
        />
        <UsedIn
          items={[
            { where: "오류 알림(ErrorNotice) 및 검토 링크 범위·만료 안내", file: "components/ui/callout.tsx" },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

export function ChipPage() {
  const [heroFilters, setHeroFilters] = useState({ todo: true, prof: false, week: false });
  const [anatomyTag, setAnatomyTag] = useState(true);
  const [toggleState, setToggleState] = useState(true);
  const [tags, setTags] = useState(["선행연구 비교", "인터뷰 질문지", "2장 이론적 배경"]);
  const [doFilter, setDoFilter] = useState(true);

  return (
    <DocPage
      eyebrow="컴포넌트 · 선택"
      title="Chip"
      description="목록 조건을 여러 개 켜고 끄거나, 연구 키워드를 개별 항목으로 보여 주고 지우는 부품이에요. TagGroup으로 묶으면 좁은 폭에서도 자연스럽게 다음 줄로 이어져요."
    >
      <Preview
        scale={1.25}
        minHeight={280}
        code={`<TagGroup label="할 일 필터">
  <Chip icon={<Icon name="filter" size={16} />} selected={todo} onSelectedChange={setTodo}>
    미완료만
  </Chip>
  <Chip selected={prof} onSelectedChange={setProf}>교수 피드백</Chip>
  <Chip selected={week} onSelectedChange={setWeek}>이번 주 미팅</Chip>
</TagGroup>`}
      >
        <TagGroup label="할 일 필터">
          <Chip
            icon={<Icon name="filter" size={16} />}
            selected={heroFilters.todo}
            onSelectedChange={(v) => setHeroFilters((prev) => ({ ...prev, todo: v }))}
          >
            미완료만
          </Chip>
          <Chip
            selected={heroFilters.prof}
            onSelectedChange={(v) => setHeroFilters((prev) => ({ ...prev, prof: v }))}
          >
            교수 피드백
          </Chip>
          <Chip
            selected={heroFilters.week}
            onSelectedChange={(v) => setHeroFilters((prev) => ({ ...prev, week: v }))}
          >
            이번 주 미팅
          </Chip>
        </TagGroup>
      </Preview>

      <DocSection
        title="구성"
        description="선택 버튼과 삭제 버튼은 중첩하지 않고 형제 요소로 분리해 키보드와 스크린리더에서 따로 조작할 수 있어요."
      >
        <Anatomy
          figure={
            anatomyTag ? (
              <div className="dsx-anatomy-diagram">
                <PinRail pins={[1, 2, 3]} />
                <Chip icon={<Icon name="book" size={16} />} selected onRemove={() => setAnatomyTag(false)}>
                  선행연구 비교
                </Chip>
                <PinRail pins={[4]} position="bottom" align="center" />
              </div>
            ) : (
              <Button size="xs" variant="secondary" onClick={() => setAnatomyTag(true)}>
                키워드 다시 추가하기
              </Button>
            )
          }
          parts={[
            "앞 아이콘(icon — 필터나 자료 출처를 도울 때 선택적으로 넣어요)",
            "라벨(children — 짧은 조건이나 연구 키워드 이름)",
            "삭제 버튼(onRemove — 선택 버튼과 분리된 별도 X 버튼이에요)",
            "몸체(알약 형태 — 솔리드 기본이며 selected일 때 브랜드 옅은 채움과 테두리로 바뀌어요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 Chip과 TagGroup(components/ui/chip.tsx)이 제공하는 크기, 상태, 상호작용 형태, 묶음 배치예요."
      >
        <PropertyBlock
          title="크기 (size)"
          description="sm은 최소 높이 24px(조밀한 키워드), md는 32px(기본 · 필터 줄)이에요."
          items={[
            { label: "sm · 24px", node: <Chip size="sm">질적 연구</Chip> },
            { label: "md · 32px (기본)", node: <Chip size="md">질적 연구</Chip> },
            { label: "sm · selected", node: <Chip size="sm" selected>미완료만</Chip> },
            { label: "md · selected", node: <Chip size="md" selected>미완료만</Chip> },
          ]}
        />

        <PropertyBlock
          title="형태와 상태 (selected · icon · onRemove)"
          description="onSelectedChange를 주면 누르는 필터 버튼이 되고, onRemove를 주면 삭제 버튼이 붙어요. 핸들러가 없으면 읽기 전용 키워드가 돼요."
          items={[
            {
              label: "선택 토글 (클릭해 보세요)",
              node: (
                <Chip selected={toggleState} onSelectedChange={setToggleState}>
                  미완료만
                </Chip>
              ),
            },
            {
              label: "아이콘 포함",
              node: (
                <Chip icon={<Icon name="file" size={16} />} selected>
                  PDF 자료
                </Chip>
              ),
            },
            {
              label: "삭제 가능 (onRemove)",
              node: tags.length > 0 ? (
                <TagGroup label="삭제 가능한 키워드">
                  {tags.map((tag) => (
                    <Chip key={tag} onRemove={() => setTags((prev) => prev.filter((item) => item !== tag))}>
                      {tag}
                    </Chip>
                  ))}
                </TagGroup>
              ) : (
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => setTags(["선행연구 비교", "인터뷰 질문지", "2장 이론적 배경"])}
                >
                  키워드 초기화
                </Button>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="묶음 줄바꿈 (TagGroup)"
          description="TagGroup은 role='group'으로 묶고 flex-wrap과 8px 간격으로 좁은 폭에서도 다음 줄로 이어져요."
          minHeight={180}
          code={`<TagGroup label="연구 키워드">
  <Chip>질적 연구</Chip>
  <Chip>선행연구 비교</Chip>
  <Chip>인터뷰 질문지</Chip>
</TagGroup>`}
          items={[
            {
              label: "최대 320px 안에서 자동 줄바꿈",
              node: (
                <div className="dsx-box-320">
                  <TagGroup label="연구 키워드 묶음">
                    <Chip>질적 연구</Chip>
                    <Chip>선행연구 비교</Chip>
                    <Chip>인터뷰 질문지</Chip>
                    <Chip>2장 이론적 배경</Chip>
                    <Chip>교수 검토</Chip>
                  </TagGroup>
                </div>
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="독립적인 다중 필터나 개별 키워드에 쓰고, 배타적 보기 전환(Segmented Control)이나 읽기 전용 상태(Badge)와 나눠 써요."
      >
        <SubHead>선택 · 표시 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "활성 필터 조건",
              variant: (
                <>
                  <code>Chip</code> <code>selected</code>
                </>
              ),
              count: "필터 줄 1-3개",
              usage: "미완료만, PDF 자료처럼 지금 목록에 걸려 있는 조건",
            },
            {
              level: "미선택 필터 조건",
              variant: (
                <>
                  <code>Chip</code> + <code>onSelectedChange</code>
                </>
              ),
              count: "필터 줄 2-6개",
              usage: "추가로 켜거나 끌 수 있는 독립 필터 조건",
            },
            {
              level: "삭제형 키워드",
              variant: (
                <>
                  <code>Chip</code> + <code>onRemove</code>
                </>
              ),
              count: "입력 아래 1-8개",
              usage: "연구 주제 태그, 선택한 참고문헌 키워드 관리",
            },
            {
              level: "읽기 전용 상태",
              variant: <code>Badge</code>,
              count: "행당 1개",
              usage: "오늘 마감, 수정 내용 확인처럼 사용자가 누르지 않는 상태 표시",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <Chip selected={doFilter} onSelectedChange={setDoFilter}>
              미완료만
            </Chip>
          }
          doText="필터를 켜거나 꺼도 칩 이름은 그대로 두고 선택 스타일로만 상태를 보여 줘요."
          dontContent={
            <Chip selected={doFilter} onSelectedChange={setDoFilter}>
              {doFilter ? "필터 해제" : "필터 적용"}
            </Chip>
          }
          dontText="선택할 때 이름까지 바뀌면 지금 어떤 조건이 켜져 있는지 알기 어려워요."
        />
        <DoDont
          doContent={
            <TagGroup label="다중 조건">
              <Chip selected onSelectedChange={() => {}}>미완료만</Chip>
              <Chip selected onSelectedChange={() => {}}>교수 피드백</Chip>
              <Chip onSelectedChange={() => {}}>이번 주</Chip>
            </TagGroup>
          }
          doText="여러 조건을 동시에 켜고 끄는 필터 줄에 Chip을 써요."
          dontContent={
            <TagGroup label="잘못된 보기 전환">
              <Chip selected onSelectedChange={() => {}}>목록 보기</Chip>
              <Chip onSelectedChange={() => {}}>달력 보기</Chip>
            </TagGroup>
          }
          dontText="한 번에 하나만 고르는 보기 방식 전환에는 Chip 대신 Segmented Control을 써요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            ["그룹 이름", "TagGroup이 role='group'과 aria-label로 칩 묶음의 역할을 스크린리더에 전달해요."],
            ["선택 상태", "onSelectedChange가 있으면 <button aria-pressed={selected}>로 그려 켜짐·꺼짐을 낭독해요."],
            ["삭제 버튼 분리", "onRemove 버튼은 선택 버튼 밖에 두고, aria-label='태그 삭제'와 aria-describedby로 어떤 항목인지 함께 읽어요."],
            ["포커스 · 움직임", "focus-visible 브랜드 테두리를 표시하고, 동작 줄이기 설정에서는 누름 축소 전환을 꺼요."],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            { route: "components/badge", title: "Badge", description: "사용자가 누르지 않고 상태만 읽는 의미 배지" },
            { route: "components/segmented", title: "Segmented Control", description: "같은 목록에서 한 번에 한 보기 모드만 고르는 전환" },
            { route: "components/tabs", title: "Tabs", description: "한 화면 안의 서로 다른 하위 구역을 오가는 탭" },
            { route: "components/button", title: "Button", description: "필터가 아니라 완료 행동을 실행하는 버튼" },
          ]}
        />
        <UsedIn items={[{ where: "할 일 필터 · 연구 키워드 입력(Chip · TagGroup)", file: "components/ui/chip.tsx" }]} />
      </DocSection>
    </DocPage>
  );
}

export function SkeletonPage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 불러오기"
      title="Skeleton"
      description="내용을 기다리는 동안 제목과 본문이 들어갈 자리를 보여 줘요."
      hero={<div aria-busy="true" className="dsx-box-320"><SkeletonText /></div>}
    >
      <DocSection title="구성">
        <Anatomy
          figure={<Skeleton width="var(--spacing-48)" circle />}
          parts={["실제 내용이 들어갈 자리를 표시하는 틀", "동작 줄이기 설정에서 멈추는 흐르는 빛"]}
        />
      </DocSection>
      <DocSection title="모양·크기·상태">
        <Preview>
          <Specimens items={[
            { label: "텍스트 한 줄", node: <Skeleton width="var(--spacing-80)" /> },
            { label: "원형", node: <Skeleton width="var(--spacing-40)" circle /> },
            { label: "이미지 자리", node: <Skeleton width="var(--spacing-80)" height="var(--spacing-56)" radius="var(--radius-12)" /> },
          ]} />
        </Preview>
        <SpecTable head={["옵션", "동작"]} rows={[
          ["width / height / radius", "실제 콘텐츠의 너비·높이·모서리를 따라요."],
          ["circle", "너비나 높이 중 하나를 지름으로 써서 원을 그려요."],
          ["SkeletonText lines", "기본 3줄이에요. 여러 줄일 때 마지막 줄은 짧게 표시해요."],
          ["aria-busy", "불러오는 구역의 부모에 true를 설정하고 콘텐츠가 준비되면 false로 바꿔요. 자리 표시 자체는 낭독에서 숨겨요."],
        ]} />
      </DocSection>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={<div className="dsx-full-w"><SkeletonText lines={2} /></div>}
          doText="기록 요약 두 줄을 불러오는 자리에는 두 줄을 둬요."
          dontContent={<Skeleton width="var(--spacing-56)" circle />}
          dontText="기록 요약 자리에 원을 그리면 내용이 도착한 뒤 배치가 크게 바뀌어요."
        />
      </DocSection>
      <DocSection title="비교">
        <SpecTable head={["부품", "쓰는 때"]} rows={[
          ["Skeleton", "아직 내용은 없지만 배치를 알고 있는 목록이나 본문."],
          ["Progress Circle", "업로드처럼 실행 중인 작업의 진행 상황을 표시할 때."],
          ["Empty State", "불러오기가 끝났고 실제로 표시할 내용이 없을 때."],
        ]} />
      </DocSection>
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn items={[{ where: "적용 후보 · 홈의 미팅 요약이나 자료 목록을 불러오는 동안", file: "components/ui/skeleton.tsx" }]} />
      </DocSection>
      <DocSection title="코드">
        <Code>{`
<section aria-busy={loading} aria-label="미팅 요약">
  {loading ? <SkeletonText lines={2} /> : <p>{summary}</p>}
</section>`}</Code>
      </DocSection>
    </DocPage>
  );
}

export function ProgressCirclePage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 진행"
      title="Progress Circle"
      description="작은 자리에서 작업의 실행 여부나 진행률을 원으로 보여 줘요."
      hero={<ProgressCircle value={65} size={32} label="자료 올리기" />}
    >
      <DocSection title="구성">
        <Anatomy
          figure={<ProgressCircle value={65} size={32} label="자료 올리기" />}
          parts={["전체 범위를 표시하는 원", "진행한 만큼 원을 채우는 호", "스크린리더에서 읽을 작업 이름"]}
        />
      </DocSection>
      <DocSection title="크기와 상태">
        <Preview>
          <Specimens items={([16, 20, 24, 32] as const).map((size) => ({
            label: `${size}px`, node: <ProgressCircle value={65} size={size} label="자료 올리기" />,
          }))} />
        </Preview>
        <Preview>
          <Specimens items={[
            { label: "진행률을 모름", node: <ProgressCircle label="자료 불러오기" /> },
            { label: "0%", node: <ProgressCircle label="자료 올리기" value={0} /> },
            { label: "65%", node: <ProgressCircle label="자료 올리기" value={65} /> },
            { label: "100%", node: <ProgressCircle label="자료 올리기" value={100} /> },
          ]} />
        </Preview>
        <SpecTable head={["상태", "표시"]} rows={[
          ["value 있음", "0-100 범위에서 호를 채우고 진행률을 전달해요."],
          ["value 생략", "진행 중임을 표시해요. 동작 줄이기 설정에서는 호가 멈춰요."],
          ["label", "‘자료 올리기’처럼 어떤 작업인지 이름을 붙여요."],
        ]} />
      </DocSection>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={<TagGroup label="작업"><ProgressCircle label="음성 받아쓰기" /> 음성을 받아쓰고 있어요.</TagGroup>}
          doText="완료까지 얼마나 남았는지 알 수 없으면 실행 중임을 표시해요."
          dontContent={<TagGroup label="작업"><ProgressCircle label="음성 받아쓰기" value={65} /> 받아쓰기 65%</TagGroup>}
          dontText="받아쓰기 진행률을 서버에서 받지 못했다면 임의의 수치를 보여 주지 않아요."
        />
      </DocSection>
      <DocSection title="비교">
        <SpecTable head={["부품", "쓰는 때"]} rows={[
          ["Progress Circle", "버튼이나 목록 행 옆 작은 공간에 진행 상태를 표시할 때."],
          ["Progress Indicator", "파일 올리기 화면처럼 가로로 진행량을 읽을 공간이 있을 때."],
          ["Skeleton", "불러온 본문이 채워질 자리를 보여 줄 때."],
        ]} />
      </DocSection>
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn items={[{ where: "적용 후보 · 자료 올리기 행이나 받아쓰기 실행 상태", file: "components/ui/progress-circle.tsx" }]} />
      </DocSection>
      <DocSection title="코드">
        <Code>{`<ProgressCircle size={20} label="자료 올리기" value={uploadPercent} />`}</Code>
      </DocSection>
    </DocPage>
  );
}

export function NotificationBadgePage() {
  const bell = <Button variant="ghost" size="icon" aria-label="알림"><Icon name="bell" /></Button>;
  return (
    <DocPage
      eyebrow="컴포넌트 · 표시"
      title="Notification Badge"
      description="새 소식이 있는 아이콘이나 버튼의 모서리에 점이나 개수를 붙여요."
      hero={<NotificationBadge count={3}>{bell}</NotificationBadge>}
    >
      <DocSection title="구성">
        <Anatomy
          figure={<NotificationBadge dot label="새 피드백이 있어요">{bell}</NotificationBadge>}
          parts={["표시를 붙이는 아이콘이나 버튼", "오른쪽 위의 점 또는 숫자", "모양을 대신해 낭독하는 새 소식 문구"]}
        />
      </DocSection>
      <DocSection title="종류·크기·상태">
        <Preview>
          <Specimens items={[
            { label: "점", node: <NotificationBadge dot>{bell}</NotificationBadge> },
            { label: "개수", node: <NotificationBadge count={3}>{bell}</NotificationBadge> },
            { label: "상한 초과", node: <NotificationBadge count={104}>{bell}</NotificationBadge> },
            { label: "0개", node: <NotificationBadge count={0}>{bell}</NotificationBadge> },
          ]} />
        </Preview>
        <SpecTable head={["옵션", "동작"]} rows={[
          ["dot", "개수가 중요하지 않을 때 작은 점으로 새 소식을 표시해요."],
          ["count / max", "개수가 있으면 숫자를 표시해요. 기본 상한은 99이고 초과하면 99+로 보여요."],
          ["label", "표시의 낭독 문구를 지정해요. 기본 문구는 실제 알림 개수를 읽어요. 감싸는 버튼이 aria-describedby를 전달하는지 확인해요."],
        ]} />
      </DocSection>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={<NotificationBadge count={3}>{bell}</NotificationBadge>}
          doText="새 알림을 열 수 있는 버튼에 표시를 붙여요."
          dontContent={<NotificationBadge count={0} dot>{bell}</NotificationBadge>}
          dontText="새 알림이 없으면 점을 켜 두지 않아요."
        />
      </DocSection>
      <DocSection title="비교">
        <SpecTable head={["부품", "쓰는 때"]} rows={[
          ["Notification Badge", "확인하지 않은 새 소식이 있을 때."],
          ["Badge", "‘오늘’, ‘확인함’처럼 항목의 현재 상태를 본문에서 읽을 때."],
          ["Asset", "사람이나 파일 아이콘을 같은 틀에서 보여 줄 때."],
        ]} />
      </DocSection>
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn items={[{ where: "적용 후보 · 상단 알림 버튼과 읽지 않은 피드백", file: "components/ui/notification-badge.tsx" }]} />
      </DocSection>
      <DocSection title="코드">
        <Code>{`
<NotificationBadge count={unreadCount}>
  <Button variant="ghost" size="icon" aria-label="알림">
    <Icon name="bell" />
  </Button>
</NotificationBadge>`}</Code>
      </DocSection>
    </DocPage>
  );
}
