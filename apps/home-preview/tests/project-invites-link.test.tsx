// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const calls = vi.hoisted(() => ({ create: vi.fn(), renew: vi.fn() }));
vi.mock("@/lib/project-invites", () => ({
  listProjectInvites: async () => [],
  createProjectInvite: calls.create,
  renewProjectInviteLink: calls.renew,
  revokeProjectInvite: vi.fn(),
  roleLabel: (role: string) => (role === "advisor" ? "지도교수" : "공동연구자"),
}));
import { ProjectInvites } from "../src/pages/settings/ProjectInvites";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const invite = {
  id: "11111111-1111-4111-8111-111111111111",
  researchId: "a",
  email: "person@example.test",
  role: "editor",
  status: "pending",
  createdAt: "2026-12-12T05:00:00Z",
  expiresAt: "2026-12-19T05:00:00Z",
  invitedBy: "owner",
  invitedByName: "주인",
};

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const ui = (researchId: string) => (
    <QueryClientProvider client={client}>
      <ProjectInvites
        researchId={researchId}
        canInviteEditor
        canInviteAdvisor={false}
      />
    </QueryClientProvider>
  );
  return { ui, view: render(ui("a")) };
}

it("메일 없이 초대 링크를 만들고, 만든 링크를 복사할 수 있게 보여 준다", async () => {
  calls.create.mockResolvedValue({ invite, link: "https://x.test/join?token=t" });
  setup();
  await act(async () => {});
  const create = screen.getByRole("button", { name: "초대 링크 만들기" });
  expect((create as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByRole("textbox", { name: "초대할 이메일" }), {
    target: { value: "person@example.test" },
  });
  await act(async () => {
    fireEvent.click(create);
  });
  expect(calls.create).toHaveBeenCalledWith({
    researchId: "a",
    email: "person@example.test",
    role: "editor",
  });
  expect(
    screen.getByText("person@example.test 초대 링크를 만들었어요."),
  ).toBeTruthy();
  expect(screen.getByRole("button", { name: "링크 복사" })).toBeTruthy();
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "링크 복사" }));
  });
  const manual = screen.getByLabelText("초대 링크를 직접 복사해 주세요.") as HTMLInputElement;
  expect(manual.readOnly).toBe(true);
  expect(manual.value).toBe("https://x.test/join?token=t");
  expect(document.body.textContent).not.toMatch(/메일을? ?보내|발송/);
});

it("연구를 바꾸면 방금 만든 링크와 입력을 비운다", async () => {
  calls.create.mockResolvedValue({ invite, link: "https://x.test/join?token=t" });
  const { ui, view } = setup();
  await act(async () => {});
  fireEvent.change(screen.getByRole("textbox", { name: "초대할 이메일" }), {
    target: { value: "person@example.test" },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "초대 링크 만들기" }));
  });
  view.rerender(ui("b"));
  await act(async () => {});
  expect(screen.queryByRole("button", { name: "링크 복사" })).toBeNull();
  expect(
    (screen.getByRole("textbox", { name: "초대할 이메일" }) as HTMLInputElement)
      .value,
  ).toBe("");
});
