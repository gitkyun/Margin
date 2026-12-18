import { beforeEach, expect, it, vi } from "vitest";
import { requestScholar } from "./client";

const mocks = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("../supabase", () => ({
  supabase: { functions: { invoke: mocks.invoke } },
}));

beforeEach(() => mocks.invoke.mockReset());

it("blocks preview requests before invoking the server", async () => {
  await expect(
    requestScholar("preview", { action: "resolve", input: "10.1234/work" }),
  ).rejects.toMatchObject({
    code: "offline",
    message: "서지 조회는 온라인에서만 돼요",
  });
  expect(mocks.invoke).not.toHaveBeenCalled();
});

it("invokes the authenticated function and localizes known errors", async () => {
  const request = { action: "resolve", input: "10.1234/work" } as const;
  const data = { work: { doi: request.input, cslJson: { title: "Example" } } };
  mocks.invoke.mockResolvedValueOnce({ data, error: null });
  await expect(requestScholar("connected", request)).resolves.toEqual(data);
  expect(mocks.invoke).toHaveBeenCalledWith("scholar", {
    body: request,
    signal: undefined,
  });

  mocks.invoke.mockResolvedValueOnce({
    data: null,
    error: {
      context: Response.json(
        { code: "not_found", error: "Provider text" },
        { status: 404 },
      ),
    },
  });
  await expect(requestScholar("connected", request)).rejects.toMatchObject({
    code: "not_found",
    message: "서지 정보를 찾지 못했어요. 제목이나 DOI를 확인해 주세요.",
  });
});
