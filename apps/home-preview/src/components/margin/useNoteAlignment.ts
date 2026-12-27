import { useLayoutEffect, useRef } from "react";

/**
 * 원문의 줄바꿈은 브라우저에 맡깁니다. 같은 줄에 여러 건이 있거나
 * 앞 주석이 길어질 때만 다음 주석을 아래로 밀어 겹침을 막습니다.
 * 원문 순서로 놓인 주석들의 자연 간격에 필요한 만큼만 더합니다.
 */
export function useNoteAlignment(active: boolean) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const sheet = root.current;
    if (!sheet || !active) return;
    const notes = Array.from(
      sheet.querySelectorAll<HTMLElement>("[data-note-id]"),
    );
    if (!notes.length) return;
    const sources = new Map<string, HTMLElement>();
    const origins = sheet.querySelectorAll<HTMLElement>("[data-note-source]");
    for (const origin of origins) {
      for (const id of origin.dataset.noteSource!.split(" ")) {
        if (!sources.has(id)) sources.set(id, origin);
      }
    }
    function align() {
      let shift = 0;
      const margins = notes.map((note) => {
        const origin = sources.get(note.dataset.noteId!);
        const line = note.querySelector(".paper-baseline");
        const old = parseFloat(note.style.marginBlockStart) || 0;
        const distance = origin && line
          ? origin.getBoundingClientRect().top - line.getBoundingClientRect().top
          : 0;
        const next = Math.max(0, old + distance - shift);
        shift += next - old;
        return next;
      });
      notes.forEach((note, i) => {
        const margin = margins[i] + "px";
        if (note.style.marginBlockStart !== margin) note.style.marginBlockStart = margin;
      });
    }
    align();
    const observer = new ResizeObserver(align);
    observer.observe(sheet);
    notes.forEach((note) => observer.observe(note));
    sheet.querySelectorAll(".memo-body, .meeting-memo, .section-heading")
      .forEach((el) => observer.observe(el));
    sheet.addEventListener("scroll", align, true);
    document.fonts?.addEventListener("loadingdone", align);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener("loadingdone", align);
      sheet.removeEventListener("scroll", align, true);
      notes.forEach((note) => note.style.removeProperty("margin-block-start"));
    };
  });
  return root;
}
