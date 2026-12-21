import type { AppState, ChapterProgress } from "@/entities/progress";
import type { Chapter, Course } from "@/entities/models";

export interface ChapterProgressInfo {
  chapter: Chapter;
  progress: ChapterProgress | undefined;
  percent: number;
  materialRead: boolean;
  completed: boolean;
  testScore?: number;
  testTotal?: number;
  testPercent: number;
}

export interface CourseProgressSummary {
  totalChapters: number;
  completedChapters: number;
  chapters: ChapterProgressInfo[];
  materialChaptersTotal: number;
  materialChaptersRead: number;
  questionsTotal: number;
  questionsAnswered: number;
  questionsCorrect: number;
  dueReview: number;
}

export function getChapterProgress(
  chapter: Chapter,
  state: AppState,
): ChapterProgressInfo {
  const progress = state.chapterProgress[chapter.id];
  const allBlockIds = new Set(
    chapter.materials.flatMap((material) => material.blocks.map((block) => block.id)),
  );
  const legacyBlocks = new Set(progress?.readBlockIds ?? []);
  const legacyMaterialComplete = allBlockIds.size > 0 && [...allBlockIds].every((id) => legacyBlocks.has(id));
  const materialRead = Boolean(progress?.materialRead || legacyMaterialComplete);
  const readRatio = materialRead ? 1 : 0;

  const testRatio = progress?.test && chapter.test.passingScore > 0
    ? Math.min(1, Math.max(0, progress.test.score / chapter.test.passingScore))
    : 0;
  const testPercent = progress?.test && progress.test.total > 0
    ? Math.min(100, Math.max(0, Math.round((progress.test.score / progress.test.total) * 100)))
    : 0;
  const percent = Math.round(((readRatio + testRatio) / 2) * 100);
  const completed = materialRead && Boolean(progress?.test?.passed);

  return {
    chapter,
    progress,
    percent: Math.min(100, percent),
    materialRead,
    completed,
    testScore: progress?.test?.score,
    testTotal: progress?.test?.total,
    testPercent,
  };
}

export function calculateCourseProgress(
  course: Course,
  state: AppState,
): CourseProgressSummary {
  const chapters = course.chapters.map((chapter) => getChapterProgress(chapter, state));
  const courseQuestionIds = new Set(course.chapters.flatMap((chapter) => chapter.questions.map((question) => question.id)));

  const answeredIds = new Set([
    ...state.answerHistory.filter((answer) => courseQuestionIds.has(answer.questionId)).map((answer) => answer.questionId),
    ...Object.values(state.questionProgress)
      .filter((progress) => progress.answerCount > 0 && courseQuestionIds.has(progress.questionId))
      .map((progress) => progress.questionId),
  ]);
  const correctIds = new Set([
    ...state.answerHistory.filter((answer) => answer.correct && courseQuestionIds.has(answer.questionId)).map((answer) => answer.questionId),
    ...Object.values(state.questionProgress)
      .filter((progress) => progress.correctCount > 0 && courseQuestionIds.has(progress.questionId))
      .map((progress) => progress.questionId),
  ]);
  const dueReview = new Set(
    Object.values(state.questionProgress)
      .filter((progress) => courseQuestionIds.has(progress.questionId) && progress.nextReviewAt && new Date(progress.nextReviewAt).getTime() <= Date.now())
      .map((progress) => progress.questionId),
  ).size;

  return {
    totalChapters: course.chapters.length,
    completedChapters: chapters.filter((chapter) => chapter.completed).length,
    chapters,
    materialChaptersTotal: course.chapters.length,
    materialChaptersRead: chapters.filter((chapter) => chapter.materialRead).length,
    questionsTotal: course.chapters.reduce((sum, chapter) => sum + chapter.questions.length, 0),
    questionsAnswered: answeredIds.size,
    questionsCorrect: correctIds.size,
    dueReview,
  };
}

export function calculateQuestionStats(state: AppState, course?: Course) {
  const knownQuestionIds = course
    ? new Set(course.chapters.flatMap((chapter) => chapter.questions.map((question) => question.id)))
    : undefined;
  const progress = Object.values(state.questionProgress).filter(
    (item) => !knownQuestionIds || knownQuestionIds.has(item.questionId),
  );
  const answered = progress.filter((item) => item.answerCount > 0);
  const correct = answered.filter((item) => item.correctCount > 0);
  const learning = answered.filter((item) => item.mastery < 50 || item.lapses > 0);
  const stable = answered.filter((item) => item.mastery >= 85 && item.correctStreak >= 3 && item.lapses === 0);
  return {
    total: progress.length,
    answered: answered.length,
    correct: correct.length,
    learning: learning.length,
    stable: stable.length,
    accuracy:
      answered.length === 0
        ? 0
        : Math.round((answered.reduce((sum, item) => sum + item.correctCount, 0) /
            answered.reduce((sum, item) => sum + item.answerCount, 0)) * 100),
  };
}

export function getWeakChapters(course: Course, state: AppState): Array<{ chapter: Chapter; score: number }> {
  const rows = course.chapters.map((chapter) => {
    const knownQuestionIds = new Set(chapter.questions.map((question) => question.id));
    const progress = Object.values(state.questionProgress).filter(
      (item) => item.chapterId === chapter.id && knownQuestionIds.has(item.questionId) && item.answerCount > 0,
    );
    if (progress.length === 0) return { chapter, score: 0 };
    const accuracy =
      progress.reduce((sum, item) => sum + item.correctCount, 0) /
      progress.reduce((sum, item) => sum + item.answerCount, 0);
    const penalty = progress.reduce((sum, item) => sum + Math.min(item.lapses, 5) * 4, 0);
    return { chapter, score: Math.max(0, Math.round((accuracy * 100 - penalty))) };
  });
  return rows.sort((a, b) => a.score - b.score).slice(0, 3);
}

export function getRecommendedNext(
  course: Course,
  state: AppState,
): { chapter: Chapter; reason: string } | null {
  const knownQuestionIds = new Set(course.chapters.flatMap((chapter) => chapter.questions.map((question) => question.id)));
  const due = Object.values(state.questionProgress).filter(
    (item) => knownQuestionIds.has(item.questionId) && item.nextReviewAt && new Date(item.nextReviewAt).getTime() <= Date.now(),
  ).length;
  const weak = getWeakChapters(course, state)[0];
  const incomplete = course.chapters
    .filter((chapter) => !getChapterProgress(chapter, state).completed)
    .sort((a, b) => a.order - b.order)[0];

  if (incomplete && (!weak || weak.score >= 50)) {
    return { chapter: incomplete, reason: "Продолжите изучение следующей главы." };
  }
  if (due > 0 && weak) {
    return { chapter: weak.chapter, reason: `Есть ${due} вопросов к повторению. Начните со слабой темы.` };
  }
  return incomplete ? { chapter: incomplete, reason: "Продолжите обучение." } : null;
}

export function getMistakeQuestions(state: AppState, limit = 50): string[] {
  return state.answerHistory
    .filter((answer) => !answer.correct)
    .map((answer) => answer.questionId)
    .filter((id, index, array) => array.indexOf(id) === index)
    .slice(0, limit);
}

export function latestExam(state: AppState) {
  const finished = state.examResults.filter((attempt) => attempt.finishedAt !== undefined);
  return finished.sort((a, b) => (b.finishedAt ?? "").localeCompare(a.finishedAt ?? ""))[0];
}
