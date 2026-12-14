// @vitest-environment jsdom
import React from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { NavigationGuardProvider } from "@/lib/navigation-guard";
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { ThemeProvider } from "@montage-ui/core";
import { emptyWorkspace } from "@/lib/domain";
import { ReviewComposeDialog } from "@/components/reviews/ReviewComposeDialog";

const workspace = vi.hoisted(() => ({ current: {} as unknown }));
vi.mock("@/lib/workspace", () => ({ useWorkspace: () => workspace.current }));
vi.mock("@/components/PdfViewer", () => ({
  PdfViewer: () => <span>PDF preview</span>,
}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const file = {
  id: "version",
  researchId: "research",
  materialId: "paper",
  fileName: "2장 이론적 배경.pdf",
  number: 1,
  size: 50000,
  mimeType: "application/pdf",
  createdAt: "2026-12-12",
};
function mount(
  options: {
    results?: boolean;
    revisions?: (string | undefined)[];
    blocked?: boolean;
    preview?: boolean;
    noPdf?: boolean;
    initialVersionId?: string;
  } = {},
) {
  const writeText = vi.fn(async () => {
    if (options.blocked) throw Error("clipboard denied");
  });
  vi.stubGlobal(
    "navigator",
    Object.assign(Object.create(navigator), { clipboard: { writeText } }),
  );
  const createReview = vi.fn(async (input) => ({
    ...input,
    id: "request",
    status: "shared",
  }));
  const setSharing = vi.fn();
  const save = vi.fn(async (_, value) => value);
  const data = {
    ...emptyWorkspace(),
    materials: [{ id: "paper", researchId: "research" }],
    versions: options.noPdf
      ? []
      : [
          file,
          { ...file, id: "other", fileName: "hidden.pdf", researchId: "other" },
        ],
    results: options.revisions
      ? options.revisions.map((versionId, i) => ({
          researchId: "research",
          id: "edit-" + i,
          title: "수정본 " + i,
          description: "표에 출처를 추가했어요.",
          updatedAt: "2026-12-13",
          kind: versionId ? "document" : "other",
          versionId,
          location: versionId ? "3쪽" : "",
          feedbackIds: [],
          taskIds: [],
        }))
      : options.results
        ? [
            {
              researchId: "research",
              id: "r1",
              title: "수정본",
              feedbackIds: [],
              taskIds: [],
            },
          ]
        : [],
  };
  if (options.revisions?.includes("second"))
    data.versions.push({
      ...file,
      id: "second",
      number: 2,
      fileName: "결론.pdf",
    });
  const upload = vi.fn(async () => {
    data.versions.push(file);
    return file;
  });
  workspace.current = {
    data,
    user: { id: "student", email: "student@example.test" },
    mode: options.preview ? "preview" : "connected",
    createReview,
    setSharing,
    save,
    upload,
  };
  render(
    <RouterProvider
      router={createMemoryRouter([
        {
          path: "*",
          element: (
            <NavigationGuardProvider>
              <ThemeProvider>
                <ReviewComposeDialog
                  researchId="research"
                  initialVersionId={options.initialVersionId}
                  initialResultIds={options.revisions?.map(
                    (_, i) => "edit-" + i,
                  )}
                  open
                  onClose={vi.fn()}
                  onWriteResult={vi.fn()}
                />
              </ThemeProvider>
            </NavigationGuardProvider>
          ),
        },
      ])}
    />,
  );
  return { createReview, writeText, setSharing, upload, save };
}
const button = (name: string) =>
  screen.getByRole("button", { name, exact: true });
/** 07 기획안 3-1의 3~4: PDF를 고르고 확인 화면에서 받는 주소를 적는다. */
async function select(email = "Professor@example.test") {
  expect(await screen.findByText("처음 검토받을 원고")).toBeTruthy();
  expect(screen.queryByText("hidden.pdf")).toBeNull();
  fireEvent.click(await screen.findByText(file.fileName));
  fireEvent.click(button("다음"));
  expect(
    await screen.findByText(
      "이 이메일로 로그인한 교수님만 PDF 전체를 볼 수 있어요.",
    ),
  ).toBeTruthy();
  fireEvent.change(screen.getByLabelText("받는 교수님 이메일"), {
    target: { value: email },
  });
}
it("수정 결과가 없으면 곧장 PDF를 고르고, 확인 한 화면에서 링크를 한 번만 만든다", async () => {
  const { createReview, writeText } = mount();
  await select();
  fireEvent.click(button("열어 보기"));
  expect(await screen.findByText("PDF preview")).toBeTruthy();
  fireEvent.click(button("링크 만들고 복사"));
  expect(await screen.findByText("링크를 복사했어요")).toBeTruthy();
  expect(createReview).toHaveBeenCalledWith(
    expect.objectContaining({
      professorEmail: "professor@example.test",
      resultIds: [],
      manuscriptVersionId: "version",
      title: file.fileName,
    }),
  );
  expect(writeText).toHaveBeenCalledWith(
    expect.stringMatching(/\/reviews\/request$/),
  );
  expect(screen.getByText("공유 중")).toBeTruthy();
  fireEvent.click(button("링크 다시 복사"));
  await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
  expect(createReview).toHaveBeenCalledTimes(1);
});
it("화면이 다시 그려지기 전에 두 번 눌러도 검토 요청은 한 번만 만든다", async () => {
  const { createReview } = mount({ preview: true });
  await select();
  const create = button("검토 요청 만들기");
  await act(async () => {
    create.click();
    create.click();
  });
  expect(
    await screen.findByText("미리보기에서는 이 브라우저에서만 열 수 있어요."),
  ).toBeTruthy();
  expect(createReview).toHaveBeenCalledTimes(1);
});
it("수정 결과가 있으면 무엇을 보낼지 먼저 묻고, 복사에 실패하면 고를 수 있는 주소를 보인다", async () => {
  const { setSharing } = mount({ blocked: true, results: true });
  expect(
    await screen.findByText("지난 의견을 반영한 결과 1개가 있어요"),
  ).toBeTruthy();
  fireEvent.click(screen.getByText("처음 보내는 원고"));
  await select();
  fireEvent.click(button("링크 만들고 복사"));
  expect(await screen.findByText("링크는 만들었어요")).toBeTruthy();
  expect(
    (screen.getByLabelText("검토 링크") as HTMLInputElement).value,
  ).toMatch(/\/reviews\/request$/);
  fireEvent.click(button("공유 중지"));
  fireEvent.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "공유 중지",
    }),
  );
  await waitFor(() =>
    expect(setSharing).toHaveBeenCalledWith("request", "stopped"),
  );
  expect(await screen.findByText("공유를 중지했어요")).toBeTruthy();
  expect(screen.queryByLabelText("검토 링크")).toBeNull();
  expect(screen.queryByRole("button", { name: "링크 다시 복사" })).toBeNull();
});
it("내 계정 주소는 거절하고, 미리보기는 외부에 복사하지 않는다", async () => {
  const { createReview, writeText } = mount({ preview: true });
  await select("STUDENT@example.test");
  fireEvent.click(button("검토 요청 만들기"));
  expect((await screen.findByRole("alert")).textContent).toContain(
    "내 계정 이메일은 지정할 수 없어요",
  );
  expect(createReview).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("받는 교수님 이메일"), {
    target: { value: "other@example.test" },
  });
  fireEvent.click(button("검토 요청 만들기"));
  expect(
    await screen.findByText("미리보기에서는 이 브라우저에서만 열 수 있어요."),
  ).toBeTruthy();
  expect(writeText).not.toHaveBeenCalled();
});
it("잘못된 PDF는 빈 자료를 만들지 않고, 유효한 파일은 한 번 등록해 골라 둔다", async () => {
  const { upload, save } = mount({ noPdf: true });
  const input = document.querySelector("input[type=file]")!;
  const pick = (text: string) =>
    fireEvent.change(input, {
      target: {
        files: [new File([text], "draft.pdf", { type: "application/pdf" })],
      },
    });
  pick("not pdf");
  await screen.findByRole("alert");
  expect(save).not.toHaveBeenCalled();
  pick("%PDF-1.7");
  await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
  expect(await screen.findByRole("radio", { checked: true })).toBeTruthy();
});

