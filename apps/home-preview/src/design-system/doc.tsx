import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { IconCheck, IconCopy } from "@montage-ui/icon";
import { SegmentedControl } from "@/components/ui/segmented";
import { toast } from "sonner";
import { t } from "@/lib/i18n";

/** 문서 제목을 HTML id로 바꿔요(우측 목차 연동용). */
export function slugifySection(title: string): string {
  return (
    "sec-" +
    title
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
  );
}

/** 클립보드 복사(비보안 환경 폴백 포함) */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.className = "sr-only";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * 디자인 시스템 문서 틀.
 * 파운데이션(SEED 틀): 한두 줄 소개 → 개념 → 토큰 표(클릭 복사) → 사용 규칙(Do/Don't) → 예시 → 관련 문서
 * 컴포넌트(SEED 틀): 제목·설명 → 큰 미리보기 무대 → 구성(Anatomy) → 속성(PropertyBlock) → 가이드라인(HierarchyTable·Do/Don't) → 접근성 → 관련 부품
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
  const sectionId = id ?? slugifySection(title);
  return (
    <section className="dsx-section" id={sectionId} data-toc-title={title}>
      <h2>{title}</h2>
      {description ? <p className="dsx-section-desc">{description}</p> : null}
      {children}
    </section>
  );
}

export function SubHead({ children }: { children: ReactNode }) {
  return <h3 className="dsx-subhead">{children}</h3>;
}

export function NarrowState({
  label,
  children,
  description,
}: {
  label: string;
  children?: ReactNode;
  description?: string;
}) {
  return (
    <DocSection title={t("긴 한국어 · 좁은 폭")}>
      <Preview stack minHeight={0} caption={t("최대 320px")}>
        <div className="dsx-box-320 dsx-stack-sm dsx-narrow-demo">
          <strong>{label}</strong>
          {children}
          {description ? <p>{description}</p> : null}
        </div>
      </Preview>
    </DocSection>
  );
}

type Backdrop = "plain" | "canvas" | "art";
type PreviewTab = "preview" | "code";

/** 미리보기 틀. 기본은 SEED식 밝은 회색 무대이며, `scale`로 부품을 크게 보여 줄 수 있어요. */
export function Preview({
  children,
  caption,
  code,
  backdrop: initial = "canvas",
  switchable = false,
  align = "center",
  minHeight = 280,
  stack = false,
  scale = 1,
}: {
  children: ReactNode;
  caption?: ReactNode;
  code?: string;
  backdrop?: Backdrop;
  switchable?: boolean;
  align?: "center" | "start";
  minHeight?: number;
  stack?: boolean;
  scale?: number;
}) {
  const [backdrop, setBackdrop] = useState<Backdrop>(initial);
  const [tab, setTab] = useState<PreviewTab>("preview");
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const trimmedCode = code?.trim() ?? "";
  const showBar = switchable || Boolean(trimmedCode);
  const scaled = scale !== 1;

  async function handleCopy() {
    if (!trimmedCode) return;
    const ok = await copyToClipboard(trimmedCode);
    if (ok) {
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error("코드를 복사하지 못했어요.");
    }
  }

  return (
    <figure className="dsx-preview">
      {showBar ? (
        <div className="dsx-preview-bar">
          {trimmedCode ? (
            <div className="dsx-preview-tabs" role="tablist" aria-label="미리보기 전환">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "preview"}
                className="dsx-preview-tab"
                onClick={() => setTab("preview")}
              >
                미리보기
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "code"}
                className="dsx-preview-tab"
                onClick={() => setTab("code")}
              >
                코드
              </button>
            </div>
          ) : (
            <span />
          )}
          <div className="dsx-preview-controls">
            {switchable && tab === "preview" ? (
              <div className="dsx-preview-bg-picker">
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
            {trimmedCode ? (
              <button
                type="button"
                className="dsx-copy-btn"
                data-copied={copied || undefined}
                onClick={() => void handleCopy()}
              >
                {copied ? <IconCheck width={14} height={14} aria-hidden="true" /> : <IconCopy width={14} height={14} aria-hidden="true" />}
                <span>{copied ? "복사됨" : "복사"}</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === "code" && trimmedCode ? (
        <pre className="dsx-preview-code">
          <code>{trimmedCode}</code>
        </pre>
      ) : (
        <div
          className="dsx-stage"
          data-backdrop={backdrop}
          data-align={align}
          data-stack={stack || undefined}
          data-scaled={scaled || undefined}
          data-compact={minHeight === 0 || undefined}
          style={
            {
              "--dsx-stage-min-h": `${minHeight}px`,
              ...(scaled ? { "--dsx-stage-scale": String(scale) } : {}),
            } as CSSProperties
          }
        >
          {backdrop === "art" ? <BackdropArt /> : null}
          <div className="dsx-stage-content">{children}</div>
        </div>
      )}
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  );
}

/** 유리 뒤에 깔리는 그림: 색 덩어리 + 원고 글. 유리가 무엇을 흐리는지 보이게 해요. */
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

/** 눌러서 CSS 변수 이름을 복사하는 토큰 버튼 */
export function CopyToken({
  token,
  copyValue,
}: {
  token: string;
  copyValue?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  async function onCopy() {
    const value = copyValue ?? `var(${token})`;
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopied(true);
      toast.success(`${value} 복사했어요`);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1600);
    } else {
      toast.error("토큰을 복사하지 못했어요.");
    }
  }

  return (
    <button
      type="button"
      className="dsx-token-copy"
      data-copied={copied || undefined}
      onClick={() => void onCopy()}
      title={`클릭해서 ${copyValue ?? `var(${token})`} 복사`}
    >
      <code>{token}</code>
      <span className="dsx-token-copy-state" aria-hidden="true">
        {copied ? "복사됨" : <IconCopy width={12} height={12} />}
      </span>
    </button>
  );
}

/** 이름 · 값 · 설명 표 */
export function SpecTable({
  head,
  rows,
  reflow = false,
}: {
  head: string[];
  rows: ReactNode[][];
  reflow?: boolean;
}) {
  return (
    <div className="dsx-table-wrap" data-reflow={reflow || undefined}>
      <table className="dsx-table" role={reflow ? "table" : undefined}>
        <thead role={reflow ? "rowgroup" : undefined}>
          <tr role={reflow ? "row" : undefined}>
            {head.map((h) => (
              <th key={h} scope="col" role={reflow ? "columnheader" : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role={reflow ? "rowgroup" : undefined}>
          {rows.map((row, i) => (
            <tr key={i} role={reflow ? "row" : undefined}>
              {row.map((cell, j) => (
                <td key={j} role={reflow ? "cell" : undefined}>
                  {reflow && j > 0 ? (
                    <>
                      <span className="dsx-table-cell-label" aria-hidden="true">{head[j]}</span>
                      <span className="dsx-table-cell-value">{cell}</span>
                    </>
                  ) : (
                    cell
                  )}
                </td>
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
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const trimmed = children.trim();

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  async function onCopy() {
    const ok = await copyToClipboard(trimmed);
    if (ok) {
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className="dsx-code-wrap">
      <button
        type="button"
        className="dsx-code-copy"
        data-copied={copied || undefined}
        onClick={() => void onCopy()}
      >
        {copied ? "복사됨" : "복사"}
      </button>
      <pre className="dsx-code">
        <code>{trimmed}</code>
      </pre>
    </div>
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

export type PropertySpecimen = {
  label: string;
  detail?: string;
  node: ReactNode;
};

/** 속성 한 항목(제목 · 설명 · 예시 줄, 예시마다 아래에 이름표). */
export function PropertyBlock({
  title,
  description,
  items,
  children,
  backdrop = "canvas",
  switchable = false,
  stack = false,
  scale = 1,
  minHeight = 200,
  caption,
  code,
}: {
  title: string;
  description?: ReactNode;
  items?: PropertySpecimen[];
  children?: ReactNode;
  backdrop?: Backdrop;
  switchable?: boolean;
  stack?: boolean;
  scale?: number;
  minHeight?: number;
  caption?: ReactNode;
  code?: string;
}) {
  return (
    <div className="dsx-prop-block">
      <h3 className="dsx-subhead">{title}</h3>
      {description ? <p className="dsx-prop-desc">{description}</p> : null}
      <Preview
        backdrop={backdrop}
        switchable={switchable}
        stack={stack}
        scale={scale}
        minHeight={minHeight}
        caption={caption}
        code={code}
      >
        {items ? (
          <div className="dsx-prop-row" data-stack={stack || undefined}>
            {items.map((item) => (
              <div key={item.label} className="dsx-prop-item">
                <div className="dsx-prop-node">{item.node}</div>
                <span className="dsx-prop-label">{item.label}</span>
                {item.detail ? (
                  <small className="dsx-prop-detail">{item.detail}</small>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          children
        )}
      </Preview>
    </div>
  );
}

export type HierarchyRow = {
  level: string;
  variant: ReactNode;
  count: string;
  usage: ReactNode;
};

/** 강조 단계 · 변형 · 화면 안 개수 · 쓰임 4열 위계 표 */
export function HierarchyTable({ rows }: { rows: HierarchyRow[] }) {
  return (
    <div className="dsx-hierarchy">
      <SpecTable
        reflow
        head={["강조 단계", "변형", "화면 안 개수", "쓰임"]}
        rows={rows.map((row) => [
          row.level,
          row.variant,
          <span className="dsx-hierarchy-count">{row.count}</span>,
          row.usage,
        ])}
      />
    </div>
  );
}

/** 문서 하단 관련 문서 카드 묶음 */
export function RelatedDocs({
  items,
  go,
}: {
  items: { route: string; title: string; description: string }[];
  go?: (route: string) => void;
}) {
  return (
    <div className="dsx-grid-2">
      {items.map((item) => (
        <a
          key={item.route}
          className="dsx-card-link"
          href={`#/${item.route}`}
          onClick={(e) => {
            if (!go) return;
            e.preventDefault();
            go(item.route);
          }}
        >
          <strong>{item.title}</strong>
          <span>{item.description}</span>
        </a>
      ))}
    </div>
  );
}
