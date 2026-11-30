import { AIError } from "./validation.ts";

export const FILE_WORKER_URL =
  Deno.env.get("FILE_WORKER_URL") ??
  "https://margin-files.rlgus801-dad.workers.dev";
export const MAX_INLINE_BYTES = 25 * 1024 * 1024;

function encodeBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function estimateMediaTokens(
  mimeType: string,
  byteLength: number,
): number {
  if (mimeType.startsWith("audio/")) {
    return Math.max(1024, Math.ceil(byteLength / 400));
  }
  return Math.max(1024, Math.ceil(byteLength / 750));
}

export async function downloadAuthorizedMedia(options: {
  bucket: "research-files" | "research-private";
  path: string;
  token: string;
  supabaseUrl: string;
  publishableKey: string;
  signal: AbortSignal;
}): Promise<{ data: string; byteLength: number; contentType?: string }> {
  const { bucket, path, token, supabaseUrl, publishableKey, signal } = options;
  let response: Response | null = null;
  let fallback = false;
  try {
    response = await fetch(
      `${FILE_WORKER_URL}/file?${new URLSearchParams({ bucket, path })}`,
      { headers: { Authorization: token }, signal },
    );
    if (response.status === 404) {
      const body = await response
        .clone()
        .json()
        .catch(() => null);
      if (body?.error?.code === "NOT_IN_R2") fallback = true;
    }
  } catch (error) {
    if (signal.aborted) throw error;
    fallback = true;
  }

  if (fallback || !response) {
    const encodedPath = path
      .split("/")
      .map((part) => encodeURIComponent(part))
      .join("/");
    response = await fetch(
      `${supabaseUrl}/storage/v1/object/${bucket}/${encodedPath}`,
      {
        headers: { apikey: publishableKey, Authorization: token },
        signal,
      },
    );
  }

  if (!response.ok) {
    if (response.status === 403 || response.status === 401) {
      throw new AIError("FORBIDDEN", "파일을 읽을 권한이 없어요.", 403);
    }
    throw new AIError(
      "SOURCE_UNAVAILABLE",
      "파일 서버에서 파일을 가져오지 못했어요. 잠시 뒤 다시 시도해 주세요.",
      502,
    );
  }

  const contentLength = Number(response.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_INLINE_BYTES) {
    throw new AIError(
      "INPUT_TOO_LARGE",
      "25MB 이하 파일만 AI로 직접 읽을 수 있어요. 파일을 나누어 올려 주세요.",
      413,
    );
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!bytes.length) {
    throw new AIError("SOURCE_MISSING", "비어 있는 파일이에요.", 409);
  }
  if (bytes.length > MAX_INLINE_BYTES) {
    throw new AIError(
      "INPUT_TOO_LARGE",
      "25MB 이하 파일만 AI로 직접 읽을 수 있어요. 파일을 나누어 올려 주세요.",
      413,
    );
  }

  return {
    data: encodeBase64(bytes),
    byteLength: bytes.length,
    contentType: response.headers.get("content-type") ?? undefined,
  };
}
