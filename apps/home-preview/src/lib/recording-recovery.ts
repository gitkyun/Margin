// 녹음 복구(07 3단계): 녹음하는 동안 1초마다 나오는 음성 조각을 이 브라우저의 IndexedDB에 남깁니다.
// 창이 닫히거나 휴대폰이 탭을 정리해 녹음이 끊겨도, 다음에 앱을 열면 남은 조각을 모아
// '저장되지 않은 녹음 다시 올리기'로 올릴 수 있어요. 저장하거나 버리면 지웁니다.
// IndexedDB가 없는 환경(시험·사생활 보호 창 일부)에서는 아무것도 하지 않아요.

const DB_NAME = "margin-recording-recovery";
const DB_VERSION = 1;
const SESSIONS = "sessions";
const CHUNKS = "chunks";

export interface RecoveryMeta {
  id: string;
  userId: string;
  researchId: string;
  meetingId: string;
  mimeType: string;
  startedAt: string;
  /** 마지막으로 남긴 경과 시간(초) */
  seconds: number;
  /** 마지막으로 남긴 받아쓴 글 */
  transcript: string;
  liveText: boolean;
}

interface ChunkRow {
  sessionId: string;
  seq: number;
  blob: Blob;
}

function available(): boolean {
  return typeof indexedDB !== "undefined";
}

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SESSIONS))
        db.createObjectStore(SESSIONS, { keyPath: "id" });
      if (!db.objectStoreNames.contains(CHUNKS))
        db.createObjectStore(CHUNKS, { keyPath: ["sessionId", "seq"] });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      opening = null;
      reject(request.error);
    };
  });
  return opening;
}

function done(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function sessionRange(id: string): IDBKeyRange {
  return IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER]);
}

export async function saveRecoveryMeta(meta: RecoveryMeta): Promise<void> {
  if (!available()) return;
  const db = await open();
  const tx = db.transaction(SESSIONS, "readwrite");
  tx.objectStore(SESSIONS).put(meta);
  await done(tx);
}

export async function appendRecoveryChunk(
  sessionId: string,
  seq: number,
  blob: Blob,
): Promise<void> {
  if (!available()) return;
  const db = await open();
  const tx = db.transaction(CHUNKS, "readwrite");
  tx.objectStore(CHUNKS).put({ sessionId, seq, blob } satisfies ChunkRow);
  await done(tx);
}

/** 이 사용자가 남긴 녹음 가운데 가장 최근 것. 조각이 하나도 없으면 지우고 없다고 돌려줘요. */
export async function findRecovery(
  userId: string,
): Promise<RecoveryMeta | null> {
  if (!available()) return null;
  const db = await open();
  const metas = await new Promise<RecoveryMeta[]>((resolve, reject) => {
    const request = db
      .transaction(SESSIONS, "readonly")
      .objectStore(SESSIONS)
      .getAll();
    request.onsuccess = () => resolve(request.result as RecoveryMeta[]);
    request.onerror = () => reject(request.error);
  });
  const mine = metas
    .filter((meta) => meta.userId === userId)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  for (const meta of mine) {
    const count = await new Promise<number>((resolve, reject) => {
      const request = db
        .transaction(CHUNKS, "readonly")
        .objectStore(CHUNKS)
        .count(sessionRange(meta.id));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    if (count > 0) return meta;
    await clearRecovery(meta.id);
  }
  return null;
}

/** 남은 조각을 순서대로 이어 붙인 음성 */
export async function loadRecoveryAudio(meta: RecoveryMeta): Promise<Blob> {
  const db = await open();
  const rows = await new Promise<ChunkRow[]>((resolve, reject) => {
    const request = db
      .transaction(CHUNKS, "readonly")
      .objectStore(CHUNKS)
      .getAll(sessionRange(meta.id));
    request.onsuccess = () => resolve(request.result as ChunkRow[]);
    request.onerror = () => reject(request.error);
  });
  rows.sort((a, b) => a.seq - b.seq);
  return new Blob(
    rows.map((row) => row.blob),
    { type: meta.mimeType },
  );
}

export async function clearRecovery(sessionId: string): Promise<void> {
  if (!available()) return;
  const db = await open();
  const tx = db.transaction([SESSIONS, CHUNKS], "readwrite");
  tx.objectStore(SESSIONS).delete(sessionId);
  tx.objectStore(CHUNKS).delete(sessionRange(sessionId));
  await done(tx);
}
