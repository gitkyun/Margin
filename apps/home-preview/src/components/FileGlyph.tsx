import { Icon } from "@/components/icons";
import "./file-glyph.css";

/** 파일 이름의 확장자를 띠 글자로 바꿔요(네 글자까지). 확장자가 없으면 undefined. */
export function fileTypeLabel(fileName?: string) {
  const dot = fileName?.lastIndexOf(".") ?? -1;
  if (!fileName || dot <= 0 || dot === fileName.length - 1) return undefined;
  return fileName.slice(dot + 1, dot + 5).toUpperCase();
}

/** 파일이 없는 것의 띠: 마진에서 쓴 글, 서지만 있는 참고문헌, 링크 */
const KIND_ICON = { writing: "edit", reference: "book", link: "link" } as const;
export type FileGlyphKind = keyof typeof KIND_ICON;

/**
 * 파일 종류 표(시안 A): 종이 한 장 위에 확장자 띠를 얹은 그림이에요. PDF는 빨간 띠, 글은 파란 띠예요.
 * 바로 옆 글자가 파일 이름과 종류를 말하므로 읽기 도구에는 숨겨요.
 */
export function FileGlyph({
  fileName,
  kind,
  size = "md",
}: {
  fileName?: string;
  /** 파일이 아닌 것. 띠에 글자 대신 아이콘을 넣어요. */
  kind?: FileGlyphKind;
  /** sm 24×28 · md 36×42 · lg 44×52 */
  size?: "sm" | "md" | "lg";
}) {
  const label = kind ? undefined : fileTypeLabel(fileName);
  return (
    <span
      className="file-glyph"
      data-type={kind ?? label?.toLowerCase()}
      data-size={size}
      aria-hidden="true"
    >
      {kind ? (
        <b>
          <Icon name={KIND_ICON[kind]} variant="fill" size={10} />
        </b>
      ) : (
        label && <b>{label}</b>
      )}
    </span>
  );
}
