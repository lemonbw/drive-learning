export type Confidence = 0 | 1 | 2 | 3;

export type AnswerMode = "study" | "chapter-test" | "review" | "exam";

export interface AnswerSnapshot {
  at: string;
  correct: boolean;
  confidence?: Confidence;
}

export interface AnswerRecord {
  id: string;
  questionId: string;
  chapterId: string;
  mode: AnswerMode;
  selectedOptionIds: string[];
  correct: boolean;
  confidence?: Confidence;
  answeredAt: string;
  durationSec?: number;
  examAttemptId?: string;
}

export interface QuestionProgress {
  questionId: string;
  chapterId: string;
  correctStreak: number;
  wrongStreak: number;
  lapses: number;
  answerCount: number;
  correctCount: number;
  lastAnsweredAt?: string;
  lastConfidence?: Confidence;
  intervalDays: number;
  nextReviewAt?: string;
  difficulty: number;
  mastery: number;
  history: AnswerSnapshot[];
}

export interface ChapterTestResult {
  attemptId: string;
  score: number;
  total: number;
  passed: boolean;
  completedAt: string;
}

export interface ChapterProgress {
  chapterId: string;
  materialRead?: boolean;
  /** Kept for older exported progress files; course progress now uses materialRead per chapter. */
  readBlockIds: string[];
  lastOpenedAt?: string;
  test?: ChapterTestResult;
  completedAt?: string;
}

export interface ExamAnswer {
  questionId: string;
  selectedOptionIds: string[];
  correct: boolean;
}

export interface ExamAttempt {
  id: string;
  startedAt: string;
  finishedAt?: string;
  totalQuestions: number;
  timeLimitSec: number;
  answers: ExamAnswer[];
  score: number;
  passed: boolean;
  contentVersion: string;
  configVersion: string;
}

export interface LearningSession {
  id: string;
  type: "study" | "review" | "chapter-test" | "exam";
  startedAt: string;
  endedAt?: string;
  questionIds: string[];
  correctCount?: number;
  total?: number;
}

export interface AppSettings {
  theme: "light" | "dark";
  reviewLimit: number;
  reduceMotion: boolean;
}

export interface AppState {
  schemaVersion: number;
  contentVersion: string;
  settings: AppSettings;
  chapterProgress: Record<string, ChapterProgress>;
  questionProgress: Record<string, QuestionProgress>;
  answerHistory: AnswerRecord[];
  examResults: ExamAttempt[];
  currentExamAttempt?: ExamAttempt;
  learningSessions: LearningSession[];
}

export const APP_SCHEMA_VERSION = 1;

export function createEmptyState(contentVersion: string): AppState {
  return {
    schemaVersion: APP_SCHEMA_VERSION,
    contentVersion,
    settings: { theme: "light", reviewLimit: 15, reduceMotion: false },
    chapterProgress: {},
    questionProgress: {},
    answerHistory: [],
    examResults: [],
    currentExamAttempt: undefined,
    learningSessions: [],
  };
}
