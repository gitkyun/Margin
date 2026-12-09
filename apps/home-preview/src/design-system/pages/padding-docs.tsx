import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { Field } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CompactCombobox, CompactSelect } from "@/components/ui/compact-select";
import { DateField, DateTimeField, TimeField } from "@/components/ui/date-field";
import { DialogFooter } from "@/components/ui/dialog";
import { Disclosure } from "@/components/ui/disclosure";
import { FileDropzone, FileUploadRow } from "@/components/ui/file-upload";
import { GlassSurface } from "@/components/ui/glass";
import { Hint } from "@/components/ui/hint";
import { Input, SearchField } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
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
import "./dsd-pad.css";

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
    <div
      className={inset ? "dsx-pin-col is-inset" : "dsx-pin-col"}
      aria-hidden="true"
    >
      {pins.map((n) => (
        <span key={n} className="dsx-pin-col-tag">
          <b>{n}</b>
        </span>
      ))}
    </div>
  );
}

/* ───────────────────────── 1. Sheet ───────────────────────── */
function SheetDoc() {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<"left" | "right">("right");

  const openSheet = (nextSide: "left" | "right") => {
    setSide(nextSide);
    setOpen(true);
  };

  return (
    <>
      <Preview
        minHeight={340}
        caption="아래 버튼으로 실제 알림 판(side='right')과 좁은 화면 연구 메뉴(side='left')를 열어 볼 수 있어요."
        code={`<Sheet open={open} onOpenChange={setOpen}>
  <SheetContent side="right">
    <SheetHeader>
      <SheetTitle>알림</SheetTitle>
      <SheetDescription>새 교수 검토 응답과 미팅 일정이에요.</SheetDescription>
    </SheetHeader>
  </SheetContent>
</Sheet>`}
      >
        <div className="dsx-dialog-stage-wrap">
          <GlassSurface
            material="thick"
            radius={20}
            className="dsd-pad-sheet-preview"
          >
            <div className="dsx-dialog-stage-head">
              <div>
                <h3>알림</h3>
                <p>읽지 않은 소식 2건</p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="실제 알림 시트 열기"
                onClick={() => openSheet("right")}
              >
                <Icon name="close" size={16} />
              </Button>
            </div>
            <div className="dsd-pad-sheet-row">
              <strong>김교수님이 수정 내용을 확인했어요</strong>
              <span>2장 선행연구 초안 · 10분 전</span>
            </div>
            <div className="dsd-pad-sheet-row">
              <strong>제7차 논문 지도 · 오늘 14:00</strong>
              <span>받아쓰기와 지난번 말씀 되짚기가 준비돼 있어요.</span>
            </div>
          </GlassSurface>
          <div className="dsx-inline-row is-center">
            <Button size="sm" onClick={() => openSheet("right")}>
              <Icon name="bell" size={16} />
              알림 열기 (right)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => openSheet("left")}
            >
              <Icon name="menu" size={16} />
              연구 메뉴 열기 (left)
            </Button>
          </div>
        </div>
      </Preview>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side={side}>
          <SheetHeader>
            <SheetTitle>{side === "right" ? "알림" : "연구 메뉴"}</SheetTitle>
            <SheetDescription>
              {side === "right"
                ? "넓은 화면은 최대 520px 팝업, 768px 미만은 아래 시트로 열려요."
                : "좁은 화면의 연구 메뉴처럼 전체 화면(Modal full)으로 열려요."}
            </SheetDescription>
          </SheetHeader>
          <ul className="dsd-pad-sheet-list">
            {side === "right" ? (
              <>
                <li className="dsd-pad-sheet-row">
                  <strong>김교수님 · 수정 내용 확인</strong>
                  <span>2장 표 2-1 출처 보강 반영이 확인됐어요.</span>
                </li>
                <li className="dsd-pad-sheet-row">
                  <strong>제7차 논문 지도 · 오늘 14:00</strong>
                  <span>미팅 준비 화면에서 질문을 먼저 점검할 수 있어요.</span>
                </li>
              </>
            ) : (
              <>
                <li className="dsd-pad-sheet-row">
                  <strong>홈 · 다음 미팅까지 2일</strong>
                  <span>예정된 지도와 할 일 요약으로 이동해요.</span>
                </li>
                <li className="dsd-pad-sheet-row">
                  <strong>미팅 · 제7차 논문 지도</strong>
                  <span>녹음, 받아쓴 글, 정리 기록을 열어요.</span>
                </li>
                <li className="dsd-pad-sheet-row">
                  <strong>원고 · 2장 선행연구 초안</strong>
                  <span>교수님께 보내기와 버전 비교로 이동해요.</span>
                </li>
              </>
            )}
          </ul>
        </SheetContent>
      </Sheet>

      <DocSection
        title="구성"
        description="Montage Modal 위에 두꺼운 유리 면과 닫기 단추를 얹고, SheetHeader·SheetTitle·SheetDescription으로 열린 판의 역할을 먼저 알려요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram is-full">
              <PinRail pins={[1, 2]} />
              <GlassSurface
                material="thick"
                radius={20}
                className="dsd-pad-sheet-preview"
              >
                <div className="dsx-dialog-stage-head">
                  <div>
                    <h3>알림</h3>
                    <p>읽지 않은 소식 2건</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="닫기 예시"
                    disabled
                  >
                    <Icon name="close" size={16} />
                  </Button>
                </div>
                <div className="dsd-pad-sheet-row">
                  <strong>본문 영역 (margin-sheet-body)</strong>
                  <span>알림 행이나 연구 메뉴 항목이 세로로 스크롤돼요.</span>
                </div>
              </GlassSurface>
              <PinRail pins={[3]} position="bottom" align="center" />
            </div>
          }
          parts={[
            "머리(SheetHeader — SheetTitle h2 제목과 SheetDescription 한 줄 요약)",
            "닫기 단추(side='left'는 상단 탐색 줄 오른쪽, side='right'는 머리 줄 오른쪽 위에 aria-label='닫기'로 배치해요)",
            "본문과 유리 면(두꺼운 유리 --glass-fill-thick·흐림 20px 위에 목록을 세로로 배치해요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 Sheet와 SheetContent(src/components/ui/sheet.tsx)가 제공하는 열림 방향(side)과 머리 부품 조합이에요."
      >
        <PropertyBlock
          title="열림 형태 (side)"
          description="알림은 넓은 화면에서 팝업으로, 좁은 화면에서 아래 시트로 열어요. 연구 메뉴는 전체 화면으로 열어요."
          items={[
            {
              label: 'side="right" (기본 · 알림)',
              detail: "768px 이상 팝업(최대 520px) · 미만 아래 시트",
              node: (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openSheet("right")}
                >
                  <Icon name="bell" size={16} />
                  알림 시트 열기
                </Button>
              ),
            },
            {
              label: 'side="left" (연구 메뉴)',
              detail: "전체 화면 (Montage Modal full)",
              node: (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openSheet("left")}
                >
                  <Icon name="menu" size={16} />
                  전체 화면 시트 열기
                </Button>
              ),
            },
          ]}
        />

        <SpecTable
          head={["속성 · 하위 부품", "기본값 · 동작"]}
          rows={[
            [
              <code>Sheet</code>,
              "Dialog와 같은 루트예요. open·onOpenChange를 받고 닫힐 때 포커스를 원래 버튼으로 돌려줘요.",
            ],
            [
              <code>SheetContent side</code>,
              '"right"(기본, DialogContent 사용) 또는 "left"(ModalContainer variant="full" 사용).',
            ],
            [
              <code>SheetHeader · SheetTitle · SheetDescription</code>,
              "DialogHeader·ModalHeading(h2)·ModalSummary(p)를 그대로 연결해 제목과 설명을 읽혀요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="알림은 넓은 화면에서 팝업으로, 좁은 화면에서 아래 시트로 열어요. 연구 메뉴는 전체 화면으로 열어요."
      >
        <SubHead>겹침 판 선택 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "알림 · 보조 목록",
              variant: (
                <>
                  <code>SheetContent</code> (<code>side="right"</code>)
                </>
              ),
              count: "화면당 1개",
              usage: "알림처럼 넓은 화면에서는 팝업, 좁은 화면에서는 아래 시트로 여는 판",
            },
            {
              level: "좁은 화면 전체 탐색",
              variant: (
                <>
                  <code>SheetContent</code> (<code>side="left"</code>)
                </>
              ),
              count: "화면당 1개",
              usage: "휴대폰 폭에서 연구 전환과 메뉴 전체를 띄우는 전체 화면 시트",
            },
            {
              level: "입력 · 확정 작업",
              variant: <code>Dialog</code>,
              count: "화면당 1개",
              usage: "교수님께 보내기, 새 미팅 잡기처럼 본문과 하단 버튼 줄이 필요한 작업",
            },
            {
              level: "짧은 행동 목록",
              variant: <code>Menu</code>,
              count: "트리거당 1개",
              usage: "이름 바꾸기·복제처럼 버튼 바로 옆에 뜨는 가벼운 선택 메뉴",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsx-inline-row is-center">
              <Badge tone="active">알림 → side="right"</Badge>
              <Badge tone="neutral">연구 메뉴 → side="left"</Badge>
            </div>
          }
          doText="알림은 side='right'(팝업·아래 시트)로, 좁은 화면 연구 메뉴는 side='left'(전체 화면)로 역할을 나눠 써요."
          dontContent={
            <div className="dsd-pad-sheet-frame">
              <strong className="dsd-pad-card-title">
                전체 화면으로 띄운 단순 확인
              </strong>
              <p className="dsd-pad-copy">
                링크를 복사할까요? 한 줄 질문을 전체 화면 시트로 덮었어요.
              </p>
            </div>
          }
          dontText="간단한 확인이나 입력은 전체 화면 시트(side='left')로 덮지 않고 Dialog나 확인창을 써요."
        />
        <DoDont
          doContent={
            <div className="dsd-pad-sheet-frame">
              <strong className="dsd-pad-card-title">알림</strong>
              <p className="dsd-pad-copy">읽지 않은 소식 2건이 있어요.</p>
            </div>
          }
          doText="SheetTitle과 SheetDescription으로 판의 이름과 현재 상태를 맨 위에 먼저 보여 줘요."
          dontContent={
            <div className="dsd-pad-sheet-frame">
              <p className="dsd-pad-copy">김교수님이 수정 내용을 확인했어요</p>
              <p className="dsd-pad-copy">제7차 논문 지도 · 오늘 14:00</p>
            </div>
          }
          dontText="제목 없이 항목부터 바로 띄워 사용자가 어느 판에 들어왔는지 놓치게 두지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            [
              "포커스 복귀",
              "Sheet가 Dialog의 useFocusReturn을 그대로 써서 닫힐 때 열기 직전 버튼으로 포커스를 돌려줘요.",
            ],
            [
              "한국어 닫기 이름",
              "side='left'의 ModalNavigationButton과 side='right'의 닫기 버튼 모두 aria-label='닫기'를 제공해요.",
            ],
            [
              "제목 · 설명 연결",
              "SheetTitle(h2)과 SheetDescription(p)이 Montage Modal의 대화상자 이름·설명으로 연결돼요.",
            ],
            [
              "투명도 · 동작 줄이기",
              "prefers-reduced-transparency에서는 불투명 --surface-raised로, prefers-reduced-motion에서는 열림·닫힘 전환을 꺼요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/dialog",
              title: "Dialog",
              description: "입력 폼과 하단 버튼 줄이 필요한 가운데 팝업·아래 시트",
            },
            {
              route: "components/dialog-footer",
              title: "Dialog Footer",
              description: "대화상자 하단의 설명과 [취소][주 행동] 버튼 줄",
            },
            {
              route: "components/menu",
              title: "Menu",
              description: "버튼 옆에서 바로 고르는 가벼운 유리 행동 목록",
            },
            {
              route: "foundations/material",
              title: "유리 재질",
              description: "두꺼운 유리 층과 투명도 줄이기 대응 기준",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "연구 메뉴와 알림",
              file: "src/components/WorkspaceShell.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

<Sheet open={open} onOpenChange={setOpen}>
  <SheetContent side="right">
    <SheetHeader>
      <SheetTitle>알림</SheetTitle>
      <SheetDescription>새 교수 검토 응답과 미팅 일정이에요.</SheetDescription>
    </SheetHeader>
  </SheetContent>
</Sheet>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 2. Spinner ───────────────────────── */
function SpinnerDoc() {
  const [loading, setLoading] = useState(true);

  return (
    <>
      <Preview
        scale={1.25}
        minHeight={280}
        caption="스피너는 장식으로 숨기고 옆의 상태 문구를 role='status'로 읽혀요."
        code={`<span role="status">
  <Spinner />
  받아쓴 글 불러오는 중
</span>`}
      >
        <div className="dsx-stack-md">
          <div className="dsx-inline-row is-md is-center">
            <span className="dsd-pad-status-pill" role="status">
              {loading ? (
                <>
                  <Spinner />
                  <span>받아쓴 글 불러오는 중</span>
                </>
              ) : (
                <>
                  <Icon name="check" size={16} />
                  <span>받아쓴 글 준비 완료</span>
                </>
              )}
            </span>
          </div>
          <div className="dsx-inline-row is-center">
            <Button
              size="xs"
              variant="outline"
              onClick={() => setLoading((prev) => !prev)}
            >
              {loading ? "완료 상태 보기" : "불러오는 중 보기"}
            </Button>
          </div>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="스피너 고리 자체에는 aria-hidden='true'가 붙어 있으므로, 반드시 옆에 상태 문구와 role='status' 구역을 함께 둬요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram">
              <PinRail pins={[1, 2]} align="around" />
              <span className="dsd-pad-status-pill" role="status">
                <Spinner />
                <span>논문 원문 불러오는 중</span>
              </span>
              <PinRail pins={[3]} position="bottom" align="center" />
            </div>
          }
          parts={[
            "회전 고리(Spinner — 기본 16px, stroke: currentColor로 부모 글자색을 따라가요)",
            "상태 문구(무엇을 기다리는지 짧은 현재 진행 문구로 적어요)",
            "상태 구역(감싸는 요소에 role='status'를 붙여 스크린리더가 진행 문구를 읽게 해요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 Spinner(src/components/ui/spinner.tsx)가 제공하는 size 숫자와 부모 색상 상속(currentColor) 동작이에요."
      >
        <PropertyBlock
          title="크기 (size)"
          description="size는 px 숫자를 받으며 기본값은 16이에요. 인라인 줄이나 버튼 안은 14~16px, 단독 안내 줄은 20~24px을 써요."
          items={[
            { label: "size={14}", detail: "작은 보조 줄", node: <Spinner size={14} /> },
            { label: "size={16} (기본)", detail: "본문 · 버튼 줄", node: <Spinner /> },
            { label: "size={20}", detail: "패널 안내", node: <Spinner size={20} /> },
            { label: "size={24}", detail: "영역 대기", node: <Spinner size={24} /> },
          ]}
        />

        <PropertyBlock
          title="색상 상속 (currentColor)"
          description="spinner.css가 svg circle에 stroke: currentColor를 적용해 부모 글자색을 그대로 따르고, 라이트·다크 대비를 함께 유지해요."
          items={[
            {
              label: "본문 기본색",
              node: (
                <span className="dsd-pad-tone-primary">
                  <Spinner />
                  <span>불러오는 중</span>
                </span>
              ),
            },
            {
              label: "보조 글자색",
              node: (
                <span className="dsd-pad-tone-secondary">
                  <Spinner />
                  <span>PDF 쪽 계산 중</span>
                </span>
              ),
            },
            {
              label: "브랜드 강조색",
              node: (
                <span className="dsd-pad-tone-brand">
                  <Spinner />
                  <span>인용 근거 확인 중</span>
                </span>
              ),
            },
            {
              label: "성공 톤",
              node: (
                <span className="dsd-pad-tone-positive">
                  <Spinner />
                  <span>저장 마무리 중</span>
                </span>
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="스피너는 장식으로 숨기고 옆의 상태 문구를 읽혀요. 진행률을 알 수 있으면 수치나 진행 막대를 보여 줘요."
      >
        <SubHead>불러오기 · 대기 표시 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "진행률 미정 짧은 대기",
              variant: (
                <>
                  <code>Spinner</code> + 상태 문구
                </>
              ),
              count: "동작 자리 1개",
              usage: "PDF 열기, 인용 점검 준비처럼 완료 시점을 %로 계산하기 어려운 대기",
            },
            {
              level: "진행률 수치 가능",
              variant: (
                <>
                  <code>FileUploadRow</code> · <code>Progress Circle</code>
                </>
              ),
              count: "작업 행당 1개",
              usage: "파일 올리기처럼 0~100% 진행률을 수치나 막대로 보여 줄 수 있을 때",
            },
            {
              level: "영역 구조 미리 알 때",
              variant: <code>Skeleton</code>,
              count: "불러올 자리 그대로",
              usage: "홈 요약이나 목록처럼 자리 배치를 미리 보여 줄 수 있는 초기 로딩",
            },
            {
              level: "버튼 안 실행 전환",
              variant: <code>ActionButton</code>,
              count: "화면당 1개",
              usage: "교수님께 보내기처럼 버튼 위에서 대기→진행→완료가 이어질 때",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <span className="dsd-pad-status-pill" role="status">
              <Spinner />
              <span>PDF 원문 불러오는 중</span>
            </span>
          }
          doText="role='status' 안에 Spinner와 무엇을 불러오는지 짧은 문구를 나란히 둬요."
          dontContent={<Spinner size={24} />}
          dontText="문구 없이 스피너만 혼자 띄워 스크린리더와 사용자가 무엇을 기다리는지 모르게 두지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsx-full-w">
              <FileUploadRow
                name="2장_선행연구_초안.pdf"
                state={{ kind: "progress", label: "올리는 중", percent: 65 }}
              />
            </div>
          }
          doText="파일 올리기처럼 진행률을 알 수 있으면 수치와 진행 막대를 보여 줘요."
          dontContent={
            <span className="dsd-pad-status-pill">
              <Spinner />
              <span>2장_선행연구_초안.pdf 처리 중…</span>
            </span>
          }
          dontText="진행률을 계산할 수 있는데도 끝없는 스피너만 돌려 남은 정도를 숨기지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            [
              "장식 숨김",
              "Spinner는 aria-hidden='true'로 렌더링돼 스크린리더가 빈 그래픽을 중복 낭독하지 않아요.",
            ],
            [
              "상태 문구 낭독",
              "스피너를 감싸는 컨테이너에 role='status'를 두고 옆에 ‘불러오는 중’ 같은 문구를 함께 넣어요.",
            ],
            [
              "인라인 배치",
              "as='span'과 display: inline-flex; flex: none으로 문단이나 버튼 안에서도 줄 높이가 무너지지 않아요.",
            ],
            [
              "동작 줄이기",
              "prefers-reduced-motion: reduce에서 회전을 멈추고 stroke-dasharray: 58 21 정적 호로 표시해요.",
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
              description: "작은 자리에서 0~100% 진행률을 원형 호로 보여 주는 표시",
            },
            {
              route: "components/skeleton",
              title: "Skeleton",
              description: "목록과 요약의 자리를 미리 잡아 주는 뼈대 로딩",
            },
            {
              route: "components/action-button",
              title: "Action Button",
              description: "대기→진행→완료 상태가 버튼 안에서 바로 바뀌는 실행 버튼",
            },
            {
              route: "components/file-upload",
              title: "File Upload",
              description: "파일 올리기 진행 막대와 % 수치를 함께 보여 주는 파일 행",
            },
          ]}
        />
        <UsedIn
          items={[
            { where: "밀어서 확인", file: "src/components/SlideToConfirm.tsx" },
            { where: "PDF 보기 불러오기", file: "src/components/PdfViewer.tsx" },
            {
              where: "자료 올리기 준비",
              file: "src/pages/student/MaterialUploadField.tsx",
            },
            {
              where: "논문 번역 사이드 창",
              file: "src/components/translate/PaperTranslateSidePanel.tsx",
            },
            {
              where: "인용 근거 점검",
              file: "src/components/citations/SupportSection.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import { Spinner } from "@/components/ui/spinner";

<span role="status" className="inline-flex items-center gap-2">
  <Spinner size={16} />
  받아쓴 글 불러오는 중
</span>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 3. Search Field ───────────────────────── */
const SAMPLE_DOCS = [
  { title: "2장 선행연구 비교 기준 초안", meta: "원고 · 오늘 수정" },
  { title: "제7차 논문 지도 받아쓴 글", meta: "미팅 · 12월 3일" },
  { title: "표 2-1 참고문헌 출처 정리", meta: "자료 · PDF" },
];

function SearchFieldDoc() {
  const [query, setQuery] = useState("선행연구");
  const [filledValue, setFilledValue] = useState("연구 방법");
  const normalized = query.trim();
  const matched = normalized
    ? SAMPLE_DOCS.filter(
        (item) =>
          item.title.includes(normalized) || item.meta.includes(normalized),
      )
    : SAMPLE_DOCS;

  return (
    <>
      <Preview
        scale={1.1}
        stack
        minHeight={280}
        caption="검색어를 입력하거나 오른쪽 X 버튼(키보드 Tab 이동 가능)으로 바로 지워 보세요."
        code={`<SearchField
  aria-label="원고 검색"
  placeholder="원고 · 미팅 기록 검색"
  value={query}
  onChange={(e) => setQuery(e.target.value)}
  onReset={() => setQuery("")}
/>`}
      >
        <div className="dsx-stack-md">
          <SearchField
            width="100%"
            aria-label="원고 · 미팅 기록 검색"
            placeholder="원고 · 미팅 기록 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onReset={() => setQuery("")}
          />
          <div className="dsd-pad-meta-bar">
            <span>
              {normalized ? `‘${normalized}’ 검색 결과` : "전체 기록"}
            </span>
            <strong>{matched.length}건</strong>
          </div>
          <ul className="dsd-pad-search-results">
            {matched.length > 0 ? (
              matched.map((item) => (
                <li key={item.title} className="dsd-pad-search-item">
                  <span>{item.title}</span>
                  <span className="dsd-pad-muted">{item.meta}</span>
                </li>
              ))
            ) : (
              <li className="dsd-pad-search-item">
                <span className="dsd-pad-muted">
                  일치하는 기록이 없어요. 검색어를 지워 전체 목록을 보세요.
                </span>
              </li>
            )}
          </ul>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="Montage SearchField에 마진 기본값(medium 40px · outlined)과 키보드로 닿는 한국어 지우기 버튼 설정을 묶었어요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram is-full">
              <PinRail pins={[1, 2, 3]} />
              <SearchField
                width="100%"
                aria-label="구성 예시 검색"
                placeholder="원고 · 자료 검색"
                value={filledValue}
                onChange={(e) => setFilledValue(e.target.value)}
                onReset={() => setFilledValue("")}
              />
              <PinRail pins={[4]} position="bottom" align="center" />
            </div>
          }
          parts={[
            "돋보기 아이콘(왼쪽 고정 18px, 검색 전용 입력 칸임을 바로 알려요)",
            "입력 칸(검색 대상이 드러나는 placeholder와 aria-label을 함께 적어요)",
            "검색어 지우기 단추(값이 있고 활성인 동안 표시되며 aria-label='검색어 지우기', tabIndex=0으로 Tab 이동이 가능해요)",
            "바깥 테두리(기본 variant='outlined'·height 40px·radius 12px로 목록 도구 줄과 높이를 맞춰요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 SearchField(src/components/ui/input.tsx)가 전달하는 크기(size), 변형(variant), 상태 옵션이에요."
      >
        <PropertyBlock
          title="크기 (size)"
          description="마진 기본값은 목록 도구 줄 높이(40px)에 맞춘 medium이에요. 넓은 검색 화면에서는 large(48px)를 고를 수 있어요."
          stack
          minHeight={220}
          items={[
            {
              label: 'size="medium" · 40px (기본 · 도구 줄)',
              detail: "모서리 12px · 아이콘 18px",
              node: (
                <SearchField
                  width="100%"
                  size="medium"
                  aria-label="도구 줄 검색 예시"
                  placeholder="원고 · 자료 검색"
                />
              ),
            },
            {
              label: 'size="large" · 48px (넓은 검색 영역)',
              detail: "모서리 14px · 아이콘 20px",
              node: (
                <SearchField
                  width="100%"
                  size="large"
                  aria-label="넓은 검색 영역 예시"
                  placeholder="논문 제목, 저자, DOI로 검색"
                />
              ),
            },
          ]}
        />

        <PropertyBlock
          title="변형과 상태 (variant · 값 있음 · disabled)"
          description="기본은 outlined(1px 테두리)이고 solid(채움 바탕)도 지원해요. 값이 있으면 지우기 버튼이 탭 순서 안에 유지돼요."
          stack
          minHeight={280}
          items={[
            {
              label: 'variant="outlined" (기본 · 값 입력됨)',
              node: (
                <SearchField
                  width="100%"
                  variant="outlined"
                  aria-label="테두리 검색 예시"
                  value={filledValue}
                  onChange={(e) => setFilledValue(e.target.value)}
                  onReset={() => setFilledValue("")}
                />
              ),
            },
            {
              label: 'variant="solid" (채움 바탕)',
              node: (
                <SearchField
                  width="100%"
                  variant="solid"
                  aria-label="채움 검색 예시"
                  placeholder="미팅 기록 검색"
                />
              ),
            },
            {
              label: "disabled (비활성)",
              node: (
                <SearchField
                  width="100%"
                  disabled
                  aria-label="비활성 검색 예시"
                  defaultValue="목록 불러오는 중"
                />
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="검색 대상이 드러나는 이름을 붙여요. 지우기 버튼은 키보드로 이동할 수 있어야 해요."
      >
        <SubHead>검색 부품 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "현재 목록 검색",
              variant: (
                <>
                  <code>SearchField</code> (<code>medium</code>)
                </>
              ),
              count: "목록당 1개",
              usage: "글·자료, 미팅 기록, 논문 검색처럼 현재 화면의 목록을 바로 걸러 볼 때",
            },
            {
              level: "연구 전체 빠른 이동",
              variant: <code>Command Palette (⌘K)</code>,
              count: "앱 전체 1개",
              usage: "현재 목록을 넘어 연구 안의 다른 화면·원고·미팅으로 이동할 때",
            },
            {
              level: "선택 목록 안 검색",
              variant: <code>CompactCombobox</code>,
              count: "패널 행당 1개",
              usage: "사이드 창에서 연결할 기록을 초성으로 찾아 하나 고를 때",
            },
            {
              level: "값 입력 · 저장",
              variant: <code>Input</code>,
              count: "폼 칸당 1개",
              usage: "검색이 아니라 미팅 이름이나 제목을 새로 입력해 저장할 때",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsx-full-w">
              <SearchField
                width="100%"
                aria-label="미팅 기록 검색"
                placeholder="미팅 기록 · 받아쓴 글 검색"
              />
            </div>
          }
          doText="aria-label과 placeholder에 무엇을 찾는지 검색 대상을 구체적으로 적어요."
          dontContent={
            <div className="dsx-full-w">
              <SearchField
                width="100%"
                aria-label="검색"
                placeholder="검색"
              />
            </div>
          }
          dontText="‘검색’ 한 단어만 적으면 현재 목록을 찾는지 연구 전체를 찾는지 헷갈려요."
        />
        <DoDont
          doContent={
            <div className="dsx-full-w">
              <SearchField
                width="100%"
                aria-label="원고 검색"
                defaultValue="2장 선행연구"
              />
            </div>
          }
          doText="목록 검색에는 지우기 버튼과 키보드 접근이 보장된 SearchField를 써요."
          dontContent={
            <div className="dsx-full-w">
              <Input
                fieldSize="medium"
                aria-label="일반 입력으로 만든 검색"
                defaultValue="2장 선행연구"
              />
            </div>
          }
          dontText="지우기 버튼이 없는 일반 Input으로 검색 칸을 대신 만들지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            [
              "지우기 버튼 이름 · 탭 순서",
              "wrapperRef(configureSearchReset)가 초기화 버튼에 aria-label='검색어 지우기'와 tabIndex=0을 붙여요.",
            ],
            [
              "초점 이탈 시 유지",
              "search-field.css가 값이 있고 활성인 동안 지우기 버튼을 display: flex로 유지해 키보드 Tab으로 바로 닿아요.",
            ],
            [
              "검색 대상 이름",
              "도구 줄처럼 바깥 라벨이 없을 때는 반드시 aria-label로 검색 대상을 명시해요.",
            ],
            [
              "한글 입력(IME) · 불투명 면",
              "네이티브 input을 그대로 써 한글 조합이 끊기지 않고, 본문 도구 줄 검색 칸은 불투명 바탕으로 대비를 지켜요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/input",
              title: "Input & Field",
              description: "값 저장용 한 줄 입력과 라벨·오류 묶음",
            },
            {
              route: "components/compact-select",
              title: "Compact Select",
              description: "사이드 창 선택 목록 안에서 초성 검색을 제공하는 콤보박스",
            },
            {
              route: "patterns/command-palette",
              title: "명령 팔레트",
              description: "⌘K로 연구 전체 기록과 화면을 찾아 이동하는 패턴",
            },
            {
              route: "patterns/list",
              title: "목록 화면 패턴",
              description: "도구 줄에 SearchField·필터·정렬을 배치하는 규칙",
            },
          ]}
        />
        <UsedIn
          items={[
            { where: "글·자료 목록", file: "src/pages/docs/DocsPage.tsx" },
            {
              where: "미팅 기록 목록",
              file: "src/components/meetings/RecordList.tsx",
            },
            {
              where: "사이드 자료 패널",
              file: "src/components/materials/MaterialsPanel.tsx",
            },
            {
              where: "논문 검색",
              file: "src/components/materials/ScholarSearch.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import { SearchField } from "@/components/ui/input";

<SearchField
  aria-label="원고 검색"
  placeholder="원고 · 자료 검색"
  value={query}
  onChange={(e) => setQuery(e.target.value)}
  onReset={() => setQuery("")}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 4. Disclosure ───────────────────────── */
function DisclosureDoc() {
  const [controlledOpen, setControlledOpen] = useState(false);

  return (
    <>
      <Preview
        stack
        minHeight={280}
        caption="머리 줄을 눌러 접힘·펼침 전환과 펼친 머리 줄의 얇은 유리 광택을 확인해 보세요."
        code={`<Disclosure
  defaultOpen
  summary={
    <>
      <span>받아쓴 글 원문 비교 (2곳 수정)</span>
      <Icon name="chevron-down" size={16} />
    </>
  }
>
  <p>수정 전 받아쓴 글과 바뀐 문장을 함께 확인해요.</p>
</Disclosure>`}
      >
        <Disclosure
          defaultOpen
          className="dsd-pad-disclosure"
          summaryClassName="dsd-pad-disclosure-summary"
          panelClassName="dsd-pad-disclosure-panel"
          summary={
            <>
              <span>제7차 미팅 받아쓴 글 원문 비교 (2곳 수정)</span>
              <Icon name="chevron-down" size={16} />
            </>
          }
        >
          <div className="dsd-pad-diff-pair">
            <p className="dsd-pad-diff-before">
              원문: 이장 선행 연구 비교 기준을 내개로 나눠서 정리할게요.
            </p>
            <p className="dsd-pad-diff-after">
              수정문: 2장 선행연구 비교 기준을 세 가지로 좁혀서 정리할게요.
            </p>
          </div>
        </Disclosure>
      </Preview>

      <DocSection
        title="구성"
        description="Base UI Collapsible 위에 마진의 펼친 머리 줄 얇은 유리 강조와 화살표 스프링 회전을 입혔어요. 본문 패널은 불투명해요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram is-full">
              <PinRail pins={[1, 2]} />
              <Disclosure
                defaultOpen
                className="dsd-pad-disclosure"
                summaryClassName="dsd-pad-disclosure-summary"
                panelClassName="dsd-pad-disclosure-panel"
                summary={
                  <>
                    <span>지난 미팅 기록 요약</span>
                    <Icon name="chevron-down" size={16} />
                  </>
                }
              >
                <p className="dsd-pad-copy">
                  6차 지도에서 정한 표 2-1 출처 보강과 인터뷰 질문지 초안을
                  정리해 둔 본문이에요.
                </p>
              </Disclosure>
              <PinRail pins={[3]} position="bottom" align="center" />
            </div>
          }
          parts={[
            "머리 줄 버튼(summary — Collapsible.Trigger, 최소 높이 24px이며 펼치면 얇은 유리 반사광과 굴절 테두리가 붙어요)",
            "열림 기호(직계 svg 아이콘 — --motion-ease-spring 곡선으로 회전해 펼침 상태를 보여 줘요)",
            "본문 패널(children — Collapsible.Panel, 불투명 바탕을 유지하고 keepMounted·hiddenUntilFound로 페이지 내 검색을 지원해요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 Disclosure(src/components/ui/disclosure.tsx)가 제공하는 초기 상태(defaultOpen), 제어(open · onOpenChange), 비활성(disabled) 옵션이에요."
      >
        <PropertyBlock
          title="초기 열림 (기본 접힘 · defaultOpen)"
          description="기본은 접힌 상태로 시작하고, 처음부터 펼쳐 둬야 하는 보조 정보에만 defaultOpen을 켜요."
          stack
          minHeight={220}
          items={[
            {
              label: "기본 (접힘)",
              node: (
                <Disclosure
                  className="dsd-pad-disclosure"
                  summaryClassName="dsd-pad-disclosure-summary"
                  panelClassName="dsd-pad-disclosure-panel"
                  summary={
                    <>
                      <span>보관한 자료 폴더 (3개)</span>
                      <Icon name="chevron-down" size={16} />
                    </>
                  }
                >
                  <p className="dsd-pad-copy">
                    초기 탐색 논문, 1차 인터뷰 녹취, 이전 학기 발표 자료가 들어
                    있어요.
                  </p>
                </Disclosure>
              ),
            },
            {
              label: "defaultOpen={true}",
              node: (
                <Disclosure
                  defaultOpen
                  className="dsd-pad-disclosure"
                  summaryClassName="dsd-pad-disclosure-summary"
                  panelClassName="dsd-pad-disclosure-panel"
                  summary={
                    <>
                      <span>교수님께 보낸 원고 버전 메모</span>
                      <Icon name="chevron-down" size={16} />
                    </>
                  }
                >
                  <p className="dsd-pad-copy">
                    v3 기준으로 비교 기준 세 가지를 반영했고, 표 2-1 출처 2건을
                    추가했어요.
                  </p>
                </Disclosure>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="외부 제어 (open · onOpenChange)와 비활성 (disabled)"
          description="다른 버튼이나 단계와 열림 상태를 맞춰야 할 때는 open과 onOpenChange로 제어해요."
          stack
          minHeight={220}
          items={[
            {
              label: "제어 상태 (외부 버튼 연동)",
              node: (
                <div className="dsx-stack-sm">
                  <div className="dsx-inline-row">
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => setControlledOpen((prev) => !prev)}
                    >
                      {controlledOpen ? "바깥에서 접기" : "바깥에서 펼치기"}
                    </Button>
                  </div>
                  <Disclosure
                    open={controlledOpen}
                    onOpenChange={setControlledOpen}
                    className="dsd-pad-disclosure"
                    summaryClassName="dsd-pad-disclosure-summary"
                    panelClassName="dsd-pad-disclosure-panel"
                    summary={
                      <>
                        <span>웹 검색 참고 출처 (2건)</span>
                        <Icon name="chevron-down" size={16} />
                      </>
                    }
                  >
                    <p className="dsd-pad-copy">
                      연구 도우미가 웹 검색으로 확인한 문헌 출처 두 건이 여기에
                      펼쳐져요.
                    </p>
                  </Disclosure>
                </div>
              ),
            },
            {
              label: "disabled={true}",
              node: (
                <Disclosure
                  disabled
                  className="dsd-pad-disclosure"
                  summaryClassName="dsd-pad-disclosure-summary"
                  panelClassName="dsd-pad-disclosure-panel"
                  summary={
                    <>
                      <span>받아쓴 글 원문 (녹음이 끝나면 열려요)</span>
                      <Icon name="chevron-down" size={16} />
                    </>
                  }
                >
                  <p className="dsd-pad-copy">녹음 종료 후 표시돼요.</p>
                </Disclosure>
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="접혀 있어도 내용이 짐작되는 제목을 붙여요. 페이지 내 검색으로 접힌 내용을 찾을 수 있어요."
      >
        <SubHead>접기 · 전환 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "한 덩어리 보조 정보",
              variant: <code>Disclosure</code>,
              count: "필요한 곳마다",
              usage: "받아쓴 글 원문 비교, 보관 폴더, 웹 검색 출처처럼 한 덩어리를 접고 펼 때",
            },
            {
              level: "같은 모양 여러 항목",
              variant: <code>Accordion</code>,
              count: "구역당 1묶음",
              usage: "자주 묻는 질문처럼 비슷한 항목 여러 개를 묶어 차례로 열어 볼 때",
            },
            {
              level: "화면 주 구역 전환",
              variant: <code>Tabs</code>,
              count: "화면 머리 1줄",
              usage: "보조 접힘이 아니라 준비·미팅·기록처럼 주 구역을 전환할 때",
            },
            {
              level: "항상 보여야 하는 경고",
              variant: <code>Callout</code>,
              count: "해당 위치 고정",
              usage: "마감 경고나 오류처럼 접어 숨기면 안 되는 안내",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsx-full-w">
              <Disclosure
                className="dsd-pad-disclosure"
                summaryClassName="dsd-pad-disclosure-summary"
                panelClassName="dsd-pad-disclosure-panel"
                summary={
                  <>
                    <span>받아쓴 글 원문 비교 (2곳 수정)</span>
                    <Icon name="chevron-down" size={16} />
                  </>
                }
              >
                <p className="dsd-pad-copy">수정 전후 문장을 비교해요.</p>
              </Disclosure>
            </div>
          }
          doText="접혀 있어도 안에 무엇이 들어 있는지 짐작되는 제목과 개수를 함께 적어요."
          dontContent={
            <div className="dsx-full-w">
              <Disclosure
                className="dsd-pad-disclosure"
                summaryClassName="dsd-pad-disclosure-summary"
                panelClassName="dsd-pad-disclosure-panel"
                summary={
                  <>
                    <span>더 보기</span>
                    <Icon name="chevron-down" size={16} />
                  </>
                }
              >
                <p className="dsd-pad-copy">수정 전후 문장을 비교해요.</p>
              </Disclosure>
            </div>
          }
          dontText="‘더 보기’처럼 열어 보기 전엔 내용을 알 수 없는 모호한 제목을 쓰지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-pad-card">
              <strong className="dsd-pad-card-title">
                보조 기록은 Disclosure, 경고는 본문에 바로 표시
              </strong>
              <p className="dsd-pad-copy">
                검토 마감이나 저장 오류는 접지 않고 눈에 바로 띄는 자리에 둬요.
              </p>
            </div>
          }
          doText="선택적으로 확인하는 보관 폴더·원문 비교·출처 목록에만 Disclosure를 써요."
          dontContent={
            <div className="dsx-full-w">
              <Disclosure
                className="dsd-pad-disclosure"
                summaryClassName="dsd-pad-disclosure-summary"
                panelClassName="dsd-pad-disclosure-panel"
                summary={
                  <>
                    <span>저장 실패 원인 보기</span>
                    <Icon name="chevron-down" size={16} />
                  </>
                }
              >
                <p className="dsd-pad-copy">
                  네트워크 연결이 끊겨 원고가 저장되지 않았어요.
                </p>
              </Disclosure>
            </div>
          }
          dontText="놓치면 안 되는 오류나 경고 메시지를 Disclosure 안에 접어 숨기지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            [
              "키보드 · ARIA",
              "Base UI Collapsible이 type='button', aria-expanded, aria-controls, Enter·Space 토글을 자동으로 처리해요.",
            ],
            [
              "페이지 내 검색",
              "Collapsible.Panel에 keepMounted와 hiddenUntilFound를 붙여 브라우저 찾기(⌘F·Ctrl+F)로 접힌 내용을 찾아 펼칠 수 있어요.",
            ],
            [
              "최소 누름 영역 · 포커스",
              ".disclosure-trigger에 최소 높이 24px과 focus-visible 브랜드 테두리를 보장해요.",
            ],
            [
              "동작 줄이기",
              "prefers-reduced-motion: reduce에서는 머리 줄 전환과 직계 화살표 스프링 회전을 즉시 전환으로 바꿔요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/accordion",
              title: "Accordion",
              description: "같은 모양의 여러 항목을 묶어 하나씩 또는 함께 펼치는 목록",
            },
            {
              route: "components/tabs",
              title: "Tabs",
              description: "접는 보조 정보가 아니라 화면의 주 구역을 전환하는 탭",
            },
            {
              route: "components/callout",
              title: "Callout",
              description: "접어 숨기지 않고 항상 보여 줘야 하는 주의·오류 안내",
            },
            {
              route: "foundations/motion",
              title: "움직임",
              description: "펼치기 화살표 스프링과 동작 줄이기 기준",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "받아쓴 글 원문 비교",
              file: "src/components/SavedTranscript.tsx",
            },
            {
              where: "보관 폴더 트리",
              file: "src/components/MaterialFolders.tsx",
            },
            {
              where: "미팅 기록 상세",
              file: "src/pages/student/MeetingsPage.tsx",
            },
            { where: "PDF 원문 펼치기", file: "src/components/PdfViewer.tsx" },
            {
              where: "웹 검색 출처 펼치기",
              file: "src/pages/assistant/WebGroundedText.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import { Disclosure } from "@/components/ui/disclosure";

<Disclosure summary="지난 미팅 기록" defaultOpen>
  <p>제7차 지도에서 정리한 수정 사항이에요.</p>
</Disclosure>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 5. Hint ───────────────────────── */
function HintDoc() {
  const positions = [
    ["bottom-center", "아래 가운데 (기본)"],
    ["top-center", "위 가운데"],
    ["right-center", "오른쪽 가운데"],
    ["left-center", "왼쪽 가운데"],
    ["bottom-end", "아래 오른쪽 끝"],
  ] as const;

  return (
    <>
      <Preview
        scale={1.25}
        minHeight={280}
        caption="아이콘 버튼에 마우스를 올리거나 Tab으로 초점을 맞추면 350ms 뒤 툴팁이 열려요."
        code={`<Hint label="원고 검색" detail="연구 안의 원고·자료·미팅" shortcut="⌘K">
  <Button size="icon-sm" variant="outline" aria-label="원고 검색">
    <Icon name="search" size={16} />
  </Button>
</Hint>`}
      >
        <div className="dsx-tooltip-stack">
          <div className="dsd-pad-toolbar">
            <Hint
              label="원고 검색"
              detail="연구 안의 원고·자료·미팅"
              shortcut="⌘K"
            >
              <Button size="icon-sm" variant="outline" aria-label="원고 검색">
                <Icon name="search" size={16} />
              </Button>
            </Hint>
            <Hint
              label="받아쓰기 표시"
              detail="중요한 순간에 깃발을 남겨요"
              shortcut="⌘⇧↵"
            >
              <Button
                size="icon-sm"
                variant="outline"
                aria-label="받아쓰기 표시"
              >
                <Icon name="flag" size={16} />
              </Button>
            </Hint>
            <Hint label="교수님께 보내기">
              <Button
                size="icon-sm"
                variant="outline"
                aria-label="교수님께 보내기"
              >
                <Icon name="send" size={16} />
              </Button>
            </Hint>
          </div>
          <div className="dsx-tooltip-bubble" aria-hidden="true">
            <span className="dsx-tooltip-bubble-body">
              <strong>원고 검색</strong>
              <span>연구 안의 원고·자료·미팅</span>
            </span>
            <span className="dsx-tooltip-bubble-kbd">⌘K</span>
          </div>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="Montage Tooltip 위에 ‘이름(label) + 한 줄 요약(detail) + 단축키(shortcut)’ 구조를 고정하고, 앵커를 span으로 감싸 NavLink 등과 안전하게 어울리게 했어요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram">
              <PinRail pins={[1]} align="center" />
              <div className="dsx-tooltip-stack">
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="원고 검색 구성 예시"
                >
                  <Icon name="search" />
                </Button>
                <div className="dsx-tooltip-bubble" aria-hidden="true">
                  <span className="dsx-tooltip-bubble-body">
                    <strong>원고 검색</strong>
                    <span>연구 안의 원고·자료·미팅</span>
                  </span>
                  <span className="dsx-tooltip-bubble-kbd">⌘K</span>
                </div>
              </div>
              <PinRail pins={[2, 3, 4]} position="bottom" align="around" />
            </div>
          }
          parts={[
            "앵커와 기준 버튼(margin-hint-anchor span으로 children을 감싸며, 아이콘 버튼 자체에 aria-label을 꼭 남겨요)",
            "이름(label — 첫 줄. detail이 함께 있으면 font-weight 600으로 굵게 표시해요)",
            "한 줄 요약(detail — 선택, 투명도 0.78의 보조 줄로 역할을 보충해요)",
            "단축키(shortcut — 선택, ⌘K처럼 같은 동작을 실행하는 키 조합을 오른쪽에 붙여요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 Hint(src/components/ui/hint.tsx)가 제공하는 내용 조합, 다섯 가지 position, 감싸는 배치(display) 옵션이에요."
      >
        <PropertyBlock
          title="내용 구성 (label · detail · shortcut)"
          description="각 버튼에 마우스를 올리거나 Tab으로 이동해 enterDelay 350ms · leaveDelay 80ms 동작을 확인해 보세요."
          items={[
            {
              label: "label만",
              node: (
                <Hint label="링크 복사">
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="링크 복사"
                  >
                    <Icon name="link" />
                  </Button>
                </Hint>
              ),
            },
            {
              label: "label + shortcut",
              node: (
                <Hint label="원고 검색" shortcut="⌘K">
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="원고 검색"
                  >
                    <Icon name="search" />
                  </Button>
                </Hint>
              ),
            },
            {
              label: "label + detail + shortcut",
              node: (
                <Hint
                  label="받아쓰기 표시"
                  detail="녹음 중 중요한 문장에 깃발을 남겨요"
                  shortcut="⌘⇧↵"
                >
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="받아쓰기 표시"
                  >
                    <Icon name="flag" />
                  </Button>
                </Hint>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="열리는 방향 (position)"
          description="기본은 bottom-center이며 상단 도구 줄, 좌측 레일, 오른쪽 모서리에 맞춰 다섯 방향 중 하나를 골라요."
          items={positions.map(([pos, detail]) => ({
            label: pos,
            detail,
            node: (
              <Hint label={detail} position={pos}>
                <Button size="sm" variant="outline">
                  {pos}
                </Button>
              </Hint>
            ),
          }))}
        />

        <PropertyBlock
          title="감싸는 배치 (display)"
          description="도구 막대 아이콘 버튼은 inline(기본, inline-flex), 레일이나 메뉴처럼 가로 폭을 채우는 항목은 block을 써요."
          stack
          minHeight={180}
          items={[
            {
              label: 'display="inline" (기본 · inline-flex)',
              node: (
                <Hint label="사이드 창 열기" display="inline">
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="사이드 창 열기"
                  >
                    <Icon name="panel" />
                  </Button>
                </Hint>
              ),
            },
            {
              label: 'display="block" (레일 · 전체 폭 항목)',
              node: (
                <div className="dsx-box-280">
                  <Hint
                    label="미팅"
                    detail="예정된 지도와 지난 받아쓴 글"
                    position="right-center"
                    display="block"
                  >
                    <Button variant="outline" fullWidth>
                      <Icon name="calendar" />
                      미팅
                    </Button>
                  </Hint>
                </div>
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="툴팁을 읽을 수 없어도 아이콘 버튼의 동작을 알 수 있게 버튼 자체에 이름을 붙여요."
      >
        <SubHead>보조 설명 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "아이콘 이름 · 단축키",
              variant: (
                <>
                  <code>Hint</code> (<code>label</code> + <code>shortcut</code>)
                </>
              ),
              count: "아이콘 버튼마다",
              usage: "원고 검색(⌘K), PDF 확대, 사이드 창 열기처럼 글자가 없는 버튼",
            },
            {
              level: "레일 항목 요약",
              variant: (
                <>
                  <code>Hint</code> (<code>detail</code> +{" "}
                  <code>display="block"</code>)
                </>
              ),
              count: "레일 항목마다",
              usage: "좁은 좌측 레일에서 메뉴 이름과 역할을 한 줄 보충할 때",
            },
            {
              level: "항상 보여야 하는 안내",
              variant: (
                <>
                  <code>Field hint</code> · <code>Callout</code>
                </>
              ),
              count: "해당 위치 고정",
              usage: "공개 범위, 파일 크기 제한, 오류처럼 올리지 않아도 읽어야 할 때",
            },
            {
              level: "눌러서 선택하는 창",
              variant: <code>Menu</code>,
              count: "트리거당 1개",
              usage: "팝업 안에 클릭할 버튼이나 링크가 들어가야 할 때",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsx-tooltip-stack">
              <Hint label="원고 검색" shortcut="⌘K">
                <Button size="icon" variant="outline" aria-label="원고 검색">
                  <Icon name="search" />
                </Button>
              </Hint>
              <div className="dsx-tooltip-bubble" aria-hidden="true">
                <span className="dsx-tooltip-bubble-body">
                  <strong>원고 검색</strong>
                </span>
                <span className="dsx-tooltip-bubble-kbd">⌘K</span>
              </div>
            </div>
          }
          doText="아이콘 버튼에 aria-label='원고 검색'을 직접 붙이고 Hint의 label도 같게 맞춰요."
          dontContent={
            <div className="dsd-pad-card">
              <strong className="dsd-pad-card-title">
                aria-label 없는 아이콘 버튼
              </strong>
              <p className="dsd-pad-copy">
                Hint에만 이름을 적으면 터치 화면과 스크린리더에서 버튼 이름이
                비어요.
              </p>
            </div>
          }
          dontText="Hint가 버튼의 접근성 이름을 대신하지 않으므로 아이콘 버튼의 aria-label을 빼지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsx-tooltip-stack">
              <Hint
                label="지금 표시"
                detail="중요한 순간에 깃발을 남겨요"
                shortcut="⌘⇧↵"
              >
                <Button size="icon" variant="outline" aria-label="지금 표시">
                  <Icon name="flag" />
                </Button>
              </Hint>
              <div className="dsx-tooltip-bubble" aria-hidden="true">
                <span className="dsx-tooltip-bubble-body">
                  <strong>지금 표시</strong>
                  <span>중요한 순간에 깃발을 남겨요</span>
                </span>
                <span className="dsx-tooltip-bubble-kbd">⌘⇧↵</span>
              </div>
            </div>
          }
          doText="짧은 동작 이름과 단축키를 350ms 뒤 보조로 알려 줄 때만 써요."
          dontContent={
            <div className="dsd-pad-card">
              <strong className="dsd-pad-card-title">
                툴팁 안에 넣은 중요 경고
              </strong>
              <p className="dsd-pad-copy">
                검토 링크가 오늘 18시에 만료됩니다. 연장하려면 여기를 누르세요.
              </p>
            </div>
          }
          dontText="반드시 읽어야 하는 마감 경고나 눌러야 하는 링크를 Hint 안에 넣지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            [
              "버튼 자체 이름 필수",
              "Hint는 보조 힌트일 뿐이므로 아이콘 버튼 자체에 aria-label을 유지해 툴팁 없이도 동작을 읽혀요.",
            ],
            [
              "열림 · 닫힘 지연",
              "enterDelay={350}ms, leaveDelay={80}ms로 마우스가 스칠 때 불필요하게 깜빡이지 않아요.",
            ],
            [
              "NavLink 안전 래핑",
              "TooltipTrigger 안을 span.margin-hint-anchor로 감싸 라우터 링크의 함수형 className이 깨지지 않게 해요.",
            ],
            [
              "키보드 초점 표시",
              "마우스 호버뿐 아니라 키보드 Tab 초점이 버튼에 닿았을 때도 같은 툴팁을 열어요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/tooltip",
              title: "Tooltip",
              description: "패딩 전체의 툴팁 설계 기준과 Montage Tooltip 개요",
            },
            {
              route: "components/button",
              title: "Button",
              description: "아이콘 전용 버튼 크기(icon-xs~icon-lg)와 aria-label 기준",
            },
            {
              route: "components/menu",
              title: "Menu",
              description: "단순 힌트가 아니라 눌러서 고르는 팝업 메뉴",
            },
            {
              route: "components/callout",
              title: "Callout",
              description: "호버 없이 항상 화면에 보여 줘야 하는 안내와 경고",
            },
          ]}
        />
        <UsedIn
          items={[
            { where: "좌측 연구 레일", file: "src/components/shell/SideRail.tsx" },
            { where: "상단 도구 줄", file: "src/components/shell/TopBar.tsx" },
            {
              where: "원고 서식 도구 막대",
              file: "src/pages/writing/EditorToolbar.tsx",
            },
            {
              where: "원고 머리 도구",
              file: "src/pages/docs/EditorHeader.tsx",
            },
            {
              where: "떠 있는 녹음기",
              file: "src/components/recording/MiniRecorder.tsx",
            },
            { where: "PDF 보기 도구", file: "src/components/PdfViewer.tsx" },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import { Hint } from "@/components/ui/hint";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";

<Hint label="원고 검색" detail="연구 안의 원고·자료" shortcut="⌘K">
  <Button size="icon-sm" variant="outline" aria-label="원고 검색">
    <Icon name="search" size={16} />
  </Button>
</Hint>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 6. Date Field ───────────────────────── */
function DateFieldDoc() {
  const [meetingDt, setMeetingDt] = useState("2026-12-10T14:00");
  const [dueDate, setDueDate] = useState("2026-12-12");
  const [commitLog, setCommitLog] = useState("2026-12-12 (저장 가능)");
  const [cadenceTime, setCadenceTime] = useState("15:30");
  const [emptyDt, setEmptyDt] = useState("");

  return (
    <>
      <Preview
        scale={1.1}
        stack
        minHeight={280}
        caption="달력과 시각 목록에서 값을 바꾸면 저장 형식(YYYY-MM-DDTHH:mm)이 아래에 바로 반영돼요."
        code={`<Field label="미팅 일정">
  <DateTimeField
    label="미팅 일정"
    value={value}
    onChange={setValue}
  />
</Field>`}
      >
        <div className="dsx-stack-md">
          <Field
            label="제8차 논문 지도 일정"
            hint="날짜를 먼저 고르면 시각 칸이 열려요."
          >
            <div className="dsd-pad-datetime-wrap">
              <DateTimeField
                label="제8차 논문 지도 일정"
                value={meetingDt}
                onChange={setMeetingDt}
              />
            </div>
          </Field>
          <div className="dsd-pad-meta-bar">
            <span>저장 문자열 (현지 날짜·시각)</span>
            <code className="dsd-pad-mono">{meetingDt || "(비어 있음)"}</code>
          </div>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="DateField(YYYY.MM.DD 표시 · YYYY-MM-DD 저장)와 TimeField(기본 24시간제 HH:mm)를 DateTimeField가 1.3 : 1 비율(간격 8px)로 묶어요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram is-full">
              <PinRail pins={[1, 2, 3, 4]} align="around" />
              <div className="dsd-pad-datetime-wrap">
                <DateTimeField
                  label="구성 예시 일정"
                  value={meetingDt}
                  onChange={setMeetingDt}
                />
              </div>
            </div>
          }
          parts={[
            "날짜 입력 칸(DateField — 화면은 YYYY.MM.DD로 보이고 저장 값은 YYYY-MM-DD 문자열이에요)",
            "달력 열기 단추(useMontagePickerLabels로 한국어 이름 ‘달력 열기’를 붙여요)",
            "시각 입력 칸(TimeField — 기본 24시간제 HH:mm, 계정 설정에 따라 12시간제로도 표시해요)",
            "시각 목록 열기 단추(날짜가 비어 있으면 먼저 날짜를 고르도록 시각 칸을 비활성화해요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 DateField · TimeField · DateTimeField(src/components/ui/date-field.tsx)의 조합, 크기(size), onCommit 검증, 상태예요."
      >
        <PropertyBlock
          title="세 가지 부품 (DateField · TimeField · DateTimeField)"
          description="날짜만 받으면 DateField, 시각만 받으면 TimeField, 함께 받으면 DateTimeField를 써요. DateField의 onCommit은 1970~2199년 여부(savable)를 함께 알려 줘요."
          stack
          minHeight={300}
          items={[
            {
              label: "DateField (YYYY-MM-DD · onCommit 검증)",
              detail: `최근 확정: ${commitLog}`,
              node: (
                <DateField
                  aria-label="원고 마감일"
                  value={dueDate}
                  onChange={setDueDate}
                  onCommit={(key, savable) =>
                    setCommitLog(
                      key
                        ? `${key} (${savable ? "저장 가능" : "1970~2199년 범위 밖"})`
                        : "비워짐 (저장 가능)",
                    )
                  }
                />
              ),
            },
            {
              label: "TimeField (HH:mm)",
              detail: `저장 값: ${cadenceTime || "(비어 있음)"}`,
              node: (
                <TimeField
                  aria-label="정기 미팅 시각"
                  value={cadenceTime}
                  onChange={setCadenceTime}
                />
              ),
            },
            {
              label: "DateTimeField (날짜 먼저 선택 → 시각 활성화)",
              detail: emptyDt
                ? `저장 값: ${emptyDt}`
                : "날짜를 고르기 전에는 시각 칸이 비활성 상태예요",
              node: (
                <div className="dsd-pad-datetime-wrap">
                  <DateTimeField
                    label="일정 투표 후보"
                    value={emptyDt}
                    onChange={setEmptyDt}
                  />
                </div>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="크기 (size)와 상태 (오류 · 비활성)"
          description="DateField와 TimeField는 large(기본 · 폼용)와 medium(좁은 패널·DateTimeField 내부)을 지원해요."
          stack
          minHeight={280}
          items={[
            {
              label: 'size="large" (폼 기본)',
              node: (
                <DateField
                  size="large"
                  aria-label="큰 날짜 입력"
                  value="2026-12-10"
                  onChange={() => {}}
                />
              ),
            },
            {
              label: 'size="medium" (좁은 패널 · DateTimeField)',
              node: (
                <DateField
                  size="medium"
                  aria-label="중간 날짜 입력"
                  value="2026-12-10"
                  onChange={() => {}}
                />
              ),
            },
            {
              label: "오류 (Field error → aria-invalid)",
              node: (
                <Field
                  label="제출 마감일"
                  error="오늘 이후 날짜를 골라 주세요."
                >
                  <DateField value="2026-11-01" onChange={() => {}} />
                </Field>
              ),
            },
            {
              label: "비활성 (disabled)",
              node: (
                <DateField
                  disabled
                  aria-label="확정된 미팅 날짜"
                  value="2026-12-10"
                  onChange={() => {}}
                />
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="날짜는 YYYY-MM-DD, 시각은 HH:mm 문자열로 저장해요. 날짜와 시각을 함께 받으면 날짜를 먼저 골라요."
      >
        <SubHead>날짜 · 시각 입력 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "날짜만 입력",
              variant: <code>DateField</code>,
              count: "항목당 1개",
              usage: "할 일 기한, 연구 일정처럼 YYYY-MM-DD 날짜만 저장할 때",
            },
            {
              level: "시각만 입력",
              variant: <code>TimeField</code>,
              count: "항목당 1개",
              usage: "정기 미팅 알림 시각처럼 HH:mm 시각만 저장할 때",
            },
            {
              level: "날짜 + 시각 함께",
              variant: <code>DateTimeField</code>,
              count: "일정당 1개",
              usage: "미팅 일정, 일정 투표 후보처럼 날짜를 고른 뒤 시각을 이어 고를 때",
            },
            {
              level: "즉시 저장 기한",
              variant: (
                <>
                  <code>DateField</code> + <code>onCommit</code>
                </>
              ),
              count: "상세 패널 1개",
              usage: "항목 상세에서 키보드로 연도를 치는 중간값이 바로 저장되지 않게 막을 때",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsd-pad-card">
              <strong className="dsd-pad-card-title">
                onCommit(value, savable)으로 확정 시 저장
              </strong>
              <p className="dsd-pad-copy">
                달력 선택 · 포커스 이탈 · Enter 때만 1970~2199년 유효 날짜를
                저장해요.
              </p>
            </div>
          }
          doText="즉시 저장되는 기한 칸은 onCommit과 savable 검사로 덜 쓴 연도(0020 등) 저장을 막아요."
          dontContent={
            <div className="dsd-pad-card">
              <strong className="dsd-pad-card-title">
                onChange마다 서버 저장
              </strong>
              <p className="dsd-pad-copy">
                연도 ‘2026’을 치는 도중 ‘0020-12-03’이 그대로 저장돼 기한이
                어긋나요.
              </p>
            </div>
          }
          dontText="키보드 입력 중간마다 onChange로 바로 저장하거나 날짜를 UTC로 변환해 하루를 어긋나게 두지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-pad-datetime-wrap">
              <DateTimeField
                label="미팅 후보"
                value=""
                onChange={() => {}}
              />
            </div>
          }
          doText="날짜와 시각을 함께 받을 때는 DateTimeField로 날짜를 먼저 고른 뒤 시각을 입력하게 해요."
          dontContent={
            <div className="dsx-full-w">
              <Input
                aria-label="직접 치는 날짜 예시"
                defaultValue="12/10 오후 두시"
              />
            </div>
          }
          dontText="날짜와 시각을 자유 텍스트 Input으로 받아 형식이 제각각 쌓이게 두지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            [
              "한국어 팝업 · 단추 이름",
              "useMontagePickerLabels가 ‘달력 열기’, ‘시각 목록 열기’, ‘이전 달’, ‘다음 달’, ‘날짜 고르기’ 등으로 Montage 영어 이름을 자동 치환해요.",
            ],
            [
              "날짜 · 시각 구분 이름",
              "DateTimeField가 label을 받아 ‘{label} 날짜’와 ‘{label} 시각’으로 각 칸의 aria-label을 자동으로 붙여요.",
            ],
            [
              "오류 상태 반영",
              "aria-invalid가 참이면 Montage status='negative'로 시각·낭독 오류 상태를 함께 알려요.",
            ],
            [
              "키보드 확정",
              "달력 선택뿐 아니라 키보드 입력 뒤 Enter나 포커스 이동(onBlur)으로도 onCommit이 실행돼요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/input",
              title: "Input & Field",
              description: "DateField를 라벨·도움말·오류 메시지와 묶는 Field 틀",
            },
            {
              route: "components/compact-select",
              title: "Compact Select",
              description: "항목 상세 사이드 창에서 DateField와 함께 쓰는 32px 선택 상자",
            },
            {
              route: "components/select",
              title: "Select",
              description: "48px 폼 높이에 맞추는 일반 선택 상자(Choice)",
            },
            {
              route: "patterns/meeting-record",
              title: "미팅 기록 패턴",
              description: "미팅 일정 설정부터 녹음·정리까지 이어지는 흐름",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "항목 상세 마감일 (DateField)",
              file: "src/components/item-detail/ItemDetail.tsx",
            },
            {
              where: "일정 투표 후보 (DateTimeField)",
              file: "src/components/meetings/PollCreate.tsx",
            },
            {
              where: "연구 일정·마일스톤 (DateField)",
              file: "src/pages/PlanningPage.tsx",
            },
            {
              where: "정기 미팅 시각 설정 (TimeField)",
              file: "src/pages/settings/MeetingCadenceSection.tsx",
            },
            {
              where: "연구 설정 (DateField)",
              file: "src/pages/SettingsPage.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import {
  DateField,
  DateTimeField,
} from "@/components/ui/date-field";

<DateField
  aria-label="마감일"
  value={dueDate}
  onChange={setDueDate}
  onCommit={(next, savable) => {
    if (savable) saveDueDate(next);
  }}
/>

<DateTimeField
  label="미팅 일정"
  value={meetingAt}
  onChange={setMeetingAt}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 7. Compact Select ───────────────────────── */
const STATUS_OPTIONS = [
  { value: "todo", label: "시작 전" },
  { value: "doing", label: "진행 중" },
  { value: "review", label: "검토 요청" },
];

const RECORD_OPTIONS = [
  { value: "m7", label: "제7차 미팅 · 선행연구 비교 기준" },
  { value: "m6", label: "제6차 미팅 · 연구 방법론 논의" },
  { value: "d2", label: "원고 · 2장 선행연구 초안" },
  { value: "f1", label: "교수님 서면 피드백 · 표 2-1 출처" },
  { value: "q1", label: "인터뷰 질문지 v2" },
  { value: "r1", label: "참고문헌 비교표 (18편)" },
];

function CompactSelectDoc() {
  const [status, setStatus] = useState("doing");
  const [record, setRecord] = useState("m7");
  const [emptyVal, setEmptyVal] = useState("");

  return (
    <>
      <Preview
        scale={1.1}
        stack
        minHeight={280}
        caption="연결 기록(6개 이상)을 열어 ‘ㅁㅌ’처럼 초성으로 미팅 기록을 찾아 보세요."
        code={`<CompactSelect
  label="진행 상태"
  value={status}
  onChange={setStatus}
  options={statusOptions}
  fullWidth
/>
<CompactCombobox
  label="연결한 기록"
  value={record}
  onChange={setRecord}
  options={recordOptions}
  fullWidth
/>`}
      >
        <div className="dsd-pad-card">
          <div className="dsd-pad-card-head">
            <strong className="dsd-pad-card-title">
              할 일 상세 · 7-2 표 2-1 출처 보강
            </strong>
            <Badge tone="active">32px 밀도</Badge>
          </div>
          <div className="dsd-pad-panel-row">
            <span className="dsd-pad-panel-label">상태</span>
            <CompactSelect
              label="진행 상태"
              value={status}
              onChange={setStatus}
              options={STATUS_OPTIONS}
              fullWidth
            />
          </div>
          <div className="dsd-pad-panel-row">
            <span className="dsd-pad-panel-label">연결 기록</span>
            <CompactCombobox
              label="연결한 기록"
              value={record}
              onChange={setRecord}
              options={RECORD_OPTIONS}
              fullWidth
            />
          </div>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="트리거는 높이 32px 불투명 상자, 열리는 목록은 보통 유리 면이에요. 콤보박스 안의 검색 줄만 불투명으로 남겨 입력 대비를 지켜요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram is-full">
              <PinRail pins={[1, 2]} />
              <CompactCombobox
                label="구성 예시 선택"
                value={record}
                onChange={setRecord}
                options={RECORD_OPTIONS}
                fullWidth
              />
              <PinRail pins={[3]} position="bottom" align="center" />
            </div>
          }
          parts={[
            "트리거 상자(최소 높이 32px · radius 8px, 현재 값 말줄임과 오른쪽 14px 화살표로 열리면 180도 회전해요)",
            "초성 검색 줄(CompactCombobox 항목 6개 이상 또는 searchable=true일 때 상단에 불투명 검색 칸이 열려요)",
            "유리 목록과 체크 표시(최소 160px · 최대 320px · 최대 높이 260px, 선택한 항목에 브랜드 색과 14px 체크를 표시해요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 CompactSelect와 CompactCombobox(src/components/ui/compact-select.tsx)가 제공하는 검색 자동화, 너비(fullWidth), 빈 값과 비활성 상태예요."
      >
        <PropertyBlock
          title="부품 구분 (CompactSelect · CompactCombobox)"
          description="항목이 적으면 CompactSelect, 6개 이상이거나 검색이 필요하면 CompactCombobox를 써요. searchable로 검색 칸 표시를 직접 정할 수도 있어요."
          stack
          minHeight={240}
          items={[
            {
              label: "CompactSelect (항목 3개 · 빠른 선택)",
              detail: "Radix Select 기반 · 빈 문자열 값도 안전 변환",
              node: (
                <CompactSelect
                  label="문서 상태"
                  value={status}
                  onChange={setStatus}
                  options={STATUS_OPTIONS}
                  fullWidth
                />
              ),
            },
            {
              label: "CompactCombobox (항목 6개 · 자동 초성 검색)",
              detail: "기본 options.length >= 6일 때 검색 칸 표시 (‘ㅁㅌ’ 입력 가능)",
              node: (
                <CompactCombobox
                  label="연결할 기록 찾기"
                  value={record}
                  onChange={setRecord}
                  options={RECORD_OPTIONS}
                  fullWidth
                />
              ),
            },
            {
              label: "CompactCombobox (searchable={false})",
              detail: "검색 칸 없이 팝오버 목록만 표시",
              node: (
                <CompactCombobox
                  label="짧은 상태 선택"
                  value={status}
                  onChange={setStatus}
                  options={STATUS_OPTIONS}
                  searchable={false}
                  fullWidth
                />
              ),
            },
          ]}
        />

        <PropertyBlock
          title="너비와 상태 (fullWidth · placeholder · disabled)"
          description="기본은 내용 너비에 맞추고, 사이드 창 행을 채울 때는 fullWidth를 켜요."
          stack
          minHeight={240}
          items={[
            {
              label: "fullWidth={false} (기본 · 내용 너비)",
              node: (
                <div className="dsx-inline-row">
                  <CompactSelect
                    label="내용 너비 선택"
                    value={status}
                    onChange={setStatus}
                    options={STATUS_OPTIONS}
                  />
                </div>
              ),
            },
            {
              label: "placeholder (빈 값)",
              node: (
                <CompactSelect
                  label="연결할 기록"
                  placeholder="연결할 기록 고르기"
                  value={emptyVal}
                  onChange={setEmptyVal}
                  options={STATUS_OPTIONS}
                  fullWidth
                />
              ),
            },
            {
              label: "disabled (opacity 0.55)",
              node: (
                <CompactSelect
                  disabled
                  label="잠긴 상태"
                  value="review"
                  onChange={() => {}}
                  options={STATUS_OPTIONS}
                  fullWidth
                />
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="항목이 적으면 CompactSelect, 검색이 필요하면 CompactCombobox를 써요."
      >
        <SubHead>선택 상자 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "사이드 창 짧은 선택",
              variant: <code>CompactSelect</code>,
              count: "패널 행당 1개",
              usage: "32px 밀도 사이드 창·도구 막대에서 5개 이하 항목을 고를 때",
            },
            {
              level: "사이드 창 긴 목록 · 검색",
              variant: <code>CompactCombobox</code>,
              count: "패널 행당 1개",
              usage: "항목이 6개 이상이거나 초성 검색으로 미팅·원고를 찾아 연결할 때",
            },
            {
              level: "폼 · 목록 필터 선택",
              variant: <code>Select (Choice)</code>,
              count: "칸당 1개",
              usage: "48px 폼 입력 줄이나 40px 목록 도구 줄에 높이를 맞출 때",
            },
            {
              level: "행동 실행 메뉴",
              variant: <code>Menu</code>,
              count: "트리거당 1개",
              usage: "값을 저장하는 게 아니라 복제·삭제 같은 행동을 바로 실행할 때",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsx-box-280">
              <CompactCombobox
                label="연결 미팅 검색"
                value={record}
                onChange={setRecord}
                options={RECORD_OPTIONS}
                fullWidth
              />
            </div>
          }
          doText="미팅·원고 연결처럼 항목이 계속 늘어나는 선택 칸에는 초성 검색이 되는 CompactCombobox를 써요."
          dontContent={
            <div className="dsx-box-280">
              <CompactSelect
                label="긴 목록 일반 선택"
                value={record}
                onChange={setRecord}
                options={RECORD_OPTIONS}
                fullWidth
              />
            </div>
          }
          dontText="항목이 많은 기록 목록을 검색 없는 CompactSelect에 넣어 길게 스크롤하게 두지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-pad-card">
              <div className="dsd-pad-panel-row">
                <span className="dsd-pad-panel-label">사이드 창</span>
                <CompactSelect
                  label="사이드 창 상태"
                  value={status}
                  onChange={setStatus}
                  options={STATUS_OPTIONS}
                  fullWidth
                />
              </div>
            </div>
          }
          doText="사이드 창과 도구 막대처럼 32px 밀도가 필요한 곳에만 CompactSelect를 써요."
          dontContent={
            <div className="dsd-pad-mismatch-row">
              <Input
                fieldSize="large"
                aria-label="48px 폼 입력"
                defaultValue="제7차 미팅"
              />
              <CompactSelect
                label="높이가 어긋난 선택"
                value={status}
                onChange={setStatus}
                options={STATUS_OPTIONS}
              />
            </div>
          }
          dontText="48px 폼 입력 옆에 32px CompactSelect를 섞어 줄 높이가 어긋나게 두지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            [
              "보이는 글자 포함 이름",
              "두 부품 모두 aria-label을 ‘{label}, {현재 값}’으로 조합해 스크린리더와 음성 명령이 보이는 글자와 일치해요.",
            ],
            [
              "Esc 키 전파 차단",
              "CompactCombobox는 Escape 키의 상위 전파를 막아 대화상자 안에서 목록만 닫히고 대화상자가 같이 닫히지 않아요.",
            ],
            [
              "한글 초성 검색 · 역할",
              "CompactCombobox 트리거는 role='combobox'·aria-expanded를 제공하고 es-hangul commandFilter로 초성 검색을 지원해요.",
            ],
            [
              "동작 · 투명도 줄이기",
              "prefers-reduced-motion에서는 팝업 열림과 화살표 회전을, prefers-reduced-transparency에서는 유리 흐림을 꺼요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/select",
              title: "Select",
              description: "48px 폼과 40px 목록 필터용 선택 상자(Choice)",
            },
            {
              route: "components/menu",
              title: "Menu",
              description: "값 저장 대신 행동을 바로 실행하는 유리 메뉴",
            },
            {
              route: "components/search-field",
              title: "Search Field",
              description: "목록 위 도구 줄에서 검색어 입력과 지우기를 제공하는 칸",
            },
            {
              route: "foundations/material",
              title: "유리 재질",
              description: "열린 선택 목록의 보통 유리와 검색 줄 불투명 기준",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "항목 상세 상태·기록 연결 (CompactSelect · CompactCombobox)",
              file: "src/components/item-detail/ItemDetail.tsx",
            },
            {
              where: "기록 패널 연결 선택 (CompactCombobox)",
              file: "src/components/log/LogPanel.tsx",
            },
            {
              where: "참고문헌 정렬·분류 (CompactSelect)",
              file: "src/components/materials/ReferenceLibrary.tsx",
            },
            {
              where: "논문 검색 필터 (CompactSelect)",
              file: "src/components/materials/ScholarSearch.tsx",
            },
            {
              where: "인용 근거 선택 (CompactSelect)",
              file: "src/components/citations/SupportSection.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import {
  CompactCombobox,
  CompactSelect,
} from "@/components/ui/compact-select";

<CompactSelect
  label="문서 상태"
  value={status}
  onChange={setStatus}
  options={[
    { value: "draft", label: "초안" },
    { value: "review", label: "검토 요청" },
  ]}
  fullWidth
/>

<CompactCombobox
  label="연결한 미팅 기록"
  value={meetingId}
  onChange={setMeetingId}
  options={meetingOptions}
  fullWidth
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 8. File Upload ───────────────────────── */
type DemoUploadItem = {
  id: string;
  name: string;
  size: number;
  kind: "progress" | "done";
  percent: number;
};

function FileUploadDoc() {
  const [uploads, setUploads] = useState<DemoUploadItem[]>([
    {
      id: "done-1",
      name: "2장_선행연구_초안.pdf",
      size: 2480000,
      kind: "done",
      percent: 100,
    },
    {
      id: "prog-1",
      name: "제7차_지도_참고논문.pdf",
      size: 3240000,
      kind: "progress",
      percent: 60,
    },
  ]);
  const [retryState, setRetryState] = useState<"failed" | "progress" | "done">(
    "failed",
  );
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current) window.clearTimeout(timer);
    };
  }, []);

  const schedule = (fn: () => void, delay: number) => {
    const id = window.setTimeout(fn, delay);
    timersRef.current.push(id);
  };

  const simulatePick = () => {
    const id = `sim-${Date.now()}`;
    setUploads((prev) => [
      {
        id,
        name: "인터뷰_질문지_v2.pdf",
        size: 1640000,
        kind: "progress",
        percent: 35,
      },
      ...prev.slice(0, 2),
    ]);
    schedule(() => {
      setUploads((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, percent: 80 } : item,
        ),
      );
    }, 450);
    schedule(() => {
      setUploads((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, kind: "done", percent: 100 } : item,
        ),
      );
    }, 950);
  };

  const simulateRetry = () => {
    setRetryState("progress");
    schedule(() => setRetryState("done"), 700);
  };

  return (
    <>
      <Preview
        stack
        minHeight={300}
        caption="‘파일 고르기’를 누르면 실제 네트워크 없이 가상 PDF 올리기 진행(35% → 80% → 완료)을 체험할 수 있어요."
        code={`<FileDropzone
  {...drop.getRootProps()}
  label="PDF 원고 올리기"
  hint="PDF 파일만 올릴 수 있어요 (최대 500MB)"
  onPick={drop.open}
  dragging={drop.isDragActive}
>
  <input {...drop.getInputProps()} />
</FileDropzone>
<FileUploadRow
  name="2장_선행연구_초안.pdf"
  size={2480000}
  state={{ kind: "progress", label: "올리는 중", percent: 60 }}
/>`}
      >
        <div className="dsx-stack-md">
          <FileDropzone
            label="PDF 원고 올리기"
            hint="PDF 파일만 올릴 수 있어요 (최대 500MB · 미리보기용 가상 올리기)"
            onPick={simulatePick}
          />
          <div className="dsx-stack-sm">
            {uploads.map((item) => (
              <FileUploadRow
                key={item.id}
                name={item.name}
                size={item.size}
                state={
                  item.kind === "done"
                    ? { kind: "done", label: "올리기 완료" }
                    : {
                        kind: "progress",
                        label: "올리는 중",
                        percent: item.percent,
                      }
                }
                onRemove={() =>
                  setUploads((prev) => prev.filter((row) => row.id !== item.id))
                }
              />
            ))}
          </div>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="FileDropzone으로 파일을 받고, 선택된 각 파일은 FileUploadRow 한 줄로 이름·크기·진행·실패 복구를 보여 줘요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-side">
              <div className="dsx-stack-sm">
                <FileDropzone
                  compact
                  label="참고문헌 PDF 올리기"
                  hint="PDF만 가능 · 최대 500MB"
                  onPick={simulatePick}
                />
                <FileUploadRow
                  name="선행연구_요약.pdf"
                  size={1840000}
                  state={{
                    kind: "failed",
                    error: "연결이 잠시 끊겨 올리지 못했어요.",
                    retry: { onClick: simulatePick },
                  }}
                  onRemove={() => {}}
                />
              </div>
              <PinCol pins={[1, 2, 3]} />
            </div>
          }
          parts={[
            "끌어 놓기 영역(FileDropzone — 점선 테두리, 제목 label, 제약 설명 hint, ‘파일 고르기’ 버튼)",
            "파일 정보와 행동 줄(FileUploadRow — 파일 아이콘 18px, 말줄임 파일명, KB/MB 크기, 진행 막대 48×4px·다시 시도·빼기 X 버튼)",
            "실패 이유 줄(state.kind='failed'일 때 행 아래 전체 폭으로 role='alert' 오류 문구를 표시해요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 FileDropzone과 FileUploadRow(src/components/ui/file-upload.tsx)가 제공하는 배치(compact), 드래그·비활성, 4가지 업로드 상태예요."
      >
        <PropertyBlock
          title="FileDropzone 형태와 상태 (기본 · compact · dragging · disabled)"
          description="기본은 세로 중앙 배치(패딩 20×16px), compact는 높이 48px 한 줄 배치예요."
          stack
          minHeight={300}
          items={[
            {
              label: "기본 (세로 중앙 · 패딩 20×16px)",
              node: (
                <FileDropzone
                  label="원고 PDF 끌어 놓기"
                  hint="PDF 파일만 올릴 수 있어요 (최대 500MB)"
                  onPick={simulatePick}
                />
              ),
            },
            {
              label: "compact={true} (높이 48px 한 줄)",
              node: (
                <FileDropzone
                  compact
                  label="PDF 첨부"
                  hint="최대 500MB"
                  onPick={simulatePick}
                />
              ),
            },
            {
              label: "dragging={true} (파일 끌어온 강조)",
              node: (
                <FileDropzone
                  dragging
                  label="여기에 놓아 올리기"
                  hint="놓은 파일은 바로 형식과 크기를 확인해요."
                  onPick={simulatePick}
                />
              ),
            },
            {
              label: "disabled={true} (올리기 중 잠금)",
              node: (
                <FileDropzone
                  disabled
                  compact
                  label="올리기 진행 중"
                  hint="끝난 뒤 새 파일을 고를 수 있어요."
                  onPick={() => {}}
                />
              ),
            },
          ]}
        />

        <PropertyBlock
          title="FileUploadRow 상태 (status · progress · done · failed)"
          description="size는 1MB 이상이면 X.XMB, 미만이면 KB로 자동 변환해요. failed 행의 ‘다시 시도’를 눌러 복구 흐름을 확인해 보세요."
          stack
          minHeight={300}
          items={[
            {
              label: 'kind: "status" (대기)',
              node: (
                <FileUploadRow
                  name="표_2-1_출처목록.pdf"
                  size={420000}
                  state={{ kind: "status", label: "대기 중" }}
                  onRemove={() => {}}
                />
              ),
            },
            {
              label: 'kind: "progress" (48×4px 진행 막대 + %)',
              node: (
                <FileUploadRow
                  name="제7차_지도_참고논문.pdf"
                  size={3240000}
                  state={{ kind: "progress", label: "올리는 중", percent: 65 }}
                />
              ),
            },
            {
              label: 'kind: "done" (완료 체크)',
              node: (
                <FileUploadRow
                  name="2장_선행연구_초안.pdf"
                  size={2480000}
                  state={{ kind: "done", label: "올리기 완료" }}
                  onRemove={() => {}}
                />
              ),
            },
            {
              label: 'kind: "failed" (이유 + 다시 시도)',
              node: (
                <FileUploadRow
                  name="스캔본_부록.pdf"
                  size={8600000}
                  state={
                    retryState === "failed"
                      ? {
                          kind: "failed",
                          error: "연결이 끊겨 올리지 못했어요. 다시 시도해 주세요.",
                          retry: { onClick: simulateRetry },
                        }
                      : retryState === "progress"
                        ? { kind: "progress", label: "다시 올리는 중", percent: 50 }
                        : { kind: "done", label: "올리기 완료" }
                  }
                  onRemove={
                    retryState === "done"
                      ? () => setRetryState("failed")
                      : undefined
                  }
                />
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="고르기와 끌어 놓기는 같은 검증을 거쳐요. 실패한 파일에는 이유와 다시 시도 동작을 붙여요."
      >
        <SubHead>파일 올리기 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "자료 올리기 주 영역",
              variant: <code>FileDropzone</code>,
              count: "화면당 1개",
              usage: "글·자료 목록, 빠른 PDF 올리기처럼 파일 선택이 핵심인 자리",
            },
            {
              level: "좁은 폼 안 한 줄 올리기",
              variant: (
                <>
                  <code>FileDropzone</code> (<code>compact</code>)
                </>
              ),
              count: "폼 칸당 1개",
              usage: "대화상자나 사이드 창에서 높이 48px 한 줄로 파일을 받을 때",
            },
            {
              level: "파일별 상태 · 복구",
              variant: <code>FileUploadRow</code>,
              count: "파일당 1행",
              usage: "선택된 파일의 이름·크기·진행률·완료·실패 이유와 다시 시도 표시",
            },
            {
              level: "공통 검증 훅",
              variant: <code>useFileDrop</code>,
              count: "드롭존당 1개",
              usage: "파일 고르기와 끌어 놓기가 같은 형식·500MB 용량 검증을 거치도록 연결",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsx-full-w">
              <FileUploadRow
                name="참고논문_스캔.pdf"
                size={6100000}
                state={{
                  kind: "failed",
                  error: "연결이 끊겨 올리지 못했어요.",
                  retry: { onClick: () => {} },
                }}
                onRemove={() => {}}
              />
            </div>
          }
          doText="실패한 파일은 목록에 남겨 두고 원인 한 줄과 ‘다시 시도’ 버튼을 함께 제공해요."
          dontContent={
            <div className="dsd-pad-card">
              <strong className="dsd-pad-card-title">
                실패 직후 사라진 파일 행
              </strong>
              <p className="dsd-pad-copy">
                오류 토스트만 잠깐 띄우고 파일을 지우면 다시 처음부터 골라야
                해요.
              </p>
            </div>
          }
          dontText="올리기가 실패한 파일을 조용히 지우거나 원인 없는 ‘실패’ 문구만 띄우지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsx-full-w">
              <FileDropzone
                compact
                label="PDF 올리기"
                hint="PDF만 가능 · 최대 500MB"
                onPick={() => {}}
              />
            </div>
          }
          doText="파일을 고르기 전에 hint로 허용 형식과 최대 크기(500MB)를 먼저 알려 줘요."
          dontContent={
            <div className="dsx-full-w">
              <FileDropzone
                compact
                label="파일 올리기"
                hint="파일을 선택해 주세요."
                onPick={() => {}}
              />
            </div>
          }
          dontText="형식과 용량 제한을 숨겨 두었다가 고른 뒤에야 오류를 띄우지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            [
              "제약 설명 연결",
              "FileDropzone이 ‘파일 고르기’ 버튼에 aria-describedby로 hint 문구를 자동으로 연결해요.",
            ],
            [
              "진행 · 오류 낭독",
              "progress·done 상태는 role='status'로, failed 오류 문구는 role='alert'로 스크린리더에 즉시 알려요.",
            ],
            [
              "빼기 버튼 · 숨김 입력 이름",
              "onRemove 버튼은 ‘{파일명} 빼기’, useFileDrop의 파일 입력은 ‘파일 올리기’ 한국어 aria-label을 붙여요.",
            ],
            [
              "동작 줄이기",
              "FileDropzone과 안쪽 ProgressIndicator 모두 prefers-reduced-motion: reduce에서 전환을 꺼요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "patterns/file-upload",
              title: "파일 올리기 흐름",
              description: "파일 선택부터 검증·대기열·실패 복구까지의 전체 화면 패턴",
            },
            {
              route: "components/progress-circle",
              title: "Progress Circle",
              description: "좁은 자리에서 원형 호로 진행률을 보여 주는 표시",
            },
            {
              route: "components/spinner",
              title: "Spinner",
              description: "진행률을 알 수 없는 짧은 준비 대기 표시",
            },
            {
              route: "components/callout",
              title: "Callout",
              description: "여러 파일에 걸친 공통 제약이나 용량 안내",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "글·자료 목록 올리기 (FileDropzone)",
              file: "src/pages/docs/DocsPage.tsx",
            },
            {
              where: "자료 올리기 칸 (FileDropzone · FileUploadRow)",
              file: "src/pages/student/MaterialUploadField.tsx",
            },
            {
              where: "빠른 PDF 올리기 (FileDropzone · FileUploadRow)",
              file: "src/pages/student/QuickPdfUpload.tsx",
            },
            {
              where: "올리기 대기열 (FileUploadRow)",
              file: "src/components/materials/UploadQueueTray.tsx",
            },
            {
              where: "연구 도우미 첨부 (FileUploadRow)",
              file: "src/pages/ResearchAssistant.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import {
  FileDropzone,
  FileUploadRow,
} from "@/components/ui/file-upload";
import { useFileDrop } from "@/lib/use-file-drop";

const drop = useFileDrop({
  onSelect: handleFile,
  onError: setError,
  noClick: true,
  noKeyboard: true,
});

<FileDropzone
  {...drop.getRootProps()}
  label="PDF 원고 올리기"
  hint="PDF 파일만 올릴 수 있어요 (최대 500MB)"
  onPick={drop.open}
  dragging={drop.isDragActive}
>
  <input {...drop.getInputProps()} />
</FileDropzone>

<FileUploadRow
  name={file.name}
  size={file.size}
  state={{ kind: "progress", label: "올리는 중", percent: 60 }}
  onRemove={() => removeFile(file.id)}
/>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 9. Dialog Footer ───────────────────────── */
function DialogFooterDoc() {
  return (
    <>
      <Preview
        scale={1.1}
        stack
        minHeight={280}
        caption="왼쪽에는 결정에 필요한 한 줄 설명(caption), 오른쪽 끝에는 [취소][주 행동] 순서로 배치해요."
        code={`<DialogFooter caption="보낸 설명과 원고 버전이 함께 저장돼요.">
  <Button type="button" variant="outline" onClick={close}>취소</Button>
  <Button type="submit">교수님께 보내기</Button>
</DialogFooter>`}
      >
        <div className="dsd-pad-card">
          <div className="dsd-pad-card-head">
            <strong className="dsd-pad-card-title">교수님께 보내기</strong>
            <span className="dsd-pad-muted">대화상자 하단 예시</span>
          </div>
          <p className="dsd-pad-copy">
            2장 선행연구 초안(v3)과 지난번 말씀 되짚기 첫 장을 검토 요청으로
            보내요.
          </p>
          <DialogFooter caption="보낸 설명과 원고 버전이 함께 저장돼요.">
            <Button variant="outline" size="sm">
              취소
            </Button>
            <Button size="sm">교수님께 보내기</Button>
          </DialogFooter>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="Montage ActionArea(compact) 위에 마진 대화상자 간격 규칙(본문 아래 24px, 설명↔버튼 12px, 버튼 사이 8px)을 입혔어요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-diagram is-full">
              <div className="dsd-pad-footer-pins" aria-hidden="true">
                <span className="dsx-pin-tag">
                  <b>1</b>
                </span>
                <div className="dsd-pad-footer-pins-end">
                  <span className="dsx-pin-tag">
                    <b>2</b>
                  </span>
                  <span className="dsx-pin-tag">
                    <b>3</b>
                  </span>
                </div>
              </div>
              <div className="dsd-pad-card">
                <DialogFooter caption="이 연구 구성원만 볼 수 있어요.">
                  <Button variant="outline" size="sm">
                    취소
                  </Button>
                  <Button size="sm">저장</Button>
                </DialogFooter>
              </div>
            </div>
          }
          parts={[
            "왼쪽 설명(caption — 저장 위치·보존 여부처럼 결정 직전에 확인할 한 문장, 600px 이하에서는 버튼 위로 올라가요)",
            "보조 행동 버튼(variant='outline' 취소·이전, 주 행동 왼쪽에 두고 버튼 간격은 8px이에요)",
            "주 행동 버튼(맨 오른쪽 마지막 위치, 대화상자당 하나만 default 또는 파괴 작업일 때 destructive를 써요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 DialogFooter(src/components/ui/dialog.tsx · dialog-footer.css)의 caption 유무, 버튼 개수, 위험 행동, 600px 이하 반응형 배치예요."
      >
        <PropertyBlock
          title="조합 변형 (기본 · caption · 버튼 3개 · 위험 행동)"
          description="ActionArea(compact, background=false)를 쓰므로 바깥 여백은 대화상자 틀이 잡아요."
          stack
          minHeight={320}
          items={[
            {
              label: "기본 [취소][주 행동]",
              node: (
                <div className="dsd-pad-card">
                  <DialogFooter>
                    <Button variant="outline" size="sm">
                      취소
                    </Button>
                    <Button size="sm">저장</Button>
                  </DialogFooter>
                </div>
              ),
            },
            {
              label: "caption 포함 (저장 위치 · 보존 안내)",
              node: (
                <div className="dsd-pad-card">
                  <DialogFooter caption="보낸 설명과 당시 원고가 그대로 보존돼요.">
                    <Button variant="outline" size="sm">
                      취소
                    </Button>
                    <Button size="sm">교수님께 보내기</Button>
                  </DialogFooter>
                </div>
              ),
            },
            {
              label: "버튼 3개 (600px 이하에서 첫 버튼이 윗줄 전체)",
              node: (
                <div className="dsd-pad-card">
                  <DialogFooter>
                    <Button variant="ghost" size="sm">
                      초안만 저장
                    </Button>
                    <Button variant="outline" size="sm">
                      취소
                    </Button>
                    <Button size="sm">교수님께 보내기</Button>
                  </DialogFooter>
                </div>
              ),
            },
            {
              label: "위험 행동 (destructive)",
              node: (
                <div className="dsd-pad-card">
                  <DialogFooter caption="휴지통에서 다시 복원할 수 있어요.">
                    <Button variant="outline" size="sm">
                      취소
                    </Button>
                    <Button variant="destructive" size="sm">
                      휴지통으로 옮기기
                    </Button>
                  </DialogFooter>
                </div>
              ),
            },
          ]}
        />

        <PropertyBlock
          title="좁은 화면 배치 (600px 이하)"
          description="dialog-footer.css의 600px 규칙으로 설명은 버튼 위로 이동하고, 버튼들은 같은 너비로 가로를 채워요."
          minHeight={200}
          items={[
            {
              label: "600px 이하 2버튼 배치 모형",
              detail: "설명 위 · 버튼 1 : 1 균등 분할",
              node: (
                <div className="dsd-pad-footer-narrow">
                  <span className="dsd-pad-muted">
                    보낸 설명과 원고 버전이 함께 저장돼요.
                  </span>
                  <div className="dsd-pad-footer-narrow-btns">
                    <Button variant="outline" size="sm" fullWidth>
                      취소
                    </Button>
                    <Button size="sm" fullWidth>
                      보내기
                    </Button>
                  </div>
                </div>
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="주 행동을 마지막에 배치하고, 저장 위치처럼 결정에 필요한 정보만 짧게 남겨요."
      >
        <SubHead>하단 행동 줄 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "기본 대화상자 하단",
              variant: <code>DialogFooter</code>,
              count: "대화상자당 1개",
              usage: "입력·편집 대화상자 맨 아래에 [취소][주 행동]을 오른쪽 정렬할 때",
            },
            {
              level: "결정 전 한 줄 안내",
              variant: (
                <>
                  <code>DialogFooter</code> + <code>caption</code>
                </>
              ),
              count: "필요할 때 1줄",
              usage: "저장 위치, 공개 범위, 원고 보존처럼 누르기 직전 확인할 사실이 있을 때",
            },
            {
              level: "단순 예/아니오 확인",
              variant: <code>ConfirmDialog</code>,
              count: "화면당 1개",
              usage: "입력 칸 없이 짧은 확인 질문만 물을 때(useConfirm 사용)",
            },
            {
              level: "도구 전환 묶음",
              variant: <code>ButtonGroup</code>,
              count: "도구 막대당 1개",
              usage: "완료·취소가 아니라 확대·축소나 서식 도구를 묶을 때",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsd-pad-card">
              <DialogFooter caption="연구 구성원에게 바로 공유돼요.">
                <Button variant="outline" size="sm">
                  취소
                </Button>
                <Button size="sm">미팅 잡기</Button>
              </DialogFooter>
            </div>
          }
          doText="취소(outline)를 왼쪽에, 주 행동(default)을 맨 오른쪽 마지막에 두고 caption은 한 문장으로 줄여요."
          dontContent={
            <div className="dsd-pad-card">
              <DialogFooter>
                <Button size="sm">미팅 잡기</Button>
                <Button size="sm">취소</Button>
              </DialogFooter>
            </div>
          }
          dontText="주 행동을 왼쪽에 두거나 진한 파란 주 버튼을 나란히 놓지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsd-pad-card">
              <DialogFooter caption="원본 PDF는 비공개 저장소에 보관돼요.">
                <Button variant="outline" size="sm">
                  취소
                </Button>
                <Button size="sm">올리기</Button>
              </DialogFooter>
            </div>
          }
          doText="결정에 직접 영향을 주는 저장 위치·공개 범위만 caption에 짧게 적어요."
          dontContent={
            <div className="dsd-pad-card">
              <DialogFooter caption="파일은 최대 500MB까지 가능하며 올린 뒤에는 연구 설정에서 이름을 바꿀 수 있고 휴지통으로 옮기면 언제든 복원할 수 있습니다.">
                <Button variant="outline" size="sm">
                  취소
                </Button>
                <Button size="sm">올리기</Button>
              </DialogFooter>
            </div>
          }
          dontText="여러 문장의 긴 설명을 caption에 넣어 하단 버튼 줄을 답답하게 밀어내지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            [
              "DOM · 시각 순서 일치",
              "[취소][주 행동]의 DOM 순서와 화면 표시 순서가 같아 키보드 Tab 이동이 예측 가능해요.",
            ],
            [
              "폼 제출 버튼 구분",
              "<form> 안의 취소 버튼은 type='button', 주 행동은 type='submit'으로 지정해 Enter 키로 안전하게 제출해요.",
            ],
            [
              "유리 위 위험 버튼 대비",
              "glass-overlays.css가 유리 대화상자 위 destructive 버튼의 글자 대비를 보정해요.",
            ],
            [
              "좁은 화면 터치 영역",
              "600px 이하에서 버튼들이 가로를 균등 분할해 좁은 화면에서도 누름 영역이 충분히 확보돼요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/dialog",
              title: "Dialog",
              description: "DialogHeader·DialogBody·DialogFooter 전체 틀과 닫기 잠금",
            },
            {
              route: "components/button",
              title: "Button",
              description: "DialogFooter 안에 넣는 default·outline·destructive 변형 기준",
            },
            {
              route: "components/action-button",
              title: "Action Button",
              description: "보내기·복사 결과가 버튼 안에서 바로 바뀌는 실행 버튼",
            },
            {
              route: "components/sheet",
              title: "Sheet",
              description: "알림과 좁은 화면 연구 메뉴를 여는 겹침 판",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "교수님께 검토 요청 보내기",
              file: "src/components/reviews/ReviewComposeDialog.tsx",
            },
            {
              where: "할 일 만들기",
              file: "src/components/tasks/TaskCreateDialog.tsx",
            },
            {
              where: "새 원고 만들기",
              file: "src/pages/docs/NewDocDialog.tsx",
            },
            {
              where: "자료 올리기 대화상자",
              file: "src/pages/docs/MaterialUpload.tsx",
            },
            {
              where: "받아쓴 글 저장·편집",
              file: "src/components/SavedTranscript.tsx",
            },
            {
              where: "연구 영구 삭제",
              file: "src/components/PermanentResearchDelete.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import {
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

<DialogFooter caption="보낸 설명과 원고 버전이 함께 저장돼요.">
  <Button type="button" variant="outline" onClick={onClose}>
    취소
  </Button>
  <Button type="submit">교수님께 보내기</Button>
</DialogFooter>`}</Code>
      </DocSection>
    </>
  );
}

/* ───────────────────────── 10. Textarea ───────────────────────── */
function TextareaDoc() {
  const [note, setNote] = useState(
    "교수님, 2장 선행연구 비교 기준을 세 가지로 줄이고 표 2-1 출처를 보강했어요. 이 구성으로 3장 방법론에 들어가도 될까요?",
  );

  return (
    <>
      <Preview
        scale={1.1}
        stack
        minHeight={280}
        caption="글을 더 써 넣으면 rows(기본 3)를 최소 높이로 삼아 내용에 맞춰 높이가 자동으로 늘어나요."
        code={`<Field
  label="교수님께 전할 한마디"
  hint="이번에 바꾼 부분과 여쭤볼 질문을 함께 적어 주세요."
>
  <Textarea
    rows={3}
    value={note}
    onChange={(e) => setNote(e.target.value)}
  />
</Field>`}
      >
        <div className="dsx-stack-md">
          <Field
            label="교수님께 전할 한마디"
            hint="이번에 바꾼 부분과 여쭤볼 질문을 함께 적어 주세요."
          >
            <Textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="예: 2장 비교 기준을 세 가지로 줄였습니다."
            />
          </Field>
          <div className="dsd-pad-meta-bar">
            <span>최소 줄 수 rows=3 · 자동 높이 확장</span>
            <strong>{note.length}자</strong>
          </div>
        </div>
      </Preview>

      <DocSection
        title="구성"
        description="Montage TextArea 위에 마진 기본값(width 100%, minRows = rows ?? 3)과 aria-invalid 오류 연동만 간결하게 얹었어요."
      >
        <Anatomy
          figure={
            <div className="dsx-anatomy-side">
              <Field
                label="추가 수정 필요 사유"
                required
                error="어느 문단이나 표를 어떻게 고쳐야 할지 한 문장 이상 적어 주세요."
                hint="학생에게 바로 전달되는 검토 의견이에요."
              >
                <Textarea
                  rows={3}
                  defaultValue=""
                  placeholder="예: 표 2-1의 2024년 선행연구 출처가 빠져 있어요."
                />
              </Field>
              <PinCol pins={[1, 2, 3, 4]} />
            </div>
          }
          parts={[
            "라벨과 필수 표시(Field — 무엇을 적는지 상단에 고정하고 필수 칸만 표시해요)",
            "불투명 여러 줄 입력 상자(Textarea — 너비 100%, rows를 최소 줄 수로 삼아 자동으로 늘어나요)",
            "오류 메시지(aria-invalid가 참이면 빨간 negative 테두리와 함께 role='alert'로 해결 방법을 안내해요)",
            "도움말(Field hint — 공개 범위나 작성 요령을 칸 아래 한 줄로 안내해요)",
          ]}
        />
      </DocSection>

      <DocSection
        title="속성"
        description="실제 Textarea(src/components/ui/textarea.tsx)가 제공하는 최소 줄 수(rows)와 오류 · 읽기 전용 · 비활성 상태예요."
      >
        <PropertyBlock
          title="최소 줄 수 (rows → minRows)"
          description="입력할 분량에 맞춰 rows를 정해요. 생략하면 기본 3줄이고, 내용이 넘치면 자동으로 높이가 커져요."
          stack
          minHeight={320}
          items={[
            {
              label: "rows={2} (짧은 댓글 · 한 줄 답변)",
              node: (
                <Textarea
                  rows={2}
                  aria-label="짧은 답변 예시"
                  defaultValue="표 2-1 출처 2건 보강했습니다."
                />
              ),
            },
            {
              label: "rows={3} (기본 · 검토 요청 설명)",
              node: (
                <Textarea
                  rows={3}
                  aria-label="검토 요청 설명 예시"
                  defaultValue="교수님, 2장 선행연구 비교 기준을 세 가지로 정리해 두었습니다. 다음 지도 전에 확인 부탁드립니다."
                />
              ),
            },
            {
              label: "rows={5} (미팅 요약 · 연구 소개)",
              node: (
                <Textarea
                  rows={5}
                  aria-label="미팅 요약 예시"
                  placeholder="제7차 논문 지도에서 결정된 사항과 다음 주까지 해 올 일을 정리해 주세요."
                />
              ),
            },
          ]}
        />

        <PropertyBlock
          title="상태 (기본 · 오류 · 읽기 전용 · 비활성)"
          description="Field의 error 또는 aria-invalid가 참이면 Montage negative 상태로 바뀌어요."
          stack
          minHeight={340}
          items={[
            {
              label: "기본 (placeholder)",
              node: (
                <Field label="미팅 메모">
                  <Textarea
                    rows={2}
                    placeholder="교수님 말씀과 결정 사항을 적어 주세요."
                  />
                </Field>
              ),
            },
            {
              label: "오류 (Field error · aria-invalid)",
              node: (
                <Field
                  label="추가 수정 필요 사유"
                  error="이유를 한 문장 이상 적어야 교수 검토 응답을 보낼 수 있어요."
                >
                  <Textarea
                    rows={2}
                    defaultValue=""
                    placeholder="예: 2.3절 비교 표의 표본 수가 본문과 달라요."
                  />
                </Field>
              ),
            },
            {
              label: "읽기 전용 (readOnly · 보낸 설명 보존)",
              node: (
                <Field
                  label="1차 검토 때 보낸 설명"
                  hint="보낸 설명은 원문 그대로 보존돼요."
                >
                  <Textarea
                    rows={2}
                    readOnly
                    defaultValue="2장 선행연구 초안과 지난번 말씀 되짚기 첫 장을 함께 보냅니다."
                  />
                </Field>
              ),
            },
            {
              label: "비활성 (disabled)",
              node: (
                <Field label="연구 도우미 지침">
                  <Textarea
                    rows={2}
                    disabled
                    defaultValue="저장 중에는 내용을 바꿀 수 없어요."
                  />
                </Field>
              ),
            },
          ]}
        />
      </DocSection>

      <DocSection
        title="가이드라인"
        description="입력할 내용에 맞춰 최소 줄 수를 정하고, 오류가 나면 라벨 아래에 해결 방법을 안내해요."
      >
        <SubHead>입력 칸 선택 위계</SubHead>
        <HierarchyTable
          rows={[
            {
              level: "짧은 여러 줄 의견",
              variant: (
                <>
                  <code>Field</code> + <code>Textarea</code> (
                  <code>rows={2}</code>~<code>3</code>)
                </>
              ),
              count: "항목당 1개",
              usage: "교수님께 전할 한마디, 추가 수정 필요 사유, 검토 댓글처럼 2~4줄 입력",
            },
            {
              level: "긴 요약 · 설명",
              variant: (
                <>
                  <code>Field</code> + <code>Textarea</code> (
                  <code>rows={4}</code>~<code>5</code>)
                </>
              ),
              count: "항목당 1개",
              usage: "미팅 요약, 연구 소개, 에이전트 지침처럼 한 문단 이상 적을 때",
            },
            {
              level: "한 줄 제목 · 이름",
              variant: (
                <>
                  <code>Field</code> + <code>Input</code>
                </>
              ),
              count: "항목당 1개",
              usage: "미팅 이름, 원고 제목처럼 줄바꿈이 필요 없는 짧은 입력",
            },
            {
              level: "테두리 없는 긴 원문",
              variant: <code>전용 문서 편집기 · 네이티브 textarea</code>,
              count: "화면 주 영역",
              usage: "미팅 받아쓴 글 원문이나 원고 본문처럼 테두리 없이 길게 쓰는 문서 영역",
            },
          ]}
        />

        <SubHead>해도 되는 것 · 하지 말 것</SubHead>
        <DoDont
          doContent={
            <div className="dsx-full-w">
              <Field
                label="추가 수정 필요 사유"
                error="어떤 표나 문단을 고쳐야 할지 한 문장 이상 적어 주세요."
              >
                <Textarea
                  rows={3}
                  defaultValue=""
                  placeholder="예: 표 2-1 출처 연도를 확인해 주세요."
                />
              </Field>
            </div>
          }
          doText="내용 분량에 맞춰 rows를 정하고, 오류가 나면 Field 아래에 구체적인 해결 방법을 안내해요."
          dontContent={
            <div className="dsx-full-w">
              <Field label="추가 수정 필요 사유" error="오류">
                <Input defaultValue="" placeholder="이유 입력" />
              </Field>
            </div>
          }
          dontText="여러 줄 설명을 한 줄 Input에 구겨 넣거나 ‘오류’처럼 해결 방법이 없는 문구만 적지 않아요."
        />
        <DoDont
          doContent={
            <div className="dsx-full-w">
              <Field label="교수님께 전할 한마디">
                <Textarea
                  rows={3}
                  placeholder="예: 2장 비교 기준을 세 가지로 줄였어요."
                />
              </Field>
            </div>
          }
          doText="라벨을 칸 위에 고정해 글을 쓰는 동안에도 무슨 칸인지 계속 보이게 해요."
          dontContent={
            <div className="dsx-full-w">
              <Textarea
                rows={2}
                aria-label="라벨 없는 입력"
                placeholder="교수님께 전할 한마디를 적어 주세요 (필수)"
              />
            </div>
          }
          dontText="라벨 없이 placeholder에만 칸 이름을 넣어 입력을 시작하면 안내가 사라지게 두지 않아요."
        />
      </DocSection>

      <DocSection title="접근성">
        <SpecTable
          head={["항목", "처리"]}
          rows={[
            [
              "라벨 · 오류 자동 연결",
              "Field나 FormField로 감싸면 id, aria-describedby, aria-invalid가 안쪽 textarea에 자동으로 붙어요.",
            ],
            [
              "오류 상태 일치",
              "aria-invalid가 true이면 Montage status='negative'로 시각 테두리와 낭독 상태를 함께 맞춰요.",
            ],
            [
              "한글 입력(IME) 보존",
              "안쪽은 네이티브 textarea를 유지해 한글 조합, Enter 줄바꿈, 붙여넣기가 끊기지 않아요.",
            ],
            [
              "불투명 면 대비",
              "입력 칸에는 유리를 쓰지 않고 불투명 바탕으로 긴 문장도 안정적인 대비를 지켜요.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="관련 부품">
        <RelatedDocs
          items={[
            {
              route: "components/input",
              title: "Input & Field",
              description: "한 줄 입력과 라벨·필수·오류를 묶는 Field 규칙",
            },
            {
              route: "components/search-field",
              title: "Search Field",
              description: "검색어 입력과 지우기를 한 칸에 묶은 검색 입력",
            },
            {
              route: "components/dialog-footer",
              title: "Dialog Footer",
              description: "Textarea 입력 대화상자 하단의 설명과 버튼 줄",
            },
            {
              route: "patterns/review-comments",
              title: "검토 의견 패턴",
              description: "교수님 검토 의견과 추가 수정 사유를 주고받는 흐름",
            },
          ]}
        />
        <UsedIn
          items={[
            {
              where: "교수 검토 의견·추가 수정 사유",
              file: "src/pages/reviews/ReviewDetailPage.tsx",
            },
            {
              where: "교수 수정 제안 카드",
              file: "src/pages/reviews/SuggestionCard.tsx",
            },
            {
              where: "수정 요청 대화상자",
              file: "src/pages/docs/SuggestRequestDialog.tsx",
            },
            {
              where: "미팅 기록 요약·메모",
              file: "src/pages/student/MeetingsPage.tsx",
            },
            {
              where: "미팅 정리 메모",
              file: "src/components/meetings/OrganizeParts.tsx",
            },
            {
              where: "연구 소개·에이전트 설정",
              file: "src/pages/SettingsPage.tsx",
            },
          ]}
        />
        <SubHead>기본 코드</SubHead>
        <Code>{`import { Field } from "@/components/common";
import { Textarea } from "@/components/ui/textarea";

<Field
  label="교수님께 전할 한마디"
  hint="이번에 바꾼 부분과 여쭤볼 질문을 함께 적어 주세요."
  error={error}
>
  <Textarea
    rows={3}
    value={note}
    onChange={(e) => setNote(e.target.value)}
  />
</Field>`}</Code>
      </DocSection>
    </>
  );
}

/** 패딩 부품(padding-components.tsx) 문서. 부품 id → SEED 구성 문서 본문. 비어 있는 id는 공통 틀(catalog-entry.tsx)로 그려요. */
export const paddingDocs: Record<string, (() => ReactNode) | undefined> = {
  sheet: () => <SheetDoc />,
  spinner: () => <SpinnerDoc />,
  "search-field": () => <SearchFieldDoc />,
  disclosure: () => <DisclosureDoc />,
  hint: () => <HintDoc />,
  "date-field": () => <DateFieldDoc />,
  "compact-select": () => <CompactSelectDoc />,
  "file-upload": () => <FileUploadDoc />,
  "dialog-footer": () => <DialogFooterDoc />,
  textarea: () => <TextareaDoc />,
};
