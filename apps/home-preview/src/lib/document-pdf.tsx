import { t } from "@/lib/i18n";
import { formatInstant } from "./datetime";
import { timeParts } from "./time-format";
import {
  Document,
  Page,
  Text,
  View,
  Font,
  pdf,
  StyleSheet,
} from "@react-pdf/renderer";
import type { DocumentVersion } from "./domain";

Font.registerHyphenationCallback((word) => [word]);

const INK = "#20232a";
const SUB = "#6b7280";
const LINE = "#d5d9df";
/**
 * 인쇄해 읽는 종이라 화면 토큰 대신 pt로 적습니다. 본문 10.5, 줄 간격 1.7, 좌우 여백 62(글줄 약 45자).
 * lineHeight를 적는 자리에는 fontSize도 함께 적습니다. react-pdf는 같은 자리의 글자 크기를 못 찾으면
 * 18pt로 계산해 줄이 두 배로 벌어지고 쪽 번호가 잘려 나갑니다.
 */
const styles = StyleSheet.create({
  page: {
    fontFamily: "PretendardPDF",
    fontSize: 10.5,
    paddingTop: 60,
    paddingBottom: 64,
    paddingHorizontal: 62,
    color: INK,
  },
  title: { fontSize: 20, fontWeight: 700, lineHeight: 1.35 },
  meta: {
    fontSize: 8.5,
    lineHeight: 1.4,
    color: SUB,
    marginTop: 6,
    paddingBottom: 14,
    marginBottom: 20,
    borderBottomWidth: 0.75,
    borderColor: LINE,
  },
  paragraph: { fontSize: 10.5, lineHeight: 1.7, marginBottom: 9 },
  heading1: { fontSize: 15.5, fontWeight: 700, lineHeight: 1.4, marginTop: 18, marginBottom: 8 },
  heading2: { fontSize: 13, fontWeight: 700, lineHeight: 1.4, marginTop: 15, marginBottom: 6 },
  heading3: { fontSize: 11, fontWeight: 700, lineHeight: 1.4, marginTop: 11, marginBottom: 5 },
  list: { marginBottom: 9 },
  listNested: { marginTop: 3, marginBottom: 0 },
  item: { flexDirection: "row", marginBottom: 3 },
  marker: { width: 16, fontSize: 10.5, lineHeight: 1.7, color: SUB },
  itemBody: { flex: 1 },
  itemText: { fontSize: 10.5, lineHeight: 1.7 },
  quote: {
    marginBottom: 11,
    paddingLeft: 12,
    borderLeftWidth: 2,
    borderColor: LINE,
    color: "#4b5563",
  },
  rule: { borderBottomWidth: 0.75, borderColor: LINE, marginVertical: 14 },
  table: {
    // 논문 표처럼 가로줄만 긋습니다.
    borderTopWidth: 1,
    borderColor: "#9aa1ab",
    marginTop: 4,
    marginBottom: 14,
  },
  row: { flexDirection: "row", borderBottomWidth: 0.75, borderColor: LINE },
  cell: {
    flex: 1,
    paddingVertical: 5,
    paddingHorizontal: 7,
  },
  headCell: { backgroundColor: "#f4f5f8", fontWeight: 700 },
  cellText: { fontSize: 9.5, lineHeight: 1.5 },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 62,
    right: 62,
    flexDirection: "row",
    justifyContent: "space-between",
    color: SUB,
  },
  footerTitle: { flex: 1, fontSize: 8, marginRight: 24 },
  footerPage: { width: 60, fontSize: 8, textAlign: "right" },
});
type N = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string }[];
  content?: N[];
};

const plain = (n: N): string =>
  n.type === "hardBreak" ? "\n" : (n.text ?? n.content?.map(plain).join("") ?? "");

/** 굵게·취소선을 살립니다. 기울임은 한글 글꼴에 모양이 없어 보통 글자로 둡니다. */
function inline(n: N, key: number): React.ReactNode {
  if (n.type === "hardBreak") return "\n";
  if (n.text === undefined) return n.content?.map(inline) ?? "";
  const marks = new Set(n.marks?.map((mark) => mark.type));
  if (!marks.has("bold") && !marks.has("strike")) return n.text;
  return (
    <Text
      key={key}
      style={{
        ...(marks.has("bold") ? { fontWeight: 700 as const } : {}),
        ...(marks.has("strike") ? { textDecoration: "line-through" as const } : {}),
      }}
    >
      {n.text}
    </Text>
  );
}

