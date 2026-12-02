import { useState } from "react";
import { Checkbox } from "@montage-ui/core";
import { Badge } from "@/components/ui/badge";
import {
  Avatar,
  DateTile,
  Kbd,
  ListRow,
  Meter,
  Section,
  Stepper,
  TextAction,
} from "@/components/ui/patterns";
import { Icon } from "@/components/icons";
import { Code, DocPage, DocSection, DoDont, Preview, SpecTable } from "../doc";

export function ListPatternPage() {
  const [done, setDone] = useState([false, false, true]);
  const rows = [
    { title: "비교 기준을 세 개로 줄인 이유 한 문장 쓰기", meta: "카톡 피드백 · 제6차 미팅", due: <Badge tone="amber">오늘</Badge> },
    { title: "2장 표에 빠진 출처 확인하기", meta: "한글 파일 · 표 2-1", due: <span>미팅 전</span> },
    { title: "참여자 모집 문구 초안 쓰기", meta: "제6차 미팅", due: <span>11월 24일</span> },
  ];
  return (
    <DocPage
      eyebrow="패턴"
      title="Section & List row"
      description="홈·미팅·고칠 것·자료에서 똑같이 반복되던 ‘제목 + 개수 + 모두 보기’, ‘체크 + 제목 + 출처 + 기한’을 두 부품으로 묶었습니다. 카드 안에 카드를 넣지 않고, 줄 사이 선 하나로 나눕니다."
    >
      <DocSection title="예">
        <Preview align="start" stack minHeight={300}>
          <Section title="할 일" count={done.filter((d) => !d).length} action={<TextAction>모두 보기</TextAction>}>
            <ul className="ds-list">
              {rows.map((row, i) => (
                <li key={row.title}>
                  <ListRow
                    lead={<Checkbox checked={done[i]} onCheckedChange={() => setDone((d) => d.map((x, j) => (j === i ? !x : x)))} aria-label={row.title} />}
                    title={row.title}
                    meta={row.meta}
                    trail={row.due}
                    done={done[i]}
                  />
                </li>
              ))}
            </ul>
          </Section>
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
    <li><ListRow lead={<Checkbox …/>} title="…" meta="카톡 피드백" trail={<Badge tone="amber">오늘</Badge>} /></li>
  </ul>
</Section>`}</Code>
      </DocSection>
      <DocSection title="쓰는 법">
        <DoDont
          doContent={
            <ul className="ds-list" style={{ width: "100%" }}>
              <li><ListRow title="2장 표에 빠진 출처 확인하기" meta="한글 파일" trail="미팅 전" /></li>
              <li><ListRow title="참여자 모집 문구 초안 쓰기" meta="제6차 미팅" trail="11월 24일" /></li>
            </ul>
          }
          doText="줄과 선만으로 목록을 만듭니다."
          dontContent={
            <div style={{ display: "grid", gap: 8, width: "100%" }}>
              {["2장 표에 빠진 출처", "참여자 모집 문구"].map((t) => (
                <div key={t} style={{ display: "flex", gap: 10, alignItems: "center", padding: 12, borderRadius: 12, border: "1px solid var(--line)", background: "var(--surface)" }}>
                  <span style={{ display: "grid", placeItems: "center", width: 28, height: 28, borderRadius: 8, background: "var(--brand-soft)", color: "var(--brand)" }}>
                    <Icon name="sparkles" size={16} />
                  </span>
                  <span style={{ fontSize: 14 }}>{t}</span>
                </div>
              ))}
            </div>
          }
          dontText="줄마다 테두리 상자를 두고, 아이콘 상자 색을 제멋대로 칠하지 않습니다. 아이콘 틀이 필요하면 회색 Asset 하나로 맞춥니다. 화면이 ‘AI가 만든 카드 묶음’처럼 보이는 가장 큰 원인입니다."
        />
      </DocSection>
    </DocPage>
  );
}

export function StepperPatternPage() {
  const [current, setCurrent] = useState(1);
  const labels = ["문헌 검토", "연구 설계", "자료 수집", "분석", "논문 작성"];
  return (
    <DocPage
      eyebrow="패턴"
      title="Stepper"
      description="연구 흐름 5단계와 미팅의 준비→미팅→기록→정리를 같은 모양으로 보여 줍니다. 지난 단계는 옅은 파랑, 지금 단계는 진한 파랑과 굵은 글자입니다."
    >
      <DocSection title="연구 흐름">
        <Preview stack>
          <Stepper
            label="연구 흐름"
            onSelect={(key) => setCurrent(labels.indexOf(key))}
            steps={labels.map((l, i) => ({ key: l, label: l, state: i < current ? "done" : i === current ? "current" : "upcoming" }))}
          />
        </Preview>
      </DocSection>
    </DocPage>
  );
}

export function SmallPatternsPage() {
  return (
    <DocPage
      eyebrow="패턴"
      title="Date, Meter, Kbd, Avatar"
      description="작지만 여러 화면에서 같은 모양이어야 하는 조각입니다."
    >
      <DocSection title="날짜 칸 · 진행 수">
        <Preview>
          <DateTile date={new Date(2026, 10, 28)} />
          <Meter value={2} max={3} label="준비" />
          <Meter value={3} max={3} label="준비" />
        </Preview>
      </DocSection>
      <DocSection title="단축키 · 사람">
        <Preview>
          <span style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 14 }}>
            찾기 <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
          <Avatar name="김학생" />
          <Avatar name="박교수" tone="neutral" size={40} />
        </Preview>
      </DocSection>
    </DocPage>
  );
}
