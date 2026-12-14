/**
 * 글을 클립보드에 넣습니다.
 *
 * 서버 응답을 기다린 뒤에 복사할 주소처럼 아직 값이 없으면 Promise를 넘깁니다. 사파리는 누른 순간이
 * 지나간 뒤의 writeText를 막기 때문에, 누른 순간에 ClipboardItem을 먼저 만들고 내용은 나중에
 * 채웁니다(Chrome·Firefox도 같은 방식을 지원). 이 경로가 없는 브라우저는 값을 기다렸다가 writeText를 씁니다.
 * 복사를 못 하면 예외를 던지므로, 부르는 쪽은 고를 수 있는 주소를 대신 보여 줍니다.
 */
export async function copyText(value: string | Promise<string>): Promise<void> {
  const clipboard = navigator.clipboard;
  if (!clipboard) throw new Error("clipboard unavailable");
  if (
    typeof value !== "string" &&
    typeof ClipboardItem !== "undefined" &&
    typeof clipboard.write === "function"
  ) {
    const blob = value.then((text) => new Blob([text], { type: "text/plain" }));
    await clipboard.write([new ClipboardItem({ "text/plain": blob })]);
    return;
  }
  await clipboard.writeText(await value);
}
