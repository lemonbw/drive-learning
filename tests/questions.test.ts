import { describe, expect, it } from "vitest";
import type { Question } from "@/entities/models";
import { createId, gradeQuestion, mulberry32, shuffle } from "@/domain/questions";

const question: Question = {
  id: "q-test",
  chapterId: "ch-01",
  category: "Test",
  type: "single",
  prompt: "Prompt",
  options: [
    { id: "a", text: "A" },
    { id: "b", text: "B" },
    { id: "c", text: "C" },
  ],
  correctOptionIds: ["b"],
  explanation: "Explain",
  optionExplanations: { a: "No", b: "Yes", c: "No" },
  sourceIds: ["src"],
  difficulty: 1,
  status: "verified",
  lastVerifiedAt: "2026-12-21",
  version: "2026.12.1",
};

describe("gradeQuestion", () => {
  it("grades a correct single answer", () => {
    expect(gradeQuestion(question, ["b"]).correct).toBe(true);
  });

  it("rejects missing and unexpected options", () => {
    const result = gradeQuestion(question, ["a", "b"]);
    expect(result.correct).toBe(false);
    expect(result.missingOptionIds).toEqual([]);
    expect(result.unexpectedOptionIds).toEqual(["a"]);
  });

  it("rejects an empty answer", () => {
    const result = gradeQuestion(question, []);
    expect(result.correct).toBe(false);
    expect(result.missingOptionIds).toEqual(["b"]);
  });
});

describe("shuffle and ids", () => {
  it("returns a permutation with a seeded RNG", () => {
    const input = [1, 2, 3, 4, 5];
    const output = shuffle(input, mulberry32(42));
    expect([...output].sort((a, b) => a - b)).toEqual(input);
    expect(shuffle(input, mulberry32(42))).toEqual(output);
  });

  it("creates unique ids", () => {
    expect(createId("x")).not.toBe(createId("x"));
  });
});
