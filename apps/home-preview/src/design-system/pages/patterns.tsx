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
import { t } from "@/lib/i18n";
import { Code, DocPage, DocSection, DoDont, Preview, RelatedDocs, SpecTable, UsedIn } from "../doc";

export function CommonPatternsPage() {
  return (
    <DocPage
      eyebrow={t("공통 패턴")}
      title={t("빈 상태 · 피드백 · 폼")}
      description={t("화면이 비었을 때, 동작이 끝났을 때, 입력이 필요할 때 다음에 할 일을 알려 줘요.")}
    >
      <DocSection title={t("빈 상태")}>
        <RelatedDocs items={[
          { route: "components/feedback", title: "Empty & Toast", description: t("빈 목록에서 첫 행동을 안내해요.") },
        ]} />
      </DocSection>
      <DocSection title={t("피드백")}>
        <RelatedDocs items={[
          { route: "foundations/feedback", title: t("피드백 부품 고르기"), description: t("결과를 알릴 위치에 맞춰 표시를 골라요.") },
        ]} />
      </DocSection>
      <DocSection title={t("폼")}>
        <RelatedDocs items={[
          { route: "components/input", title: "Input & Field", description: t("입력칸 가까이에 라벨과 오류 메시지를 표시해요.") },
          { route: "foundations/layout", title: t("레이아웃·그리드"), description: t("폼 하단 버튼 줄에 취소와 저장을 배치해요.") },
        ]} />
      </DocSection>
    </DocPage>
  );
}

export function CommandPalettePage() {
  return (
    <DocPage
      eyebrow={t("공통 패턴")}
      title={t("명령 팔레트")}
      description={t("⌘K 또는 Ctrl+K로 열어요. 화면, 연구 기록, 만들기 명령을 한곳에서 찾아요.")}
    >
      <DocSection title={t("쓰는 화면")}>
        <UsedIn items={[
          { where: t("로그인 후 작업 공간 · 통합 찾기"), file: "components/CommandPalette.tsx" },
        ]} />
      </DocSection>
    </DocPage>
  );
}

export function ListPatternPage() {
  const [done, setDone] = useState([false, false, true]);
  const rows = [
    { title: "비교 기준을 세 개로 줄인 이유 한 문장 쓰기", meta: "카톡 피드백 · 제6차 미팅", due: <Badge tone="cautionary">오늘</Badge> },
    { title: "2장 표에 빠진 출처 확인하기", meta: "한글 파일 · 표 2-1", due: <span>미팅 전</span> },
    { title: "참여자 모집 문구 초안 쓰기", meta: "제6차 미팅", due: <span>11월 24일</span> },
  ];
  return (
    <DocPage
      eyebrow={t("공통 패턴")}
      title="Section & List row"
      description="홈·미팅·고칠 것·자료에서 똑같이 반복되던 ‘제목 + 개수 + 모두 보기’, ‘체크 + 제목 + 출처 + 기한’을 두 부품으로 묶었어요. 카드 안에 카드를 넣지 않고, 줄 사이 선 하나로 나눠요."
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
            <ul className="ds-list dsx-full-w">
              <li><ListRow title="2장 표에 빠진 출처 확인하기" meta="한글 파일" trail="미팅 전" /></li>
              <li><ListRow title="참여자 모집 문구 초안 쓰기" meta="제6차 미팅" trail="11월 24일" /></li>
            </ul>
          }
          doText="줄과 선만으로 목록을 만들어요."
          dontContent={
            <div className="dsx-stack-sm">
              {["2장 표에 빠진 출처", "참여자 모집 문구"].map((t) => (
                <div key={t} className="dsx-dont-list-card">
                  <span className="dsx-dont-icon-box">
                    <Icon name="sparkles" size={16} />
                  </span>
                  <span>{t}</span>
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
      eyebrow={t("공통 패턴")}
      title="Date, Meter, Kbd, Avatar"
      description="작지만 여러 화면에서 같은 모양이어야 하는 조각이에요."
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
          <span className="dsx-kbd-sample">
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
