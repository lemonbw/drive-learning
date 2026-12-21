import { describe, expect, it } from "vitest";
import { course } from "@/content/course";
import { examAccuracy, gradeExam, selectExamQuestions } from "@/domain/exam";
import type { ExamAnswer } from "@/entities/progress";

const allQuestions = course.chapters.flatMap((chapter) => chapter.questions);

describe("selectExamQuestions", () => {
  it("selects 40 unique verified questions across chapters", () => {
    const selected = selectExamQuestions(allQuestions, 40);
    expect(selected).toHaveLength(40);
    expect(new Set(selected.map((question) => question.id)).size).toBe(40);
    expect(selected.every((question) => question.status === "verified")).toBe(true);
    expect(new Set(selected.map((question) => question.chapterId)).size).toBeGreaterThanOrEqual(10);
  });

  it("returns the verified pool when it is smaller than the exam", () => {
    const selected = selectExamQuestions(allQuestions.slice(0, 3), 40);
    expect(selected).toHaveLength(3);
  });
});

describe("gradeExam", () => {
  it("scores answers and determines pass/fail", () => {
    const questions = allQuestions.slice(0, 4);
    const answers: ExamAnswer[] = questions.map((question, index) => ({
      questionId: question.id,
      selectedOptionIds: index === 0 ? question.correctOptionIds : [],
      correct: false,
    }));
    const result = gradeExam(questions, answers, { passingScore: 3, totalQuestions: 4 });
    expect(result.score).toBe(1);
    expect(result.passed).toBe(false);
    expect(result.answers[0]!.correct).toBe(true);
    expect(result.answers[1]!.correct).toBe(false);
  });

  it("calculates accuracy", () => {
    expect(examAccuracy({ score: 32, total: 40 })).toBe(80);
    expect(examAccuracy({ score: 0, total: 0 })).toBe(0);
  });
});
