import { useState, type ReactNode } from "react";
import { Checkbox, Switch } from "@montage-ui/core";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import {
  Anatomy,
  BackdropArt,
  Code,
  DocPage,
  DocSection,
  DoDont,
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
      description="행동을 시작하는 버튼입니다. 화면에 붙은 버튼은 Montage 버튼을 그대로 쓰고, 그림·글 위에 떠 있는 자리에서만 유리 버튼을 씁니다. 한 화면에 진한 파란 버튼은 하나입니다."
      hero={
        <>
          <BackdropArt />
          <div style={{ position: "relative", display: "flex", gap: 12 }}>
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
      <DocSection title="종류" description="위계는 네 단계입니다. 주 행동 하나만 진하게 둡니다.">
        <Preview>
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
      <DocSection title="크기" description="높이는 고정, 너비는 내용에 맞춥니다.">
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
      <DocSection title="쓰는 법">
        <DoDont
          doContent={
            <span style={{ display: "flex", gap: 8 }}>
              <Button variant="outline">취소</Button>
              <Button>보내기</Button>
            </span>
          }
          doText="주 행동은 오른쪽 끝에 하나. 보조 행동은 outline."
          dontContent={
            <span style={{ display: "flex", gap: 8 }}>
              <Button>임시 저장</Button>
              <Button>보내기</Button>
            </span>
          }
          dontText="진한 버튼을 나란히 두지 않습니다. 무엇을 눌러야 할지 흐려집니다."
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
      description="한 번 누르면 결과가 버튼 위에 나타나는 버튼입니다. 화살표 물방울이 본체로 합쳐지며 실행 중을 알리고, 끝나면 체크로 바뀐 뒤 잠시 후 돌아옵니다. 링크 복사·보내기·AI 정리처럼 결과가 바로 나오는 행동에 씁니다."
      hero={
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
          <ActionButton onAction={() => wait(1400)} pendingLabel="보내는 중" doneLabel="보냈어요" icon="send" size="lg">
            교수님께 보내기
          </ActionButton>
        </div>
      }
    >
      <DocSection title="상태" description="눌러서 확인해 보세요. 실패하면 빨갛게 바뀌고 다시 누를 수 있습니다.">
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
          doText="결과가 1~3초 안에 나오는 한 번짜리 행동."
          dontContent={<ActionButton onAction={() => wait(900)}>저장</ActionButton>}
          dontText="폼 제출에는 쓰지 않습니다. 오류를 칸마다 알려야 하므로 일반 Button + 칸 오류를 씁니다."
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
      description="같은 목록을 다르게 보는 전환입니다. 고른 칸 뒤로 렌즈가 미끄러져 옮겨 가고, 옮기는 동안만 살짝 부풀며 맑아집니다. 화면을 옮기는 탭은 Tabs를 씁니다."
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
          doText="두세 개, 짧은 이름. 바꿔도 같은 자리의 내용만 바뀝니다."
          dontContent={<SegmentedControl label="보기" value="a" onValueChange={() => {}} options={[{ value: "a", label: "홈" }, { value: "b", label: "미팅" }, { value: "c", label: "원고" }, { value: "d", label: "자료" }, { value: "e", label: "설정" }]} />}
          dontText="화면 이동에 쓰지 않습니다. 다섯 개 이상이면 Tabs나 메뉴로."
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
      description="한 화면 안의 구역을 옮기는 밑줄 탭입니다. 밑줄이 다음 탭으로 미끄러져 갑니다. 보기 전환은 Segmented Control을 씁니다."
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
  const tones = ["neutral", "blue", "green", "amber", "red", "violet"] as const;
  const names: Record<(typeof tones)[number], string> = { neutral: "카톡 피드백", blue: "진행 중", green: "고쳤어요", amber: "오늘", red: "2일 지남", violet: "AI 정리" };
  return (
    <DocPage
      eyebrow="컴포넌트 · 표시"
      title="Badge"
      description="상태를 짧게 붙이는 표시입니다. 색은 뜻이 정해져 있습니다. 진행 중인 것 하나(녹음·AI 정리)에만 빛이 흐르는 live를 씁니다."
      hero={
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          <Badge tone="red" live size="md">녹음 중 12:04</Badge>
          <Badge tone="amber" size="md">오늘</Badge>
          <Badge tone="green" size="md">고쳤어요</Badge>
        </div>
      }
    >
      <DocSection title="색">
        <Preview>
          <Specimens items={tones.map((t) => ({ label: t, node: <Badge tone={t}>{names[t]}</Badge> }))} />
        </Preview>
        <SpecTable
          head={["색", "뜻"]}
          rows={[
            ["neutral", "출처·분류처럼 뜻 없는 구분(카톡·한글 파일·미팅)"],
            ["blue", "지금 진행 중, 지금 위치"],
            ["green", "끝남·반영됨"],
            ["amber", "기한이 오늘·곧"],
            ["red", "지남·오류"],
            ["violet", "AI가 만든 것(사람이 고르기 전)"],
          ]}
        />
      </DocSection>
      <DocSection title="종류">
        <Preview backdrop="art" switchable>
          <Specimens
            items={[
              { label: "soft", node: <Badge tone="blue">진행 중</Badge> },
              { label: "solid", node: <Badge tone="blue" variant="solid">3</Badge> },
              { label: "outline · 교수 결과", node: <Badge tone="green" variant="outline" icon={<Icon name="check" />}>교수 확인</Badge> },
              { label: "glass", node: <Badge variant="glass">2 / 5 단계</Badge> },
              { label: "live", node: <Badge tone="blue" live>정리하는 중</Badge> },
            ]}
          />
        </Preview>
      </DocSection>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={<span style={{ display: "flex", gap: 6 }}><Badge>카톡 피드백</Badge><Badge tone="amber">오늘</Badge></span>}
          doText="출처는 회색, 판단이 필요한 기한만 색."
          dontContent={<span style={{ display: "flex", gap: 6 }}><Badge tone="red" live>오늘</Badge><Badge tone="blue" live>진행</Badge><Badge tone="violet" live>AI</Badge></span>}
          dontText="live를 여러 개 두지 않습니다. 흐르는 빛은 지금 진행 중인 단 하나."
        />
      </DocSection>
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn items={[{ where: "StatusBadge(17개 파일)", file: "components/common.tsx → ui/badge.tsx" }]} />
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
      description="되돌리기 어려운 행동을 손으로 끝까지 밀어야 실행되게 합니다. 쉬는 손잡이는 흰 원판, 끄는 동안 맑은 유리 렌즈로 부풀고 뒤로 색이 따라옵니다."
      hero={
        <div style={{ width: 360 }}>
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
      description="떠 있는 면을 만드는 바탕 부품입니다(원본의 GlassCard). 떠 있는 녹음기, 업로드 진행, 둘러보기 안내처럼 본문 위에 잠시 떠 있는 것에만 씁니다."
      hero={
        <>
          <BackdropArt />
          <GlassSurface material="regular" radius={20} style={{ position: "relative", display: "flex", alignItems: "center", gap: 14, padding: "14px 16px 14px 20px", minWidth: 340 }}>
            <Badge tone="red" live>녹음 중</Badge>
            <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700, fontSize: 20 }}>12:04</span>
            <span style={{ flex: 1 }} />
            <Button variant="glass" size="icon-sm" aria-label="일시 정지"><Icon name="pause" /></Button>
            <Button variant="glass-primary" size="sm">끝내기</Button>
          </GlassSurface>
        </>
      }
    >
      <DocSection title="재질" description="얇음·보통·두꺼움. 배경을 바꿔 보세요.">
        <Preview backdrop="art" switchable minHeight={220}>
          {(["thin", "regular", "thick"] as const).map((m) => (
            <GlassSurface key={m} material={m} style={{ width: 160, height: 104, display: "grid", placeItems: "center", fontWeight: 600 }}>
              {m}
            </GlassSurface>
          ))}
        </Preview>
      </DocSection>
      <DocSection title="쓰는 곳">
        <UsedIn
          items={[
            { where: "떠 있는 녹음기", file: "components/recording/MiniRecorder.tsx" },
            { where: "업로드 진행", file: "components/materials/UploadQueueTray.tsx" },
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
      description="관련된 행동 몇 개를 하나의 몸체로 묶습니다. 글을 고르면 뜨는 막대, PDF 확대 막대, AI 답변 아래 도구처럼 떠 있는 자리에서는 유리로, 화면에 붙은 자리에서는 옅은 면으로 씁니다."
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
            { where: "녹취·원고 글 선택 막대", file: "components/recording/SelectionPopover.tsx" },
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
      description="여러 질문 중 몇 개를 펼쳐 보는 목록입니다. 접힌 항목은 옅은 알약, 펼치면 흰 카드로 떠오르며 + 표시가 − 로 돌아갑니다."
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
            ["Disclosure", "한 덩어리를 접고 펴기(보관 폴더, 전사문 비교)"],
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
      description="흐름을 잠시 멈추고 한 가지를 묻는 창입니다. 넓은 화면은 가운데, 좁은 화면은 아래에서 올라옵니다. 면은 두꺼운 유리, 뒤는 30% 어둡게 덮습니다."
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
      description="버튼에서 이어져 열리는 행동 목록입니다. 면은 보통 유리, 항목 높이 40, 위험한 행동은 맨 아래 선 뒤에 둡니다."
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
  return (
    <DocPage
      eyebrow="컴포넌트 · 입력"
      title="Select"
      description="정해진 값 중 하나를 고르는 상자입니다. 폼 안은 48, 목록 위 필터는 40입니다. 목록 면은 메뉴와 같은 유리입니다."
      hero={
        <div style={{ width: 280 }}>
          <Choice label="공개 범위" value={v} onChange={setV} options={[{ value: "me", label: "나만" }, { value: "professor", label: "지도교수와 공유" }, { value: "lab", label: "연구실 전체" }]} />
        </div>
      }
    >
      <DocSection title="마진에서 쓰는 곳">
        <UsedIn items={[{ where: "19개 파일", file: "components/experience.tsx Choice" }]} />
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
      description="체크박스는 할 일·가져갈 것처럼 끝냈는지를, 스위치는 설정을 바로 켜고 끕니다. 둘 다 Montage 부품을 그대로 씁니다. 목록에 수십 개가 함께 그려지므로 유리를 입히지 않습니다."
    >
      <DocSection title="Checkbox">
        <Preview align="start">
          <div style={{ display: "grid", gap: 12 }}>
            {items.map((label, i) => (
              <label key={label} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 15 }}>
                <Checkbox checked={checks[i]} onCheckedChange={() => setChecks((c) => c.map((x, j) => (j === i ? !x : x)))} />
                <span style={{ color: checks[i] ? "var(--text-tertiary)" : "var(--text)", textDecoration: checks[i] ? "line-through" : undefined }}>{label}</span>
              </label>
            ))}
          </div>
        </Preview>
      </DocSection>
      <DocSection title="Switch">
        <Preview align="start">
          <label style={{ display: "flex", gap: 16, alignItems: "center", justifyContent: "space-between", width: 360, fontSize: 15 }}>
            <span>
              미팅 하루 전 알림
              <span style={{ display: "block", fontSize: 13, color: "var(--text-tertiary)" }}>가져갈 것이 남아 있을 때만 보내요</span>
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
      description="입력 칸은 Montage TextField 모양을 그대로 씁니다. Field가 이름·필수·설명·오류를 한 칸으로 묶고, 오류가 있으면 칸 아래에 바로 보여 줍니다. 입력 칸에는 유리를 쓰지 않습니다."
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
      description="아이콘 버튼의 이름과 단축키를 알려 줍니다. 첫 줄은 이름, 둘째 줄은 짧은 요약입니다."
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
      description="빈 화면은 이 자리에서 무엇을 하는지와 첫 행동 하나를 보여 줍니다. 토스트는 끝난 일을 알리고 되돌리기를 줍니다."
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
      description="아이콘·이미지·글자를 같은 크기와 모양의 틀에 담아 보여 줍니다. 토스 TDS의 Asset(Frame · Content · Union) 구조를 마진 토큰으로 옮겼습니다. 목록 앞 아이콘, 파일·사람 표시처럼 틀이 반복되는 곳에 씁니다."
      hero={
        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
          <Asset icon="file" shape="square" size="lg" />
          <Asset icon="calendar" shape="circle" size="lg" tone="brand" />
          <Asset icon="file" shape="square" size="lg" acc={<AssetAccCheck />} />
          <Asset icon="folder" shape="square" size="lg" overlap />
        </div>
      }
    >
      <DocSection title="구성" description="틀(Frame)이 크기·모양·바탕을, 내용(Content)이 아이콘·이미지·글자를, 덧붙임(Union)이 모서리 표시와 겹침을 맡습니다.">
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
      <DocSection title="색" description="기본은 회색입니다. 색은 뜻이 있을 때만: 파랑은 지금·다음, 초록은 끝남, 주황은 기한, 빨강은 지남.">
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
            <ul className="ds-list" style={{ width: "100%" }}>
              <li><ListRow lead={<Asset icon="file" shape="square" />} title="2장 이론적 배경 초안" meta="11월 24일 보냄" /></li>
              <li><ListRow lead={<Asset icon="file" shape="square" acc={<AssetAccCheck />} />} title="연구계획서 심사 자료" meta="교수님 확인" /></li>
            </ul>
          }
          doText="같은 목록 안에서는 같은 모양·크기·회색 틀. 상태는 모서리 표시로."
          dontContent={
            <span style={{ display: "flex", gap: 10 }}>
              <Asset icon="file" tone="violet" shape="square" />
              <Asset icon="chat" tone="amber" shape="circle" size="lg" />
              <Asset icon="sparkles" tone="brand" shape="rect" size="sm" />
            </span>
          }
          dontText="항목마다 다른 색·모양·크기를 섞지 않습니다. 화면이 어수선해지고 무엇이 중요한지 흐려집니다."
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
