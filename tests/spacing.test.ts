import { describe, expect, it } from "vitest";
import { applyRating, BASE_INTERVALS_DAYS, isDue, priorityScore, rankDueQuestions } from "@/domain/spacing";

const now = Date.UTC(2026, 11, 21, 12, 0, 0);
const day = 24 * 60 * 60 * 1000;

describe("applyRating", () => {
  it("uses the first spaced interval for a correct good answer", () => {
    const progress = applyRating({ current: null, rating: 2, now });
    expect(progress.intervalDays).toBe(BASE_INTERVALS_DAYS[0]);
    expect(progress.correctStreak).toBe(1);
    expect(new Date(progress.nextReviewAt!).getTime()).toBe(now + BASE_INTERVALS_DAYS[0] * day);
  });

  it("advances the interval through the base sequence", () => {
    let current = applyRating({ current: null, rating: 2, now });
    const intervals = [current.intervalDays];
    for (let i = 0; i < 4; i += 1) {
      current = applyRating({ current, rating: 2, now });
      intervals.push(current.intervalDays);
    }
    expect(intervals).toEqual([1, 3, 7, 14, 30]);
  });

  it("resets to a short interval on an incorrect answer", () => {
    const progress = applyRating({ current: null, rating: 0, now });
    expect(progress.intervalDays).toBe(1);
    expect(progress.lapses).toBe(1);
    expect(new Date(progress.nextReviewAt!).getTime()).toBe(now + 10 * 60 * 1000);
  });

  it("tracks mastery and confidence", () => {
    const progress = applyRating({ current: null, rating: 3, confidence: 3, now });
    expect(progress.correctStreak).toBe(1);
    expect(progress.mastery).toBeGreaterThan(0);
    expect(progress.lastConfidence).toBe(3);
  });
});

describe("due ranking", () => {
  it("ranks due questions by lapses and age", () => {
    const base = {
      questionId: "",
      chapterId: "ch-01",
      correctStreak: 0,
      wrongStreak: 0,
      lapses: 0,
      answerCount: 1,
      correctCount: 0,
      intervalDays: 1,
      difficulty: 3,
      mastery: 10,
      history: [],
    };
    const due = [
      { ...base, questionId: "a", nextReviewAt: new Date(now - day).toISOString() },
      { ...base, questionId: "b", lapses: 2, nextReviewAt: new Date(now - day).toISOString() },
      { ...base, questionId: "c", nextReviewAt: new Date(now + day * 10).toISOString() },
    ];
    expect(isDue(due[0]!, now)).toBe(true);
    expect(rankDueQuestions(due, now, 10).map((item) => item.questionId)).toEqual(["b", "a"]);
    expect(priorityScore(due[2]!, now)).toBe(Number.NEGATIVE_INFINITY);
  });
});
