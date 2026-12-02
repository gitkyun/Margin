import { useState, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/segmented";

/**
 * 디자인 시스템 문서 조각. Montage 문서(montage.wanted.co.kr/docs)의 구성을 따릅니다:
 * 제목 → 설명 → 대표 미리보기 → 구성(Anatomy) → 종류(Variants) → 크기 → 상태 → 쓰는 법(Do/Don't) → 마진에서 쓰는 곳 → 코드
 */
export function DocPage({
  eyebrow,
  title,
  description,
  hero,
  children,
}: {
  eyebrow: string;
  title: string;
  description: ReactNode;
  hero?: ReactNode;
  children: ReactNode;
}) {
  return (
    <article className="dsx-page">
      <header className="dsx-page-head">
        <p className="dsx-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="dsx-lead">{description}</p>
      </header>
      {hero ? <div className="dsx-hero">{hero}</div> : null}
      {children}
    </article>
  );
}

export function DocSection({
  id,
  title,
  description,
  children,
}: {
  id?: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="dsx-section" id={id}>
      <h2>{title}</h2>
      {description ? <p className="dsx-section-desc">{description}</p> : null}
      {children}
    </section>
  );
}

export function SubHead({ children }: { children: ReactNode }) {
  return <h3 className="dsx-subhead">{children}</h3>;
}

type Backdrop = "plain" | "canvas" | "art";

/** 미리보기 틀. 유리 부품은 뒤 배경을 바꿔 가며 볼 수 있게 합니다. */
export function Preview({
  children,
  caption,
  backdrop: initial = "plain",
  switchable = false,
  align = "center",
  minHeight = 168,
  stack = false,
}: {
  children: ReactNode;
  caption?: ReactNode;
  backdrop?: Backdrop;
  switchable?: boolean;
  align?: "center" | "start";
  minHeight?: number;
  stack?: boolean;
}) {
  const [backdrop, setBackdrop] = useState<Backdrop>(initial);
  return (
    <figure className="dsx-preview">
      {switchable ? (
        <div className="dsx-preview-bar">
          <span>배경</span>
          <SegmentedControl
            size="small"
            label="미리보기 배경"
            value={backdrop}
            onValueChange={(v) => setBackdrop(v as Backdrop)}
            options={[
              { value: "art", label: "그림" },
              { value: "canvas", label: "바탕" },
              { value: "plain", label: "흰 면" },
            ]}
          />
        </div>
      ) : null}
      <div
        className="dsx-stage"
        data-backdrop={backdrop}
        data-align={align}
        data-stack={stack || undefined}
        style={{ minHeight }}
      >
        {backdrop === "art" ? <BackdropArt /> : null}
        <div className="dsx-stage-content">{children}</div>
      </div>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  );
}

/** 유리 뒤에 깔리는 그림: 색 덩어리 + 원고 글. 유리가 무엇을 흐리는지 보이게 합니다. */
export function BackdropArt() {
  return (
    <div className="dsx-art" aria-hidden="true">
      <span className="dsx-art-blob is-a" />
      <span className="dsx-art-blob is-b" />
      <span className="dsx-art-blob is-c" />
      <p>
        2.3 선행연구 비교 기준 — 서로 다른 연구가 참여자의 경험을 어떻게
        기록했는지 비교하기 위해 방법, 참여 맥락, 자료의 세부 수준을 기준으로
        삼았다. 이 세 기준을 통해 연구마다 포착한 경험과 놓친 경험을 함께
        살펴볼 수 있다.
      </p>
    </div>
  );
}

/** 이름 · 값 · 설명 표 */
export function SpecTable({
  head,
  rows,
}: {
  head: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="dsx-table-wrap">
      <table className="dsx-table">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DoDont({
  doContent,
  doText,
  dontContent,
  dontText,
}: {
  doContent: ReactNode;
  doText: ReactNode;
  dontContent: ReactNode;
  dontText: ReactNode;
}) {
  return (
    <div className="dsx-dodont">
      <figure data-kind="do">
        <div className="dsx-dodont-stage">{doContent}</div>
        <figcaption>
          <strong>Do</strong>
          {doText}
        </figcaption>
      </figure>
      <figure data-kind="dont">
        <div className="dsx-dodont-stage">{dontContent}</div>
        <figcaption>
          <strong>Don’t</strong>
          {dontText}
        </figcaption>
      </figure>
    </div>
  );
}

export function Code({ children }: { children: string }) {
  return (
    <pre className="dsx-code">
      <code>{children.trim()}</code>
    </pre>
  );
}

/** 번호 붙은 구성 설명 */
export function Anatomy({
  figure,
  parts,
}: {
  figure: ReactNode;
  parts: string[];
}) {
  return (
    <div className="dsx-anatomy">
      <div className="dsx-anatomy-figure">{figure}</div>
      <ol>
        {parts.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ol>
    </div>
  );
}

/** 마진 화면에서 쓰는 곳 */
export function UsedIn({ items }: { items: { where: string; file: string }[] }) {
  return (
    <ul className="dsx-usedin">
      {items.map((item) => (
        <li key={item.file + item.where}>
          <span>{item.where}</span>
          <code>{item.file}</code>
        </li>
      ))}
    </ul>
  );
}

/** 가로로 늘어놓은 예시 + 아래 이름 */
export function Specimens({ items }: { items: { label: string; node: ReactNode }[] }) {
  return (
    <div className="dsx-specimens">
      {items.map((item) => (
        <div key={item.label} className="dsx-specimen">
          <div className="dsx-specimen-node">{item.node}</div>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}
