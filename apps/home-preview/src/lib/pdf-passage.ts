const ignored = /[\s\p{Dash_Punctuation}\u00ad\u200b\u2060]/gu;

function normalize(character: string) {
  return character.normalize("NFKC").toLowerCase().replace(ignored, "");
}

interface PassagePosition {
  item: number;
  offset: number;
}

/** PDF 글자 조각의 UTF-16 위치를 보존하면서 줄바꿈·붙임표·합자를 정규화합니다. */
export function findPdfPassage(
  items: readonly string[],
  sentence: string,
): { start: PassagePosition; end: PassagePosition } | null {
  const needle = Array.from(sentence, normalize).join("");
  if (!needle) return null;

  const starts: PassagePosition[] = [];
  const ends: PassagePosition[] = [];
  const page: string[] = [];
  items.forEach((item, index) => {
    let offset = 0;
    for (const character of item) {
      const normalized = normalize(character);
      page.push(normalized);
      for (let i = 0; i < normalized.length; i++) {
        starts.push({ item: index, offset });
        ends.push({ item: index, offset: offset + character.length });
      }
      offset += character.length;
    }
  });

  const at = page.join("").indexOf(needle);
  return at < 0
    ? null
    : { start: starts[at], end: ends[at + needle.length - 1] };
}
