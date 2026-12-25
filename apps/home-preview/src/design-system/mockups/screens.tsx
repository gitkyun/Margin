import { useState, type ReactNode } from "react";
import { Checkbox } from "@montage-ui/core";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/action-button";
import { Badge } from "@/components/ui/badge";
import { GlassSurface } from "@/components/ui/glass";
import { SegmentedControl } from "@/components/ui/segmented";
import {
  ButtonGroup,
  ButtonGroupItem,
  ButtonGroupSeparator,
} from "@/components/ui/button-group";
import {
  DateTile,
  ListRow,
  Meter,
  Section,
  Stepper,
  TextAction,
} from "@/components/ui/patterns";
import { Avatar } from "@/components/ui/avatar";
import { BrandMark, BrandWordmark } from "@/components/brand/Brand";
import { Asset, AssetAccCheck, AssetAccDot } from "@/components/ui/asset";
import { Icon } from "@/components/icons";
import { MockShell, PanelHead } from "./shell";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const MEETING_DATE = new Date(2026, 10, 28);
const FLOW = ["문헌 검토", "연구 설계", "자료 수집", "분석", "논문 작성"];

function useChecks(initial: boolean[]) {
  const [checks, setChecks] = useState(initial);
  const toggle = (i: number) => setChecks((c) => c.map((x, j) => (j === i ? !x : x)));
  return [checks, toggle] as const;
}

/* ───────── 공용: 도우미 사이드 창 ───────── */
function AssistantPanel({ context }: { context: "home" | "meeting" }) {
  const suggestions: [string, string, string][] =
    context === "home"
      ? [
          ["help", "미팅에서 여쭤볼 질문 다듬기", "가져갈 것 1개 남음"],
          ["chat", "카톡 피드백을 할 일로 나누기", "11월 25일 받은 메시지"],
          ["check-circle", "2장 초안 보내기 전에 점검하기", "고칠 것 3개 연결됨"],
        ]
      : [
          ["tasks", "지금까지 메모를 결정·할 일로 나누기", "메모 3줄"],
          ["history", "지난번 말씀 중 남은 것 다시 보기", "6-3 남음"],
          ["link", "교수님 말씀을 원고 문장과 잇기", "2장 2.3"],
        ];
  return (
    <div className="mk-assistant">
      <PanelHead title="연구 도우미" />
      <p className="mk-panel-label">{context === "home" ? "지금 할 수 있는 일" : "이 미팅에서 할 수 있는 일"}</p>
      <ul className="ds-list mk-suggest">
        {suggestions.map(([icon, title, meta]) => (
          <li key={title}>
            <ListRow as="button" lead={<Asset icon={icon} shape="square" size="md" />} title={title} meta={meta} trail={<Icon name="chevron-right" size={16} />} />
          </li>
        ))}
      </ul>
      <div className="mk-composer">
        <div className="mk-composer-chips">
          <button type="button"><Icon name="mic" size={14} />녹음</button>
          <button type="button"><Icon name="chat" size={14} />카톡 붙여넣기</button>
          <button type="button"><Icon name="file" size={14} />한글 파일</button>
        </div>
        <div className="mk-composer-box">
          <span>피드백을 붙여 넣거나 물어보세요</span>
          <button type="button" className="mk-composer-send" aria-label="보내기">
            <Icon name="arrow-up" size={16} />
          </button>
        </div>
        <p className="mk-composer-note">도우미가 나눈 항목은 내가 고르기 전까지 할 일이 되지 않아요.</p>
      </div>
    </div>
  );
}

