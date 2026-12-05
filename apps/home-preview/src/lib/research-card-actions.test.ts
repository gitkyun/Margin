import { describe, expect, it } from "vitest";
import {
  researchCardActions,
  researchListView,
  researchStatusBadge,
} from "./research-card-actions";

const ids = (view: Parameters<typeof researchCardActions>[0], owner: boolean) =>
  researchCardActions(view, owner).map((a) => a.id);

describe("research card actions", () => {
  it("lets only the owner archive or move a research to the trash", () => {
    expect(ids("active", true)).toEqual([
      "open",
      "open-tab",
      "settings",
      "complete",
      "archive",
      "trash",
    ]);
    expect(ids("active", false)).toEqual(["open", "open-tab", "settings"]);
    expect(ids("archived", true)).toEqual([
      "open",
      "open-tab",
      "settings",
      "unarchive",
      "trash",
    ]);
  });

  it("lets the owner move a research between active and completed", () => {
    expect(ids("completed", true)).toEqual([
      "open",
      "open-tab",
      "settings",
      "uncomplete",
      "archive",
      "trash",
    ]);
    expect(ids("completed", false)).toEqual(["open", "open-tab", "settings"]);
    expect(ids("archived", true)).not.toContain("complete");
  });

  it("distinguishes unarchive label for active vs completed archived researches", () => {
    const activeArchived = researchCardActions("archived", true, false).find(
      (a) => a.id === "unarchive",
    );
    const completedArchived = researchCardActions("archived", true, true).find(
      (a) => a.id === "unarchive",
    );
    expect(activeArchived?.label).toBe("진행 중으로 복원");
    expect(completedArchived?.label).toBe("완료된 연구로 복원");
  });

  it("offers only restore in the trash, and nothing to non-owners", () => {
    expect(ids("trash", true)).toEqual(["restore"]);
    expect(ids("trash", false)).toEqual([]);
  });

  it("reads unknown views as active and labels each list", () => {
    expect(researchListView(null)).toBe("active");
    expect(researchListView("weird")).toBe("active");
    expect(researchListView("trash")).toBe("trash");
    expect(researchListView("completed")).toBe("completed");
    expect(researchStatusBadge("completed")).toEqual({
      label: "완료",
      tone: "positive",
    });
    expect(researchStatusBadge("active")).toEqual({
      label: "진행 중",
      tone: "active",
    });
    expect(researchStatusBadge("archived").tone).toBe("neutral");
    expect(researchStatusBadge("trash").tone).toBe("negative");
  });
});
