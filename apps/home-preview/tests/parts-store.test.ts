// @vitest-environment jsdom
import { expect, it } from "vitest";
import { PART_PICKS } from "../src/parts/config";
import { installParts, part } from "../src/parts/store";

it("고른 부분 모양을 html 속성으로 두고, 고르지 않은 부분은 0으로 읽는다", () => {
  installParts();
  for (const [id, choice] of Object.entries(PART_PICKS))
    expect(document.documentElement.getAttribute(`data-p-${id}`)).toBe(String(choice));
  expect(part("topbar")).toBe(3);
  expect(part("없는-부분")).toBe(0);
});
