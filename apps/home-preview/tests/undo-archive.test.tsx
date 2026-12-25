// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// 서버 규칙: 보관도 수정 시각을 새로 찍고, 예전 시각으로 저장하면 40001로 막는다(rms_delete_record → rms_save_record).
const server = vi.hoisted(() => ({
  record: { id: "r1", title: "녹음", updatedAt: "t0" } as Record<
    string,
    unknown
  >,
  failNextLoad: false,
}));
vi.mock("@/lib/repository", async (original) => ({
  ...(await original<typeof import("@/lib/repository")>()),
  loadConnected: vi.fn(async () => {
    if (server.failNextLoad) {
      server.failNextLoad = false;
      throw new Error("Failed to fetch");
    }
    const { emptyWorkspace } = await import("@/lib/domain");
    return { ...emptyWorkspace(), recordings: [{ ...server.record }] };
  }),
  rpc: vi.fn(async (name: string) => {
    if (name === "rms_delete_record")
      server.record = { ...server.record, archivedAt: "t1", updatedAt: "t1" };
  }),
  saveRecord: vi.fn(async (_kind: string, value: Record<string, unknown>) => {
    if (value.updatedAt !== server.record.updatedAt)
      throw Object.assign(new Error("다른 창에서 기록이 변경되었습니다."), {
        code: "40001",
      });
    server.record = { ...value, updatedAt: "t2" };
    return server.record;
  }),
}));

import { WorkspaceProvider, useWorkspace } from "@/lib/workspace";
import type { WorkspaceContextValue } from "@/lib/workspace-contract";

let workspace: WorkspaceContextValue;
function Probe() {
  workspace = useWorkspace();
  return null;
}

describe("보관한 뒤 되돌리기", () => {
  beforeEach(async () => {
    server.record = { id: "r1", title: "녹음", updatedAt: "t0" };
    server.failNextLoad = false;
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <WorkspaceProvider
          user={{ id: "u1", name: "김", email: "a@example.test" } as never}
          mode="connected"
        >
          <Probe />
        </WorkspaceProvider>
      </QueryClientProvider>,
    );
    await waitFor(() => expect(workspace.data.recordings).toHaveLength(1));
  });

  it("서버가 새로 찍은 수정 시각으로 저장해 충돌 없이 되돌린다", async () => {
    let undo!: () => Promise<void>;
    await act(
      async () => void (undo = await workspace.remove("recordings", "r1")),
    );
    expect(server.record.archivedAt).toBe("t1");
    await act(async () => undo());
    expect(server.record.archivedAt).toBeUndefined();
    expect(server.record.updatedAt).toBe("t2");
  });

  it("보관한 뒤 새로 불러오지 못했어도 다시 불러와 되돌린다", async () => {
    server.failNextLoad = true;
    let undo!: () => Promise<void>;
    await act(
      async () => void (undo = await workspace.remove("recordings", "r1")),
    );
    await act(async () => undo());
    expect(server.record.archivedAt).toBeUndefined();
  });
});
