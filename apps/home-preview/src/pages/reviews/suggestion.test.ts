import { describe, expect, it } from "vitest";
import { parsePin } from "./pdf-pin";
import {
  countOccurrences,
  currentStatus,
  isStatusReply,
  parseStatus,
  parseSuggestion,
  serializeStatus,
  serializeSuggestion,
  SUGGESTION_MAX_LENGTH,
  validateSuggestion,
} from "./suggestion";

describe("suggestion", () => {
  const anyone = () => true;
  const s = { quote: "참여자들은", replacement: "연구 참여자는", reason: "용어 통일" };

  it("위치 표시와 함께 저장하고 다시 읽어요", () => {
    const body = serializeSuggestion(s, "[p.3 @ 42%,18%]");
    expect(body.split("\n")[0]).toBe("[p.3 @ 42%,18%][suggest]");
    expect(body.split("\n")[1]).toBe("수정 제안: 참여자들은 → 연구 참여자는");
    expect(parseSuggestion(body)).toEqual(s);
    expect(parsePin(body)?.page).toBe(3);
  });

  it("꼬리표 없음·JSON 깨짐·빈 제안은 제안이 아니에요", () => {
    expect(parseSuggestion("그냥 댓글 {\"quote\":\"a\",\"replacement\":\"b\"}")).toBeNull();
    expect(parseSuggestion("[suggest]\n수정 제안\n{깨짐")).toBeNull();
    expect(parseSuggestion('[suggest]\n{"quote":" ","replacement":"b"}')).toBeNull();
  });

  it("빈 제안, 원문과 같은 제안, 너무 긴 제안을 막아요", () => {
    expect(validateSuggestion({ quote: "a", replacement: " " })).toBe("empty");
    expect(validateSuggestion({ quote: "같다", replacement: " 같다 " })).toBe("unchanged");
    expect(
      validateSuggestion({ quote: "a", replacement: "b".repeat(SUGGESTION_MAX_LENGTH) }),
    ).toBe("too-long");
    expect(validateSuggestion(s)).toBeNull();
  });

  it("처리 답글을 읽고 마지막 답글이 현재 상태예요", () => {
    expect(serializeStatus("declined", "앞 장과 겹쳐요")).toBe(
      "[suggest-status:declined] 앞 장과 겹쳐요",
    );
    expect(parseStatus("[suggest-status:applied]")).toEqual({ status: "applied" });
    expect(parseStatus("일반 답글")).toBeNull();
    const at = (m: number) => `2026-12-02T10:0${m}:00.000Z`;
    const replies = [
      { body: "[suggest-status:declined] 이유", createdAt: at(1), userId: "s" },
      { body: "[suggest-status:applied]", createdAt: at(2), userId: "s" },
      { body: "고마워요", createdAt: at(3), userId: "s" },
    ];
    expect(currentStatus({ createdAt: at(0) }, replies, anyone)).toEqual({ status: "applied" });
    expect(currentStatus({ createdAt: at(0) }, [], anyone)).toEqual({ status: "open" });
  });

  it("교수님이 처리 뒤에 제안을 고치면 다시 확인할 상태가 돼요", () => {
    const replies = [{ body: "[suggest-status:applied]", createdAt: "2026-12-02T10:01:00.000Z" }];
    expect(
      currentStatus(
        { createdAt: "2026-12-02T10:00:00.000Z", editedAt: "2026-12-02T10:05:00.000Z" },
        replies,
        anyone,
      ),
    ).toEqual({ status: "open" });
  });

  it("처리 상태는 보낸 쪽 답글만 세요. 교수님이 꼬리표를 적어도 상태가 바뀌지 않아요 (QA-66)", () => {
    const at = (m: number) => `2026-12-02T10:0${m}:00.000Z`;
    const senderOnly = (id: string | undefined) => id === "student";
    const replies = [
      { body: "[suggest-status:declined] 겹쳐요", createdAt: at(1), userId: "student" },
      { body: "[suggest-status:applied]", createdAt: at(2), userId: "professor" },
    ];
    expect(currentStatus({ createdAt: at(0) }, replies, senderOnly)).toEqual({
      status: "declined",
      reason: "겹쳐요",
    });
    expect(isStatusReply(replies[1], senderOnly)).toBe(false);
    expect(
      currentStatus({ createdAt: at(0) }, [replies[1]], senderOnly),
    ).toEqual({ status: "open" });
  });

  it("원고에서 원문이 몇 번 나오는지 세요", () => {
    expect(countOccurrences("참여자들은 왔다. 참여자들은 갔다.", "참여자들은")).toBe(2);
    expect(countOccurrences("한 번만 참여자들은", "참여자들은")).toBe(1);
    expect(countOccurrences("없음", "참여자들은")).toBe(0);
  });
});
