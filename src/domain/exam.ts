import type { Question } from "@/entities/models";
import { shuffle } from "./questions";
import type { ExamAnswer } from "@/entities/progress";

export interface ExamGradeOptions {
  passingScore: number;
  totalQuestions: number;
}

export interface ExamGradeResult {
  score: number;
  total: number;
  passed: boolean;
  answers: ExamAnswer[];
}

export function gradeExam(
  questions: Question[],
  answers: ExamAnswer[],
  { passingScore, totalQuestions }: ExamGradeOptions,
): ExamGradeResult {
  const byId = new Map(questions.map((question) => [question.id, question]));
  const graded = answers.map((answer) => {
    const question = byId.get(answer.questionId);
    const correct = question
      ? answer.selectedOptionIds.length === question.correctOptionIds.length &&
        answer.selectedOptionIds.every((id) => question.correctOptionIds.includes(id))
      : false;
    return { ...answer, correct };
  });

  const score = graded.filter((answer) => answer.correct).length;
  return {
    score,
    total: totalQuestions || questions.length,
    passed: score >= passingScore,
    answers: graded,
  };
}


export function selectExamQuestions(questions: Question[], count: number): Question[] {
  const verified = questions.filter((question) => question.status === "verified");
  if (verified.length <= count) return verified;

  const byChapter = new Map<string, Question[]>();
  for (const question of verified) {
    const list = byChapter.get(question.chapterId) ?? [];
    list.push(question);
    byChapter.set(question.chapterId, list);
  }

  const picked = new Map<string, Question>();
  const chapterIds = shuffle([...byChapter.keys()], Math.random);
  for (const chapterId of chapterIds) {
    const pool = byChapter.get(chapterId) ?? [];
    if (pool.length === 0) continue;
    const question = pool[Math.floor(Math.random() * pool.length)];
    if (!question) continue;
    if (!picked.has(question.id)) picked.set(question.id, question);
  }

  const remaining = shuffle(verified.filter((question) => !picked.has(question.id)), Math.random);
  for (const question of remaining) {
    if (picked.size >= count) break;
    picked.set(question.id, question);
  }

  return [...picked.values()].slice(0, count);
}

export function examAccuracy(attempt: { score: number; total: number }): number {
  if (attempt.total === 0) return 0;
  return Math.round((attempt.score / attempt.total) * 100);
}