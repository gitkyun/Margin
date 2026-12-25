import type { CSSProperties } from "react";
// 사진 색(--majini-photo)은 이 파일이 문서에 적어 둡니다.
import "@/lib/majini-color";
import "./avatar.css";

/**
 * 사람 표시. 사진이 없으므로 이름 첫 글자를 씁니다.
 * 나(`me`)는 마진이 색을 따라가고 다른 사람은 무채색이라, 여러 사람 속에서 나를 바로 찾습니다(D-DS-28).
 * 옆에 이름이 글자로 있으면 `label`을 비워 두 번 읽히지 않게 합니다.
 */
export function Avatar({
  name,
  me = false,
  size = 32,
  label,
}: {
  name: string;
  me?: boolean;
  size?: 16 | 20 | 24 | 32 | 36 | 40 | 72;
  /** 옆에 이름이 없을 때만 넣는 낭독 이름 */
  label?: string;
}) {
  return (
    <span
      className="ds-avatar"
      data-me={me || undefined}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ "--_s": `${size}px` } as CSSProperties}
    >
      {name.trim().slice(0, 1) || "?"}
    </span>
  );
}