/* ───────── 1. 홈 ───────── */
export function HomeMock() {
  const [bring, toggleBring] = useChecks([true, true, false]);
  const [tasks, toggleTask] = useChecks([false, false, false]);
  const bringItems = ["선행연구 비교표", "인터뷰 질문지", "비교 기준을 3개로 줄여도 될지 여쭤보기"];
  const recap: [string, string, boolean][] = [
    ["6-1", "비교 기준이 너무 많아요. 셋으로 줄여 보세요.", true],
    ["6-2", "표 2-1에 출처를 다 달아 주세요.", true],
    ["6-3", "왜 이 세 기준인지 한 문장으로 설명할 수 있어야 해요.", false],
  ];
  const taskRows: [string, string, ReactNode][] = [
    ["비교 기준을 세 개로 줄인 이유 한 문장 쓰기", "카톡 피드백 · 6-3", <Badge key="a" tone="cautionary">오늘</Badge>],
    ["2장 표에 빠진 출처 확인하기", "한글 파일 · 표 2-1", "미팅 전"],
    ["참여자 모집 문구 초안 쓰기", "제6차 미팅", "11월 30일"],
  ];
  return (
    <MockShell tab="home" rail="assistant" panel={<AssistantPanel context="home" />}>
      <div className="mk-page">
        <header className="mk-home-head">
          <div>
            <p className="mk-overline">11월 26일 목요일</p>
            <h1 className="mk-display">
              다음 미팅까지 <em>2일</em>
            </h1>
          </div>
          <div className="mk-flow">
            <div className="mk-flow-label">
              <span>연구 흐름</span>
              <TextAction>열기</TextAction>
            </div>
            <Stepper
              label="연구 흐름"
              steps={FLOW.map((label, i) => ({ key: label, label, state: i < 1 ? "done" : i === 1 ? "current" : "upcoming" }))}
            />
          </div>
        </header>

        <section className="mk-sheet mk-meeting" aria-labelledby="mk-next">
          <div className="mk-meeting-head">
            <DateTile date={MEETING_DATE} />
            <div className="mk-meeting-title">
              <p className="mk-kicker">
                <Badge tone="active">다음 미팅</Badge>
                토요일 오후 2시 · 연구실 302호 · 박교수님
              </p>
              <h2 id="mk-next">제7차 논문 지도</h2>
              <p className="mk-goal">
                <span>이번 미팅에서</span>2장 선행연구 비교 기준을 교수님과 정해요.
              </p>
            </div>
          </div>
          <div className="mk-meeting-split">
            <div>
              <div className="mk-sub">
                <h3>가져갈 것</h3>
                <Meter value={bring.filter(Boolean).length} max={3} label="준비" />
              </div>
              <ul className="mk-checklist">
                {bringItems.map((label, i) => (
                  <li key={label}>
                    <label data-done={bring[i] || undefined}>
                      <Checkbox checked={bring[i]} onCheckedChange={() => toggleBring(i)} />
                      <span>{label}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="mk-sub">
                <h3>지난번 말씀</h3>
                <span className="mk-sub-note">3개 중 1개 남음</span>
              </div>
              <ol className="mk-recap">
                {recap.map(([no, text, done]) => (
                  <li key={no} data-done={done || undefined}>
                    <span className="mk-no">{no}</span>
                    <span className="mk-recap-text">{text}</span>
                    <span className="mk-recap-state">{done ? "반영" : "남음"}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <footer className="mk-meeting-foot">
            <p>미리 보내면 교수님이 읽고 오실 수 있어요.</p>
            <Button variant="outline">미리 보내기</Button>
            <Button>
              미팅 준비하기
              <Icon name="arrow-right" />
            </Button>
          </footer>
        </section>

        <div className="mk-grid">
          <Section title="할 일" count={tasks.filter((t) => !t).length} action={<TextAction>모두 보기</TextAction>} className="mk-sheet mk-pad">
            <ul className="ds-list">
              {taskRows.map(([title, meta, trail], i) => (
                <li key={title}>
                  <ListRow
                    lead={<Checkbox checked={tasks[i]} onCheckedChange={() => toggleTask(i)} aria-label={title} />}
                    title={title}
                    meta={meta}
                    trail={tasks[i] ? "끝냄" : trail}
                    done={tasks[i]}
                  />
                </li>
              ))}
            </ul>
            <button type="button" className="mk-add">
              <Icon name="plus" size={16} />할 일 추가
            </button>
          </Section>
          <Section title="교수님께 보낸 것" action={<TextAction>모두 보기</TextAction>} className="mk-sheet mk-pad">
            <ul className="ds-list">
              <li>
                <ListRow
                  as="a"
                  href="#"
                  lead={<Asset icon="file" shape="square" size="md" acc={<AssetAccDot tone="brand" />} accPosition="top-right" />}
                  title="2장 이론적 배경 초안"
                  meta="11월 24일 보냄 · 박교수님"
                  trail={<Badge tone="active" dot>답장 1</Badge>}
                />
              </li>
              <li>
                <ListRow as="a" href="#" lead={<Asset icon="file" shape="square" size="md" />} title="인터뷰 질문지 v2" meta="11월 20일 보냄" trail="기다리는 중" />
              </li>
              <li>
                <ListRow as="a" href="#" lead={<Asset icon="file" shape="square" size="md" acc={<AssetAccCheck />} />} title="연구계획서 심사 자료" meta="11월 12일 보냄" trail={<Badge tone="positive">확인함</Badge>} />
              </li>
            </ul>
          </Section>
        </div>
      </div>
    </MockShell>
  );
}

/* ───────── 2. 미팅(진행 중) ───────── */
export function MeetingMock() {
  const notes: [string, string, string][] = [
    ["7-1", "비교 기준은 세 개로 가되, ‘자료의 세부 수준’은 정의부터 먼저 쓰기", "03:12"],
    ["7-2", "표 2-1은 본문 앞으로. 독자가 기준을 먼저 보게", "06:40"],
    ["7-3", "인터뷰 대상은 2학기 이상으로 좁혀도 됨 — 다음 미팅 전 모집 문구 보내기", "10:05"],
  ];
  return (
    <MockShell
      tab="meeting"
      rail="assistant"
      panel={<AssistantPanel context="meeting" />}
      overlay={
        <div className="mk-float">
          <GlassSurface material="regular" radius={20} className="mk-recorder">
            <Badge tone="negative" live>녹음 중</Badge>
            <span className="mk-timer">12:04</span>
            <span className="mk-wave" aria-hidden="true">
              {Array.from({ length: 18 }, (_, i) => (
                <i key={i} style={{ height: `${30 + ((i * 37) % 60)}%` }} />
              ))}
            </span>
            <Button variant="glass" size="icon-sm" aria-label="일시 정지">
              <Icon name="pause" />
            </Button>
            <Button variant="glass-primary" size="sm">
              끝내고 정리하기
            </Button>
          </GlassSurface>
        </div>
      }
    >
      <div className="mk-page">
        <a className="mk-back" href="#" onClick={(e) => e.preventDefault()}>
          <Icon name="chevron-left" size={16} />
          미팅 목록
        </a>
        <header className="mk-meeting-page-head">
          <div>
            <h1 className="mk-title">
              제7차 논문 지도 <Badge tone="active" dot>진행 중</Badge>
            </h1>
            <p className="mk-meta">
              <Icon name="calendar" size={16} />
              11월 28일 토요일 오후 2시 · 연구실 302호
              <span className="mk-people">
                <Avatar name="박교수" size={24} />
                <Avatar me name="김학생" size={24} />
              </span>
            </p>
          </div>
        </header>
        <Stepper
          className="mk-phase"
          label="미팅 단계"
          onSelect={() => {}}
          steps={[
            { key: "prep", label: "준비", state: "done" },
            { key: "meet", label: "미팅", state: "current" },
            { key: "record", label: "기록", state: "upcoming" },
            { key: "wrap", label: "정리", state: "upcoming" },
          ]}
        />
        <div className="mk-meet-grid">
          <section className="mk-sheet mk-notes" aria-label="미팅 메모">
            <div className="mk-sub">
              <h2>메모</h2>
              <span className="mk-sub-note">말하는 대로 받아 적으세요. 번호는 자동으로 붙어요.</span>
            </div>
            <ol className="mk-note-list">
              {notes.map(([no, text, time]) => (
                <li key={no}>
                  <span className="mk-no">{no}</span>
                  <span>{text}</span>
                  <time>{time}</time>
                </li>
              ))}
              <li className="mk-note-input">
                <span className="mk-no">7-4</span>
                <span className="mk-caret">받아 적기</span>
              </li>
            </ol>
            <ButtonGroup label="메모에 붙이기" material="plain" className="mk-note-tools">
              <ButtonGroupItem icon={<Icon name="paperclip" />}>사진 붙이기</ButtonGroupItem>
              <ButtonGroupItem icon={<Icon name="chat" />}>카톡 붙여넣기</ButtonGroupItem>
              <ButtonGroupSeparator />
              <ButtonGroupItem icon={<Icon name="flag" />} shortcut="D">결정</ButtonGroupItem>
              <ButtonGroupItem icon={<Icon name="tasks" />} shortcut="T">할 일</ButtonGroupItem>
            </ButtonGroup>
          </section>
          <aside className="mk-meet-side">
            <section className="mk-sheet mk-pad">
              <p className="mk-overline">이번 미팅에서</p>
              <p className="mk-goal-lg">2장 선행연구 비교 기준을 교수님과 정해요.</p>
            </section>
            <section className="mk-sheet mk-pad">
              <div className="mk-sub">
                <h3>지난번 말씀</h3>
                <span className="mk-sub-note">1개 남음</span>
              </div>
              <ol className="mk-recap is-compact">
                <li data-done>
                  <span className="mk-no">6-1</span>
                  <span className="mk-recap-text">비교 기준을 셋으로</span>
                  <span className="mk-recap-state">반영</span>
                </li>
                <li data-done>
                  <span className="mk-no">6-2</span>
                  <span className="mk-recap-text">표 2-1 출처</span>
                  <span className="mk-recap-state">반영</span>
                </li>
                <li>
                  <span className="mk-no">6-3</span>
                  <span className="mk-recap-text">세 기준인 이유 한 문장</span>
                  <span className="mk-recap-state">남음</span>
                </li>
              </ol>
            </section>
          </aside>
        </div>
      </div>
    </MockShell>
  );
}

/* ───────── 3. 원고 + 고칠 것 ───────── */
function FixesPanel() {
  const [view, setView] = useState("open");
  const fixes = [
    { no: 1, source: "카톡 피드백", title: "세 기준을 고른 이유를 한 문장으로 쓰기", quote: "세 기준을 고른 이유를 먼저 알려 주세요.", where: "2.3 첫 문단", active: true },
    { no: 2, source: "한글 파일", title: "2장 표에 빠진 출처 확인하기", quote: "표 2-1 출처 누락", where: "표 2-1" },
    { no: 3, source: "제6차 미팅", title: "비교 기준을 줄인 이유를 미팅에서 설명하기", quote: "", where: "미팅 준비로" },
  ];
  return (
    <div className="mk-fixes">
      <PanelHead title="고칠 것" count={3} />
      <SegmentedControl
        label="고칠 것 보기"
        size="small"
        fill
        value={view}
        onValueChange={setView}
        options={[
          { value: "open", label: "남은 것", count: 3 },
          { value: "done", label: "고친 것", count: 5 },
        ]}
      />
      <ol className="mk-fix-list">
        {fixes.map((fix) => (
          <li key={fix.no} className="mk-fix" data-active={fix.active || undefined}>
            <div className="mk-fix-top">
              <span className="mk-fix-no">{fix.no}</span>
              <Badge>{fix.source}</Badge>
              <span className="mk-fix-where">{fix.where}</span>
            </div>
            <p className="mk-fix-title">{fix.title}</p>
            {fix.quote ? <p className="mk-fix-quote">교수님 · {fix.quote}</p> : null}
            {fix.active ? (
              <div className="mk-fix-actions">
                <TextAction>원문 보기</TextAction>
                <ActionButton size="sm" variant="assistive" icon="check" onAction={() => wait(700)} doneLabel="고쳤어요">
                  고쳤어요
                </ActionButton>
              </div>
            ) : null}
          </li>
        ))}
      </ol>
      <button type="button" className="mk-add">
        <Icon name="plus" size={16} />피드백 가져오기
      </button>
    </div>
  );
}

function WritingBody({ selection = true }: { selection?: boolean }) {
  const chapters: [string, number?][] = [["1장 서론"], ["2장 이론적 배경", 3], ["3장 연구 방법"], ["4장 결과"], ["5장 논의"], ["참고문헌"]];
  return (
    <div className="mk-writing">
      <nav className="mk-chapters" aria-label="장 목록">
        <div className="mk-sub">
          <h2>원고</h2>
          <button type="button" className="mk-icon" aria-label="장 추가">
            <Icon name="plus" size={18} />
          </button>
        </div>
        <ul>
          {chapters.map(([name, count]) => (
            <li key={name}>
              <a href="#" aria-current={count ? "page" : undefined} onClick={(e) => e.preventDefault()}>
                {name}
                {count ? <span>{count}</span> : null}
              </a>
            </li>
          ))}
        </ul>
        <TextAction className="mk-chapters-foot">자료에서 출처 찾기</TextAction>
      </nav>
      <div className="mk-editor">
        <div className="mk-editor-bar">
          <ButtonGroup label="서식" material="plain">
            <ButtonGroupItem>
              본문 <Icon name="chevron-down" />
            </ButtonGroupItem>
            <ButtonGroupSeparator />
            <ButtonGroupItem aria-label="굵게">
              <b>B</b>
            </ButtonGroupItem>
            <ButtonGroupItem aria-label="기울임">
              <i>I</i>
            </ButtonGroupItem>
            <ButtonGroupItem icon={<Icon name="list" />} aria-label="목록" />
            <ButtonGroupSeparator />
            <ButtonGroupItem icon={<Icon name="link" />}>출처 넣기</ButtonGroupItem>
          </ButtonGroup>
          <span className="mk-saved">
            <Icon name="check" size={14} />
            저장됨 · 방금
          </span>
        </div>
        <article className="mk-paper">
          <p className="mk-overline">2장 이론적 배경</p>
          <h1>2.3 선행연구 비교 기준</h1>
          <p>
            <mark className="mk-mark">
              <sup>1</sup>비교 기준은 방법, 참여 맥락, 자료의 세부 수준으로 정했다.
            </mark>{" "}
            서로 다른 연구가 참여자의 경험을 어떻게 기록했는지 비교하기 위해 이 세 기준을 삼았다. 이 세 기준을 통해 연구마다 포착한 경험과 놓친 경험을 함께 살펴볼 수 있다.
          </p>
          <div className="mk-select-host">
            기존 연구는 인터뷰와 관찰 자료를 중심으로 경험을 설명했다.{" "}
            {selection ? (
              <span className="mk-selected">
                자료를 수집한 시점과 상황이 달라, 같은 용어를 쓰더라도 서로 다른 경험을 가리킬 수 있다.
                <span className="mk-select-bar">
                  <ButtonGroup label="고른 글로 할 일">
                    <ButtonGroupItem icon={<Icon name="feedback" />}>메모</ButtonGroupItem>
                    <ButtonGroupItem icon={<Icon name="tasks" />}>고칠 것</ButtonGroupItem>
                    <ButtonGroupSeparator />
                    <ButtonGroupItem icon={<Icon name="edit" />} shortcut="H">
                      형광펜
                    </ButtonGroupItem>
                  </ButtonGroup>
                </span>
              </span>
            ) : (
              "자료를 수집한 시점과 상황이 달라, 같은 용어를 쓰더라도 서로 다른 경험을 가리킬 수 있다."
            )}{" "}
            비교표에서는 자료를 수집한 맥락을 함께 적었다.
          </div>
          <p className="mk-table-title">
            <sup>2</sup>표 2-1. 선행연구 비교표
          </p>
          <table className="mk-table">
            <thead>
              <tr>
                <th>비교 기준</th>
                <th>살펴볼 항목</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>방법</td>
                <td>인터뷰 · 관찰 · 일지</td>
              </tr>
              <tr>
                <td>참여 맥락</td>
                <td>참여 조건, 자료 수집 상황</td>
              </tr>
              <tr>
                <td>자료의 세부 수준</td>
                <td>요약 · 발화 단위 · 장면 단위</td>
              </tr>
            </tbody>
          </table>
        </article>
      </div>
    </div>
  );
}

export function WritingMock() {
  return (
    <MockShell tab="writing" rail="tasks" panel={<FixesPanel />}>
      <WritingBody />
    </MockShell>
  );
}

/* ───────── 4. 교수님께 보내기 ───────── */
export function SendMock() {
  const [items, toggle] = useChecks([true, true, false]);
  const rows: [string, string, string][] = [
    ["file", "2장 이론적 배경", "수정 3곳 표시"],
    ["chat", "비교 기준을 3개로 줄여도 될까요?", "질문"],
    ["file", "선행연구 비교표", "표 2-1"],
  ];
  return (
    <MockShell
      tab="writing"
      rail="tasks"
      panel={<FixesPanel />}
      overlay={
        <div className="mk-scrim">
          <GlassSurface material="thick" radius={24} className="mk-dialog" role="dialog" aria-label="교수님께 보내기">
            <header className="mk-dialog-head">
              <div>
                <h2>교수님께 보내기</h2>
                <p>
                  받는 사람 <Avatar name="박교수" size={24} /> 박교수님 · 지도교수
                </p>
              </div>
              <Button variant="glass" size="icon-sm" aria-label="닫기">
                <Icon name="close" />
              </Button>
            </header>
            <section className="mk-dialog-section">
              <h3>첫 장 · 지난번 말씀과 반영</h3>
              <div className="mk-recap-card">
                <span>
                  <b>6-1</b> 비교 기준을 셋으로 <em>반영</em>
                </span>
                <span>
                  <b>6-2</b> 표 2-1 출처 <em>반영</em>
                </span>
                <span>
                  <b>6-3</b> 세 기준인 이유 <em data-open>이번에 질문</em>
                </span>
              </div>
            </section>
            <section className="mk-dialog-section">
              <h3>보낼 것</h3>
              <ul className="mk-send-list">
                {rows.map(([icon, title, meta], i) => (
                  <li key={title}>
                    <label>
                      <Checkbox checked={items[i]} onCheckedChange={() => toggle(i)} />
                      <Icon name={icon} size={18} />
                      <span>{title}</span>
                      <small>{meta}</small>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
            <section className="mk-dialog-section">
              <div className="mk-sub">
                <h3>한마디</h3>
                <TextAction chevron={false}>도우미로 초안 쓰기</TextAction>
              </div>
              <div className="mk-textarea">
                교수님, 2장 초안 보내드려요. 말씀하신 대로 비교 기준을 세 개로 줄였는데, 이대로 가도 될까요?
              </div>
            </section>
            <footer className="mk-dialog-foot">
              <Button variant="ghost">
                <Icon name="link" />
                링크 복사
              </Button>
              <span style={{ flex: 1 }} />
              <Button variant="outline">취소</Button>
              <ActionButton icon="send" onAction={() => wait(1200)} pendingLabel="링크 만드는 중" doneLabel="링크를 만들었어요">
                검토 링크 만들기
              </ActionButton>
            </footer>
          </GlassSurface>
        </div>
      }
    >
      <WritingBody selection={false} />
    </MockShell>
  );
}

/* ───────── 5. 교수님 화면(링크로 열기) ───────── */
export function ProfessorMock() {
  const [answered, setAnswered] = useState(false);
  return (
    <div className="mk-prof">
      <header className="mk-prof-top">
        <span className="mk-logo">
          <BrandMark />
          <BrandWordmark />
        </span>
        <span className="mk-prof-from">
          <Avatar me name="김학생" size={24} />
          김학생이 보낸 원고 · 11월 26일
        </span>
        <span className="mk-prof-note">가입하지 않아도 읽고 답할 수 있어요</span>
      </header>
      <main className="mk-prof-main">
        <p className="mk-overline">대학원생 연구 기록 경험 · 제7차 논문 지도 전</p>
        <h1 className="mk-display">2장 이론적 배경</h1>
        <section className="mk-prof-recap">
          <h2>지난번 말씀과 반영</h2>
          <ol>
            <li data-done>
              <span className="mk-no">6-1</span>
              <div>
                <p>비교 기준이 너무 많아요. 셋으로 줄여 보세요.</p>
                <small>→ 2.3에서 방법·참여 맥락·자료의 세부 수준 셋으로 줄였어요.</small>
              </div>
              <Badge tone="positive">반영</Badge>
            </li>
            <li data-done>
              <span className="mk-no">6-2</span>
              <div>
                <p>표 2-1에 출처를 다 달아 주세요.</p>
                <small>→ 12개 행에 출처를 달았어요.</small>
              </div>
              <Badge tone="positive">반영</Badge>
            </li>
            <li>
              <span className="mk-no">6-3</span>
              <div>
                <p>왜 이 세 기준인지 한 문장으로 설명할 수 있어야 해요.</p>
                <small>→ 아래 형광펜 문장으로 써 봤어요. 이대로 괜찮을까요?</small>
              </div>
              <Badge tone="cautionary">질문</Badge>
            </li>
          </ol>
        </section>
        <article className="mk-paper is-plain">
          <h2>2.3 선행연구 비교 기준</h2>
          <p>
            <mark className="mk-mark">비교 기준은 방법, 참여 맥락, 자료의 세부 수준으로 정했다.</mark> 서로 다른 연구가 참여자의 경험을 어떻게 기록했는지 비교하기 위해 이 세 기준을 삼았다. 이 세 기준을 통해 연구마다 포착한 경험과 놓친 경험을 함께 살펴볼 수 있다.
          </p>
          <p>
            기존 연구는 인터뷰와 관찰 자료를 중심으로 경험을 설명했다. 자료를 수집한 시점과 상황이 달라, 같은 용어를 쓰더라도 서로 다른 경험을 가리킬 수 있다. 비교표에서는 자료를 수집한 맥락을 함께 적었다.
          </p>
          <p className="mk-unchanged">2.4 이후는 지난번과 같아요 · 펼쳐 보기</p>
        </article>
      </main>
      <div className="mk-float is-prof">
        <GlassSurface material="regular" radius={20} className="mk-reply">
          {answered ? (
            <span className="mk-reply-done">
              <Icon name="check-circle" size={18} />
              김학생에게 ‘좋아요’를 보냈어요
            </span>
          ) : (
            <>
              <span className="mk-reply-q">읽어 보셨나요?</span>
              <Button variant="glass" size="sm">
                문장에 메모 남기기
              </Button>
              <ActionButton size="sm" icon="check" onAction={async () => { await wait(800); setTimeout(() => setAnswered(true), 900); }} doneLabel="보냈어요">
                네, 좋아요
              </ActionButton>
            </>
          )}
        </GlassSurface>
      </div>
    </div>
  );
}
