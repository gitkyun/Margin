import { expect, it } from "vitest";
import { reviewRequestId } from "@/lib/manuscript-hint";

const id = "4ed8fd38-2f48-4807-a951-27218811954c";

it("검토 링크에서만 요청 id를 읽는다(로그인 뒤 첫 원고 연결·받는 주소 안내에 씀)", () => {
  expect(reviewRequestId(`/reviews/${id}`)).toBe(id);
  expect(reviewRequestId(`/reviews/${id}?round=r&page=4`)).toBe(id);
  expect(reviewRequestId(`/reviews/${id}/`)).toBe(id);
  expect(reviewRequestId(`/reviews/${id.toUpperCase()}`)).toBe(
    id.toUpperCase(),
  );
  expect(reviewRequestId(`/reviews/${id}x`)).toBeNull();
  expect(reviewRequestId("/reviews/not-an-id")).toBeNull();
  expect(reviewRequestId(`/r/${id}`)).toBeNull();
  expect(reviewRequestId(`/login?next=/reviews/${id}`)).toBeNull();
});
