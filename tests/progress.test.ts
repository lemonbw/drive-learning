import { describe, expect, it } from "vitest";
import { course } from "@/content/course";
import { createEmptyState } from "@/entities/progress";
import type { QuestionProgress } from "@/entities/progress";
import {
  calculateCourseProgress,
  calculateQuestionStats,
  getMistakeQuestions,
  getRecommendedNext,
  getWeakChapters,
  latestExam,
} from "@/domain/progress";

const chapter = course.chapters[0]!;
const second = course.chapters[1]!;

function questionProgress(overrides: Partial<QuestionProgress> = {}): QuestionProgress {
  return {
    questionId: "q-1",
    chapterId: chapter.id,
    correctStreak: 2,
    wrongStreak: 0,
    lapses: 0,
    answerCount: 2,
    correctCount: 2,
    lastAnsweredAt: new Date().toISOString(),
    intervalDays: 3,
    nextReviewAt: new Date(Date.now() + 3 * 86400000).toISOString(),
    difficulty: 2,
    mastery: 80,
    history: [],
    ...overrides,
  };
}

describe("course progress", () => {
  it("calculates blocks, tests, and completion", () => {
    const state = createEmptyState(course.contentVersion);
    state.chapterProgress[chapter.id] = {
      chapterId: chapter.id,
      readBlockIds: chapter.materials.flatMap((material) => material.blocks.map((block) => block.id)),
      lastOpenedAt: new Date().toISOString(),
      test: {
        attemptId: "a1",
        score: chapter.test.passingScore,
        total: chapter.test.questionIds.length,
        passed: true,
        completedAt: new Date().toISOString(),
      },
      completedAt: new Date().toISOString(),
    };
    const firstQuestion = chapter.questions[0]!;
    state.questionProgress[firstQuestion.id] = questionProgress({ questionId: firstQuestion.id });

    const summary = calculateCourseProgress(course, state);
    expect(summary.completedChapters).toBe(1);
    expect(summary.questionsAnswered).toBeGreaterThan(0);
    expect(summary.materialBlocksRead).toBeGreaterThan(0);
    expect(summary.dueReview).toBe(0);
  });

  it("identifies weak chapters and mistakes", () => {
    const state = createEmptyState(course.contentVersion);
    const firstQuestion = chapter.questions[0]!;
    state.questionProgress[firstQuestion.id] = questionProgress({
      questionId: firstQuestion.id,
      correctCount: 0,
      answerCount: 2,
      lapses: 2,
      mastery: 10,
    });
    state.answerHistory.push({
      id: "a1",
      questionId: firstQuestion.id,
      chapterId: chapter.id,
      mode: "review",
      selectedOptionIds: [],
      correct: false,
      answeredAt: new Date().toISOString(),
    });
    state.answerHistory.push({
      id: "a2",
      questionId: second.questions[0]!.id,
      chapterId: second.id,
      mode: "study",
      selectedOptionIds: second.questions[0]!.correctOptionIds,
      correct: true,
      answeredAt: new Date().toISOString(),
    });

    const weak = getWeakChapters(course, state);
    expect(weak[0]!.chapter.id).toBe(chapter.id);
    expect(getMistakeQuestions(state)).toEqual([firstQuestion.id]);
  });

  it("recommends the next incomplete chapter", () => {
    const state = createEmptyState(course.contentVersion);
    const recommended = getRecommendedNext(course, state);
    expect(recommended?.chapter.id).toBe(course.chapters[0]!.id);
  });
});

describe("question stats and latest exam", () => {
  it("calculates learning, stable, and accuracy", () => {
    const state = createEmptyState(course.contentVersion);
    state.questionProgress.q1 = questionProgress({ questionId: "q1", mastery: 90, correctStreak: 3, lapses: 0 });
    state.questionProgress.q2 = questionProgress({ questionId: "q2", mastery: 10, lapses: 2, correctCount: 1, answerCount: 3 });
    const stats = calculateQuestionStats(state);
    expect(stats.answered).toBe(2);
    expect(stats.stable).toBe(1);
    expect(stats.learning).toBe(1);
    expect(stats.accuracy).toBe(60);
  });

  it("returns the latest finished exam", () => {
    const state = createEmptyState(course.contentVersion);
    state.examResults = [
      {
        id: "old",
        startedAt: "2026-12-01T00:00:00.000Z",
        finishedAt: "2026-12-01T00:40:00.000Z",
        totalQuestions: 40,
        timeLimitSec: 2400,
        answers: [],
        score: 20,
        passed: false,
        contentVersion: course.contentVersion,
        configVersion: "2026.12.1",
      },
      {
        id: "new",
        startedAt: "2026-12-02T00:00:00.000Z",
        finishedAt: "2026-12-02T00:40:00.000Z",
        totalQuestions: 40,
        timeLimitSec: 2400,
        answers: [],
        score: 35,
        passed: true,
        contentVersion: course.contentVersion,
        configVersion: "2026.12.1",
      },
    ];
    expect(latestExam(state)?.id).toBe("new");
  });
});
