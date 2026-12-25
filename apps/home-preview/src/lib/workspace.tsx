import { t } from "@/lib/i18n";
import { createContext, useContext, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { buildDemo } from "./demo";
import { assertConnected, friendlyError } from "./supabase";
import {
  executeAI,
  getFile,
  loadConnected,
  loadPreview,
  rpc,
  saveRecord,
  snapshotForResult,
  updatePreview,
  uploadFile,
  UploadConnectionError,
} from "./repository";
import {
  emptyWorkspace,
  now,
  uid,
  type AppUser,
  type EntityKind,
  type EntityMap,
  type Meeting,
  type Research,
  type ReviewRequest,
  type ReviewResponse,
  type WorkspaceData,
} from "./domain";
import type { WorkspaceContextValue } from "./workspace-contract";
// Preview follows the server's conflict rule instead of silently replacing another tab's edit.
function assertUnchanged(
  current: { updatedAt: string } | undefined,
  incoming: { updatedAt: string },
) {
  if (current && current.updatedAt !== incoming.updatedAt)
    throw new Error(
      t(
        "다른 창에서 이 기록이 바뀌었어요. 작성한 내용은 그대로 있으니 복사해 둔 뒤 새로고침해 주세요.",
      ),
    );
}
const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);
export function WorkspaceProvider({
  user,
  mode,
  children,
}: {
  user: AppUser;
  mode: "preview" | "connected";
  children: ReactNode;
}) {
  const cache = useQueryClient(),
    key = ["workspace", mode, user.id];
  const query = useQuery({
    queryKey: key,
    queryFn: mode === "preview" ? loadPreview : loadConnected,
    staleTime: 15000,
    refetchOnWindowFocus: true,
    refetchInterval: mode === "connected" ? 30000 : false,
    retry: 1,
  });
  const refresh = async () => {
    await cache.invalidateQueries({ queryKey: key });
  };
  const localChange = async (change: (data: WorkspaceData) => void) => {
    const data = await updatePreview(change);
    cache.setQueryData(key, data);
    return data;
  };
  async function save<K extends EntityKind>(
    kind: K,
    value: EntityMap[K],
    options?: { skipRefresh?: boolean },
  ): Promise<EntityMap[K]> {
    if (mode === "connected") {
      const result = await saveRecord(kind, value);
      if (!options?.skipRefresh) await refresh();
      return result;
    }
    const updated = {
      ...value,
      createdBy: value.createdBy ?? user.id,
      updatedBy: user.id,
      updatedAt: now(),
      ...(kind === "documents"
        ? { revision: ((value as EntityMap["documents"]).revision ?? 0) + 1 }
        : {}),
      ...(kind === "documentVersions"
        ? {
            number:
              1 +
              (query.data?.documentVersions
                .filter(
                  (v) =>
                    v.documentId ===
                    (value as EntityMap["documentVersions"]).documentId,
                )
                .reduce((n, v) => Math.max(n, v.number), 0) ?? 0),
          }
        : {}),
    };
    await localChange((data) => {
      const list = data[kind] as EntityMap[K][];
      const index = list.findIndex((item) => item.id === value.id);
      if (index < 0) list.push(updated);
      else {
        assertUnchanged(list[index], value);
        list[index] = updated;
      }
    });
    return updated;
  }
  async function saveResearch(value: Research) {
    if (!value.name.trim()) throw new Error(t("연구 이름을 적어 주세요."));
    if (mode === "connected") {
      const result = await rpc<Research>("rms_save_research", {
        p_value: value,
      });
      await refresh();
      return result;
    }
    const updated = { ...value, updatedAt: now() };
    await localChange((data) => {
      const index = data.researches.findIndex((r) => r.id === value.id);
      if (index < 0) data.researches.push(updated);
      else {
        assertUnchanged(data.researches[index], value);
        data.researches[index] = updated;
      }
    });
    return updated;
  }
  const value: WorkspaceContextValue = {
    data: query.data ?? emptyWorkspace(),
    user,
    mode,
    loading: query.isLoading,
    loaded: query.data !== undefined,
    error: !query.data && query.error ? friendlyError(query.error) : null,
    refreshError: query.data && query.error ? friendlyError(query.error) : null,
    refresh,
    save,
    saveResearch,
    async savePreparation(meeting, questions) {
      if (mode === "connected") {
        const stored = await rpc<Meeting>("rms_save_preparation", {
          p_meeting: meeting,
          p_questions: questions,
        });
        await refresh();
        return stored;
      }
      let stored: Meeting | undefined;
      await localChange((data) => {
        for (const question of questions) {
          const at = data.questions.findIndex((q) => q.id === question.id);
          if (at < 0) data.questions.push(question);
          else {
            assertUnchanged(data.questions[at], question);
            data.questions[at] = { ...question, updatedAt: now() };
          }
        }
        const index = data.meetings.findIndex((m) => m.id === meeting.id);
        if (index < 0) throw new Error(t("미팅을 찾을 수 없어요."));
        assertUnchanged(data.meetings[index], meeting);
        stored = { ...meeting, updatedAt: now() };
        data.meetings[index] = stored;
      });
      return stored!;
    },
    async remove(kind, id) {
      if (mode === "connected") {
        await rpc("rms_delete_record", { p_kind: kind, p_id: id });
        await refresh();
      } else {
        // 서버처럼 보관도 수정 시각을 새로 찍어요. 예전 값으로 되돌리면 충돌로 막히는 것까지 같습니다.
        await localChange((data) => {
          const record = (
            data[kind] as {
              id: string;
              updatedAt: string;
              archivedAt?: string;
            }[]
          ).find((r) => r.id === id);
          if (record) record.archivedAt = record.updatedAt = now();
        });
      }
      return async () => {
        const latest = () =>
          (
            cache.getQueryData<WorkspaceData>(key)?.[kind] as
              (EntityMap[typeof kind] & { archivedAt?: string })[] | undefined
          )?.find((r) => r.id === id);
        // 보관한 뒤 새로 불러오지 못했으면 화면에 남은 값이 예전 것이라 먼저 다시 불러와요.
        if (!latest()?.archivedAt) await refresh();
        const record = latest();
        if (!record)
          throw new Error(t("되돌릴 기록을 찾지 못했어요. 새로고침해 주세요."));
        if (record.archivedAt)
          await save(kind, { ...record, archivedAt: undefined });
      };
    },
    async upload(file, material, onProgress, signal) {
      const version = await uploadFile(
        file,
        material,
        user.id,
        mode,
        onProgress,
        signal,
      );
      version.number =
        (query.data?.versions
          .filter((v) => v.materialId === material.id)
          .reduce((max, v) => Math.max(max, v.number), 0) ?? 0) + 1;
      try {
        return await save("versions", version);
      } catch {
        throw new UploadConnectionError(version);
      }
    },
    openFile: (version) => getFile(version, mode),
    runAI: async (input, signal) => {
      try {
        return await executeAI(input, signal);
      } finally {
        await refresh();
      }
    },
    async createReview(input) {
      if (mode === "connected") {
        const result = input.manuscriptVersionId
          ? await rpc<ReviewRequest>("rms_create_manuscript", {
              p_input: {
                researchId: input.researchId,
                versionId: input.manuscriptVersionId,
                professorEmail: input.professorEmail,
                requestKey: input.requestKey,
              },
            })
          : await rpc<ReviewRequest>("rms_create_review", { p_input: input });
        await refresh();
        return result;
      }
      let result: ReviewRequest | null = null;
      await localChange((data) => {
        const file = input.manuscriptVersionId
          ? data.versions.find(
              (version) =>
                version.id === input.manuscriptVersionId &&
                version.researchId === input.researchId &&
                !version.archivedAt,
            )
          : undefined;
        if (!file && !input.resultIds.length)
          throw new Error(t("검토할 수정 결과를 선택해 주세요."));
        const time = now();
        result = {
          id: uid(),
          researchId: input.researchId,
          title: file?.fileName ?? input.title,
          ...(file && { firstManuscript: true }),
          professorEmail: input.professorEmail,
          status: "shared",
          createdAt: time,
          updatedAt: time,
          ...(input.citationSummary
            ? { citationSummary: input.citationSummary }
            : {}),
        };
        data.reviews.push(result);
        if (file) {
          // 첫 원고: 가짜 수정 결과 없이 항목 하나와 1차를 그 PDF로 만듭니다(07 4절).
          const item = {
            id: uid(),
            requestId: result.id,
            resultId: null,
            title: file.fileName,
          };
          data.reviewItems.push(item);
          data.rounds.push({
            id: uid(),
            requestId: result.id,
            itemId: item.id,
            number: 1,
            title: file.fileName,
            description: "",
            feedbackExcerpt: "",
            location: "",
            versionId: file.id,
            fileName: file.fileName,
            storagePath: file.storagePath,
            createdAt: time,
          });
          return;
        }
        for (const resultId of input.resultIds) {
          const record = data.results.find(
            (r) => r.id === resultId && r.researchId === input.researchId,
          );
          if (!record) throw new Error(t("수정 결과를 찾을 수 없어요."));
          const item = {
            id: uid(),
            requestId: result.id,
            resultId,
            title: record.title,
          };
          const round = snapshotForResult(
            data,
            result.id,
            item.id,
            resultId,
            1,
          );
          data.reviewItems.push(item);
          data.rounds.push(round);
        }
      });
      return result!;
    },
    async recheck(input) {
      if (mode === "connected") {
        await rpc("rms_recheck", { p_input: input });
        await refresh();
        return;
      }
      await localChange((data) => {
        const request = data.reviews.find((r) => r.id === input.requestId);
        if (!request || request.status !== "shared")
          throw new Error(
            t("공유 중인 검토 요청에서만 다시 확인을 요청할 수 있어요."),
          );
        const rounds = data.rounds.filter((r) => r.itemId === input.itemId);
        data.rounds.push(
          snapshotForResult(
            data,
            input.requestId,
            input.itemId,
            input.resultId,
            Math.max(...rounds.map((r) => r.number), 0) + 1,
          ),
        );
      });
    },
    async recheckManuscript(input) {
      if (mode === "connected") {
        await rpc("rms_recheck_manuscript", { p_input: input });
        await refresh();
        return;
      }
      // 미리보기: 서버와 같은 조건(공유 중, 첫 원고 항목, 최신 차수, 다른 PDF, 바뀐 곳 필수)을 확인합니다.
      await localChange((data) => {
        const request = data.reviews.find((r) => r.id === input.requestId);
        if (!request || request.status !== "shared")
          throw new Error(
            t("공유 중인 검토 요청에서만 다시 확인을 요청할 수 있어요."),
          );
        const item = data.reviewItems.find(
          (r) =>
            r.id === input.itemId &&
            r.requestId === request.id &&
            r.resultId === null,
        );
        if (!item)
          throw new Error(t("첫 원고 항목에서 다시 검토를 요청해 주세요."));
        const latest = data.rounds
          .filter((r) => r.itemId === item.id)
          .sort((a, b) => b.number - a.number)[0];
        if (!latest || latest.id !== input.afterRoundId)
          throw new Error(
            t("새 검토 차수가 있어요. 새로고침한 뒤 다시 시도해 주세요."),
          );
        const description = input.description.trim();
        if (!description) throw new Error(t("바뀐 곳을 적어 주세요."));
        const file = data.versions.find(
          (v) =>
            v.id === input.versionId &&
            v.researchId === request.researchId &&
            !v.archivedAt &&
            v.mimeType === "application/pdf",
        );
        if (!file)
          throw new Error(
            t("연결한 파일을 찾을 수 없어요. 파일을 확인해 주세요."),
          );
        if (file.id === latest.versionId)
          throw new Error(
            t("지난 차수와 같은 파일이에요. 고친 PDF를 골라 주세요."),
          );
        data.rounds.push({
          id: uid(),
          requestId: request.id,
          itemId: item.id,
          number: latest.number + 1,
          title: item.title,
          description,
          feedbackExcerpt: "",
          location: input.location.trim(),
          versionId: file.id,
          fileName: file.fileName,
          storagePath: file.storagePath,
          createdAt: now(),
        });
        request.updatedAt = now();
      });
    },
    async respond(input) {
      if (mode === "preview")
        throw new Error(
          t("검토 의견은 실제 교수 계정으로 로그인한 뒤 남길 수 있어요."),
        );
      await rpc("rms_respond", { p_input: input });
      await refresh();
    },
    async comment(input) {
      if (!input.body.trim()) throw new Error(t("댓글을 적어 주세요."));
      if (mode === "connected") {
        await rpc("rms_comment", { p_input: input });
        await refresh();
        return;
      }
      await localChange((data) =>
        data.comments.push({
          id: uid(),
          roundId: input.roundId,
          userId: user.id,
          authorName: user.name,
          body: input.body,
          parentId: input.parentId,
          resolved: false,
          createdAt: now(),
        }),
      );
    },
    async resolveComment(id, resolved) {
      if (mode === "connected") {
        await rpc("rms_resolve_comment", { p_id: id, p_resolved: resolved });
        await refresh();
        return;
      }
      await localChange((data) => {
        const comment = data.comments.find((c) => c.id === id);
        if (comment) comment.resolved = resolved;
      });
    },
    async updateComment(id, body) {
      if (mode === "connected") {
        await rpc("rms_update_comment", { p_id: id, p_body: body });
        await refresh();
        return;
      }
      await localChange((data) => {
        const comment = data.comments.find((c) => c.id === id);
        if (!comment || comment.userId !== user.id || comment.deletedAt) return;
        comment.body = body.trim();
        comment.editedAt = new Date().toISOString();
      });
    },
    async deleteComment(id) {
      if (mode === "connected") {
        await rpc("rms_delete_comment", { p_id: id });
        await refresh();
        return;
      }
      await localChange((data) => {
        const comment = data.comments.find((c) => c.id === id);
        if (!comment || comment.userId !== user.id) return;
        comment.body = "";
        comment.deletedAt = new Date().toISOString();
      });
    },
    async setSharing(requestId, status, professorEmail) {
      if (mode === "connected") {
        await rpc("rms_set_sharing", {
          p_input: { requestId, status, professorEmail },
        });
        await refresh();
        return;
      }
      await localChange((data) => {
        const request = data.reviews.find((r) => r.id === requestId);
        if (request) {
          request.status = status;
          if (professorEmail) request.professorEmail = professorEmail;
          request.updatedAt = now();
        }
      });
    },
    async markRead(roundId) {
      if (mode === "connected") {
        await rpc("rms_mark_read", { p_round_id: roundId });
        await refresh();
        return;
      }
      await localChange((data) => {
        const index = data.reads.findIndex(
          (r) => r.roundId === roundId && r.userId === user.id,
        );
        const read = { roundId, userId: user.id, lastSeenAt: now() };
        if (index < 0) data.reads.push(read);
        else data.reads[index] = read;
      });
    },
    async responseHistory(roundId) {
      return mode === "connected"
        ? rpc<ReviewResponse[]>("rms_response_history", { p_round_id: roundId })
        : [];
    },
    async seedDemo() {
      if (mode === "preview") {
        let id = "";
        await localChange((data) => {
          const demo = buildDemo(user.id);
          Object.assign(data, demo);
          id = demo.researches[0].id;
        });
        return id;
      }
      const demo = buildDemo(user.id);
      const research = demo.researches[0];
      delete research.nextMeetingId;
      const created = await saveResearch(research);
      const meeting = {
        ...demo.meetings[1],
        taskIds: [],
        versionIds: [],
        questionIds: [],
      };
      await save("meetings", meeting);
      return created.id;
    },
    async signOut() {
      if (mode === "connected") {
        const { error } = await assertConnected().auth.signOut({
          scope: "local",
        });
        if (error)
          throw new Error(
            t(
              "로그아웃하지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.",
            ),
          );
      }
      cache.clear();
    },
  };
  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}
/** 워크스페이스 밖(공개 화면)에서도 부를 수 있는 판. 밖이면 null이에요. */
export function useOptionalWorkspace(): WorkspaceContextValue | null {
  return useContext(WorkspaceContext);
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context)
    throw new Error(t("화면을 불러오지 못했어요. 새로고침해 주세요."));
  return context;
}
