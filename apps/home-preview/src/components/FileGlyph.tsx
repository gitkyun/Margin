import "./file-glyph.css";

/** 파일 이름의 확장자를 띠 글자로 바꿔요(네 글자까지). 확장자가 없으면 undefined. */
export function fileTypeLabel(fileName?: string) {
  const dot = fileName?.lastIndexOf(".") ?? -1;
  if (!fileName || dot <= 0 || dot === fileName.length - 1) return undefined;
  return fileName.slice(dot + 1, dot + 5).toUpperCase();
}

/**
 * 파일 종류 표(시안 A): 종이 한 장 위에 확장자 띠를 얹은 그림이에요.
 * 바로 옆 글자가 파일 이름과 종류를 말하므로 읽기 도구에는 숨겨요.
 */
export function FileGlyph({ fileName }: { fileName?: string }) {
  const label = fileTypeLabel(fileName);
  return (
    <span
      className="file-glyph"
      data-type={label?.toLowerCase()}
      aria-hidden="true"
    >
      {label && <b>{label}</b>}
    </span>
  );
}