/** 목록 항목·표 칸·인용문은 문단과 다른 블록을 함께 담을 수 있어 안의 문단만 자기 모양으로 그립니다. */
function nested(n: N, textStyle: (typeof styles)["itemText"]): React.ReactNode {
  return n.content?.map((child, i) =>
    child.type === "paragraph" ? (
      <Text key={i} style={textStyle}>
        {child.content?.map(inline) ?? " "}
      </Text>
    ) : (
      block(child, i, true)
    ),
  );
}

function block(n: N, i: number, inside = false): React.ReactNode {
  switch (n.type) {
    case "table":
      return (
        <View key={i} style={styles.table}>
          {n.content?.map((row, j) => (
            <View key={j} style={styles.row} wrap={false}>
              {row.content?.map((cell, k) => (
                <View
                  key={k}
                  style={
                    cell.type === "tableHeader"
                      ? [styles.cell, styles.headCell]
                      : styles.cell
                  }
                >
                  {nested(cell, styles.cellText)}
                </View>
              ))}
            </View>
          ))}
        </View>
      );
    case "bulletList":
    case "orderedList": {
      const start = Number(n.attrs?.start ?? 1) || 1;
      return (
        <View key={i} style={inside ? styles.listNested : styles.list}>
          {n.content?.map((item, j) => (
            <View key={j} style={styles.item}>
              <Text style={styles.marker}>
                {n.type === "orderedList" ? `${start + j}.` : "•"}
              </Text>
              <View style={styles.itemBody}>{nested(item, styles.itemText)}</View>
            </View>
          ))}
        </View>
      );
    }
    case "blockquote":
      return (
        <View key={i} style={styles.quote}>
          {nested(n, styles.itemText)}
        </View>
      );
    case "horizontalRule":
      return <View key={i} style={styles.rule} />;
    case "heading": {
      const level = n.attrs?.level;
      return (
        <Text
          key={i}
          // 제목만 쪽 맨 아래에 남지 않게 다음 글 두 줄 자리가 없으면 함께 넘깁니다.
          minPresenceAhead={48}
          style={
            level === 1
              ? styles.heading1
              : level === 2
                ? styles.heading2
                : styles.heading3
          }
        >
          {n.content?.map(inline) ?? " "}
        </Text>
      );
    }
    default:
      return (
        <Text key={i} style={styles.paragraph}>
          {n.content?.length ? n.content.map(inline) : " "}
        </Text>
      );
  }
}

/** 글 맨 앞 제목이 문서 제목과 같으면 한 번만 적습니다. */
export function pdfBlocks(version: Pick<DocumentVersion, "title" | "content">): N[] {
  const blocks = (version.content as N).content ?? [];
  const [first, ...rest] = blocks;
  return first?.type === "heading" && plain(first).trim() === version.title.trim()
    ? rest
    : blocks;
}

/**
 * 글꼴은 압축하지 않은 TTF를 씁니다. woff를 주면 PDF 도구가 글자를 넣을 때마다 압축을 자바스크립트로 다시 풀어
 * 짧은 글도 만드는 데 5초 넘게 걸리고 그동안 화면이 멈췄습니다(TTF 0.2초).
 */
export async function documentPDF(
  version: DocumentVersion,
  fontSource = "/fonts/Pretendard-Regular.ttf",
): Promise<Blob> {
  Font.register({
    family: "PretendardPDF",
    fonts: [
      { src: fontSource, fontWeight: 400 },
      { src: fontSource.replace("-Regular.", "-Bold."), fontWeight: 700 },
    ],
  });
  return pdf(
    <Document title={version.title} author={t("마진")}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>{version.title}</Text>
        <Text style={styles.meta}>
          {formatInstant(version.createdAt, {
            year: "numeric",
            month: "long",
            day: "numeric",
            ...timeParts(),
          })}
          {/* 아직 저장하지 않은 미리보기는 번호가 0입니다. */}
          {version.number > 0 &&
            ` · ${t("버전 {number}", { number: version.number })}`}
        </Text>
        {pdfBlocks(version).map((n, i) => block(n, i))}
        <View style={styles.footer} fixed>
          <Text style={styles.footerTitle}>{version.title}</Text>
          <Text
            style={styles.footerPage}
            render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
          />
        </View>
      </Page>
    </Document>,
  ).toBlob();
}
