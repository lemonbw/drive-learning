import type { Confidence, QuestionProgress } from "@/entities/progress";

export type Rating = 0 | 1 | 2 | 3;

export const BASE_INTERVALS_DAYS = [1, 3, 7, 14, 30, 60, 90, 180, 365] as const;

export const AGAIN_DELAY_MS = 10 * 60 * 1000;

export interface SpacingInput {
  current: QuestionProgress | null;
  rating: Rating;
  confidence?: Confidence;
  now: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function baseIntervalForStreak(streak: number): number {
  const index = Math.max(0, Math.min(BASE_INTERVALS_DAYS.length - 1, streak));
  return BASE_INTERVALS_DAYS[index] as number;
}

export function applyRating(input: SpacingInput): QuestionProgress {
  const { current, rating, confidence, now } = input;
  const previous: QuestionProgress = current ?? {
    questionId: "",
    chapterId: "",
    correctStreak: 0,
    wrongStreak: 0,
    lapses: 0,
    answerCount: 0,
    correctCount: 0,
    intervalDays: 1,
    difficulty: 3,
    mastery: 0,
    history: [],
  };

  const correct = rating > 0;
  const correctStreak = correct ? previous.correctStreak + 1 : 0;
  const wrongStreak = correct ? 0 : previous.wrongStreak + 1;
  const lapses = rating === 0 ? previous.lapses + 1 : previous.lapses;
  const answerCount = previous.answerCount + 1;
  const correctCount = previous.correctCount + (correct ? 1 : 0);

  let intervalDays: number;
  if (rating === 0) {
    intervalDays = 1;
  } else if (rating === 1) {
    intervalDays = Math.max(1, Math.round(previous.intervalDays * 1.2));
  } else if (rating === 2) {
    intervalDays = baseIntervalForStreak(previous.correctStreak);
  } else {
    intervalDays = Math.min(
      365,
      Math.max(baseIntervalForStreak(previous.correctStreak), Math.round(previous.intervalDays * 4)),
    );
  }

  const nextReviewAt =
    rating === 0 ? new Date(now + AGAIN_DELAY_MS).toISOString() : new Date(now + intervalDays * DAY_MS).toISOString();

  const masteryBase = previous.answerCount === 0 ? 0 : previous.mastery;
  const masteryDelta = rating === 0 ? -14 : rating === 1 ? 5 : rating === 2 ? 8 : 12;
  const mastery = clamp(
    Math.round(masteryBase + masteryDelta + (confidence ?? 0) * 3 - Math.min(lapses, 10) * 6),
    0,
    100,
  );

  return {
    ...previous,
    questionId: previous.questionId,
    chapterId: previous.chapterId,
    correctStreak,
    wrongStreak,
    lapses,
    answerCount,
    correctCount,
    lastAnsweredAt: new Date(now).toISOString(),
    lastConfidence: confidence,
    intervalDays,
    nextReviewAt,
    difficulty: previous.difficulty,
    mastery,
    history: [
      ...previous.history,
      { at: new Date(now).toISOString(), correct, confidence },
    ].slice(-50),
  };
}

export function attachIds(
  progress: QuestionProgress,
  questionId: string,
  chapterId: string,
): QuestionProgress {
  return { ...progress, questionId, chapterId };
}

export function isDue(progress: QuestionProgress, now: number): boolean {
  if (!progress.nextReviewAt) return false;
  return new Date(progress.nextReviewAt).getTime() <= now;
}

export function priorityScore(progress: QuestionProgress, now: number): number {
  if (!isDue(progress, now)) return Number.NEGATIVE_INFINITY;
  const ageMs = now - new Date(progress.nextReviewAt ?? now).getTime();
  return (
    progress.lapses * 100 +
    Math.min(ageMs / DAY_MS, 365) * 4 +
    Math.max(0, 5 - progress.correctStreak) * 15 +
    (100 - progress.mastery) * 0.5
  );
}

export function rankDueQuestions(
  progress: QuestionProgress[],
  now: number,
  limit = 15,
): QuestionProgress[] {
  return progress
    .filter((item) => isDue(item, now))
    .sort((a, b) => priorityScore(b, now) - priorityScore(a, now))
    .slice(0, limit);
}