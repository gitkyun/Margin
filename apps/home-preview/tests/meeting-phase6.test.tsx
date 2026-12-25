// @vitest-environment jsdom
import React from "react";
import {
  createMemoryRouter,
  Link,
  MemoryRouter,
  RouterProvider,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { Meeting, MeetingPoll, Recording, WorkspaceData } from "@/lib/domain";
import { seoulToday } from "@/lib/home-meeting";

// 오늘(서울)에서 n일 뒤 날짜. 고정 날짜를 쓰면 그날이 지나 '다음 미팅'이 아니게 되어 시험이 깨져요.
function daysFromToday(n: number): string {
  const d = new Date(`${seoulToday()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const mockState: {
  mode: "connected" | "preview";
  user: { id: string; email: string; name: string };
  data: WorkspaceData;
  save: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
  uploadPrivate: ReturnType<typeof vi.fn>;
  privateBlob: ReturnType<typeof vi.fn>;
  action: ReturnType<typeof vi.fn>;
} = {
  mode: "connected",
  user: { id: "u-student", email: "student@margin.com", name: "학생" },
  data: {
    researches: [
      {
        id: "r1",
        name: "마진 연구",
        description: "",
        ownerId: "u-student",
        createdAt: "2026-11-01T00:00:00Z",
        updatedAt: "2026-11-01T00:00:00Z",
      },
    ],
    members: [],
    invitations: [],
    meetings: [],
    recordings: [],
    tasks: [],
    feedback: [],
    decisions: [],
    questions: [],
    materials: [],
    versions: [],
    documents: [],
    documentVersions: [],
    results: [],
    reviews: [],
    reviewItems: [],
    rounds: [],
    responses: [],
    comments: [],
    phases: [],
    milestones: [],
    polls: [],
    aiRuns: [],
    aiCandidates: [],
    aiConversations: [],
  } as unknown as WorkspaceData,
  save: vi.fn(),
  remove: vi.fn(),
  uploadPrivate: vi.fn(),
  privateBlob: vi.fn(),
  action: vi.fn(),
};

const transcriptMocks = vi.hoisted(() => ({
  executeAI: vi.fn(),
  getLiveTranscript: vi.fn(),
  saveLiveTranscript: vi.fn(),
}));

vi.mock("@/lib/workspace", () => ({
  useWorkspace: () => ({
    mode: mockState.mode,
    user: mockState.user,
    data: mockState.data,
    save: mockState.save,
    remove: mockState.remove,
  }),
}));

vi.mock("@/lib/experience", () => ({
  useExperience: () => ({
    action: mockState.action,
  }),
  uploadPrivate: (...args: unknown[]) => mockState.uploadPrivate(...args),
  privateBlob: (...args: unknown[]) => mockState.privateBlob(...args),
}));

vi.mock("@/lib/repository", () => ({
  executeAI: transcriptMocks.executeAI,
}));
vi.mock("@/lib/live-transcript", () => ({
  getLiveTranscript: transcriptMocks.getLiveTranscript,
  saveLiveTranscript: transcriptMocks.saveLiveTranscript,
  downloadTranscript: vi.fn(),
}));

import { NavigationGuardProvider } from "@/lib/navigation-guard";
import { NextMeetingPreview } from "@/components/meetings/NextMeetingPreview";
import { SourceAudioClip } from "@/components/recording/SourceAudioClip";
import { RecordingPanel } from "@/components/RecordingPanel";
import { useTextareaSelection } from "@/components/recording/SelectionPopover";

function renderRecordingPanel(openTranscript = false) {
  const router = createMemoryRouter([
    {
      path: "/",
      element: (
        <NavigationGuardProvider>
          <Link to="/next">다음 화면</Link>
          <RecordingPanel
            researchId="r1"
            meetingId="m1"
            openTranscript={openTranscript}
          />
        </NavigationGuardProvider>
      ),
    },
    { path: "/next", element: <p>이동 완료</p> },
  ]);
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  transcriptMocks.executeAI.mockReset();
  transcriptMocks.getLiveTranscript.mockReset().mockResolvedValue(null);
  transcriptMocks.saveLiveTranscript.mockReset();
  mockState.save.mockReset();
  mockState.remove.mockReset();
  mockState.uploadPrivate.mockReset();
  mockState.privateBlob.mockReset();
  mockState.action.mockReset();
  mockState.data.members = [];
  mockState.data.meetings = [];
  mockState.data.polls = [];
  mockState.data.recordings = [];
  mockState.data.tasks = [];
  mockState.data.versions = [];
  mockState.data.questions = [];
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("NextMeetingPreview (MTG-01, MTG-04, MTG-13)", () => {
  it("빈 연구에서는 미팅 만들기와 시간 조율 진입을 보여 준다", () => {
    render(
      <MemoryRouter>
        <NextMeetingPreview researchId="r1" />
      </MemoryRouter>,
    );
    expect(screen.getByText("아직 미팅 기록이 없어요")).toBeTruthy();
    expect(screen.getByRole("link", { name: "미팅 만들기" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /^시간 조율/ })).toBeTruthy();
  });

  it("목표만 있는 다음 미팅은 목표 첫 줄과 준비물 없음 안내를 함께 보여 주고 열린 시간 조율을 연결한다", () => {
    mockState.data.meetings = [
      {
        id: "m1",
        researchId: "r1",
        title: "제6차 논문 지도",
        date: daysFromToday(7),
        time: "14:00",
        status: "preparing",
        goal: "선행연구 비교표 초안 검토\n세부 문헌 목록 확인",
        memo: "",
        memoRevision: 1,
        taskIds: [],
        versionIds: [],
        questionIds: [],
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
        createdBy: "u-student",
      } as Meeting,
    ];
    mockState.data.polls = [
      {
        id: "poll-1",
        researchId: "r1",
        researchName: "마진 연구",
        organizerId: "u-student",
        title: "다음 주 지도 시간 정하기",
        status: "open",
        options: [],
        participants: [],
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
      } as unknown as MeetingPoll,
    ];

    render(
      <MemoryRouter>
        <NextMeetingPreview researchId="r1" />
      </MemoryRouter>,
    );
    expect(screen.getByText("선행연구 비교표 초안 검토")).toBeTruthy();
    expect(screen.getByText("가져갈 준비물이 없어요.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "응답 보기" }).getAttribute("href")).toBe(
      "/schedule/poll-1",
    );
  });
});

describe("SourceAudioClip (REC-04)", () => {
  it("탐색 중 발생한 AbortError는 오류로 표시하지 않고, 전체 녹음 이동 링크를 제공한다", async () => {
    mockState.data.recordings = [
      {
        id: "rec-1",
        researchId: "r1",
        meetingId: "m1",
        title: "지도 녹음",
        fileName: "meeting.webm",
        storagePath: "u-student/r1/rec-1.webm",
        mimeType: "audio/webm",
        size: 1000,
        duration: 30,
        consentAt: "2026-12-01T00:00:00Z",
        visibility: "private",
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
        createdBy: "u-student",
      } as Recording,
    ];
    mockState.privateBlob.mockResolvedValue(new Blob(["audio"]));
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      queueMicrotask(() => this.onloadedmetadata?.(new Event("loadedmetadata")));
    });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(
      new DOMException("interrupted", "AbortError"),
    );
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:test"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });

    render(
      <MemoryRouter>
        <SourceAudioClip
          source={{
            meetingId: "m1",
            recordingId: "rec-1",
            startMs: 5000,
            endMs: 12000,
          }}
        />
      </MemoryRouter>,
    );

    const link = screen.getByRole("link", { name: "전체 녹음으로 이동" });
    expect(link.getAttribute("href")).toBe(
      "/r/r1/meetings/m1?tab=record&src=transcript#audio-rec-1",
    );

    fireEvent.click(screen.getByRole("button", { name: "녹음 구간 재생" }));
    await waitFor(() => expect(HTMLMediaElement.prototype.play).toHaveBeenCalled());
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("RecordingPanel upload error & retry (REC-01)", () => {
  it("올린 음성의 등록에 실패하면 닫기와 이동을 확인하고 같은 파일을 다시 등록한다", async () => {
    const OriginalAudio = globalThis.Audio;
    // jsdom에서 probeAudioDuration이 3초 대기하지 않도록 즉시 메타데이터를 돌려준다.
    vi.stubGlobal(
      "Audio",
      class {
        preload = "";
        duration = 12;
        onloadedmetadata: (() => void) | null = null;
        onerror: (() => void) | null = null;
        set src(_v: string) {
          queueMicrotask(() => this.onloadedmetadata?.());
        }
      },
    );
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:upload"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
    mockState.uploadPrivate.mockResolvedValue(undefined);
    mockState.save
      .mockRejectedValueOnce(new Error("네트워크 오류"))
      .mockResolvedValueOnce({ id: "rec-saved" });

    try {
      renderRecordingPanel();

      const input = screen.getByLabelText("음성 파일 선택") as HTMLInputElement;
      const file = new File(["audio"], "session.m4a", { type: "audio/mp4" });
      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
      expect(screen.getByText("음성은 올렸지만 녹음을 등록하지 못했어요.")).toBeTruthy();
      expect(screen.queryByText("네트워크 오류")).toBeNull();
      expect(mockState.uploadPrivate).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByRole("button", { name: "닫기" }));
      const dismiss = await screen.findByRole("alertdialog", { name: "등록하지 않고 닫을까요?" });
      fireEvent.click(within(dismiss).getByText("취소"));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      expect(screen.getByRole("button", { name: "다시 등록" })).toBeTruthy();

      fireEvent.click(screen.getByRole("link", { name: "다음 화면" }));
      expect(await screen.findByRole("dialog", { name: "저장하지 않고 이동할까요?" })).toBeTruthy();
      expect(screen.getByText("등록하지 않은 녹음이 있어요.")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "계속 편집" }));
      expect(screen.queryByText("이동 완료")).toBeNull();
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

      fireEvent.click(screen.getByRole("button", { name: "다시 등록" }));
      await waitFor(() => expect(mockState.save).toHaveBeenCalledTimes(2));
      // 이미 올라간 파일은 다시 uploadPrivate하지 않고 같은 ID로 저장만 재시도한다.
      expect(mockState.uploadPrivate).toHaveBeenCalledTimes(1);
      expect(mockState.save.mock.calls[1][1].id).toBe(mockState.save.mock.calls[0][1].id);
      expect(screen.queryByRole("alert")).toBeNull();
      fireEvent.click(screen.getByRole("link", { name: "다음 화면" }));
      expect(await screen.findByText("이동 완료")).toBeTruthy();
    } finally {
      vi.stubGlobal("Audio", OriginalAudio);
    }
  });
});

describe("SelectionPopover IME & touch (MTG-08)", () => {
  function Harness() {
    const field = React.useRef<HTMLTextAreaElement>(null);
    const host = React.useRef<HTMLDivElement>(null);
    const sel = useTextareaSelection(field, host);
    return (
      <div ref={host}>
        <textarea ref={field} defaultValue="선행연구 비교표 정리" />
        <span data-testid="anchor">{sel.anchor ? "open" : "closed"}</span>
      </div>
    );
  }

  it("한글 조합(isComposing) 중 keyup은 팝오버를 열지 않고, touchend 선택은 팝오버를 연다", async () => {
    render(<Harness />);
    const textarea = screen.getByRole("textbox") as HTMLTextAreaElement;
    textarea.setSelectionRange(0, 4);

    const composingEvt = new KeyboardEvent("keyup", {
      key: "ArrowRight",
      shiftKey: true,
      bubbles: true,
    });
    Object.defineProperty(composingEvt, "isComposing", { value: true });
    textarea.dispatchEvent(composingEvt);
    expect(screen.getByTestId("anchor").textContent).toBe("closed");

    fireEvent.touchEnd(textarea);
    await waitFor(() =>
      expect(screen.getByTestId("anchor").textContent).toBe("open"),
    );
  });
});

describe("RecordingPanel audio share & retry (REC-02)", () => {
  it("혼자 하는 연구에는 공유할 사람이 없어 음성 공유가 보이지 않는다", async () => {
    mockState.data.recordings = [
      {
        id: "rec-solo",
        researchId: "r1",
        meetingId: "m1",
        title: "혼자 한 녹음",
        fileName: "meeting.webm",
        storagePath: "u-student/r1/rec-solo.webm",
        mimeType: "audio/webm",
        size: 1000,
        duration: 42,
        consentAt: "2026-12-01T00:00:00Z",
        visibility: "private",
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
        createdBy: "u-student",
      } as Recording,
    ];
    renderRecordingPanel();
    fireEvent.click(screen.getByRole("button", { name: "혼자 한 녹음 메뉴" }));
    expect(await screen.findByRole("menuitem", { name: "이름 바꾸기" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "음성 공유" })).toBeNull();
  });

  it("소유자만 음성 공유 버튼이 보이고, 확인 후 저장 실패 시 인라인 오류와 재시도 버튼을 표시한다", async () => {
    mockState.data.members = [
      { researchId: "r1", userId: "u-student", role: "owner", status: "active" },
      { researchId: "r1", userId: "u-mate", role: "editor", status: "active" },
    ] as typeof mockState.data.members;
    mockState.data.recordings = [
      {
        id: "rec-share-1",
        researchId: "r1",
        meetingId: "m1",
        title: "지도 녹음",
        fileName: "meeting.webm",
        storagePath: "u-student/r1/rec-share-1.webm",
        mimeType: "audio/webm",
        size: 1000,
        duration: 42,
        consentAt: "2026-12-01T00:00:00Z",
        visibility: "private",
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
        createdBy: "u-student",
      } as Recording,
    ];
    mockState.save
      .mockRejectedValueOnce(new Error("공유 상태 저장 실패"))
      .mockResolvedValueOnce({ ...mockState.data.recordings[0], visibility: "shared" });

    renderRecordingPanel();

    fireEvent.click(screen.getByRole("button", { name: "지도 녹음 메뉴" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "음성 공유" }));
    expect(
      await screen.findByText(
        "공동연구자는 음성만 들을 수 있어요. 받아쓴 글은 나만 봐요.",
      ),
    ).toBeTruthy();

    const confirmButtons = screen.getAllByRole("button", { name: "음성 공유" });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]!);

    await waitFor(() =>
      expect(screen.getByText("음성 공유 상태를 바꾸지 못했어요. 다시 시도해 주세요.")).toBeTruthy(),
    );
    expect(screen.queryByText("공유 상태 저장 실패")).toBeNull();
    expect(mockState.save).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    await waitFor(() => expect(mockState.save).toHaveBeenCalledTimes(2));
    expect(mockState.save).toHaveBeenLastCalledWith(
      "recordings",
      expect.objectContaining({ id: "rec-share-1", visibility: "shared" }),
    );
  });
});

describe("저장한 녹음 관리 (REC-06)", () => {
  const recording = {
    id: "rec-1",
    researchId: "r1",
    meetingId: "m1",
    title: "지도 녹음",
    fileName: "meeting.webm",
    storagePath: "u-student/r1/rec-1.webm",
    mimeType: "audio/webm",
    size: 1000,
    duration: 42,
    consentAt: "2026-12-01T00:00:00Z",
    visibility: "private",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    createdBy: "u-student",
  } as Recording;

  it("⋯에서 이름을 바꾸면 이름만 저장한다", async () => {
    mockState.data.recordings = [recording];
    mockState.save.mockResolvedValue({ ...recording, title: "제5차 녹음" });
    renderRecordingPanel();

    fireEvent.click(screen.getByRole("button", { name: "지도 녹음 메뉴" }));
    fireEvent.click(
      await screen.findByRole("menuitem", { name: "이름 바꾸기" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "녹음 이름 바꾸기",
    });
    const field = within(dialog).getByRole("textbox", { name: "녹음 이름" });
    expect((field as HTMLInputElement).value).toBe("지도 녹음");
    fireEvent.change(field, { target: { value: "  제5차 녹음 " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(mockState.save).toHaveBeenCalledWith("recordings", {
        ...recording,
        title: "제5차 녹음",
      }),
    );
  });

  it("⋯에서 보관하면 지우지 않고 보관 함수를 한 번 부른다", async () => {
    mockState.data.recordings = [recording];
    renderRecordingPanel();

    fireEvent.click(screen.getByRole("button", { name: "지도 녹음 메뉴" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "보관" }));

    await waitFor(() =>
      expect(mockState.remove).toHaveBeenCalledWith("recordings", "rec-1"),
    );
    expect(mockState.remove).toHaveBeenCalledTimes(1);
  });
});

describe("SavedTranscript AI replacement", () => {
  it.each([
    ["AI 다듬기", "AI로 다듬을까요?", "punctuate_transcript"],
    ["다시 받아쓰기", "다시 받아쓸까요?", "transcribe_recording"],
  ])("%s 확인 후 수정문만 교체한다", async (button, title, mode) => {
    mockState.data.recordings = [{
      id: "rec-saved",
      researchId: "r1",
      meetingId: "m1",
      title: "지도 녹음",
      duration: 30,
      createdBy: "u-student",
      visibility: "private",
    } as Recording];
    const saved = {
      recording_id: "rec-saved",
      raw_segments: [{ text: "원문입니다.", final: true }],
      edited_text: "직접 수정한 글입니다.",
      consent_at: "2026-12-01T00:00:00Z",
      warnings: [],
      revision: 3,
      updated_at: "2026-12-01T00:00:00Z",
    };
    transcriptMocks.getLiveTranscript.mockResolvedValue(saved);
    transcriptMocks.executeAI.mockResolvedValue({
      answer: "새 AI 결과입니다.",
      transcriptSegments: [{ text: "다른 원문", final: true }],
    });
    transcriptMocks.saveLiveTranscript.mockResolvedValue({
      ...saved,
      edited_text: "새 AI 결과입니다.",
      revision: 4,
    });
    renderRecordingPanel(true);

    // 가끔 쓰는 일은 ⋯ 안에 있어요. 밖에는 '글 수정'만 둡니다(REC-11).
    fireEvent.click(
      await screen.findByRole("button", { name: "받아쓴 글 메뉴" }),
    );
    fireEvent.click(await screen.findByRole("menuitem", { name: button }));
    const dialog = await screen.findByRole("alertdialog", { name: title });
    expect(within(dialog).getByText(/처음 받아쓴 글은 ‘원문 보기’에 남아요/)).toBeTruthy();
    expect(transcriptMocks.executeAI).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: button }));

    expect(await screen.findByText("새 AI 결과입니다.")).toBeTruthy();
    expect(transcriptMocks.executeAI).toHaveBeenCalledWith(expect.objectContaining({ mode }));
    expect(transcriptMocks.saveLiveTranscript).toHaveBeenCalledWith(
      expect.objectContaining({
        edited_text: "새 AI 결과입니다.",
        raw_segments: saved.raw_segments,
        revision: 3,
      }),
      "r1", "u-student", "connected",
    );
  });
});
