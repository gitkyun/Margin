import { describe, expect, it, vi } from "vitest";
import { createInstantSaver } from "../src/lib/instant-save";

type Task = {
  id: string;
  updatedAt: string;
  title: string;
  dueDate: string | null;
};

/** 서버·미리보기처럼 updatedAt이 다르면 거부하고, 저장할 때마다 updatedAt을 올리는 가짜 저장소 */
function fakeStore(initial: Task) {
  let current = initial;
  let tick = 0;
  const save = vi.fn(async (value: Task) => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    if (value.updatedAt !== current.updatedAt)
      throw new Error("다른 창에서 이 기록이 바뀌었어요.");
    tick += 1;
    current = {
      ...value,
      updatedAt: `2026-12-05T00:00:${String(tick).padStart(2, "0")}Z`,
    };
    return current;
  });
  return { save, get: () => current };
}

const base: Task = {
  id: "t1",
  updatedAt: "2026-12-05T00:00:00Z",
  title: "할 일",
  dueDate: null,
};

describe("instant saver (2026-12-05 QA-01)", () => {
  it("saves rapid edits of one record in order without false conflicts", async () => {
    const store = fakeStore(base);
    const onError = vi.fn();
    const saveInstant = createInstantSaver<Task>(store.save, onError);
    // 화면은 첫 저장이 끝나기 전까지 같은 옛 기록(base)을 들고 있습니다.
    const keys = ["2026-12-01", "2026-12-10", "2026-12-15"];
    await Promise.all(keys.map((dueDate) => saveInstant(base, { dueDate })));
    expect(onError).not.toHaveBeenCalled();
    expect(store.get().dueDate).toBe("2026-12-15");
    expect(store.save).toHaveBeenCalledTimes(3);
  });

  it("keeps fields changed by earlier saves when a later edit uses the old copy", async () => {
    const store = fakeStore(base);
    const saveInstant = createInstantSaver<Task>(store.save, vi.fn());
    await Promise.all([
      saveInstant(base, { title: "고친 제목" }),
      saveInstant(base, { dueDate: "2026-12-20" }),
    ]);
    expect(store.get()).toMatchObject({
      title: "고친 제목",
      dueDate: "2026-12-20",
    });
  });

  it("lets a patch function read the latest record", async () => {
    const store = fakeStore({ ...base, title: "a" });
    const saveInstant = createInstantSaver<Task>(store.save, vi.fn());
    await Promise.all([
      saveInstant({ ...base, title: "a" }, (latest) => ({
        title: `${latest.title}b`,
      })),
      saveInstant({ ...base, title: "a" }, (latest) => ({
        title: `${latest.title}c`,
      })),
    ]);
    expect(store.get().title).toBe("abc");
  });

  it("still reports a real conflict from another window", async () => {
    const store = fakeStore(base);
    const onError = vi.fn();
    const saveInstant = createInstantSaver<Task>(store.save, onError);
    await store.save({ ...base, title: "다른 창" });
    await saveInstant(base, { dueDate: "2026-12-15" });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(store.get().title).toBe("다른 창");
  });
});