it("원고에서 고른 PDF를 다시 올리거나 공유하지 않고 확인 화면을 연다", async () => {
  const { createReview, setSharing, upload } = mount({
    results: true,
    initialVersionId: file.id,
  });
  expect(await screen.findByLabelText("받는 교수님 이메일")).toBeTruthy();
  expect(screen.getByRole("heading", { name: file.fileName })).toBeTruthy();
  expect(createReview).not.toHaveBeenCalled();
  expect(setSharing).not.toHaveBeenCalled();
  expect(upload).not.toHaveBeenCalled();
});
it("주소에 다른 연구 파일이 들어오면 받는 주소로 넘어가지 않는다", async () => {
  const { createReview } = mount({ initialVersionId: "other" });
  expect(await screen.findByText("처음 검토받을 원고")).toBeTruthy();
  expect(screen.queryByText("hidden.pdf")).toBeNull();
  expect(screen.queryByLabelText("받는 교수님 이메일")).toBeNull();
  expect(createReview).not.toHaveBeenCalled();
});

it.each([
  { ids: [undefined], label: "파일 없음 · 설명으로 검토", pdf: false },
  { ids: [file.id, file.id, undefined], label: file.fileName, pdf: true },
  { ids: [file.id, "second"], label: "PDF 2개", pdf: true },
])(
  "수정 결과의 공개 범위와 PDF 버전을 확인한다 · $label",
  async ({ ids, label, pdf }) => {
    const { createReview } = mount({ revisions: ids, preview: true });
    fireEvent.change(await screen.findByLabelText("교수 계정 이메일"), {
      target: { value: "Professor@example.test" },
    });
    fireEvent.click(button("공유할 내용 확인"));
    const dialog = await screen.findByRole("dialog", {
      name: "공유할 내용 확인",
    });
    const summary = dialog.querySelector("dl")!;
    expect(
      [...summary.querySelectorAll("dt")].map((el) => el.textContent),
    ).toEqual(["받는 교수님", "파일", "보이는 것"]);
    const [recipient, files, scope] = summary.querySelectorAll("dd");
    expect(recipient.textContent).toBe("professor@example.test");
    expect(files.textContent).toBe(label);
    expect(scope.textContent).toContain("수정한 내용");
    expect(scope.textContent?.includes("PDF 전체")).toBe(pdf);
    expect(scope.textContent).not.toMatch(/인용 점검 요약|연결된 피드백/);
    expect(dialog.textContent).not.toContain("hidden.pdf");
    expect(createReview).not.toHaveBeenCalled();
  },
);

it("검토할 수정 결과의 제목과 설명을 눌러도 같은 체크박스가 한 번씩 바뀐다", async () => {
  mount({ revisions: [file.id], preview: true });
  const checkbox = await screen.findByRole("checkbox", { name: /수정본 0/ });
  expect(checkbox.getAttribute("aria-checked")).toBe("true");
  fireEvent.click(screen.getByText("수정본 0"));
  expect(checkbox.getAttribute("aria-checked")).toBe("false");
  fireEvent.click(screen.getByText("표에 출처를 추가했어요."));
  expect(checkbox.getAttribute("aria-checked")).toBe("true");
});
