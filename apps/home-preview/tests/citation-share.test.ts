import { describe, expect, it } from "vitest";
import {
  buildCitationShare,
  citationShareChoices,
  latestChecks,
} from "../src/lib/scholar/citation-share";
import type { CitationCheck, DocumentRecord } from "../src/lib/domain";

const row = (
  id: string,
  entryHash: string,
  checkedAt: string,
  verdict: CitationCheck["bib"]["verdict"],
  extra: Partial<CitationCheck> = {},
): CitationCheck => ({
  id,
  researchId: "r",
  createdAt: checkedAt,
  updatedAt: checkedAt,
  createdBy: "me",
  documentId: "d",
  versionId: null,
  entryText: `entry ${entryHash}`,
  entryHash,
  entryIndex: Number(entryHash),
  bib: { verdict, fields: [] },
  checkedAt,
  ...extra,
});
const document = { id: "d", researchId: "r", title: "원고", createdAt: "", updatedAt: "" } as DocumentRecord;

describe("인용 점검 요약 함께 보내기", () => {
  it("같은 항목은 가장 최근 점검만 남긴다", () => {
    const rows = latestChecks([
      row("a", "1", "2026-12-01T00:00:00Z", "not-found"),
      row("b", "1", "2026-12-02T00:00:00Z", "match"),
      row("c", "0", "2026-12-01T00:00:00Z", "mismatch"),
    ]);
    expect(rows.map((r) => r.id)).toEqual(["c", "b"]);
  });

  it("내가 점검한 글만 고르고, 고른 항목만 보낸다", () => {
    const data = {
      documents: [document],
      citationChecks: [
        row("a", "0", "2026-12-02T00:00:00Z", "match"),
        row("b", "1", "2026-12-02T00:00:00Z", "not-found"),
        row("x", "2", "2026-12-03T00:00:00Z", "mismatch", { createdBy: "other" }),
      ],
    };
    const [choice] = citationShareChoices(data, "r", "me");
    expect(choice.rows).toHaveLength(2);
    expect(buildCitationShare(choice, ["b"])).toEqual({
      documentTitle: "원고",
      checkedAt: "2026-12-02T00:00:00Z",
      counts: { match: 1, mismatch: 0, "not-found": 1, excluded: 0, unverified: 0 },
      rows: [{ entry: "entry 1", verdict: "not-found" }],
    });
    expect(citationShareChoices(data, "r", "nobody")).toEqual([]);
  });
});
