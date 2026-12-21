import type {
  AppSettings,
  AppState,
  AnswerRecord,
  ChapterProgress,
  ExamAttempt,
  LearningSession,
  QuestionProgress,
} from "@/entities/progress";
import { APP_SCHEMA_VERSION } from "@/entities/progress";

export interface ExportFile {
  app: "drive-learning";
  schemaVersion: number;
  contentVersion: string;
  exportedAt: string;
  state: AppState;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isConfidence(value: unknown): value is 0 | 1 | 2 | 3 {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

function isSettings(value: unknown): value is AppSettings {
  if (!isRecord(value)) return false;
  return (value.theme === "light" || value.theme === "dark") &&
    typeof value.reviewLimit === "number" &&
    value.reviewLimit > 0 &&
    typeof value.reduceMotion === "boolean";
}

function isAnswerSnapshot(value: unknown): value is { at: string; correct: boolean; confidence?: 0 | 1 | 2 | 3 } {
  if (!isRecord(value)) return false;
  return typeof value.at === "string" && typeof value.correct === "boolean" &&
    (value.confidence === undefined || isConfidence(value.confidence));
}

function isQuestionProgress(value: unknown): value is QuestionProgress {
  if (!isRecord(value)) return false;
  return typeof value.questionId === "string" &&
    typeof value.chapterId === "string" &&
    typeof value.correctStreak === "number" &&
    typeof value.wrongStreak === "number" &&
    typeof value.lapses === "number" &&
    typeof value.answerCount === "number" &&
    typeof value.correctCount === "number" &&
    typeof value.intervalDays === "number" &&
    typeof value.difficulty === "number" &&
    typeof value.mastery === "number" &&
    Array.isArray(value.history) &&
    value.history.every(isAnswerSnapshot) &&
    (value.lastAnsweredAt === undefined || typeof value.lastAnsweredAt === "string") &&
    (value.lastConfidence === undefined || isConfidence(value.lastConfidence)) &&
    (value.nextReviewAt === undefined || typeof value.nextReviewAt === "string");
}

function isChapterProgress(value: unknown): value is ChapterProgress {
  if (!isRecord(value)) return false;
  return typeof value.chapterId === "string" &&
    (value.materialRead === undefined || typeof value.materialRead === "boolean") &&
    isStringArray(value.readBlockIds) &&
    (value.lastOpenedAt === undefined || typeof value.lastOpenedAt === "string") &&
    (value.completedAt === undefined || typeof value.completedAt === "string") &&
    (value.test === undefined || (isRecord(value.test) &&
      typeof value.test.attemptId === "string" &&
      typeof value.test.score === "number" &&
      typeof value.test.total === "number" &&
      typeof value.test.passed === "boolean" &&
      typeof value.test.completedAt === "string"));
}

function isAnswerRecord(value: unknown): value is AnswerRecord {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" &&
    typeof value.questionId === "string" &&
    typeof value.chapterId === "string" &&
    (value.mode === "study" || value.mode === "chapter-test" || value.mode === "review" || value.mode === "exam") &&
    isStringArray(value.selectedOptionIds) &&
    typeof value.correct === "boolean" &&
    typeof value.answeredAt === "string" &&
    (value.confidence === undefined || isConfidence(value.confidence)) &&
    (value.durationSec === undefined || typeof value.durationSec === "number") &&
    (value.examAttemptId === undefined || typeof value.examAttemptId === "string");
}

function isExamAnswer(value: unknown): value is ExamAttempt["answers"][number] {
  if (!isRecord(value)) return false;
  return typeof value.questionId === "string" &&
    isStringArray(value.selectedOptionIds) &&
    typeof value.correct === "boolean";
}

function isExamAttempt(value: unknown): value is ExamAttempt {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" &&
    typeof value.startedAt === "string" &&
    typeof value.totalQuestions === "number" &&
    typeof value.timeLimitSec === "number" &&
    Array.isArray(value.answers) &&
    value.answers.every(isExamAnswer) &&
    typeof value.score === "number" &&
    typeof value.passed === "boolean" &&
    typeof value.contentVersion === "string" &&
    typeof value.configVersion === "string" &&
    (value.finishedAt === undefined || typeof value.finishedAt === "string");
}

function isLearningSession(value: unknown): value is LearningSession {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" &&
    (value.type === "study" || value.type === "review" || value.type === "chapter-test" || value.type === "exam") &&
    typeof value.startedAt === "string" &&
    isStringArray(value.questionIds) &&
    (value.endedAt === undefined || typeof value.endedAt === "string") &&
    (value.correctCount === undefined || typeof value.correctCount === "number") &&
    (value.total === undefined || typeof value.total === "number");
}

export function serializeAppState(state: AppState): ExportFile {
  return {
    app: "drive-learning",
    schemaVersion: state.schemaVersion,
    contentVersion: state.contentVersion,
    exportedAt: new Date().toISOString(),
    state,
  };
}

export function parseAppState(input: unknown): AppState {
  if (!isRecord(input)) throw new Error("Файл должен содержать JSON-объект.");
  if (input.app !== "drive-learning") throw new Error("Этот файл не создан в DriveLearning.");
  if (typeof input.schemaVersion !== "number") throw new Error("В файле нет версии схемы.");
  if (input.schemaVersion !== APP_SCHEMA_VERSION) {
    throw new Error(`Версия схемы файла (${input.schemaVersion}) не поддерживается (${APP_SCHEMA_VERSION}).`);
  }
  if (typeof input.contentVersion !== "string" || !input.contentVersion) {
    throw new Error("В файле нет версии учебной базы.");
  }
  if (!isRecord(input.state)) throw new Error("В файле нет объекта состояния.");
  const state = input.state;

  if (!isSettings(state.settings)) throw new Error("Некорректные настройки в файле.");
  if (!isRecord(state.chapterProgress)) throw new Error("Некорректный прогресс глав.");
  if (!isRecord(state.questionProgress)) throw new Error("Некорректный прогресс вопросов.");
  if (!Array.isArray(state.answerHistory) || !state.answerHistory.every(isAnswerRecord)) {
    throw new Error("Некорректная история ответов.");
  }
  if (!Array.isArray(state.examResults) || !state.examResults.every(isExamAttempt)) {
    throw new Error("Некорректная история экзаменов.");
  }
  if (state.currentExamAttempt !== undefined && !isExamAttempt(state.currentExamAttempt)) {
    throw new Error("Некорректная текущая попытка экзамена.");
  }
  if (!Array.isArray(state.learningSessions) || !state.learningSessions.every(isLearningSession)) {
    throw new Error("Некорректная история занятий.");
  }

  const chapterProgress: Record<string, ChapterProgress> = {};
  for (const [key, value] of Object.entries(state.chapterProgress)) {
    if (!isChapterProgress(value)) throw new Error(`Некорректный прогресс главы: ${key}.`);
    chapterProgress[key] = value;
  }
  const questionProgress: Record<string, QuestionProgress> = {};
  for (const [key, value] of Object.entries(state.questionProgress)) {
    if (!isQuestionProgress(value)) throw new Error(`Некорректный прогресс вопроса: ${key}.`);
    questionProgress[key] = value;
  }

  return {
    schemaVersion: APP_SCHEMA_VERSION,
    contentVersion: input.contentVersion,
    settings: state.settings,
    chapterProgress,
    questionProgress,
    answerHistory: state.answerHistory,
    examResults: state.examResults,
    currentExamAttempt: state.currentExamAttempt,
    learningSessions: state.learningSessions,
  };
}
