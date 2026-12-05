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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Hint } from "@/components/ui/hint";
import { Choice } from "@/components/experience";
import { EmptyState, Field } from "@/components/common";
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
  NarrowState,
  Preview,
  Specimens,
  SpecTable,
  SubHead,
  UsedIn,
} from "../doc";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/* ───────────────────────── Button ───────────────────────── */
export function ButtonPage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 행동"
      title="Button"
      description="행동을 시작하는 버튼이에요. 화면에 붙은 버튼은 Montage 버튼을 그대로 쓰고, 그림·글 위에 떠 있는 자리에서만 유리 버튼을 써요. 한 화면에 진한 파란 버튼은 하나예요."
      hero={
        <>
          <BackdropArt />
          <div className="dsx-hero-overlay dsx-inline-row is-md">
            <Button variant="glass">자료 열기</Button>
            <Button variant="glass-primary">미팅 시작</Button>
          </div>
        </>
      }
    >
      <DocSection title="구성">
        <Anatomy
          figure={
            <span className="dsx-pin" data-pin="4">
              <Button>
                <Icon name="send" />
                <span className="dsx-pin" data-pin="2">교수님께 보내기</span>
                <Icon name="chevron-right" />
              </Button>
            </span>
          }
          parts={["앞 아이콘(뜻을 도울 때만)", "이름(동사로 끝냄)", "뒤 아이콘(다음 화면으로 갈 때)", "몸체"]}
        />
      </DocSection>
      <DocSection title="종류" description="위계는 네 단계예요. 주 행동 하나만 진하게 둬요.">
        <Preview
          code={`<Button>미팅 준비하기</Button>
<Button variant="secondary">기록 열기</Button>
<Button variant="outline">취소</Button>
<Button variant="ghost">모두 보기</Button>
<Button variant="destructive">삭제</Button>`}
        >
          <Specimens
            items={[
              { label: "default · 주 행동", node: <Button>미팅 준비하기</Button> },
              { label: "secondary", node: <Button variant="secondary">기록 열기</Button> },
              { label: "outline", node: <Button variant="outline">취소</Button> },
              { label: "ghost", node: <Button variant="ghost">모두 보기</Button> },
              { label: "destructive", node: <Button variant="destructive">삭제</Button> },
            ]}
          />
        </Preview>
        <SubHead>유리 버튼</SubHead>
        <Preview backdrop="art" switchable>
          <Specimens
            items={[
              { label: "glass", node: <Button variant="glass">자료 열기</Button> },
              { label: "glass-primary", node: <Button variant="glass-primary">미팅 시작</Button> },
              { label: "glass · icon", node: <Button variant="glass" size="icon" aria-label="닫기"><Icon name="close" /></Button> },
            ]}
          />
        </Preview>
      </DocSection>
      <DocSection title="크기" description="높이는 고정, 너비는 내용에 맞춰요.">
        <Preview>
          <Specimens
            items={[
              { label: "xs 28", node: <Button size="xs">추가</Button> },
              { label: "sm 32", node: <Button size="sm">추가</Button> },
              { label: "default 40", node: <Button>추가</Button> },
              { label: "lg 48", node: <Button size="lg">추가</Button> },
            ]}
          />
        </Preview>
      </DocSection>
      <NarrowState label={t("지난 미팅에서 정리한 수정 사항을 교수님께 보내기")}>
        <div className="dsx-inline-row">
          <Button className="max-w-full">
            <span className="whitespace-normal">{t("지난 미팅에서 정리한 수정 사항을 교수님께 보내기")}</span>
          </Button>
          <Button variant="outline">{t("취소")}</Button>
        </div>
      </NarrowState>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={
            <span className="dsx-inline-row">
              <Button variant="outline">취소</Button>
              <Button>보내기</Button>
            </span>
          }
          doText="주 행동은 오른쪽 끝에 하나. 보조 행동은 outline."
          dontContent={
            <span className="dsx-inline-row">
              <Button>임시 저장</Button>
              <Button>보내기</Button>
            </span>
          }
          dontText="진한 버튼을 나란히 두지 않아요. 무엇을 눌러야 할지 흐려져요."
        />
      </DocSection>
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn
          items={[
            { where: "모든 화면(85개 파일)", file: "components/ui/button.tsx" },
            { where: "유리: 떠 있는 녹음기, 사진 위 행동", file: 'variant="glass"' },
          ]}
        />
        <Code>{`
<Button>미팅 준비하기</Button>
<Button variant="outline" size="sm">취소</Button>
<Button variant="glass-primary">미팅 시작</Button>
<Button asChild><Link to="/meetings">미팅 목록</Link></Button>`}</Code>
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
  const [a, setA] = useState("mine");
  const [b, setB] = useState("week");
  const [c, setC] = useState("list");
  return (
    <DocPage
      eyebrow="컴포넌트 · 고르기"
      title="Segmented Control"
      description="같은 목록을 다르게 보는 전환이에요. 고른 칸 뒤로 렌즈가 미끄러져 옮겨 가고, 옮기는 동안만 살짝 부풀며 맑아져요. 화면을 옮기는 탭은 Tabs를 써요."
      hero={
        <SegmentedControl label="할 일 보기" value={a} onValueChange={setA} options={[{ value: "mine", label: "내 할 일", count: 3 }, { value: "all", label: "모두", count: 12 }, { value: "done", label: "끝낸 것" }]} size="large" />
      }
    >
      <DocSection title="크기">
        <Preview stack>
          <SegmentedControl label="기간" size="small" value={b} onValueChange={setB} options={[{ value: "week", label: "이번 주" }, { value: "month", label: "이번 달" }, { value: "all", label: "전체" }]} />
          <SegmentedControl label="기간" value={b} onValueChange={setB} options={[{ value: "week", label: "이번 주" }, { value: "month", label: "이번 달" }, { value: "all", label: "전체" }]} />
          <SegmentedControl label="기간" size="large" fill value={b} onValueChange={setB} options={[{ value: "week", label: "이번 주" }, { value: "month", label: "이번 달" }, { value: "all", label: "전체" }]} />
        </Preview>
      </DocSection>
      <DocSection title="아이콘">
        <Preview>
          <SegmentedControl
            label="보기 방식"
            value={c}
            onValueChange={setC}
            options={[
              { value: "list", label: "목록", icon: <Icon name="list" /> },
              { value: "grid", label: "카드", icon: <Icon name="grid" /> },
              { value: "calendar", label: "달력", icon: <Icon name="calendar" /> },
            ]}
          />
        </Preview>
      </DocSection>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={<SegmentedControl label="보기" value="a" onValueChange={() => {}} options={[{ value: "a", label: "남은 것" }, { value: "b", label: "고친 것" }]} />}
          doText="두세 개, 짧은 이름이에요. 바꿔도 같은 자리의 내용만 바뀌어요."
          dontContent={<SegmentedControl label="보기" value="a" onValueChange={() => {}} options={[{ value: "a", label: "홈" }, { value: "b", label: "미팅" }, { value: "c", label: "원고" }, { value: "d", label: "자료" }, { value: "e", label: "설정" }]} />}
          dontText="화면 이동에 쓰지 않아요. 다섯 개 이상이면 Tabs나 메뉴를 써요."
        />
      </DocSection>
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn
          items={[
            { where: "보기 전환 19개 파일(Segments)", file: "components/experience.tsx → ui/segmented.tsx" },
            { where: "언어·시간 형식·테마 전환", file: "LanguageSwitch · HourStyleSwitch" },
          ]}
        />
        <Code>{`
<SegmentedControl
  label="할 일 보기"
  value={view}
  onValueChange={setView}
  options={[{ value: "mine", label: "내 할 일", count: 3 }, { value: "all", label: "모두" }]}
/>`}</Code>
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Tabs ───────────────────────── */
export function TabsPage() {
  const [v, setV] = useState("prep");
  return (
    <DocPage
      eyebrow="컴포넌트 · 이동"
      title="Tabs"
      description="한 화면 안의 구역을 옮기는 밑줄 탭이에요. 밑줄이 다음 탭으로 미끄러져 가요. 보기 전환은 Segmented Control을 써요."
      hero={<Tabs label="미팅 단계" value={v} onChange={setV} size="medium" options={[{ value: "prep", label: "준비" }, { value: "meet", label: "미팅" }, { value: "record", label: "기록", count: 2 }, { value: "wrap", label: "정리" }]} />}
    >
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn items={[{ where: "미팅·검토·할 일 화면 안 구역(7개 파일)", file: "components/ui/tabs.tsx" }]} />
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Badge ───────────────────────── */
export function BadgePage() {
  const tones = ["neutral", "active", "positive", "cautionary", "negative"] as const;
  const names: Record<(typeof tones)[number], string> = { neutral: "카톡 피드백", active: "진행 중", positive: "고쳤어요", cautionary: "오늘", negative: "2일 지남" };
  return (
    <DocPage
      eyebrow="컴포넌트 · 표시"
      title="Badge"
      description="상태를 짧게 붙이는 표시예요. 색은 뜻이 정해져 있어요. 진행 중인 것 하나(녹음·AI 정리)에만 빛이 흐르는 live를 써요."
      hero={
        <div className="dsx-inline-row is-md is-center">
          <Badge tone="negative" live size="md">녹음 중 12:04</Badge>
          <Badge tone="cautionary" size="md">오늘</Badge>
          <Badge tone="positive" size="md">고쳤어요</Badge>
        </div>
      }
    >
      <DocSection title="색">
        <Preview>
          <Specimens items={tones.map((t) => ({ label: t, node: <Badge tone={t}>{names[t]}</Badge> }))} />
        </Preview>
        <SpecTable
          head={["톤(역할)", "뜻"]}
          rows={[
            ["neutral", "출처·분류처럼 뜻 없는 구분(카톡·한글 파일·미팅), 시작 전·보관"],
            ["active", "지금 진행 중, 새 소식(파랑)"],
            ["positive", "완료·확정·반영됨(초록)"],
            ["cautionary", "기한이 오늘·곧, 보류·미확정(주황)"],
            ["negative", "지남·오류·삭제(빨강)"],
          ]}
        />
      </DocSection>
      <DocSection title="종류">
        <Preview backdrop="art" switchable>
          <Specimens
            items={[
              { label: "soft", node: <Badge tone="active">진행 중</Badge> },
              { label: "solid", node: <Badge tone="active" variant="solid">3</Badge> },
              { label: "outline · 교수 결과", node: <Badge tone="positive" variant="outline" icon={<Icon name="check" />}>교수 확인</Badge> },
              { label: "glass", node: <Badge variant="glass">2 / 5 단계</Badge> },
              { label: "live", node: <Badge tone="active" live>정리하는 중</Badge> },
            ]}
          />
        </Preview>
      </DocSection>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={<span className="dsx-inline-row is-tight"><Badge>카톡 피드백</Badge><Badge tone="cautionary">오늘</Badge></span>}
          doText="출처는 회색, 판단이 필요한 기한만 색."
          dontContent={<span className="dsx-inline-row is-tight"><Badge tone="negative" live>오늘</Badge><Badge tone="active" live>진행</Badge><Badge tone="positive" live>AI</Badge></span>}
          dontText="live를 여러 개 두지 않아요. 흐르는 빛은 지금 진행 중인 단 하나에만 써요."
        />
      </DocSection>
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn items={[{ where: "StatusBadge(16개 파일)", file: "components/common.tsx → ui/badge.tsx" }]} />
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
  const [open, setOpen] = useState(false);
  return (
    <DocPage
      eyebrow="컴포넌트 · 겹침"
      title="Dialog"
      description="흐름을 잠시 멈추고 한 가지를 묻는 창이에요. 넓은 화면은 가운데, 좁은 화면은 아래에서 올라와요. 면은 두꺼운 유리, 뒤는 30% 어둡게 덮어요."
      hero={<Button onClick={() => setOpen(true)}>대화상자 열기</Button>}
    >
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>교수님께 보내기</DialogTitle>
            <DialogDescription>2장 초안과 질문 하나를 메일로 보내요.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Field label="한마디">
              <Textarea defaultValue="교수님, 2장 초안 보내드려요. 비교 기준을 세 개로 줄였는데 이대로 가도 될까요?" rows={3} />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>취소</Button>
            <ActionButton onAction={async () => { await wait(1000); setTimeout(() => setOpen(false), 700); }} pendingLabel="보내는 중" doneLabel="보냈어요" icon="send">
              메일로 보내기
            </ActionButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <DocSection title="구조">
        <Code>{`
<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent>
    <DialogHeader><DialogTitle>제목</DialogTitle><DialogDescription>설명</DialogDescription></DialogHeader>
    <DialogBody>입력 묶음</DialogBody>
    <DialogFooter><Button variant="outline">취소</Button><Button>주 행동</Button></DialogFooter>
  </DialogContent>
</Dialog>`}</Code>
      </DocSection>
      <DocSection title="쓰는 법">
        <SpecTable
          head={["규칙", "이유"]}
          rows={[
            ["제목은 행동 이름(‘교수님께 보내기’)", "무엇을 확정하는지 바로 알게"],
            ["닫으면 연 버튼으로 포커스가 돌아감", "키보드 사용자가 자리를 잃지 않게(래퍼가 처리)"],
            ["대화상자 위에 대화상자를 열지 않음", "한 번에 한 가지만 묻기"],
          ]}
        />
        <UsedIn items={[{ where: "29개 파일", file: "components/ui/dialog.tsx" }]} />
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
  const [checks, setChecks] = useState([true, true, false]);
  const [on, setOn] = useState(true);
  const items = ["선행연구 비교표", "인터뷰 질문지", "비교 기준을 3개로 줄여도 될지 여쭤보기"];
  return (
    <DocPage
      eyebrow="컴포넌트 · 입력"
      title="Checkbox & Switch"
      description="체크박스는 할 일·가져갈 것처럼 끝냈는지를, 스위치는 설정을 바로 켜고 꺼요. 둘 다 Montage 부품을 그대로 써요. 목록에 수십 개가 함께 그려지므로 유리를 입히지 않아요."
    >
      <DocSection title="Checkbox">
        <Preview align="start">
          <div className="dsx-stack-md">
            {items.map((label, i) => (
              <label key={label} className="dsx-check-row">
                <Checkbox checked={checks[i]} onCheckedChange={() => setChecks((c) => c.map((x, j) => (j === i ? !x : x)))} />
                <span data-done={checks[i] || undefined}>{label}</span>
              </label>
            ))}
          </div>
        </Preview>
      </DocSection>
      <DocSection title="Switch">
        <Preview align="start">
          <label className="dsx-switch-row">
            <span>
              미팅 하루 전 알림
              <span className="dsx-switch-sub">가져갈 것이 남아 있을 때만 보내요</span>
            </span>
            <Switch checked={on} onCheckedChange={setOn} />
          </label>
        </Preview>
      </DocSection>
    </DocPage>
  );
}

/* ───────────────────────── Input ───────────────────────── */
export function InputPage() {
  return (
    <DocPage
      eyebrow="컴포넌트 · 입력"
      title="Input & Field"
      description="입력 칸은 Montage TextField 모양을 그대로 써요. Field가 이름·필수·설명·오류를 한 칸으로 묶고, 오류가 있으면 칸 아래에 바로 보여 줘요. 입력 칸에는 유리를 쓰지 않아요."
    >
      <DocSection title="상태">
        <Preview stack>
          <Field label="미팅 이름" required hint="교수님과 같은 번호로 부르면 찾기 쉬워요.">
            <Input defaultValue="제7차 논문 지도" />
          </Field>
          <Field label="이번 미팅에서" error="한 문장으로 적어 주세요.">
            <Input defaultValue="" placeholder="예: 2장 비교 기준을 정해요" />
          </Field>
        </Preview>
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
      title="Empty state & Toast"
      description="빈 화면은 이 자리에서 무엇을 하는지와 첫 행동 하나를 보여 줘요. 토스트는 끝난 일을 알리고 되돌리기를 줘요."
    >
      <DocSection title="빈 화면">
        <Preview backdrop="canvas" minHeight={280}>
          <EmptyState icon="calendar" title="아직 잡힌 미팅이 없어요" description="다음 미팅 날짜를 정하면 준비할 것을 여기서 모아 드려요." action={<Button size="sm">미팅 잡기</Button>} />
        </Preview>
      </DocSection>
      <DocSection title="토스트">
        <Preview>
          <Button variant="outline" onClick={() => toast("할 일을 끝냈어요", { action: { label: "되돌리기", onClick: () => {} } })}>
            토스트 띄우기
          </Button>
        </Preview>
        <SpecTable
          head={["규칙", "예"]}
          rows={[
            ["끝난 일을 과거형으로", "‘보냈어요’, ‘휴지통으로 옮겼어요’"],
            ["되돌릴 수 있으면 버튼 하나", "되돌리기"],
            ["오류는 토스트가 아니라 그 자리에", "입력 칸 아래, 실패한 행 옆"],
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
  const [open, setOpen] = useState(true);
  const [showDeadline, setShowDeadline] = useState(false);
  const tones = [
    ["neutral", "이 기록은 나만 볼 수 있어요."],
    ["info", "검토 링크를 만들면 직접 공유할 수 있어요."],
    ["positive", "변경한 내용을 저장했어요."],
    ["warning", "검토 링크가 내일 만료돼요."],
    ["danger", "파일을 열 수 없어요."],
  ] as const;
  return (
    <DocPage
      eyebrow="컴포넌트 · 안내"
      title="Callout"
      description="읽고 있는 내용과 관련된 안내를 본문 안에서 보여 줘요."
      hero={<Callout tone="info" title="검토 범위">이 링크로는 지금 선택한 원고만 볼 수 있어요.</Callout>}
    >
      <DocSection title="구성">
        <Anatomy
          figure={open ? (
            <Callout
              tone="warning"
              title="검토 기한"
              action={<Button size="xs" variant="link" aria-expanded={showDeadline} onClick={() => setShowDeadline(!showDeadline)}>상세 기한</Button>}
              onClose={() => setOpen(false)}
            >
              링크가 내일 만료돼요.
              {showDeadline && <p>내일 오후 6시까지 열 수 있어요.</p>}
            </Callout>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>안내 다시 보기</Button>
          )}
          parts={["아이콘과 옅은 바탕", "제목과 안내 본문", "필요할 때만 행동과 닫기 버튼"]}
        />
      </DocSection>
      <DocSection title="종류와 상태">
        <Preview stack align="start">
          {tones.map(([tone, message]) => <Callout key={tone} tone={tone}>{message}</Callout>)}
        </Preview>
        <SpecTable head={["옵션", "동작"]} rows={[
          ["tone", "중립·정보·성공·주의·위험에 맞춰 아이콘과 바탕색을 바꿔요."],
          ["title / action", "본문 양에 맞춰 높이가 늘어나요. 필요하면 제목과 다음 행동을 추가해요."],
          ["onClose", "닫기 버튼을 표시해요. 호출부에서 안내 표시 여부를 관리해요."],
        ]} />
      </DocSection>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={<Callout tone="warning">검토 링크가 내일 만료돼요.</Callout>}
          doText="기한처럼 판단에 필요한 사실을 안내 위치에 적어요."
          dontContent={<Callout tone="danger">원고가 한 편 있어요.</Callout>}
          dontText="평범한 정보에 위험색을 쓰면 실제 오류와 구분하기 어려워요."
        />
      </DocSection>
      <DocSection title="비교">
        <SpecTable head={["부품", "쓰는 때"]} rows={[
          ["Callout", "본문을 읽을 때 계속 참고할 안내예요. 주의와 위험도 정적 안내로 읽혀요."],
          ["Toast", "복사처럼 방금 실행한 동작의 짧은 결과."],
          ["Dialog", "계속 진행하기 전에 응답이나 확인을 받아야 할 때."],
        ]} />
      </DocSection>
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn items={[{ where: "적용 후보 · 검토 요청의 링크 범위나 만료 안내", file: "components/ui/callout.tsx" }]} />
      </DocSection>
      <DocSection title="코드">
        <Code>{`
<Callout tone="warning" title="검토 기한" onClose={dismiss}>
  검토 링크가 내일 만료돼요.
</Callout>`}</Code>
      </DocSection>
    </DocPage>
  );
}

export function ChipPage() {
  const [selected, setSelected] = useState(true);
  const [hasTag, setHasTag] = useState(true);
  return (
    <DocPage
      eyebrow="컴포넌트 · 선택"
      title="Chip"
      description="필터를 켜고 끄거나 입력한 키워드를 한 항목씩 보여 줘요. 태그 묶음(TagGroup)은 공간이 좁으면 다음 줄로 이어져요."
      hero={<TagGroup label="할 일 필터"><Chip icon={<Icon name="filter" size={16} />} selected={selected} onSelectedChange={setSelected}>미완료만</Chip></TagGroup>}
    >
      <DocSection title="구성">
        <Anatomy
          figure={hasTag ? (
            <Chip icon={<Icon name="book" size={16} />} onRemove={() => setHasTag(false)}>문헌 검토</Chip>
          ) : (
            <Button size="xs" variant="secondary" onClick={() => setHasTag(true)}>키워드 다시 추가하기</Button>
          )}
          parts={["선택적 아이콘", "필터 또는 키워드 이름", "필요할 때만 별도로 두는 삭제 버튼"]}
        />
      </DocSection>
      <DocSection title="종류·크기·상태">
        <Preview>
          <TagGroup label="크기 예시">
            <Chip size="sm">작게</Chip>
            <Chip size="md">기본</Chip>
            <Chip selected>선택됨</Chip>
            <Chip>선택 안 함</Chip>
          </TagGroup>
        </Preview>
        <Preview>
          <TagGroup label="연구 키워드">
            <Chip>질적 연구</Chip>
            <Chip>논문 지도</Chip>
          </TagGroup>
        </Preview>
        <SpecTable head={["옵션", "동작"]} rows={[
          ["sm / md", "기본 최소 높이 24 / 32px이에요. 긴 이름은 필요한 만큼 줄바꿈해요."],
          ["selected / onSelectedChange", "호출부에서 선택을 관리해요. 버튼의 눌림 상태를 스크린리더가 읽어요."],
          ["onRemove", "별도 삭제 버튼이 항목 이름을 설명으로 제공해요."],
        ]} />
      </DocSection>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={<Chip selected={selected} onSelectedChange={setSelected}>미완료만</Chip>}
          doText="필터를 켜거나 끌 때에도 같은 이름을 유지해요."
          dontContent={<Chip selected={selected} onSelectedChange={setSelected}>{selected ? "필터 해제" : "필터 적용"}</Chip>}
          dontText="선택할 때 이름까지 바뀌면 어떤 조건을 선택했는지 알기 어려워요."
        />
      </DocSection>
      <DocSection title="비교">
        <SpecTable head={["부품", "쓰는 때"]} rows={[
          ["Chip", "조건을 독립적으로 고르거나 개별 키워드를 삭제할 때."],
          ["Badge", "사용자가 바꿀 수 없는 상태나 분류를 표시할 때."],
          ["Segmented Control", "같은 구역에서 한 번에 한 화면 모드만 선택할 때."],
        ]} />
      </DocSection>
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn items={[{ where: "적용 후보 · 할 일 필터와 연구 키워드 입력", file: "components/ui/chip.tsx" }]} />
      </DocSection>
      <DocSection title="코드">
        <Code>{`
<TagGroup label="자료 필터">
  <Chip selected={selected} onSelectedChange={setSelected}>PDF</Chip>
</TagGroup>`}</Code>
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
