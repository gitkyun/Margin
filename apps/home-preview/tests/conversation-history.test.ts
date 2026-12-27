import { describe, expect, it } from "vitest";
import {
  conversationHistory,
  conversationIsFull,
} from "../src/lib/conversation-history";

const say = (role: "user" | "assistant", text: string) => ({
  role,
  text,
  createdAt: "2026-12-25T00:00:00Z",
});
const total = (list: { text: string }[]) =>
  list.reduce((sum, item) => sum + item.text.length, 0);

describe("다음 질문과 함께 보내는 지난 대화", () => {
  it("방금 보낸 질문은 빼고 가까운 아홉 개까지 순서대로 담는다", () => {
    const messages = Array.from({ length: 14 }, (_, i) =>
      say(i % 2 ? "assistant" : "user", `말 ${i}`),
    );
    const history = conversationHistory(messages);
    expect(history).toHaveLength(9);
    expect(history[0].text).toBe("말 4");
    expect(history.at(-1)?.text).toBe("말 12");
  });

  it("한 답이 10,000자를 넘으면 앞과 뒤를 남기고 줄인다", () => {
    const answer = `처음${"가".repeat(11_990)}결론`;
    const [, kept] = conversationHistory([
      say("user", "질문"),
      say("assistant", answer),
      say("user", "다음 질문"),
    ]);
    expect(kept.text.length).toBeLessThanOrEqual(10_000);
    expect(kept.text.startsWith("처음")).toBe(true);
    expect(kept.text.endsWith("결론")).toBe(true);
  });

  it("합계는 서버 한도 30,000자를 넘지 않는다", () => {
    const messages = Array.from({ length: 10 }, (_, i) =>
      say(i % 2 ? "assistant" : "user", "나".repeat(9_000)),
    );
    const history = conversationHistory(messages);
    expect(total(history)).toBeLessThanOrEqual(30_000);
    expect(history.at(-1)?.text).toHaveLength(9_000);
  });

  it("질문과 답 자리가 없으면 새 대화를 권한다", () => {
    const list = (count: number) => ({
      messages: Array.from({ length: count }, () => say("user", "말")),
    });
    expect(conversationIsFull(null)).toBe(false);
    expect(conversationIsFull(list(98))).toBe(false);
    expect(conversationIsFull(list(99))).toBe(true);
  });
});
